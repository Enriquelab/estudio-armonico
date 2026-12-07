import * as Tone from 'tone';
import { StylePreset } from '../music/styles';

export type GroovePatternId = StylePreset['groovePattern'] | 'simple';

export interface LoopMeasureNotes {
  toneNames: string[];
}

export interface LoopPlaybackConfig {
  groovePattern: GroovePatternId;
  measures: LoopMeasureNotes[];
}

class RhodesAudioEngine {
  private synth: Tone.PolySynth<Tone.FMSynth> | null = null;
  private masterGain: Tone.Gain | null = null;
  private isInitialized = false;
  private isMuted = false;
  private volumeLinear = 0.85;

  private arpeggioTimers: number[] = [];
  private loopSequence: Tone.Sequence<number> | null = null;
  private activeLoopConfig: LoopPlaybackConfig | null = null;

  private async ensureInitialized(): Promise<void> {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }

    if (this.isInitialized && this.synth) {
      return;
    }

    const limiter = new Tone.Limiter(-2).toDestination();
    const masterGain = new Tone.Gain(this.isMuted ? 0 : this.volumeLinear).connect(limiter);
    const reverb = new Tone.Reverb({ decay: 2.1, wet: 0.2 }).connect(masterGain);
    const chorus = new Tone.Chorus({ frequency: 1.2, delayTime: 2.4, depth: 0.18, wet: 0.22 })
      .connect(reverb)
      .start();
    const tremolo = new Tone.Tremolo({ frequency: 4.2, depth: 0.22, spread: 140 })
      .connect(chorus)
      .start();
    const lowpass = new Tone.Filter({ frequency: 3200, type: 'lowpass', rolloff: -12 }).connect(
      tremolo
    );

    const synth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.45,
      oscillator: {
        type: 'sine',
      },
      envelope: {
        attack: 0.008,
        decay: 1.9,
        sustain: 0.26,
        release: 1.5,
      },
      modulation: {
        type: 'sine',
      },
      modulationEnvelope: {
        attack: 0.004,
        decay: 0.32,
        sustain: 0.04,
        release: 0.35,
      },
    }).connect(lowpass);

    synth.maxPolyphony = 20;
    synth.volume.value = -5;

    this.synth = synth;
    this.masterGain = masterGain;
    this.isInitialized = true;
  }

  public async initializeAudio(): Promise<void> {
    await this.ensureInitialized();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.rampTo(muted ? 0 : this.volumeLinear, 0.05);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(linear: number): void {
    this.volumeLinear = Math.max(0, Math.min(1, linear));
    if (this.masterGain && !this.isMuted) {
      this.masterGain.gain.rampTo(this.volumeLinear, 0.05);
    }
  }

  public cancelArpeggio(): void {
    for (const id of this.arpeggioTimers) {
      window.clearTimeout(id);
    }
    this.arpeggioTimers = [];
  }

  public async playSingleNote(toneName: string, duration = '4n', velocity = 0.78): Promise<void> {
    await this.ensureInitialized();
    if (!this.synth) return;
    this.synth.triggerAttackRelease(toneName, duration, Tone.now(), velocity);
  }

  public async playChordBlock(toneNames: string[], durationSec = 1.65): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth || toneNames.length === 0) return;

    const now = Tone.now();
    // Subtle 8ms natural pianist hand micro-spread for rich warmth without sounding arpeggiated
    toneNames.forEach((note, idx) => {
      const velocity = idx === 0 ? 0.8 : 0.68;
      this.synth!.triggerAttackRelease(note, durationSec, now + idx * 0.008, velocity);
    });
  }

  public async playArpeggio(
    notes: { midi: number; toneName: string }[],
    onHighlight: (midi: number | null) => void,
    onDone?: () => void
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth || notes.length === 0) {
      onDone?.();
      return;
    }

    const stepMs = 185;
    notes.forEach((note, index) => {
      const timerId = window.setTimeout(() => {
        if (!this.synth) return;
        const velocity = index === 0 ? 0.82 : 0.72;
        this.synth.triggerAttackRelease(note.toneName, 1.35, Tone.now(), velocity);
        onHighlight(note.midi);
      }, index * stepMs);
      this.arpeggioTimers.push(timerId);
    });

    const endTimerId = window.setTimeout(() => {
      onHighlight(null);
      onDone?.();
    }, notes.length * stepMs + 550);
    this.arpeggioTimers.push(endTimerId);
  }

  public async playIntervalPair(
    first: { midi: number; toneName: string },
    second: { midi: number; toneName: string },
    onHighlight: (midi: number | null) => void
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth) return;

    this.synth.triggerAttackRelease(first.toneName, '4n', Tone.now(), 0.8);
    onHighlight(first.midi);

    const t1 = window.setTimeout(() => {
      if (!this.synth) return;
      this.synth.triggerAttackRelease(second.toneName, '4n', Tone.now(), 0.82);
      onHighlight(second.midi);
    }, 320);

    const t2 = window.setTimeout(() => {
      onHighlight(null);
    }, 820);

    this.arpeggioTimers.push(t1, t2);
  }

  public async playScaleRun(
    notes: { midi: number; toneName: string }[],
    onHighlight: (midi: number | null) => void,
    onDone?: () => void,
    stepMs = 240
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth || notes.length === 0) {
      onDone?.();
      return;
    }

    // Build ascending + descending sequence (avoid duplicating the peak octave note)
    const descending = notes.slice(0, -1).reverse();
    const fullRun = [...notes, ...descending];

    fullRun.forEach((note, index) => {
      const timerId = window.setTimeout(() => {
        if (!this.synth) return;
        const isPeakOrEnd = index === notes.length - 1 || index === fullRun.length - 1;
        const velocity = isPeakOrEnd ? 0.84 : 0.74;
        this.synth.triggerAttackRelease(note.toneName, isPeakOrEnd ? '4n.' : '8n.', Tone.now(), velocity);
        onHighlight(note.midi);
      }, index * stepMs);
      this.arpeggioTimers.push(timerId);
    });

    const endTimerId = window.setTimeout(() => {
      onHighlight(null);
      onDone?.();
    }, fullRun.length * stepMs + 380);
    this.arpeggioTimers.push(endTimerId);
  }

  public async playChordSequence(
    chords: { toneNames: string[] }[],
    stepMs: number,
    onStep: (index: number | null) => void,
    onDone?: () => void
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth || chords.length === 0) {
      onDone?.();
      return;
    }

    const durationSec = Math.max(0.75, (stepMs / 1000) * 0.92);

    chords.forEach((chord, idx) => {
      const timerId = window.setTimeout(() => {
        if (!this.synth) return;
        const now = Tone.now();
        chord.toneNames.forEach((note, nIdx) => {
          const vel = nIdx === 0 ? 0.8 : 0.66;
          this.synth!.triggerAttackRelease(note, durationSec, now + nIdx * 0.012, vel);
        });
        onStep(idx);
      }, idx * stepMs);
      this.arpeggioTimers.push(timerId);
    });

    const endTimerId = window.setTimeout(() => {
      onStep(null);
      onDone?.();
    }, chords.length * stepMs + 320);
    this.arpeggioTimers.push(endTimerId);
  }

  private presetToLoopConfig(preset: StylePreset): LoopPlaybackConfig {
    return {
      groovePattern: preset.groovePattern,
      measures: preset.measures.map((m) => ({
        toneNames: m.notes.map((n) => n.toneName),
      })),
    };
  }

  public async startStyleLoop(
    preset: StylePreset,
    bpm: number,
    callbacks: {
      onStep: (barIndex: number, beatIndex: number) => void;
    }
  ): Promise<void> {
    await this.startProgressionLoop(this.presetToLoopConfig(preset), bpm, callbacks);
  }

  public async startProgressionLoop(
    config: LoopPlaybackConfig,
    bpm: number,
    callbacks: {
      onStep: (barIndex: number, beatIndex: number) => void;
    }
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    this.stopStyleLoop();

    this.activeLoopConfig = config;
    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    const totalSteps = Math.max(1, config.measures.length) * 8;
    const steps = Array.from({ length: totalSteps }, (_, i) => i);

    const sequence = new Tone.Sequence<number>(
      (time, stepIndex) => {
        if (!this.synth || !this.activeLoopConfig || this.activeLoopConfig.measures.length === 0) return;

        const barIndex = Math.floor(stepIndex / 8) % this.activeLoopConfig.measures.length;
        const eighthInBar = stepIndex % 8;
        const beatIndex = Math.floor(eighthInBar / 2);

        const measure = this.activeLoopConfig.measures[barIndex];
        const toneNames = measure.toneNames;
        if (toneNames.length === 0) return;

        if (eighthInBar % 2 === 0) {
          Tone.getDraw().schedule(() => {
            callbacks.onStep(barIndex, beatIndex);
          }, time);
        }

        const pattern = this.activeLoopConfig.groovePattern;

        if (pattern === 'simple') {
          // Clean sustained study block chord on beat 1 with subtle warm spread
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '2n.', time + i * 0.012, i === 0 ? 0.8 : 0.66);
            });
          }
        } else if (pattern === 'funk') {
          if (eighthInBar === 0) {
            this.synth.triggerAttackRelease(toneNames, '8n.', time, 0.76);
          } else if (eighthInBar === 3) {
            const upper = toneNames.slice(1);
            this.synth.triggerAttackRelease(upper.length ? upper : toneNames, '16n', time, 0.65);
          } else if (eighthInBar === 6) {
            this.synth.triggerAttackRelease(toneNames, '8n', time, 0.68);
          }
        } else if (pattern === 'jazz') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '4n.', time + i * 0.01, i === 0 ? 0.72 : 0.6);
            });
          } else if (eighthInBar === 3) {
            const upper = toneNames.slice(1);
            this.synth.triggerAttackRelease(upper.length ? upper : toneNames, '4n', time, 0.56);
          } else if (eighthInBar === 6) {
            const upper = toneNames.slice(1);
            this.synth.triggerAttackRelease(upper.length ? upper : toneNames, '8n', time, 0.52);
          }
        } else if (pattern === 'gospel') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '2n', time + i * 0.028, i === 0 ? 0.78 : 0.66);
            });
          } else if (eighthInBar === 4) {
            const upper = toneNames.slice(1);
            this.synth.triggerAttackRelease(upper.length ? upper : toneNames, '4n.', time, 0.58);
          } else if (eighthInBar === 7) {
            const top = toneNames.slice(-2);
            this.synth.triggerAttackRelease(top, '16n', time, 0.48);
          }
        } else if (pattern === 'worship') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '1m', time + i * 0.022, i === 0 ? 0.75 : 0.58);
            });
          } else if (eighthInBar === 3 && toneNames.length >= 3) {
            this.synth.triggerAttackRelease(toneNames[toneNames.length - 1], '4n', time, 0.45);
          } else if (eighthInBar === 5 && toneNames.length >= 3) {
            this.synth.triggerAttackRelease(toneNames[toneNames.length - 2], '4n', time, 0.42);
          }
        } else if (pattern === 'blues') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '2n.', time + i * 0.036, i === 0 ? 0.8 : 0.64);
            });
          } else if (eighthInBar === 4) {
            const upper = toneNames.slice(1);
            this.synth.triggerAttackRelease(upper.length ? upper : toneNames, '4n.', time, 0.54);
          } else if (eighthInBar === 7) {
            const top = toneNames.slice(-2);
            this.synth.triggerAttackRelease(top, '8n', time + 0.03, 0.48);
          }
        } else if (pattern === 'salsa') {
          const bass = toneNames[0];
          const mid = toneNames.slice(1, 3);
          const upper = toneNames.slice(2);
          const chordUpper = toneNames.slice(1);

          if (eighthInBar === 0) {
            this.synth.triggerAttackRelease(upper.length ? upper : chordUpper, '16n', time, 0.68);
          } else if (eighthInBar === 1) {
            this.synth.triggerAttackRelease(mid.length ? mid : chordUpper, '16n', time, 0.62);
          } else if (eighthInBar === 2) {
            this.synth.triggerAttackRelease(upper.length ? upper : chordUpper, '16n', time, 0.66);
          } else if (eighthInBar === 3) {
            this.synth.triggerAttackRelease(bass, '8n.', time, 0.84);
            this.synth.triggerAttackRelease(chordUpper.length ? chordUpper : toneNames, '8n', time, 0.72);
          } else if (eighthInBar === 5) {
            this.synth.triggerAttackRelease(mid.length ? mid : chordUpper, '16n', time, 0.62);
          } else if (eighthInBar === 6) {
            this.synth.triggerAttackRelease(upper.length ? upper : chordUpper, '16n', time, 0.66);
          } else if (eighthInBar === 7) {
            this.synth.triggerAttackRelease(bass, '8n.', time, 0.82);
            this.synth.triggerAttackRelease(chordUpper.length ? chordUpper : toneNames, '8n', time, 0.7);
          }
        } else if (pattern === 'cumbia') {
          const bass = toneNames[0];
          const fifthOrMid = toneNames[1] ?? toneNames[0];
          const chordUpper = toneNames.slice(1);
          const chopNotes = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.synth.triggerAttackRelease(bass, '8n.', time, 0.84);
          } else if (eighthInBar === 1) {
            this.synth.triggerAttackRelease(chopNotes, '16n', time, 0.68);
          } else if (eighthInBar === 3) {
            this.synth.triggerAttackRelease(fifthOrMid, '8n', time, 0.7);
            this.synth.triggerAttackRelease(chopNotes, '16n', time, 0.64);
          } else if (eighthInBar === 4) {
            this.synth.triggerAttackRelease(bass, '8n.', time, 0.8);
          } else if (eighthInBar === 5) {
            this.synth.triggerAttackRelease(chopNotes, '16n', time, 0.7);
          } else if (eighthInBar === 7) {
            this.synth.triggerAttackRelease(chopNotes, '16n', time, 0.64);
          }
        } else if (pattern === 'corrido') {
          const bass = toneNames[0];
          const chordUpper = toneNames.slice(1);
          const strumNotes = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.synth.triggerAttackRelease(bass, '4n', time, 0.86);
          } else if (eighthInBar === 2) {
            strumNotes.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '8n', time + i * 0.012, 0.64);
            });
          } else if (eighthInBar === 3) {
            this.synth.triggerAttackRelease(strumNotes, '16n', time, 0.56);
          } else if (eighthInBar === 4) {
            this.synth.triggerAttackRelease(bass, '8n.', time, 0.78);
          } else if (eighthInBar === 5) {
            strumNotes.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '8n', time + i * 0.012, 0.66);
            });
          } else if (eighthInBar === 7) {
            this.synth.triggerAttackRelease(strumNotes.slice(-2), '16n', time, 0.54);
          }
        } else if (pattern === 'pentecostal') {
          const bass = toneNames[0];
          const mid = toneNames.slice(1, 3);
          const upper = toneNames.slice(2);
          const chordUpper = toneNames.slice(1);
          const driveChord = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.synth.triggerAttackRelease(bass, '8n', time, 0.86);
            this.synth.triggerAttackRelease(upper.length ? upper : driveChord, '16n', time, 0.7);
          } else if (eighthInBar === 1) {
            this.synth.triggerAttackRelease(mid.length ? mid : driveChord, '16n', time, 0.64);
          } else if (eighthInBar === 2) {
            this.synth.triggerAttackRelease(upper.length ? upper : driveChord, '16n', time, 0.72);
          } else if (eighthInBar === 3) {
            this.synth.triggerAttackRelease(toneNames[2] ?? bass, '8n', time, 0.76);
            this.synth.triggerAttackRelease(driveChord, '16n', time, 0.74);
          } else if (eighthInBar === 4) {
            this.synth.triggerAttackRelease(bass, '8n', time, 0.84);
          } else if (eighthInBar === 5) {
            this.synth.triggerAttackRelease(driveChord, '16n', time, 0.74);
          } else if (eighthInBar === 6) {
            this.synth.triggerAttackRelease(mid.length ? mid : driveChord, '16n', time, 0.66);
          } else if (eighthInBar === 7) {
            this.synth.triggerAttackRelease(bass, '8n', time, 0.82);
            this.synth.triggerAttackRelease(upper.length ? upper : driveChord, '8n', time, 0.76);
          }
        } else if (pattern === 'bolero') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const chordUpper = upper.length ? upper : toneNames;

          if (eighthInBar === 0) {
            // Warm rolled Bolero/Filin entrance on beat 1
            toneNames.forEach((n, i) => {
              this.synth!.triggerAttackRelease(n, '2n', time + i * 0.02, i === 0 ? 0.78 : 0.62);
            });
          } else if (eighthInBar === 3) {
            // Classic bolero syncopated anticipation ("and" of beat 2)
            this.synth.triggerAttackRelease(chordUpper, '8n.', time, 0.5);
          } else if (eighthInBar === 4) {
            // Tender bass pulse on beat 3
            this.synth.triggerAttackRelease(bass, '4n', time, 0.7);
          } else if (eighthInBar === 6) {
            // Soft upper-voice & bass lift on beat 4 leading into the next chord
            this.synth.triggerAttackRelease(bass, '4n', time, 0.66);
            this.synth.triggerAttackRelease(chordUpper, '4n', time + 0.014, 0.54);
          }
        }
      },
      steps,
      '8n'
    );

    sequence.loop = true;
    this.loopSequence = sequence;

    transport.stop();
    transport.position = 0;
    sequence.start(0);
    transport.start('+0.04');
  }

  public updateLoopBpm(bpm: number): void {
    Tone.getTransport().bpm.rampTo(bpm, 0.08);
  }

  public updateLoopStyle(preset: StylePreset): void {
    this.activeLoopConfig = this.presetToLoopConfig(preset);
  }

  public updateProgressionLoop(config: LoopPlaybackConfig): void {
    this.activeLoopConfig = config;
  }

  public stopStyleLoop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    transport.cancel();
    if (this.loopSequence) {
      this.loopSequence.stop();
      this.loopSequence.dispose();
      this.loopSequence = null;
    }
    if (this.synth) {
      this.synth.releaseAll();
    }
  }
}

export const rhodesEngine = new RhodesAudioEngine();
