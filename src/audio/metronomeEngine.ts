import {
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  ensureSharedAudioRunning,
  getRhythmBus,
  getSafeStartTime,
  getSharedAudioContext,
} from './audioBuses';

export type MetronomeTimeSignatureId = '2/4' | '3/4' | '4/4' | '5/4' | '6/8' | '7/8' | '9/8';
export type MetronomeSubdivision = 'negras' | 'corcheas';
export type MetronomeSoundMode = 'click' | 'bateria';
export type ClickAccentLevel = 'strong' | 'subgroup' | 'normal' | 'subdivision';

export interface MetronomeTimeSignatureSpec {
  id: MetronomeTimeSignatureId;
  label: string;
  numerator: number;
  denominator: 4 | 8;
  /** Total eighth-note grid slots per measure */
  totalEighths: number;
  /** Grouping label for amalgam / compound meters (e.g. "3+2", "2+2+3") */
  groupingLabel?: string;
  /** 0-indexed eighth-note slots where a subgroup starts (excluding downbeat 0) */
  subgroupStarts: number[];
  /** 0-indexed eighth-note slots for Kick (Bombo) */
  kickSlots: number[];
  /** 0-indexed eighth-note slots for Snare (Tarola) */
  snareSlots: number[];
  /** Concise Spanish pattern summary for Drum mode */
  drumPatternSummary: string;
  /** Concise Spanish hi-hat summary when Subdivision is 'negras' */
  negrasHiHatSummary: string;
}

export interface MetronomePulseEvent {
  /** 0-indexed eighth-note slot in the measure (0 .. totalEighths - 1) */
  slotIndex: number;
  totalEighths: number;
  timeSignature: MetronomeTimeSignatureId;
  subdivision: MetronomeSubdivision;
  soundMode: MetronomeSoundMode;
  isDownbeat: boolean;
  isSubgroupStart: boolean;
  isMainBeat: boolean;
  hasKick: boolean;
  hasSnare: boolean;
  hasHiHat: boolean;
  accentLevel: ClickAccentLevel | null;
}

export interface StepPlaybackPlan {
  slotIndex: number;
  isDownbeat: boolean;
  isSubgroupStart: boolean;
  isMainBeat: boolean;
  clickLevel: ClickAccentLevel | null;
  hasKick: boolean;
  hasSnare: boolean;
  hasHiHat: boolean;
}

export const MIN_METRONOME_BPM = 40;
export const MAX_METRONOME_BPM = 240;

export const METRONOME_TIME_SIGNATURES: MetronomeTimeSignatureSpec[] = [
  {
    id: '2/4',
    label: '2/4',
    numerator: 2,
    denominator: 4,
    totalEighths: 4,
    subgroupStarts: [],
    kickSlots: [0], // negra 1
    snareSlots: [2], // negra 2
    drumPatternSummary: 'Bombo en negra 1 · Tarola en negra 2',
    negrasHiHatSummary: 'negras 1 y 2',
  },
  {
    id: '3/4',
    label: '3/4',
    numerator: 3,
    denominator: 4,
    totalEighths: 6,
    subgroupStarts: [],
    kickSlots: [0], // negra 1
    snareSlots: [2, 4], // negras 2 y 3
    drumPatternSummary: 'Bombo en negra 1 · Tarola en negras 2 y 3',
    negrasHiHatSummary: 'negras 1, 2 y 3',
  },
  {
    id: '4/4',
    label: '4/4',
    numerator: 4,
    denominator: 4,
    totalEighths: 8,
    subgroupStarts: [],
    kickSlots: [0, 4], // negras 1 y 3
    snareSlots: [2, 6], // negras 2 y 4
    drumPatternSummary: 'Bombo en negras 1 y 3 · Tarola en negras 2 y 4',
    negrasHiHatSummary: 'negras 1, 2, 3 y 4',
  },
  {
    id: '5/4',
    label: '5/4',
    numerator: 5,
    denominator: 4,
    totalEighths: 10,
    groupingLabel: '3+2',
    subgroupStarts: [6], // negra 4 (inicio del grupo +2)
    kickSlots: [0, 6], // negras 1 y 4
    snareSlots: [4, 8], // negras 3 y 5
    drumPatternSummary: 'Bombo en negras 1 y 4 · Tarola en negras 3 y 5',
    negrasHiHatSummary: 'negras 1, 2, 3, 4 y 5',
  },
  {
    id: '6/8',
    label: '6/8',
    numerator: 6,
    denominator: 8,
    totalEighths: 6,
    groupingLabel: '3+3',
    subgroupStarts: [3], // corchea 4
    kickSlots: [0], // corchea 1
    snareSlots: [3], // corchea 4
    drumPatternSummary: 'Bombo en corchea 1 · Tarola en corchea 4',
    negrasHiHatSummary: 'inicios de subgrupo (1 y 4)',
  },
  {
    id: '7/8',
    label: '7/8',
    numerator: 7,
    denominator: 8,
    totalEighths: 7,
    groupingLabel: '2+2+3',
    subgroupStarts: [2, 4], // corcheas 3 y 5
    kickSlots: [0, 4], // corcheas 1 y 5
    snareSlots: [2], // corchea 3
    drumPatternSummary: 'Bombo en corcheas 1 y 5 · Tarola en corchea 3',
    negrasHiHatSummary: 'inicios de subgrupo (1, 3 y 5)',
  },
  {
    id: '9/8',
    label: '9/8',
    numerator: 9,
    denominator: 8,
    totalEighths: 9,
    groupingLabel: '3+3+3',
    subgroupStarts: [3, 6], // corcheas 4 y 7
    kickSlots: [0, 6], // corcheas 1 y 7
    snareSlots: [3], // corchea 4
    drumPatternSummary: 'Bombo en corcheas 1 y 7 · Tarola en corchea 4',
    negrasHiHatSummary: 'inicios de subgrupo (1, 4 y 7)',
  },
];

export function getTimeSignatureSpec(id: MetronomeTimeSignatureId): MetronomeTimeSignatureSpec {
  return (
    METRONOME_TIME_SIGNATURES.find((spec) => spec.id === id) ?? METRONOME_TIME_SIGNATURES[2]
  );
}

/**
 * Pure deterministic calculation of what sounds at a given eighth-note slot.
 * Shared by both the Web Audio scheduler and UI/automated verification.
 */
export function getStepPlaybackPlan(
  spec: MetronomeTimeSignatureSpec,
  slotIndex: number,
  subdivision: MetronomeSubdivision
): StepPlaybackPlan {
  const isDownbeat = slotIndex === 0;
  const isSubgroupStart = spec.subgroupStarts.includes(slotIndex);

  if (spec.denominator === 4) {
    const isQuarterBeat = slotIndex % 2 === 0;
    const isMainBeat = isQuarterBeat;

    let clickLevel: ClickAccentLevel | null = null;
    if (isDownbeat) {
      clickLevel = 'strong';
    } else if (isSubgroupStart) {
      clickLevel = 'subgroup';
    } else if (isQuarterBeat) {
      clickLevel = 'normal';
    } else if (subdivision === 'corcheas') {
      clickLevel = 'subdivision';
    }

    const hasKick = spec.kickSlots.includes(slotIndex);
    const hasSnare = spec.snareSlots.includes(slotIndex);
    const hasHiHat = subdivision === 'corcheas' ? true : isQuarterBeat;

    return {
      slotIndex,
      isDownbeat,
      isSubgroupStart,
      isMainBeat,
      clickLevel,
      hasKick,
      hasSnare,
      hasHiHat,
    };
  }

  // Compound / amalgam /8 meters (6/8, 7/8, 9/8)
  const isGroupAnchor = isDownbeat || isSubgroupStart;
  const isMainBeat = isGroupAnchor;

  let clickLevel: ClickAccentLevel | null = null;
  if (isDownbeat) {
    clickLevel = 'strong';
  } else if (isSubgroupStart) {
    clickLevel = 'subgroup';
  } else if (subdivision === 'corcheas') {
    clickLevel = 'normal';
  }

  const hasKick = spec.kickSlots.includes(slotIndex);
  const hasSnare = spec.snareSlots.includes(slotIndex);
  const hasHiHat = subdivision === 'corcheas' ? true : isGroupAnchor;

  return {
    slotIndex,
    isDownbeat,
    isSubgroupStart,
    isMainBeat,
    clickLevel,
    hasKick,
    hasSnare,
    hasHiHat,
  };
}

type PulseListener = (event: MetronomePulseEvent | null) => void;
type RunningListener = (isRunning: boolean) => void;
type ConfigListener = (config: {
  timeSignature: MetronomeTimeSignatureId;
  subdivision: MetronomeSubdivision;
}) => void;

class PrecisionMetronomeEngine {
  private audioCtx: AudioContext | null = null;
  private rhythmBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isRunning = false;
  private bpm = 98;
  private timeSignature: MetronomeTimeSignatureId = '4/4';
  private subdivision: MetronomeSubdivision = 'negras';
  private soundMode: MetronomeSoundMode = 'click';

  private currentSlot = 0;
  private nextNoteTime = 0;
  private schedulerTimerId: number | null = null;
  private uiTimers: Set<number> = new Set();
  private listeners: Set<PulseListener> = new Set();
  private runningListeners: Set<RunningListener> = new Set();
  private configListeners: Set<ConfigListener> = new Set();

  // Lookahead scheduler tuning for rock-solid Web Audio precision
  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.11;

  private ensureAudioResources(): { ctx: AudioContext; rhythmBus: GainNode } | null {
    if (typeof window === 'undefined') return null;

    const ctx = getSharedAudioContext();
    const rhythmBus = getRhythmBus();

    if (this.audioCtx !== ctx || !this.noiseBuffer) {
      this.audioCtx = ctx;
      this.rhythmBus = rhythmBus;

      // Pre-build 1 second of white noise for snare & hi-hat synthesis
      const sampleRate = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < sampleRate; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    } else {
      this.rhythmBus = rhythmBus;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    return { ctx, rhythmBus };
  }

  public subscribe(listener: PulseListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeRunning(listener: RunningListener): () => void {
    this.runningListeners.add(listener);
    return () => {
      this.runningListeners.delete(listener);
    };
  }

  public subscribeConfig(listener: ConfigListener): () => void {
    this.configListeners.add(listener);
    return () => {
      this.configListeners.delete(listener);
    };
  }

  private emitPulse(event: MetronomePulseEvent | null): void {
    this.listeners.forEach((listener) => listener(event));
  }

  private emitRunning(running: boolean): void {
    this.runningListeners.forEach((listener) => listener(running));
  }

  private emitConfig(): void {
    const cfg = { timeSignature: this.timeSignature, subdivision: this.subdivision };
    this.configListeners.forEach((listener) => listener(cfg));
  }

  public setBpm(nextBpm: number): void {
    this.bpm = Math.max(MIN_METRONOME_BPM, Math.min(MAX_METRONOME_BPM, Math.round(nextBpm)));
  }

  public getTimeSignature(): MetronomeTimeSignatureId {
    return this.timeSignature;
  }

  public getSubdivision(): MetronomeSubdivision {
    return this.subdivision;
  }

  public setTimeSignature(nextSig: MetronomeTimeSignatureId): void {
    if (this.timeSignature === nextSig) return;
    this.timeSignature = nextSig;
    const spec = getTimeSignatureSpec(nextSig);
    if (this.currentSlot >= spec.totalEighths) {
      this.currentSlot = 0;
    }
    this.emitConfig();
  }

  public setSubdivision(nextSub: MetronomeSubdivision): void {
    if (this.subdivision === nextSub) return;
    this.subdivision = nextSub;
    this.emitConfig();
  }

  public setSoundMode(nextMode: MetronomeSoundMode): void {
    this.soundMode = nextMode;
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public start(): void {
    const res = this.ensureAudioResources();
    if (!res) return;
    void ensureSharedAudioRunning();

    if (this.isRunning) return;
    this.isRunning = true;
    this.currentSlot = 0;
    this.nextNoteTime = res.ctx.currentTime + 0.04;
    this.emitRunning(true);

    this.scheduler();
    this.schedulerTimerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  public stop(): void {
    const wasRunning = this.isRunning;
    this.isRunning = false;
    if (this.schedulerTimerId !== null) {
      window.clearInterval(this.schedulerTimerId);
      this.schedulerTimerId = null;
    }
    this.uiTimers.forEach((id) => window.clearTimeout(id));
    this.uiTimers.clear();
    this.currentSlot = 0;
    this.emitPulse(null);
    if (wasRunning) {
      this.emitRunning(false);
    }
  }

  private scheduler(): void {
    if (!this.isRunning || !this.audioCtx) return;

    while (this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadSec) {
      this.scheduleSlot(this.currentSlot, this.nextNoteTime);
      this.advanceSlot();
    }
  }

  private advanceSlot(): void {
    const spec = getTimeSignatureSpec(this.timeSignature);
    // Eighth note duration = half of a quarter note = 30 / BPM seconds
    const eighthDurationSec = 30 / this.bpm;
    this.nextNoteTime += eighthDurationSec;
    this.currentSlot = (this.currentSlot + 1) % spec.totalEighths;
  }

  private scheduleSlot(slotIndex: number, time: number): void {
    const res = this.ensureAudioResources();
    if (!res) return;
    const { ctx } = res;

    const spec = getTimeSignatureSpec(this.timeSignature);
    const plan = getStepPlaybackPlan(spec, slotIndex, this.subdivision);
    const activeMode = this.soundMode;

    if (activeMode === 'click') {
      if (plan.clickLevel) {
        this.triggerClickAt(time, plan.clickLevel);
      }
    } else {
      if (plan.hasKick) {
        this.triggerKickAt(time);
      }
      if (plan.hasSnare) {
        this.triggerSnareAt(time);
      }
      if (plan.hasHiHat) {
        this.triggerClosedHiHatAt(time, plan.isDownbeat || plan.isSubgroupStart);
      }
    }

    // Schedule tightly synced visual feedback
    const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
    const shouldEmitVisual =
      activeMode === 'click'
        ? plan.clickLevel !== null
        : plan.hasKick || plan.hasSnare || plan.hasHiHat || plan.isMainBeat;

    if (shouldEmitVisual) {
      const event: MetronomePulseEvent = {
        slotIndex,
        totalEighths: spec.totalEighths,
        timeSignature: spec.id,
        subdivision: this.subdivision,
        soundMode: activeMode,
        isDownbeat: plan.isDownbeat,
        isSubgroupStart: plan.isSubgroupStart,
        isMainBeat: plan.isMainBeat,
        hasKick: activeMode === 'bateria' && plan.hasKick,
        hasSnare: activeMode === 'bateria' && plan.hasSnare,
        hasHiHat: activeMode === 'bateria' && plan.hasHiHat,
        accentLevel: activeMode === 'click' ? plan.clickLevel : null,
      };

      const timerId = window.setTimeout(() => {
        this.uiTimers.delete(timerId);
        if (!this.isRunning) return;
        this.emitPulse(event);
      }, delayMs);

      this.uiTimers.add(timerId);
    }
  }

  /**
   * Public sample-accurate Click trigger routed exclusively to rhythmBus
   */
  public triggerClickAt(time: number, level: ClickAccentLevel): void {
    const res = this.ensureAudioResources();
    if (!res) return;
    const { ctx, rhythmBus } = res;
    const safeTime = getSafeStartTime(ctx, time);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    let startFreq = 860;
    let endFreq = 620;
    let peakGain = 0.34;
    let decaySec = 0.036;

    if (level === 'strong') {
      startFreq = 1560;
      endFreq = 1180;
      peakGain = 0.56;
      decaySec = 0.048;
    } else if (level === 'subgroup') {
      startFreq = 1180;
      endFreq = 880;
      peakGain = 0.42;
      decaySec = 0.042;
    } else if (level === 'subdivision') {
      startFreq = 680;
      endFreq = 510;
      peakGain = 0.2;
      decaySec = 0.026;
    }

    const attackEnd = safeTime + 0.006;
    const tailEnd = attackEnd + decaySec;
    const zeroEnd = tailEnd + AUDIO_FADE_OUT_SEC;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, safeTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, tailEnd);

    gain.gain.setValueAtTime(0, safeTime);
    gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    gain.gain.linearRampToValueAtTime(0, zeroEnd);

    osc.connect(gain);
    gain.connect(rhythmBus);

    osc.start(safeTime);
    osc.stop(zeroEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  /**
   * Public sample-accurate Kick trigger (~150 Hz -> ~45 Hz sine) routed exclusively to rhythmBus
   */
  public triggerKickAt(time: number): void {
    const res = this.ensureAudioResources();
    if (!res) return;
    const { ctx, rhythmBus } = res;
    const safeTime = getSafeStartTime(ctx, time);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const attackEnd = safeTime + 0.008;
    const tailEnd = safeTime + 0.24;
    const zeroEnd = tailEnd + AUDIO_FADE_OUT_SEC;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(152, safeTime);
    osc.frequency.exponentialRampToValueAtTime(45, safeTime + 0.095);

    gain.gain.setValueAtTime(0, safeTime);
    gain.gain.linearRampToValueAtTime(0.72, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    gain.gain.linearRampToValueAtTime(0, zeroEnd);

    osc.connect(gain);
    gain.connect(rhythmBus);

    osc.start(safeTime);
    osc.stop(zeroEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  /**
   * Public sample-accurate Snare trigger (filtered white noise + ~180 Hz body) routed exclusively to rhythmBus
   */
  public triggerSnareAt(time: number): void {
    const res = this.ensureAudioResources();
    if (!res || !this.noiseBuffer) return;
    const { ctx, rhythmBus } = res;
    const safeTime = getSafeStartTime(ctx, time);

    // 1) Filtered white noise snap
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1950, safeTime);
    noiseFilter.Q.setValueAtTime(0.85, safeTime);

    const noiseHighpass = ctx.createBiquadFilter();
    noiseHighpass.type = 'highpass';
    noiseHighpass.frequency.setValueAtTime(950, safeTime);

    const noiseTailEnd = safeTime + 0.14;
    const noiseZeroEnd = noiseTailEnd + AUDIO_FADE_OUT_SEC;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0, safeTime);
    noiseGain.gain.linearRampToValueAtTime(0.4, safeTime + 0.006);
    noiseGain.gain.exponentialRampToValueAtTime(0.0008, noiseTailEnd);
    noiseGain.gain.linearRampToValueAtTime(0, noiseZeroEnd);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseHighpass);
    noiseHighpass.connect(noiseGain);
    noiseGain.connect(rhythmBus);

    noiseSource.start(safeTime);
    noiseSource.stop(noiseZeroEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC);
    noiseSource.onended = () => {
      try {
        noiseSource.disconnect();
        noiseFilter.disconnect();
        noiseHighpass.disconnect();
        noiseGain.disconnect();
      } catch {
        // Ignore
      }
    };

    // 2) Short tonal shell hit (~180 Hz)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();

    const bodyTailEnd = safeTime + 0.09;
    const bodyZeroEnd = bodyTailEnd + AUDIO_FADE_OUT_SEC;

    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(185, safeTime);
    bodyOsc.frequency.exponentialRampToValueAtTime(140, safeTime + 0.065);

    bodyGain.gain.setValueAtTime(0, safeTime);
    bodyGain.gain.linearRampToValueAtTime(0.32, safeTime + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, bodyTailEnd);
    bodyGain.gain.linearRampToValueAtTime(0, bodyZeroEnd);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(rhythmBus);

    bodyOsc.start(safeTime);
    bodyOsc.stop(bodyZeroEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC);
    bodyOsc.onended = () => {
      try {
        bodyOsc.disconnect();
        bodyGain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  /**
   * Public sample-accurate Closed Hi-Hat trigger (~7000 Hz highpass noise) routed exclusively to rhythmBus
   */
  public triggerClosedHiHatAt(time: number, accented: boolean): void {
    const res = this.ensureAudioResources();
    if (!res || !this.noiseBuffer) return;
    const { ctx, rhythmBus } = res;
    const safeTime = getSafeStartTime(ctx, time);

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(7000, safeTime);
    highpass.Q.setValueAtTime(0.7, safeTime);

    const gain = ctx.createGain();
    const peak = accented ? 0.26 : 0.17;
    const decaySec = accented ? 0.044 : 0.032;
    const attackEnd = safeTime + 0.005;
    const tailEnd = attackEnd + decaySec;
    const zeroEnd = tailEnd + AUDIO_FADE_OUT_SEC;

    gain.gain.setValueAtTime(0, safeTime);
    gain.gain.linearRampToValueAtTime(peak, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    gain.gain.linearRampToValueAtTime(0, zeroEnd);

    noiseSource.connect(highpass);
    highpass.connect(gain);
    gain.connect(rhythmBus);

    noiseSource.start(safeTime);
    noiseSource.stop(zeroEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC);
    noiseSource.onended = () => {
      try {
        noiseSource.disconnect();
        highpass.disconnect();
        gain.disconnect();
      } catch {
        // Ignore
      }
    };
  }
}

export const metronomeEngine = new PrecisionMetronomeEngine();
