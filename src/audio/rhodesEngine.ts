import * as Tone from 'tone';
import { StylePreset } from '../music/styles';
import { AcousticPianoSynth } from './acousticPianoVoice';
import {
  ensureSharedAudioRunning,
  getPianoBus,
  setPianoBusMuted,
  setPianoBusVolume,
} from './audioBuses';
import {
  getStepPlaybackPlan,
  getTimeSignatureSpec,
  metronomeEngine,
  MetronomeTimeSignatureId,
} from './metronomeEngine';

export type GroovePatternId = StylePreset['groovePattern'] | 'simple';
export type InstrumentTimbre = 'rhodes' | 'acoustic';
export type ProgressionAccompanimentMode = 'chords-only' | 'click' | 'drums';

export type AuthorDrumGrooveId =
  | 'adventure-68'
  | 'industrial-rock'
  | 'ballad'
  | 'mexican-ballad'
  | 'cricri-march'
  | 'cricri-waltz'
  | 'worship'
  | 'reggaeton'
  | 'kpop-bts'
  | 'edm-walker'
  | 'anime-epic'
  | 'ghibli-lyric'
  | 'minecraft-ambient'
  | 'minecraft-adventure'
  | 'pop-basic'
  | 'jazz-smooth';

export interface LoopMeasureNotes {
  toneNames: string[];
}

export interface LoopPlaybackConfig {
  groovePattern: GroovePatternId;
  measures: LoopMeasureNotes[];
}

export interface AuthorLoopConfig {
  drumGroove: AuthorDrumGrooveId;
  stepsPerBar: 4 | 6 | 8;
  measures: LoopMeasureNotes[];
}

type AccompanimentListener = (mode: ProgressionAccompanimentMode) => void;

class RhodesAudioEngine {
  private synth: Tone.PolySynth<Tone.FMSynth> | null = null;
  private acousticSynth = new AcousticPianoSynth();
  private timbre: InstrumentTimbre = 'rhodes';
  private accompanimentMode: ProgressionAccompanimentMode = 'drums';
  private accompanimentListeners: Set<AccompanimentListener> = new Set();

  private isInitialized = false;
  private isMuted = false;
  private volumeLinear = 0.85;

  private arpeggioTimers: number[] = [];
  private loopSequence: Tone.Sequence<number> | null = null;
  private activeLoopConfig: LoopPlaybackConfig | null = null;
  private activeLoopCallbacks: { onStep: (barIndex: number, beatIndex: number) => void } | null =
    null;
  private activeLoopBpm = 98;
  private activeLoopTimeSig: MetronomeTimeSignatureId = '4/4';
  private isConfigSubscribed = false;
  private activeAuthorConfig: AuthorLoopConfig | null = null;
  private authorLoopWithDrums = true;

  private async ensureInitialized(): Promise<void> {
    const rawContext = await ensureSharedAudioRunning();

    if (!this.isConfigSubscribed) {
      this.isConfigSubscribed = true;
      metronomeEngine.subscribeConfig(({ timeSignature }) => {
        if (
          this.loopSequence &&
          this.activeLoopConfig &&
          this.activeLoopCallbacks &&
          timeSignature !== this.activeLoopTimeSig
        ) {
          // Live time-signature change while a progression loop is playing
          void this.startProgressionLoop(
            this.activeLoopConfig,
            this.activeLoopBpm,
            this.activeLoopCallbacks
          );
        }
      });
    }

    if (this.isInitialized && this.synth) {
      return;
    }

    const pianoBus = getPianoBus();
    const limiter = new Tone.Limiter(-2);
    limiter.connect(pianoBus);
    const reverb = new Tone.Reverb({ decay: 2.1, wet: 0.2 }).connect(limiter);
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

    // Initialize native Web Audio API Acoustic Piano on the shared AudioContext pianoBus
    this.acousticSynth.ensureInitialized(rawContext);
    setPianoBusMuted(this.isMuted);
    setPianoBusVolume(this.volumeLinear);

    this.isInitialized = true;
  }

  public async initializeAudio(): Promise<void> {
    await this.ensureInitialized();
  }

  public setInstrumentTimbre(nextTimbre: InstrumentTimbre): void {
    this.timbre = nextTimbre;
  }

  public getInstrumentTimbre(): InstrumentTimbre {
    return this.timbre;
  }

  public setAccompanimentMode(nextMode: ProgressionAccompanimentMode): void {
    this.accompanimentMode = nextMode;
    // Prevent double-phased drums/click if standalone metronome was running while loop plays
    if (this.loopSequence && nextMode !== 'chords-only' && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }
    this.accompanimentListeners.forEach((listener) => listener(nextMode));
  }

  public getAccompanimentMode(): ProgressionAccompanimentMode {
    return this.accompanimentMode;
  }

  public subscribeAccompanimentMode(listener: AccompanimentListener): () => void {
    this.accompanimentListeners.add(listener);
    return () => {
      this.accompanimentListeners.delete(listener);
    };
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    setPianoBusMuted(muted);
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolume(linear: number): void {
    this.volumeLinear = Math.max(0, Math.min(1, linear));
    setPianoBusVolume(this.volumeLinear);
  }

  private triggerInstrument(
    notes: string | string[],
    duration: Tone.Unit.Time,
    time: number,
    velocity = 0.78
  ): void {
    if (this.timbre === 'acoustic') {
      const durationSec =
        typeof duration === 'number' ? duration : Tone.Time(duration).toSeconds();
      if (Array.isArray(notes)) {
        notes.forEach((n, idx) => {
          this.acousticSynth.triggerNote(n, durationSec, time + idx * 0.003, velocity);
        });
      } else {
        this.acousticSynth.triggerNote(notes, durationSec, time, velocity);
      }
      return;
    }

    if (!this.synth) return;
    this.synth.triggerAttackRelease(notes, duration, time, velocity);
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
    this.triggerInstrument(toneName, duration, Tone.now(), velocity);
  }

  public async playChordBlock(toneNames: string[], durationSec = 1.65): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (!this.synth || toneNames.length === 0) return;

    const now = Tone.now();
    // Subtle 8ms natural pianist hand micro-spread for rich warmth without sounding arpeggiated
    toneNames.forEach((note, idx) => {
      const velocity = idx === 0 ? 0.8 : 0.68;
      this.triggerInstrument(note, durationSec, now + idx * 0.008, velocity);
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
        this.triggerInstrument(note.toneName, 1.35, Tone.now(), velocity);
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

    this.triggerInstrument(first.toneName, '4n', Tone.now(), 0.8);
    onHighlight(first.midi);

    const t1 = window.setTimeout(() => {
      if (!this.synth) return;
      this.triggerInstrument(second.toneName, '4n', Tone.now(), 0.82);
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
        this.triggerInstrument(note.toneName, isPeakOrEnd ? '4n.' : '8n.', Tone.now(), velocity);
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
          this.triggerInstrument(note, durationSec, now + nIdx * 0.012, vel);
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

    // If loop will drive Click or Drums on rhythmBus, stop standalone metronome to keep single locked phase
    if (this.accompanimentMode !== 'chords-only' && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }

    const timeSignature = metronomeEngine.getTimeSignature();
    const meterSpec = getTimeSignatureSpec(timeSignature);
    const stepsPerBar = meterSpec.totalEighths;

    this.activeLoopConfig = config;
    this.activeLoopCallbacks = callbacks;
    this.activeLoopBpm = bpm;
    this.activeLoopTimeSig = timeSignature;

    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    const totalSteps = Math.max(1, config.measures.length) * stepsPerBar;
    const steps = Array.from({ length: totalSteps }, (_, i) => i);

    const sequence = new Tone.Sequence<number>(
      (time, stepIndex) => {
        if (!this.synth || !this.activeLoopConfig || this.activeLoopConfig.measures.length === 0) return;

        const barIndex = Math.floor(stepIndex / stepsPerBar) % this.activeLoopConfig.measures.length;
        const eighthInBar = stepIndex % stepsPerBar;
        const beatIndex =
          meterSpec.denominator === 4 ? Math.floor(eighthInBar / 2) : eighthInBar;

        const measure = this.activeLoopConfig.measures[barIndex];
        const toneNames = measure.toneNames;
        if (toneNames.length === 0) return;

        const isFourFour = meterSpec.id === '4/4';

        // 1) Explicit Rhythm Bus triggers (completely separated from pianoBus)
        if (this.accompanimentMode !== 'chords-only') {
          const subdivision = metronomeEngine.getSubdivision();
          const plan = getStepPlaybackPlan(meterSpec, eighthInBar, subdivision);

          if (this.accompanimentMode === 'click') {
            if (plan.clickLevel) {
              metronomeEngine.triggerClickAt(time, plan.clickLevel);
            }
          } else if (this.accompanimentMode === 'drums') {
            const pattern = this.activeLoopConfig.groovePattern;
            if (isFourFour && pattern === 'reggaeton') {
              // Authentic Reguetón Dembow: kick on 1,2,3,4; syncopated snare on "a" of 1, "&" of 2, "a" of 3, "&" of 4
              const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
              if (eighthInBar === 0 || eighthInBar === 2 || eighthInBar === 4 || eighthInBar === 6) {
                metronomeEngine.triggerKickAt(time);
              }
              if (eighthInBar === 1 || eighthInBar === 5) {
                metronomeEngine.triggerSnareAt(time + sixteenthSec);
              }
              if (eighthInBar === 3 || eighthInBar === 7) {
                metronomeEngine.triggerSnareAt(time);
              }
              metronomeEngine.triggerClosedHiHatAt(time, eighthInBar % 2 === 0);
            } else if (isFourFour && (pattern === 'edm' || pattern === 'kpop')) {
              if (eighthInBar === 0 || eighthInBar === 2 || eighthInBar === 4 || eighthInBar === 6) {
                metronomeEngine.triggerKickAt(time);
              }
              if (eighthInBar === 2 || eighthInBar === 6) {
                metronomeEngine.triggerSnareAt(time);
              }
              metronomeEngine.triggerClosedHiHatAt(time, eighthInBar % 2 === 1);
            } else if (isFourFour && (pattern === 'industrial-rock' || pattern === 'anime-epic')) {
              if (
                eighthInBar === 0 ||
                eighthInBar === 3 ||
                eighthInBar === 4 ||
                eighthInBar === 6
              ) {
                metronomeEngine.triggerKickAt(time);
              }
              if (eighthInBar === 2 || eighthInBar === 6) {
                metronomeEngine.triggerSnareAt(time);
              }
              metronomeEngine.triggerClosedHiHatAt(time, eighthInBar % 2 === 0);
            } else {
              if (plan.hasKick) {
                metronomeEngine.triggerKickAt(time);
              }
              if (plan.hasSnare) {
                metronomeEngine.triggerSnareAt(time);
              }
              if (plan.hasHiHat) {
                metronomeEngine.triggerClosedHiHatAt(
                  time,
                  plan.isDownbeat || plan.isSubgroupStart
                );
              }
            }
          }
        }

        // 2) Synchronized visual step highlight
        if (meterSpec.denominator === 8 || eighthInBar % 2 === 0) {
          Tone.getDraw().schedule(() => {
            callbacks.onStep(barIndex, beatIndex);
          }, time);
        }

        // 3) Piano chord playback on pianoBus (Beat 1 always sounds; 4/4 grooves keep rhythmic comping)
        const pattern = this.activeLoopConfig.groovePattern;

        if (!isFourFour || pattern === 'simple') {
          if (eighthInBar === 0) {
            const barDurationSec = Math.max(
              0.42,
              ((stepsPerBar * 30) / Math.max(40, this.activeLoopBpm)) * 0.88
            );
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, barDurationSec, time + i * 0.012, i === 0 ? 0.8 : 0.66);
            });
          }
        } else if (pattern === 'funk') {
          if (eighthInBar === 0) {
            this.triggerInstrument(toneNames, '8n.', time, 0.76);
          } else if (eighthInBar === 3) {
            const upper = toneNames.slice(1);
            this.triggerInstrument(upper.length ? upper : toneNames, '16n', time, 0.65);
          } else if (eighthInBar === 6) {
            this.triggerInstrument(toneNames, '8n', time, 0.68);
          }
        } else if (pattern === 'jazz') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.72 : 0.6);
            });
          } else if (eighthInBar === 3) {
            const upper = toneNames.slice(1);
            this.triggerInstrument(upper.length ? upper : toneNames, '4n', time, 0.56);
          } else if (eighthInBar === 6) {
            const upper = toneNames.slice(1);
            this.triggerInstrument(upper.length ? upper : toneNames, '8n', time, 0.52);
          }
        } else if (pattern === 'gospel') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.028, i === 0 ? 0.78 : 0.66);
            });
          } else if (eighthInBar === 4) {
            const upper = toneNames.slice(1);
            this.triggerInstrument(upper.length ? upper : toneNames, '4n.', time, 0.58);
          } else if (eighthInBar === 7) {
            const top = toneNames.slice(-2);
            this.triggerInstrument(top, '16n', time, 0.48);
          }
        } else if (pattern === 'worship') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.022, i === 0 ? 0.75 : 0.58);
            });
          } else if (eighthInBar === 3 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '4n', time, 0.45);
          } else if (eighthInBar === 5 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 2], '4n', time, 0.42);
          }
        } else if (pattern === 'blues') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n.', time + i * 0.036, i === 0 ? 0.8 : 0.64);
            });
          } else if (eighthInBar === 4) {
            const upper = toneNames.slice(1);
            this.triggerInstrument(upper.length ? upper : toneNames, '4n.', time, 0.54);
          } else if (eighthInBar === 7) {
            const top = toneNames.slice(-2);
            this.triggerInstrument(top, '8n', time + 0.03, 0.48);
          }
        } else if (pattern === 'salsa') {
          const bass = toneNames[0];
          const mid = toneNames.slice(1, 3);
          const upper = toneNames.slice(2);
          const chordUpper = toneNames.slice(1);

          if (eighthInBar === 0) {
            this.triggerInstrument(upper.length ? upper : chordUpper, '16n', time, 0.68);
          } else if (eighthInBar === 1) {
            this.triggerInstrument(mid.length ? mid : chordUpper, '16n', time, 0.62);
          } else if (eighthInBar === 2) {
            this.triggerInstrument(upper.length ? upper : chordUpper, '16n', time, 0.66);
          } else if (eighthInBar === 3) {
            this.triggerInstrument(bass, '8n.', time, 0.84);
            this.triggerInstrument(chordUpper.length ? chordUpper : toneNames, '8n', time, 0.72);
          } else if (eighthInBar === 5) {
            this.triggerInstrument(mid.length ? mid : chordUpper, '16n', time, 0.62);
          } else if (eighthInBar === 6) {
            this.triggerInstrument(upper.length ? upper : chordUpper, '16n', time, 0.66);
          } else if (eighthInBar === 7) {
            this.triggerInstrument(bass, '8n.', time, 0.82);
            this.triggerInstrument(chordUpper.length ? chordUpper : toneNames, '8n', time, 0.7);
          }
        } else if (pattern === 'cumbia') {
          const bass = toneNames[0];
          const fifthOrMid = toneNames[1] ?? toneNames[0];
          const chordUpper = toneNames.slice(1);
          const chopNotes = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.triggerInstrument(bass, '8n.', time, 0.84);
          } else if (eighthInBar === 1) {
            this.triggerInstrument(chopNotes, '16n', time, 0.68);
          } else if (eighthInBar === 3) {
            this.triggerInstrument(fifthOrMid, '8n', time, 0.7);
            this.triggerInstrument(chopNotes, '16n', time, 0.64);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(bass, '8n.', time, 0.8);
          } else if (eighthInBar === 5) {
            this.triggerInstrument(chopNotes, '16n', time, 0.7);
          } else if (eighthInBar === 7) {
            this.triggerInstrument(chopNotes, '16n', time, 0.64);
          }
        } else if (pattern === 'corrido') {
          const bass = toneNames[0];
          const chordUpper = toneNames.slice(1);
          const strumNotes = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.triggerInstrument(bass, '4n', time, 0.86);
          } else if (eighthInBar === 2) {
            strumNotes.forEach((n, i) => {
              this.triggerInstrument(n, '8n', time + i * 0.012, 0.64);
            });
          } else if (eighthInBar === 3) {
            this.triggerInstrument(strumNotes, '16n', time, 0.56);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(bass, '8n.', time, 0.78);
          } else if (eighthInBar === 5) {
            strumNotes.forEach((n, i) => {
              this.triggerInstrument(n, '8n', time + i * 0.012, 0.66);
            });
          } else if (eighthInBar === 7) {
            this.triggerInstrument(strumNotes.slice(-2), '16n', time, 0.54);
          }
        } else if (pattern === 'pentecostal') {
          const bass = toneNames[0];
          const mid = toneNames.slice(1, 3);
          const upper = toneNames.slice(2);
          const chordUpper = toneNames.slice(1);
          const driveChord = chordUpper.length ? chordUpper : toneNames;

          if (eighthInBar === 0) {
            this.triggerInstrument(bass, '8n', time, 0.86);
            this.triggerInstrument(upper.length ? upper : driveChord, '16n', time, 0.7);
          } else if (eighthInBar === 1) {
            this.triggerInstrument(mid.length ? mid : driveChord, '16n', time, 0.64);
          } else if (eighthInBar === 2) {
            this.triggerInstrument(upper.length ? upper : driveChord, '16n', time, 0.72);
          } else if (eighthInBar === 3) {
            this.triggerInstrument(toneNames[2] ?? bass, '8n', time, 0.76);
            this.triggerInstrument(driveChord, '16n', time, 0.74);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(bass, '8n', time, 0.84);
          } else if (eighthInBar === 5) {
            this.triggerInstrument(driveChord, '16n', time, 0.74);
          } else if (eighthInBar === 6) {
            this.triggerInstrument(mid.length ? mid : driveChord, '16n', time, 0.66);
          } else if (eighthInBar === 7) {
            this.triggerInstrument(bass, '8n', time, 0.82);
            this.triggerInstrument(upper.length ? upper : driveChord, '8n', time, 0.76);
          }
        } else if (pattern === 'bolero') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const chordUpper = upper.length ? upper : toneNames;

          if (eighthInBar === 0) {
            // Warm rolled Bolero/Filin entrance on beat 1
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.02, i === 0 ? 0.78 : 0.62);
            });
          } else if (eighthInBar === 3) {
            // Classic bolero syncopated anticipation ("and" of beat 2)
            this.triggerInstrument(chordUpper, '8n.', time, 0.5);
          } else if (eighthInBar === 4) {
            // Tender bass pulse on beat 3
            this.triggerInstrument(bass, '4n', time, 0.7);
          } else if (eighthInBar === 6) {
            // Soft upper-voice & bass lift on beat 4 leading into the next chord
            this.triggerInstrument(bass, '4n', time, 0.66);
            this.triggerInstrument(chordUpper, '4n', time + 0.014, 0.54);
          }
        } else if (pattern === 'anime-epic') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.86 : 0.74);
            });
          } else if (eighthInBar === 2 || eighthInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          } else if (eighthInBar === 3) {
            this.triggerInstrument(bass, '8n', time, 0.82);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(toneNames, '4n', time, 0.78);
          } else if (eighthInBar === 7) {
            this.triggerInstrument(bass, '16n', time, 0.76);
          }
        } else if (pattern === 'anime-fantasy') {
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.032, i === 0 ? 0.78 : 0.62);
            });
          } else if (eighthInBar === 3 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[upperSafe.length - 1], '4n', time, 0.54);
          } else if (eighthInBar === 5 && upperSafe.length >= 2) {
            this.triggerInstrument(upperSafe[upperSafe.length - 2], '4n', time, 0.48);
          } else if (eighthInBar === 7 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[0], '8n', time, 0.44);
          }
        } else if (pattern === 'cinema-adventure') {
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0 || eighthInBar === 4) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.84 : 0.7);
            });
          } else if (eighthInBar === 2 || eighthInBar === 3 || eighthInBar === 6 || eighthInBar === 7) {
            this.triggerInstrument(upperSafe, '16n', time, 0.58);
          }
        } else if (pattern === 'industrial-rock') {
          const bass = toneNames[0];
          if (eighthInBar === 0 || eighthInBar === 4) {
            this.triggerInstrument(toneNames, '8n.', time, 0.86);
          } else if (eighthInBar === 2 || eighthInBar === 6) {
            this.triggerInstrument(toneNames, '8n', time, 0.74);
          } else if (eighthInBar === 3) {
            this.triggerInstrument(bass, '16n', time, 0.82);
          }
        } else if (pattern === 'power-ballad') {
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n.', time + i * 0.028, i === 0 ? 0.82 : 0.66);
            });
          } else if (eighthInBar === 4) {
            this.triggerInstrument(upperSafe, '2n', time, 0.58);
          } else if (eighthInBar === 6 && upperSafe.length >= 2) {
            this.triggerInstrument(upperSafe.slice(-2), '4n', time, 0.5);
          }
        } else if (pattern === 'mexican-ballad') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.022, i === 0 ? 0.8 : 0.66);
            });
          } else if (eighthInBar === 3) {
            this.triggerInstrument(upperSafe, '8n.', time, 0.54);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(bass, '4n', time, 0.74);
          } else if (eighthInBar === 6) {
            this.triggerInstrument(upperSafe, '4n', time, 0.6);
          }
        } else if (pattern === 'foxtrot') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0 || eighthInBar === 4) {
            this.triggerInstrument(bass, '8n.', time, 0.84);
          } else if (eighthInBar === 2 || eighthInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.7);
          } else if (eighthInBar === 7 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[upperSafe.length - 1], '16n', time, 0.54);
          }
        } else if (pattern === 'reggaeton') {
          const bass = toneNames[0];
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
          if (eighthInBar === 0) {
            this.triggerInstrument(toneNames, '8n', time, 0.82);
          } else if (eighthInBar === 1 || eighthInBar === 5) {
            this.triggerInstrument(upperSafe, '16n', time + sixteenthSec, 0.64);
          } else if (eighthInBar === 3 || eighthInBar === 7) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(bass, '8n.', time, 0.8);
          }
        } else if (pattern === 'kpop') {
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.82 : 0.68);
            });
          } else if (eighthInBar === 3) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          } else if (eighthInBar === 5) {
            this.triggerInstrument(toneNames, '8n', time, 0.72);
          } else if (eighthInBar === 7) {
            this.triggerInstrument(upperSafe, '16n', time, 0.58);
          }
        } else if (pattern === 'edm') {
          const upper = toneNames.slice(1);
          const upperSafe = upper.length ? upper : toneNames;
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.014, i === 0 ? 0.82 : 0.68);
            });
          } else if (eighthInBar === 2 || eighthInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.58);
          } else if (eighthInBar === 4) {
            this.triggerInstrument(toneNames, '4n.', time, 0.74);
          } else if (eighthInBar === 7 && toneNames.length >= 2) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '8n', time, 0.52);
          }
        } else if (pattern === 'ambient') {
          if (eighthInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.042, i === 0 ? 0.72 : 0.56);
            });
          } else if (eighthInBar === 5 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '2n', time, 0.42);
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
    this.activeLoopBpm = bpm;
    Tone.getTransport().bpm.rampTo(bpm, 0.08);
  }

  public updateLoopStyle(preset: StylePreset): void {
    this.activeLoopConfig = this.presetToLoopConfig(preset);
  }

  public updateProgressionLoop(config: LoopPlaybackConfig): void {
    this.activeLoopConfig = config;
  }

  public setAuthorLoopWithDrums(enabled: boolean): void {
    this.authorLoopWithDrums = enabled;
    if (this.loopSequence && this.activeAuthorConfig && enabled && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }
  }

  public updateAuthorLoopMeasures(measures: LoopMeasureNotes[]): void {
    if (this.activeAuthorConfig) {
      this.activeAuthorConfig = { ...this.activeAuthorConfig, measures };
    }
  }

  public async startAuthorLoop(
    config: AuthorLoopConfig,
    bpm: number,
    withDrums: boolean,
    callbacks: {
      onStep: (barIndex: number, stepInBar: number) => void;
    }
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    this.stopStyleLoop();

    this.authorLoopWithDrums = withDrums;
    if (withDrums && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }

    this.activeAuthorConfig = config;
    this.activeLoopConfig = null;
    this.activeLoopBpm = bpm;

    const stepsPerBar = config.stepsPerBar;
    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    const totalSteps = Math.max(1, config.measures.length) * stepsPerBar;
    const steps = Array.from({ length: totalSteps }, (_, i) => i);

    const sequence = new Tone.Sequence<number>(
      (time, stepIndex) => {
        if (!this.synth || !this.activeAuthorConfig || this.activeAuthorConfig.measures.length === 0) {
          return;
        }

        const currentCfg = this.activeAuthorConfig;
        const barCount = currentCfg.measures.length;
        const barIndex = Math.floor(stepIndex / currentCfg.stepsPerBar) % barCount;
        const stepInBar = stepIndex % currentCfg.stepsPerBar;
        const toneNames = currentCfg.measures[barIndex]?.toneNames ?? [];
        if (toneNames.length === 0) return;

        const groove = currentCfg.drumGroove;

        // 1) Rhythm Bus (Web Audio synthesized drums tailored to style/meter)
        if (this.authorLoopWithDrums) {
          if (groove === 'adventure-68') {
            // Driving 6/8 cinematic adventure gallop
            if (stepInBar === 0 || stepInBar === 2 || stepInBar === 3) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 3) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 3);
          } else if (groove === 'industrial-rock') {
            // Heavy mechanical 4/4 industrial stomp
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
          } else if (groove === 'ballad') {
            // Sweeping dramatic 4/4 rock ballad
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 4);
          } else if (groove === 'mexican-ballad') {
            // Warm romantic Latin ballad / bolero-pop
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
          } else if (groove === 'cricri-march') {
            // Playful 2/4 polka / story-march bounce (La Patita)
            if (stepInBar === 0) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 2);
          } else if (groove === 'cricri-waltz') {
            // Enchanted 3/4 storybook waltz (El Ropero)
            if (stepInBar === 0) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 4) {
              metronomeEngine.triggerSnareAt(time);
            }
            if (stepInBar % 2 === 0) {
              metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0);
            }
          } else if (groove === 'worship') {
            // Spacious atmospheric worship pulse
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 4);
          } else if (groove === 'reggaeton') {
            // Authentic 4/4 Reguetón Dembow: kick on 1,2,3,4; syncopated snare on "a" of 1, "&" of 2, "a" of 3, "&" of 4
            const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
            if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 1 || stepInBar === 5) {
              metronomeEngine.triggerSnareAt(time + sixteenthSec);
            }
            if (stepInBar === 3 || stepInBar === 7) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
          } else if (groove === 'kpop-bts') {
            // Punchy modern K-Pop / dance-pop electronic beat
            const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
            if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 5) {
              metronomeEngine.triggerKickAt(time + sixteenthSec);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 1);
          } else if (groove === 'edm-walker') {
            // Melodic EDM four-on-the-floor pulse with off-beat hi-hat pump
            if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            if (stepInBar % 2 === 1) {
              metronomeEngine.triggerClosedHiHatAt(time, true);
            }
          } else if (groove === 'anime-epic') {
            // Dramatic orchestral-rock anime battle drive (Sawano style)
            if (stepInBar === 0 || stepInBar === 1 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
          } else if (groove === 'ghibli-lyric') {
            // Gentle cinematic Studio Ghibli pulse (Hisaishi style)
            if (stepInBar === 0 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            if (stepInBar % 2 === 0) {
              metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0);
            }
          } else if (groove === 'minecraft-ambient') {
            // Soft spacious meditative pulse (C418 style)
            if (stepInBar === 0) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 4) {
              metronomeEngine.triggerSnareAt(time);
            }
            if (stepInBar === 0 || stepInBar === 4) {
              metronomeEngine.triggerClosedHiHatAt(time, false);
            }
          } else if (groove === 'minecraft-adventure') {
            // Crisp modern indie-synth adventure groove (Lena Raine style)
            if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 4);
          } else if (groove === 'jazz-smooth') {
            // Smooth jazz/neo-soul comping pulse
            if (stepInBar === 0 || stepInBar === 5) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 2 || stepInBar === 6);
          } else {
            // pop-basic 4/4
            if (stepInBar === 0 || stepInBar === 4) {
              metronomeEngine.triggerKickAt(time);
            }
            if (stepInBar === 2 || stepInBar === 6) {
              metronomeEngine.triggerSnareAt(time);
            }
            metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
          }
        }

        // 2) Synchronized visual highlight on downbeat of each chord bar
        if (stepInBar === 0) {
          Tone.getDraw().schedule(() => {
            callbacks.onStep(barIndex, stepInBar);
          }, time);
        }

        // 3) Piano Bus harmony comping adapted to each genre/author
        const bass = toneNames[0];
        const upper = toneNames.slice(1);
        const upperSafe = upper.length > 0 ? upper : toneNames;

        if (groove === 'adventure-68') {
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.84 : 0.72);
            });
          } else if (stepInBar === 2) {
            this.triggerInstrument(upperSafe, '8n', time, 0.56);
          } else if (stepInBar === 3) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.78 : 0.66);
            });
          } else if (stepInBar === 5) {
            this.triggerInstrument(upperSafe, '8n', time, 0.54);
          }
        } else if (groove === 'industrial-rock') {
          if (stepInBar === 0 || stepInBar === 4) {
            this.triggerInstrument(toneNames, '8n.', time, 0.84);
          } else if (stepInBar === 2 || stepInBar === 6) {
            this.triggerInstrument(toneNames, '8n', time, 0.74);
          } else if (stepInBar === 3) {
            this.triggerInstrument(bass, '16n', time, 0.8);
          }
        } else if (groove === 'ballad') {
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n.', time + i * 0.028, i === 0 ? 0.82 : 0.66);
            });
          } else if (stepInBar === 4) {
            this.triggerInstrument(upperSafe, '2n', time, 0.58);
          } else if (stepInBar === 6 && upperSafe.length >= 2) {
            this.triggerInstrument(upperSafe.slice(-2), '4n', time, 0.5);
          }
        } else if (groove === 'mexican-ballad') {
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.022, i === 0 ? 0.8 : 0.66);
            });
          } else if (stepInBar === 3) {
            this.triggerInstrument(upperSafe, '8n.', time, 0.54);
          } else if (stepInBar === 4) {
            this.triggerInstrument(bass, '4n', time, 0.74);
          } else if (stepInBar === 6) {
            this.triggerInstrument(upperSafe, '4n', time, 0.6);
          }
        } else if (groove === 'cricri-march') {
          // Crisp playful 2/4 oom-pah bounce
          if (stepInBar === 0) {
            this.triggerInstrument(bass, '8n.', time, 0.84);
          } else if (stepInBar === 2) {
            this.triggerInstrument(upperSafe, '8n', time, 0.7);
          } else if (stepInBar === 3 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[upperSafe.length - 1], '16n', time, 0.52);
          }
        } else if (groove === 'cricri-waltz') {
          // Enchanted 3/4 waltz: bass on 1, upper chord on 2 and 3
          if (stepInBar === 0) {
            this.triggerInstrument(bass, '4n.', time, 0.82);
            this.triggerInstrument(upperSafe[0] ?? bass, '4n', time + 0.015, 0.56);
          } else if (stepInBar === 2) {
            this.triggerInstrument(upperSafe, '4n', time, 0.62);
          } else if (stepInBar === 4) {
            this.triggerInstrument(upperSafe, '4n', time, 0.58);
          }
        } else if (groove === 'worship') {
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.024, i === 0 ? 0.78 : 0.6);
            });
          } else if (stepInBar === 3 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '4n', time, 0.46);
          } else if (stepInBar === 5 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 2], '4n', time, 0.44);
          }
        } else if (groove === 'reggaeton') {
          // Tight syncopated urban stabs locking into the dembow bounce
          const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
          if (stepInBar === 0) {
            this.triggerInstrument(toneNames, '8n', time, 0.82);
          } else if (stepInBar === 1) {
            this.triggerInstrument(upperSafe, '16n', time + sixteenthSec, 0.64);
          } else if (stepInBar === 3) {
            this.triggerInstrument(upperSafe, '8n', time, 0.68);
          } else if (stepInBar === 4) {
            this.triggerInstrument(bass, '8n.', time, 0.8);
          } else if (stepInBar === 5) {
            this.triggerInstrument(upperSafe, '16n', time + sixteenthSec, 0.64);
          } else if (stepInBar === 7) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          }
        } else if (groove === 'kpop-bts') {
          // Glossy dynamic K-Pop syncopated piano/synth comping
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.82 : 0.68);
            });
          } else if (stepInBar === 3) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          } else if (stepInBar === 5) {
            this.triggerInstrument(toneNames, '8n', time, 0.72);
          } else if (stepInBar === 7) {
            this.triggerInstrument(upperSafe, '16n', time, 0.58);
          }
        } else if (groove === 'edm-walker') {
          // Anthemic melodic EDM atmospheric chord pulse
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n', time + i * 0.014, i === 0 ? 0.82 : 0.68);
            });
          } else if (stepInBar === 2 || stepInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.58);
          } else if (stepInBar === 4) {
            this.triggerInstrument(toneNames, '4n.', time, 0.74);
          } else if (stepInBar === 7 && toneNames.length >= 2) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '8n', time, 0.52);
          }
        } else if (groove === 'anime-epic') {
          // Urgent epic anime battle ostinato + soaring chord accents
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.86 : 0.74);
            });
          } else if (stepInBar === 2 || stepInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.66);
          } else if (stepInBar === 3) {
            this.triggerInstrument(bass, '8n', time, 0.82);
          } else if (stepInBar === 4) {
            this.triggerInstrument(toneNames, '4n', time, 0.78);
          } else if (stepInBar === 7) {
            this.triggerInstrument(bass, '16n', time, 0.76);
          }
        } else if (groove === 'ghibli-lyric') {
          // Flowing, nostalgic Joe Hisaishi lyrical piano roll
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.032, i === 0 ? 0.78 : 0.62);
            });
          } else if (stepInBar === 3 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[upperSafe.length - 1], '4n', time, 0.54);
          } else if (stepInBar === 5 && upperSafe.length >= 2) {
            this.triggerInstrument(upperSafe[upperSafe.length - 2], '4n', time, 0.48);
          } else if (stepInBar === 7 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[0], '8n', time, 0.44);
          }
        } else if (groove === 'minecraft-ambient') {
          // Clean, spacious, resonant C418 ambient piano chords
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '1m', time + i * 0.042, i === 0 ? 0.72 : 0.56);
            });
          } else if (stepInBar === 5 && toneNames.length >= 3) {
            this.triggerInstrument(toneNames[toneNames.length - 1], '2n', time, 0.42);
          }
        } else if (groove === 'minecraft-adventure') {
          // Bright rhythmic Lena Raine indie-adventure synth-piano pulse
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '4n.', time + i * 0.012, i === 0 ? 0.8 : 0.66);
            });
          } else if (stepInBar === 2 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[upperSafe.length - 1], '8n', time, 0.58);
          } else if (stepInBar === 3) {
            this.triggerInstrument(upperSafe, '8n', time, 0.64);
          } else if (stepInBar === 5 && upperSafe.length >= 2) {
            this.triggerInstrument(upperSafe.slice(-2), '8n', time, 0.6);
          } else if (stepInBar === 7 && upperSafe.length >= 1) {
            this.triggerInstrument(upperSafe[0], '8n', time, 0.54);
          }
        } else if (groove === 'jazz-smooth') {
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n.', time + i * 0.016, i === 0 ? 0.76 : 0.62);
            });
          } else if (stepInBar === 3) {
            this.triggerInstrument(upperSafe, '4n', time, 0.56);
          } else if (stepInBar === 6) {
            this.triggerInstrument(upperSafe, '8n', time, 0.52);
          }
        } else {
          // pop-basic
          if (stepInBar === 0) {
            toneNames.forEach((n, i) => {
              this.triggerInstrument(n, '2n.', time + i * 0.014, i === 0 ? 0.8 : 0.66);
            });
          } else if (stepInBar === 4) {
            this.triggerInstrument(upperSafe, '4n.', time, 0.58);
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
    transport.start('+0.03');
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
    this.activeLoopCallbacks = null;
    this.activeAuthorConfig = null;
    if (this.synth) {
      this.synth.releaseAll();
    }
    this.acousticSynth.releaseAll();
  }
}

export const rhodesEngine = new RhodesAudioEngine();
