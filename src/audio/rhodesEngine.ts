import { StylePreset } from '../music/styles';
import {
  ensureSharedAudioRunning,
  getSafeStartTime,
  getSharedAudioContext,
  setPianoBusMuted,
  setPianoBusVolume,
  setPianoLowpassCutoff,
} from './audioBuses';
import {
  getStepPlaybackPlan,
  getTimeSignatureSpec,
  metronomeEngine,
  MetronomeTimeSignatureId,
} from './metronomeEngine';
import { MobilePolySynth } from './rhodesVoice';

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

type ActiveLoopMode =
  | {
      kind: 'progression';
      stepsPerBar: number;
      callbacks: { onStep: (barIndex: number, beatIndex: number) => void };
    }
  | {
      kind: 'author';
      callbacks: { onStep: (barIndex: number, stepInBar: number) => void };
    };

function notationToSeconds(duration: string | number, bpm: number): number {
  if (typeof duration === 'number') {
    return Number.isFinite(duration) ? Math.max(0.05, duration) : 0.5;
  }
  const quarterSec = 60 / Math.max(40, bpm);
  switch (duration) {
    case '16n':
      return quarterSec * 0.25;
    case '8n':
      return quarterSec * 0.5;
    case '8n.':
      return quarterSec * 0.75;
    case '4n':
      return quarterSec;
    case '4n.':
      return quarterSec * 1.5;
    case '2n':
      return quarterSec * 2;
    case '2n.':
      return quarterSec * 3;
    case '1m':
      return quarterSec * 4;
    default:
      return quarterSec;
  }
}

/**
 * Central audio engine rewritten completely from scratch on pure native Web Audio API.
 * - Zero Tone.js / standardized-audio-context dependency (eliminates iOS WebKit & Android distortion).
 * - Single shared native AudioContext resumed inside user gestures before triggering audio.
 * - Unified 6-voice clean synthesizer (<= 2 oscillators/note, max 0.12 gain/note, 0.01s/0.02s linear ramps).
 * - Native lookahead loop scheduler for rock-solid timing on mobile and desktop.
 */
class RhodesAudioEngine {
  private synth = new MobilePolySynth();
  private timbre: InstrumentTimbre = 'rhodes';
  private accompanimentMode: ProgressionAccompanimentMode = 'drums';
  private accompanimentListeners: Set<AccompanimentListener> = new Set();

  private isInitialized = false;
  private isMuted = false;
  private volumeLinear = 1.0;

  private arpeggioTimers: number[] = [];

  // Native Web Audio lookahead scheduler state (replaces Tone.Transport / Tone.Sequence)
  private loopTimerId: number | null = null;
  private loopUiTimers: Set<number> = new Set();
  private loopNextStepTime = 0;
  private loopStepIndex = 0;
  private activeLoopMode: ActiveLoopMode | null = null;

  private activeLoopConfig: LoopPlaybackConfig | null = null;
  private activeLoopBpm = 98;
  private activeLoopTimeSig: MetronomeTimeSignatureId = '4/4';
  private isConfigSubscribed = false;
  private activeAuthorConfig: AuthorLoopConfig | null = null;
  private authorLoopWithDrums = true;

  private readonly schedulerLookaheadMs = 25;
  private readonly scheduleAheadSec = 0.2;

  private async ensureInitialized(): Promise<AudioContext> {
    const ctx = await ensureSharedAudioRunning();

    if (!this.isConfigSubscribed) {
      this.isConfigSubscribed = true;
      metronomeEngine.subscribeConfig(({ timeSignature }) => {
        if (
          this.activeLoopMode?.kind === 'progression' &&
          this.activeLoopConfig &&
          timeSignature !== this.activeLoopTimeSig
        ) {
          void this.startProgressionLoop(
            this.activeLoopConfig,
            this.activeLoopBpm,
            this.activeLoopMode.callbacks
          );
        }
      });
    }

    if (!this.isInitialized) {
      this.synth.ensureInitialized(ctx);
      setPianoBusMuted(this.isMuted);
      setPianoBusVolume(this.volumeLinear);
      setPianoLowpassCutoff(this.timbre === 'acoustic' ? 2800 : 2100);
      this.isInitialized = true;
    }

    return ctx;
  }

  public async initializeAudio(): Promise<void> {
    await this.ensureInitialized();
  }

  public setInstrumentTimbre(nextTimbre: InstrumentTimbre): void {
    this.timbre = nextTimbre;
    setPianoLowpassCutoff(nextTimbre === 'acoustic' ? 2800 : 2100);
  }

  public getInstrumentTimbre(): InstrumentTimbre {
    return this.timbre;
  }

  public setAccompanimentMode(nextMode: ProgressionAccompanimentMode): void {
    this.accompanimentMode = nextMode;
    if (this.activeLoopMode && nextMode !== 'chords-only' && metronomeEngine.getIsRunning()) {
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
    duration: string | number,
    time: number,
    velocity = 0.78
  ): void {
    const durationSec = notationToSeconds(duration, this.activeLoopBpm);
    if (Array.isArray(notes)) {
      // Cap chord strike to 5 notes so a single chord never triggers unnecessary voice recycling
      const chordNotes = notes.slice(0, 5);
      chordNotes.forEach((n, idx) => {
        this.synth.triggerNote(n, durationSec, time + idx * 0.004, velocity, this.timbre);
      });
      return;
    }
    this.synth.triggerNote(notes, durationSec, time, velocity, this.timbre);
  }

  public cancelArpeggio(): void {
    for (const id of this.arpeggioTimers) {
      window.clearTimeout(id);
    }
    this.arpeggioTimers = [];
  }

  public async playSingleNote(
    toneName: string,
    duration: string | number = '4n',
    velocity = 0.78
  ): Promise<void> {
    const ctx = await this.ensureInitialized();
    const safeNow = getSafeStartTime(ctx);
    this.triggerInstrument(toneName, duration, safeNow, velocity);
  }

  public async playChordBlock(toneNames: string[], durationSec = 1.65): Promise<void> {
    this.cancelArpeggio();
    const ctx = await this.ensureInitialized();
    if (toneNames.length === 0) return;

    const safeNow = getSafeStartTime(ctx);
    const notes = toneNames.slice(0, 5);
    notes.forEach((note, idx) => {
      const velocity = idx === 0 ? 0.85 : 0.72;
      this.triggerInstrument(note, durationSec, safeNow + idx * 0.008, velocity);
    });
  }

  public async playArpeggio(
    notes: { midi: number; toneName: string }[],
    onHighlight: (midi: number | null) => void,
    onDone?: () => void
  ): Promise<void> {
    this.cancelArpeggio();
    await this.ensureInitialized();
    if (notes.length === 0) {
      onDone?.();
      return;
    }

    const stepMs = 185;
    notes.forEach((note, index) => {
      const timerId = window.setTimeout(() => {
        const ctx = getSharedAudioContext();
        const safeNow = getSafeStartTime(ctx);
        const velocity = index === 0 ? 0.85 : 0.74;
        this.triggerInstrument(note.toneName, 1.15, safeNow, velocity);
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
    const ctx = await this.ensureInitialized();

    this.triggerInstrument(first.toneName, 0.55, getSafeStartTime(ctx), 0.82);
    onHighlight(first.midi);

    const t1 = window.setTimeout(() => {
      this.triggerInstrument(second.toneName, 0.6, getSafeStartTime(getSharedAudioContext()), 0.84);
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
    if (notes.length === 0) {
      onDone?.();
      return;
    }

    const descending = notes.slice(0, -1).reverse();
    const fullRun = [...notes, ...descending];

    fullRun.forEach((note, index) => {
      const timerId = window.setTimeout(() => {
        const safeNow = getSafeStartTime(getSharedAudioContext());
        const isPeakOrEnd = index === notes.length - 1 || index === fullRun.length - 1;
        const velocity = isPeakOrEnd ? 0.86 : 0.76;
        const durSec = isPeakOrEnd ? 0.65 : Math.max(0.18, (stepMs / 1000) * 0.88);
        this.triggerInstrument(note.toneName, durSec, safeNow, velocity);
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
    if (chords.length === 0) {
      onDone?.();
      return;
    }

    const durationSec = Math.max(0.55, (stepMs / 1000) * 0.86);

    chords.forEach((chord, idx) => {
      const timerId = window.setTimeout(() => {
        const safeNow = getSafeStartTime(getSharedAudioContext());
        const notes = chord.toneNames.slice(0, 5);
        notes.forEach((note, nIdx) => {
          const vel = nIdx === 0 ? 0.84 : 0.7;
          this.triggerInstrument(note, durationSec, safeNow + nIdx * 0.01, vel);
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

  private scheduleVisualCallback(ctx: AudioContext, targetTime: number, fn: () => void): void {
    const delayMs = Math.max(0, (targetTime - ctx.currentTime) * 1000);
    const id = window.setTimeout(() => {
      this.loopUiTimers.delete(id);
      if (!this.activeLoopMode) return;
      fn();
    }, delayMs);
    this.loopUiTimers.add(id);
  }

  private startNativeLoopScheduler(ctx: AudioContext): void {
    this.loopStepIndex = 0;
    this.loopNextStepTime = ctx.currentTime + 0.04;

    const tick = () => {
      if (!this.activeLoopMode) return;
      const now = ctx.currentTime;
      // Guard against background tab sleep causing a burst of overdue steps
      if (this.loopNextStepTime < now - 0.15) {
        this.loopNextStepTime = now + 0.03;
      }
      // En segundo plano el navegador frena los timers: programar con más margen
      const ahead = document.hidden ? 1.5 : this.scheduleAheadSec;
      while (this.loopNextStepTime < now + ahead) {
        this.dispatchLoopStep(ctx, this.loopNextStepTime, this.loopStepIndex);
        const eighthSec = 30 / Math.max(40, Math.min(240, this.activeLoopBpm));
        this.loopNextStepTime += eighthSec;
        this.loopStepIndex += 1;
      }
    };

    tick();
    this.loopTimerId = window.setInterval(tick, this.schedulerLookaheadMs);
  }

  private dispatchLoopStep(ctx: AudioContext, time: number, stepIndex: number): void {
    const mode = this.activeLoopMode;
    if (!mode || !this.isInitialized) return;

    if (mode.kind === 'progression') {
      this.executeProgressionStep(ctx, time, stepIndex, mode.stepsPerBar, mode.callbacks);
    } else {
      this.executeAuthorStep(ctx, time, stepIndex, mode.callbacks);
    }
  }

  private executeProgressionStep(
    ctx: AudioContext,
    time: number,
    stepIndex: number,
    stepsPerBar: number,
    callbacks: { onStep: (barIndex: number, beatIndex: number) => void }
  ): void {
    if (!this.activeLoopConfig || this.activeLoopConfig.measures.length === 0) return;

    const meterSpec = getTimeSignatureSpec(this.activeLoopTimeSig);
    const barIndex = Math.floor(stepIndex / stepsPerBar) % this.activeLoopConfig.measures.length;
    const eighthInBar = stepIndex % stepsPerBar;
    const beatIndex = meterSpec.denominator === 4 ? Math.floor(eighthInBar / 2) : eighthInBar;

    const measure = this.activeLoopConfig.measures[barIndex];
    const toneNames = measure.toneNames.slice(0, 5);
    if (toneNames.length === 0) return;

    const isFourFour = meterSpec.id === '4/4';

    // 1) Rhythm Bus triggers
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
          if (eighthInBar === 0 || eighthInBar === 3 || eighthInBar === 4 || eighthInBar === 6) {
            metronomeEngine.triggerKickAt(time);
          }
          if (eighthInBar === 2 || eighthInBar === 6) {
            metronomeEngine.triggerSnareAt(time);
          }
          metronomeEngine.triggerClosedHiHatAt(time, eighthInBar % 2 === 0);
        } else {
          if (plan.hasKick) metronomeEngine.triggerKickAt(time);
          if (plan.hasSnare) metronomeEngine.triggerSnareAt(time);
          if (plan.hasHiHat) {
            metronomeEngine.triggerClosedHiHatAt(time, plan.isDownbeat || plan.isSubgroupStart);
          }
        }
      }
    }

    // 2) Synchronized visual step highlight
    if (meterSpec.denominator === 8 || eighthInBar % 2 === 0) {
      this.scheduleVisualCallback(ctx, time, () => {
        callbacks.onStep(barIndex, beatIndex);
      });
    }

    // 3) Piano comping patterns
    const pattern = this.activeLoopConfig.groovePattern;
    const bass = toneNames[0];
    const upper = toneNames.slice(1);
    const upperSafe = upper.length ? upper : toneNames;

    if (!isFourFour || pattern === 'simple') {
      if (eighthInBar === 0) {
        const barDurationSec = Math.max(
          0.42,
          ((stepsPerBar * 30) / Math.max(40, this.activeLoopBpm)) * 0.85
        );
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, barDurationSec, time + i * 0.01, i === 0 ? 0.82 : 0.7);
        });
      }
    } else if (pattern === 'funk') {
      if (eighthInBar === 0) {
        this.triggerInstrument(toneNames, '8n.', time, 0.78);
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '16n', time, 0.68);
      } else if (eighthInBar === 6) {
        this.triggerInstrument(toneNames, '8n', time, 0.7);
      }
    } else if (pattern === 'jazz') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.76 : 0.64);
        });
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '4n', time, 0.6);
      } else if (eighthInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.56);
      }
    } else if (pattern === 'gospel') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.024, i === 0 ? 0.8 : 0.68);
        });
      } else if (eighthInBar === 4) {
        this.triggerInstrument(upperSafe, '4n.', time, 0.62);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(toneNames.slice(-2), '16n', time, 0.52);
      }
    } else if (pattern === 'worship') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.02, i === 0 ? 0.78 : 0.64);
        });
      } else if (eighthInBar === 3 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '4n', time, 0.52);
      } else if (eighthInBar === 5 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 2], '4n', time, 0.48);
      }
    } else if (pattern === 'blues') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.03, i === 0 ? 0.82 : 0.68);
        });
      } else if (eighthInBar === 4) {
        this.triggerInstrument(upperSafe, '4n.', time, 0.58);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(toneNames.slice(-2), '8n', time + 0.025, 0.52);
      }
    } else if (pattern === 'salsa') {
      const mid = toneNames.slice(1, 3);
      const top = toneNames.slice(2);
      if (eighthInBar === 0 || eighthInBar === 2 || eighthInBar === 6) {
        this.triggerInstrument(top.length ? top : upperSafe, '16n', time, 0.68);
      } else if (eighthInBar === 1 || eighthInBar === 5) {
        this.triggerInstrument(mid.length ? mid : upperSafe, '16n', time, 0.64);
      } else if (eighthInBar === 3 || eighthInBar === 7) {
        this.triggerInstrument(bass, '8n.', time, 0.84);
        this.triggerInstrument(upperSafe, '8n', time, 0.72);
      }
    } else if (pattern === 'cumbia') {
      const fifthOrMid = toneNames[1] ?? bass;
      if (eighthInBar === 0 || eighthInBar === 4) {
        this.triggerInstrument(bass, '8n.', time, 0.84);
      } else if (eighthInBar === 1 || eighthInBar === 5 || eighthInBar === 7) {
        this.triggerInstrument(upperSafe, '16n', time, 0.68);
      } else if (eighthInBar === 3) {
        this.triggerInstrument(fifthOrMid, '8n', time, 0.72);
        this.triggerInstrument(upperSafe, '16n', time, 0.64);
      }
    } else if (pattern === 'corrido') {
      if (eighthInBar === 0) {
        this.triggerInstrument(bass, '4n', time, 0.86);
      } else if (eighthInBar === 2 || eighthInBar === 5) {
        upperSafe.forEach((n, i) => {
          this.triggerInstrument(n, '8n', time + i * 0.012, 0.68);
        });
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '16n', time, 0.58);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(bass, '8n.', time, 0.8);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(upperSafe.slice(-2), '16n', time, 0.56);
      }
    } else if (pattern === 'pentecostal') {
      const mid = toneNames.slice(1, 3);
      const top = toneNames.slice(2);
      if (eighthInBar === 0) {
        this.triggerInstrument(bass, '8n', time, 0.86);
        this.triggerInstrument(top.length ? top : upperSafe, '16n', time, 0.72);
      } else if (eighthInBar === 1 || eighthInBar === 6) {
        this.triggerInstrument(mid.length ? mid : upperSafe, '16n', time, 0.66);
      } else if (eighthInBar === 2) {
        this.triggerInstrument(top.length ? top : upperSafe, '16n', time, 0.72);
      } else if (eighthInBar === 3) {
        this.triggerInstrument(toneNames[2] ?? bass, '8n', time, 0.76);
        this.triggerInstrument(upperSafe, '16n', time, 0.72);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(bass, '8n', time, 0.84);
      } else if (eighthInBar === 5) {
        this.triggerInstrument(upperSafe, '16n', time, 0.72);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(bass, '8n', time, 0.82);
        this.triggerInstrument(top.length ? top : upperSafe, '8n', time, 0.74);
      }
    } else if (pattern === 'bolero') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.018, i === 0 ? 0.8 : 0.66);
        });
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '8n.', time, 0.56);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(bass, '4n', time, 0.74);
      } else if (eighthInBar === 6) {
        this.triggerInstrument(bass, '4n', time, 0.7);
        this.triggerInstrument(upperSafe, '4n', time + 0.014, 0.58);
      }
    } else if (pattern === 'anime-epic') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.86 : 0.74);
        });
      } else if (eighthInBar === 2 || eighthInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (eighthInBar === 3) {
        this.triggerInstrument(bass, '8n', time, 0.82);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(toneNames, '4n', time, 0.78);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(bass, '16n', time, 0.76);
      }
    } else if (pattern === 'anime-fantasy') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.028, i === 0 ? 0.8 : 0.66);
        });
      } else if (eighthInBar === 3 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[upperSafe.length - 1], '4n', time, 0.58);
      } else if (eighthInBar === 5 && upperSafe.length >= 2) {
        this.triggerInstrument(upperSafe[upperSafe.length - 2], '4n', time, 0.52);
      } else if (eighthInBar === 7 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[0], '8n', time, 0.48);
      }
    } else if (pattern === 'cinema-adventure') {
      if (eighthInBar === 0 || eighthInBar === 4) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.84 : 0.72);
        });
      } else if (eighthInBar === 2 || eighthInBar === 3 || eighthInBar === 6 || eighthInBar === 7) {
        this.triggerInstrument(upperSafe, '16n', time, 0.6);
      }
    } else if (pattern === 'industrial-rock') {
      if (eighthInBar === 0 || eighthInBar === 4) {
        this.triggerInstrument(toneNames, '8n.', time, 0.86);
      } else if (eighthInBar === 2 || eighthInBar === 6) {
        this.triggerInstrument(toneNames, '8n', time, 0.74);
      } else if (eighthInBar === 3) {
        this.triggerInstrument(bass, '16n', time, 0.82);
      }
    } else if (pattern === 'power-ballad') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.024, i === 0 ? 0.84 : 0.68);
        });
      } else if (eighthInBar === 4) {
        this.triggerInstrument(upperSafe, '2n', time, 0.62);
      } else if (eighthInBar === 6 && upperSafe.length >= 2) {
        this.triggerInstrument(upperSafe.slice(-2), '4n', time, 0.54);
      }
    } else if (pattern === 'mexican-ballad') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.02, i === 0 ? 0.82 : 0.68);
        });
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '8n.', time, 0.58);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(bass, '4n', time, 0.76);
      } else if (eighthInBar === 6) {
        this.triggerInstrument(upperSafe, '4n', time, 0.64);
      }
    } else if (pattern === 'foxtrot') {
      if (eighthInBar === 0 || eighthInBar === 4) {
        this.triggerInstrument(bass, '8n.', time, 0.84);
      } else if (eighthInBar === 2 || eighthInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.72);
      } else if (eighthInBar === 7 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[upperSafe.length - 1], '16n', time, 0.56);
      }
    } else if (pattern === 'reggaeton') {
      const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
      if (eighthInBar === 0) {
        this.triggerInstrument(toneNames, '8n', time, 0.82);
      } else if (eighthInBar === 1 || eighthInBar === 5) {
        this.triggerInstrument(upperSafe, '16n', time + sixteenthSec, 0.66);
      } else if (eighthInBar === 3 || eighthInBar === 7) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(bass, '8n.', time, 0.8);
      }
    } else if (pattern === 'kpop') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.82 : 0.7);
        });
      } else if (eighthInBar === 3) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (eighthInBar === 5) {
        this.triggerInstrument(toneNames, '8n', time, 0.74);
      } else if (eighthInBar === 7) {
        this.triggerInstrument(upperSafe, '16n', time, 0.6);
      }
    } else if (pattern === 'edm') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.012, i === 0 ? 0.82 : 0.7);
        });
      } else if (eighthInBar === 2 || eighthInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.6);
      } else if (eighthInBar === 4) {
        this.triggerInstrument(toneNames, '4n.', time, 0.76);
      } else if (eighthInBar === 7 && toneNames.length >= 2) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '8n', time, 0.56);
      }
    } else if (pattern === 'ambient') {
      if (eighthInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.036, i === 0 ? 0.74 : 0.6);
        });
      } else if (eighthInBar === 5 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '2n', time, 0.48);
      }
    }
  }

  private executeAuthorStep(
    ctx: AudioContext,
    time: number,
    stepIndex: number,
    callbacks: { onStep: (barIndex: number, stepInBar: number) => void }
  ): void {
    const currentCfg = this.activeAuthorConfig;
    if (!currentCfg || currentCfg.measures.length === 0) return;

    const barCount = currentCfg.measures.length;
    const barIndex = Math.floor(stepIndex / currentCfg.stepsPerBar) % barCount;
    const stepInBar = stepIndex % currentCfg.stepsPerBar;
    const toneNames = (currentCfg.measures[barIndex]?.toneNames ?? []).slice(0, 5);
    if (toneNames.length === 0) return;

    const groove = currentCfg.drumGroove;

    // 1) Rhythm Bus drums
    if (this.authorLoopWithDrums) {
      if (groove === 'adventure-68') {
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 3) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 3) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 3);
      } else if (groove === 'industrial-rock') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
      } else if (groove === 'ballad' || groove === 'worship' || groove === 'minecraft-adventure') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 4);
      } else if (groove === 'mexican-ballad') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
      } else if (groove === 'cricri-march') {
        if (stepInBar === 0) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 2) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0 || stepInBar === 2);
      } else if (groove === 'cricri-waltz') {
        if (stepInBar === 0) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 2 || stepInBar === 4) metronomeEngine.triggerSnareAt(time);
        if (stepInBar % 2 === 0) metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0);
      } else if (groove === 'reggaeton') {
        const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 1 || stepInBar === 5) {
          metronomeEngine.triggerSnareAt(time + sixteenthSec);
        }
        if (stepInBar === 3 || stepInBar === 7) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
      } else if (groove === 'kpop-bts') {
        const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 5) metronomeEngine.triggerKickAt(time + sixteenthSec);
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 1);
      } else if (groove === 'edm-walker') {
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || stepInBar === 6) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        if (stepInBar % 2 === 1) metronomeEngine.triggerClosedHiHatAt(time, true);
      } else if (groove === 'anime-epic') {
        if (
          stepInBar === 0 ||
          stepInBar === 1 ||
          stepInBar === 3 ||
          stepInBar === 4 ||
          stepInBar === 6
        ) {
          metronomeEngine.triggerKickAt(time);
        }
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
      } else if (groove === 'ghibli-lyric') {
        if (stepInBar === 0 || stepInBar === 4) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        if (stepInBar % 2 === 0) metronomeEngine.triggerClosedHiHatAt(time, stepInBar === 0);
      } else if (groove === 'minecraft-ambient') {
        if (stepInBar === 0) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 4) metronomeEngine.triggerSnareAt(time);
        if (stepInBar === 0 || stepInBar === 4) metronomeEngine.triggerClosedHiHatAt(time, false);
      } else if (groove === 'jazz-smooth') {
        if (stepInBar === 0 || stepInBar === 5) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(
          time,
          stepInBar === 0 || stepInBar === 2 || stepInBar === 6
        );
      } else {
        if (stepInBar === 0 || stepInBar === 4) metronomeEngine.triggerKickAt(time);
        if (stepInBar === 2 || stepInBar === 6) metronomeEngine.triggerSnareAt(time);
        metronomeEngine.triggerClosedHiHatAt(time, stepInBar % 2 === 0);
      }
    }

    // 2) Synchronized visual highlight
    if (stepInBar === 0) {
      this.scheduleVisualCallback(ctx, time, () => {
        callbacks.onStep(barIndex, stepInBar);
      });
    }

    // 3) Piano Bus harmony comping
    const bass = toneNames[0];
    const upper = toneNames.slice(1);
    const upperSafe = upper.length > 0 ? upper : toneNames;

    if (groove === 'adventure-68') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.84 : 0.72);
        });
      } else if (stepInBar === 2 || stepInBar === 5) {
        this.triggerInstrument(upperSafe, '8n', time, 0.58);
      } else if (stepInBar === 3) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.78 : 0.66);
        });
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
          this.triggerInstrument(n, '2n.', time + i * 0.024, i === 0 ? 0.82 : 0.68);
        });
      } else if (stepInBar === 4) {
        this.triggerInstrument(upperSafe, '2n', time, 0.6);
      } else if (stepInBar === 6 && upperSafe.length >= 2) {
        this.triggerInstrument(upperSafe.slice(-2), '4n', time, 0.54);
      }
    } else if (groove === 'mexican-ballad') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.02, i === 0 ? 0.82 : 0.68);
        });
      } else if (stepInBar === 3) {
        this.triggerInstrument(upperSafe, '8n.', time, 0.58);
      } else if (stepInBar === 4) {
        this.triggerInstrument(bass, '4n', time, 0.76);
      } else if (stepInBar === 6) {
        this.triggerInstrument(upperSafe, '4n', time, 0.64);
      }
    } else if (groove === 'cricri-march') {
      if (stepInBar === 0) {
        this.triggerInstrument(bass, '8n.', time, 0.84);
      } else if (stepInBar === 2) {
        this.triggerInstrument(upperSafe, '8n', time, 0.72);
      } else if (stepInBar === 3 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[upperSafe.length - 1], '16n', time, 0.56);
      }
    } else if (groove === 'cricri-waltz') {
      if (stepInBar === 0) {
        this.triggerInstrument(bass, '4n.', time, 0.82);
        this.triggerInstrument(upperSafe[0] ?? bass, '4n', time + 0.014, 0.6);
      } else if (stepInBar === 2 || stepInBar === 4) {
        this.triggerInstrument(upperSafe, '4n', time, 0.62);
      }
    } else if (groove === 'worship') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.022, i === 0 ? 0.8 : 0.64);
        });
      } else if (stepInBar === 3 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '4n', time, 0.5);
      } else if (stepInBar === 5 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 2], '4n', time, 0.48);
      }
    } else if (groove === 'reggaeton') {
      const sixteenthSec = 15 / Math.max(40, this.activeLoopBpm);
      if (stepInBar === 0) {
        this.triggerInstrument(toneNames, '8n', time, 0.82);
      } else if (stepInBar === 1 || stepInBar === 5) {
        this.triggerInstrument(upperSafe, '16n', time + sixteenthSec, 0.66);
      } else if (stepInBar === 3 || stepInBar === 7) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (stepInBar === 4) {
        this.triggerInstrument(bass, '8n.', time, 0.8);
      }
    } else if (groove === 'kpop-bts') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.01, i === 0 ? 0.82 : 0.7);
        });
      } else if (stepInBar === 3) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (stepInBar === 5) {
        this.triggerInstrument(toneNames, '8n', time, 0.74);
      } else if (stepInBar === 7) {
        this.triggerInstrument(upperSafe, '16n', time, 0.6);
      }
    } else if (groove === 'edm-walker') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n', time + i * 0.012, i === 0 ? 0.82 : 0.7);
        });
      } else if (stepInBar === 2 || stepInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.6);
      } else if (stepInBar === 4) {
        this.triggerInstrument(toneNames, '4n.', time, 0.76);
      } else if (stepInBar === 7 && toneNames.length >= 2) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '8n', time, 0.56);
      }
    } else if (groove === 'anime-epic') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.008, i === 0 ? 0.86 : 0.74);
        });
      } else if (stepInBar === 2 || stepInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.68);
      } else if (stepInBar === 3) {
        this.triggerInstrument(bass, '8n', time, 0.82);
      } else if (stepInBar === 4) {
        this.triggerInstrument(toneNames, '4n', time, 0.78);
      } else if (stepInBar === 7) {
        this.triggerInstrument(bass, '16n', time, 0.76);
      }
    } else if (groove === 'ghibli-lyric') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.028, i === 0 ? 0.8 : 0.66);
        });
      } else if (stepInBar === 3 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[upperSafe.length - 1], '4n', time, 0.58);
      } else if (stepInBar === 5 && upperSafe.length >= 2) {
        this.triggerInstrument(upperSafe[upperSafe.length - 2], '4n', time, 0.52);
      } else if (stepInBar === 7 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[0], '8n', time, 0.48);
      }
    } else if (groove === 'minecraft-ambient') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.036, i === 0 ? 0.74 : 0.6);
        });
      } else if (stepInBar === 5 && toneNames.length >= 3) {
        this.triggerInstrument(toneNames[toneNames.length - 1], '2n', time, 0.48);
      }
    } else if (groove === 'minecraft-adventure') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '4n.', time + i * 0.012, i === 0 ? 0.8 : 0.68);
        });
      } else if (stepInBar === 2 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[upperSafe.length - 1], '8n', time, 0.6);
      } else if (stepInBar === 3) {
        this.triggerInstrument(upperSafe, '8n', time, 0.66);
      } else if (stepInBar === 5 && upperSafe.length >= 2) {
        this.triggerInstrument(upperSafe.slice(-2), '8n', time, 0.62);
      } else if (stepInBar === 7 && upperSafe.length >= 1) {
        this.triggerInstrument(upperSafe[0], '8n', time, 0.56);
      }
    } else if (groove === 'jazz-smooth') {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.016, i === 0 ? 0.78 : 0.64);
        });
      } else if (stepInBar === 3) {
        this.triggerInstrument(upperSafe, '4n', time, 0.6);
      } else if (stepInBar === 6) {
        this.triggerInstrument(upperSafe, '8n', time, 0.56);
      }
    } else {
      if (stepInBar === 0) {
        toneNames.forEach((n, i) => {
          this.triggerInstrument(n, '2n.', time + i * 0.014, i === 0 ? 0.8 : 0.68);
        });
      } else if (stepInBar === 4) {
        this.triggerInstrument(upperSafe, '4n.', time, 0.62);
      }
    }
  }

  public async startProgressionLoop(
    config: LoopPlaybackConfig,
    bpm: number,
    callbacks: {
      onStep: (barIndex: number, beatIndex: number) => void;
    }
  ): Promise<void> {
    this.cancelArpeggio();
    const ctx = await this.ensureInitialized();
    this.stopStyleLoop();

    if (this.accompanimentMode !== 'chords-only' && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }

    const timeSignature = metronomeEngine.getTimeSignature();
    const meterSpec = getTimeSignatureSpec(timeSignature);

    this.activeLoopConfig = config;
    this.activeAuthorConfig = null;
    this.activeLoopBpm = bpm;
    this.activeLoopTimeSig = timeSignature;
    this.activeLoopMode = {
      kind: 'progression',
      stepsPerBar: meterSpec.totalEighths,
      callbacks,
    };

    this.startNativeLoopScheduler(ctx);
  }

  public updateLoopBpm(bpm: number): void {
    this.activeLoopBpm = Math.max(40, Math.min(240, bpm));
  }

  public updateLoopStyle(preset: StylePreset): void {
    this.activeLoopConfig = this.presetToLoopConfig(preset);
  }

  public updateProgressionLoop(config: LoopPlaybackConfig): void {
    this.activeLoopConfig = config;
  }

  public setAuthorLoopWithDrums(enabled: boolean): void {
    this.authorLoopWithDrums = enabled;
    if (this.activeLoopMode?.kind === 'author' && enabled && metronomeEngine.getIsRunning()) {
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
    const ctx = await this.ensureInitialized();
    this.stopStyleLoop();

    this.authorLoopWithDrums = withDrums;
    if (withDrums && metronomeEngine.getIsRunning()) {
      metronomeEngine.stop();
    }

    this.activeAuthorConfig = config;
    this.activeLoopConfig = null;
    this.activeLoopBpm = bpm;
    this.activeLoopMode = {
      kind: 'author',
      callbacks,
    };

    this.startNativeLoopScheduler(ctx);
  }

  public stopStyleLoop(): void {
    if (this.loopTimerId !== null) {
      window.clearInterval(this.loopTimerId);
      this.loopTimerId = null;
    }
    this.loopUiTimers.forEach((id) => window.clearTimeout(id));
    this.loopUiTimers.clear();
    this.activeLoopMode = null;
    this.activeAuthorConfig = null;
    this.synth.releaseAll();
  }
}

export const rhodesEngine = new RhodesAudioEngine();
