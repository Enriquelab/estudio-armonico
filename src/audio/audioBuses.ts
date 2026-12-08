/**
 * Pure native Web Audio API core for iOS (WebKit/Safari) and Android Chrome.
 *
 * Strict mobile compatibility architecture (ZERO Tone.js, ZERO WaveShaperNode,
 * ZERO ConvolverNode, ZERO feedback DelayNodes, ZERO forced sampleRate):
 *
 * - Single shared AudioContext / webkitAudioContext using the device's native sampleRate.
 * - Synchronous resume() call inside user touch/click gestures (`await ensureSharedAudioRunning()`).
 * - Master output stage:
 *     pianoBus -> moderate lowpass filter ──┐
 *                                           ├──> DynamicsCompressorNode (threshold -12, ratio 6)
 *     rhythmBus ────────────────────────────┘          -> masterGain (0.5) -> audioCtx.destination
 */

export const AUDIO_FADE_IN_SEC = 0.01; // 10 ms linear fade-in
export const AUDIO_FADE_OUT_SEC = 0.02; // 20 ms linear fade-out
export const AUDIO_LOOKAHEAD_SEC = 0.015; // 15 ms lead time so ramps never start in the past
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.015; // stop oscillator after gain reaches true 0
export const MAX_NOTE_GAIN = 0.09; // strict per-note gain ceiling (5-note chord <= 0.45)
export const MAX_POLYPHONY = 16; // strict simultaneous voice cap (16)

interface SharedBusState {
  ctx: AudioContext | null;
  compressor: DynamicsCompressorNode | null;
  masterGain: GainNode | null;
  pianoBus: GainNode | null;
  pianoFilter: BiquadFilterNode | null;
  rhythmBus: GainNode | null;
  snareNoiseBus: GainNode | null;
  hiHatNoiseBus: GainNode | null;
  pianoMuted: boolean;
  pianoVolume: number;
  rhythmVolume: number;
  iosUnlocked: boolean;
}

const state: SharedBusState = {
  ctx: null,
  compressor: null,
  masterGain: null,
  pianoBus: null,
  pianoFilter: null,
  rhythmBus: null,
  snareNoiseBus: null,
  hiHatNoiseBus: null,
  pianoMuted: false,
  pianoVolume: 1.0,
  rhythmVolume: 0.72,
  iosUnlocked: false,
};

let unlockListenersAttached = false;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return win.AudioContext || win.webkitAudioContext || null;
}

function attachMobileUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;

  const unlockHandler = () => {
    if (!state.ctx) return;
    if (state.ctx.state !== 'running') { // incluye 'interrupted' en iOS
      try {
        void state.ctx.resume();
      } catch {
        // Ignore resume errors outside gesture
      }
    }
    if (!state.iosUnlocked && state.ctx) {
      playSilentUnlockBuffer(state.ctx);
    }
  };

  window.addEventListener('touchstart', unlockHandler, { passive: true });
  window.addEventListener('touchend', unlockHandler, { passive: true });
  window.addEventListener('pointerdown', unlockHandler, { passive: true });
  window.addEventListener('click', unlockHandler, { passive: true });

  // Reanudar el audio al volver a la pestaña o app
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.ctx && state.ctx.state !== 'running') {
      void state.ctx.resume().catch(() => {});
    }
  });
}

function playSilentUnlockBuffer(ctx: AudioContext): void {
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
    state.iosUnlocked = true;
  } catch {
    // Ignore if context is not ready yet
  }
}

/**
 * Returns a safe AudioContext start timestamp slightly ahead of currentTime so
 * iOS WebKit and Android Chrome never execute attack ramps in the past.
 */
export function getSafeStartTime(ctx: BaseAudioContext, requestedTime?: number): number {
  const minSafe = ctx.currentTime + AUDIO_LOOKAHEAD_SEC;
  if (requestedTime === undefined || !Number.isFinite(requestedTime)) {
    return minSafe;
  }
  return Math.max(minSafe, requestedTime);
}

/**
 * Pure WebKit-safe linear parameter ramp without exponential discontinuities.
 */
export function smoothRampParam(
  param: AudioParam,
  ctx: BaseAudioContext,
  targetValue: number,
  rampDurationSec: number,
  startTime?: number,
  knownCurrentValue?: number
): number {
  const t0 = Math.max(ctx.currentTime, startTime ?? ctx.currentTime);
  const safeRamp = Math.max(0.005, rampDurationSec);
  const tEnd = t0 + safeRamp;
  const startVal =
    knownCurrentValue !== undefined && Number.isFinite(knownCurrentValue)
      ? knownCurrentValue
      : Number.isFinite(param.value)
        ? param.value
        : 0;

  try {
    param.cancelScheduledValues(t0);
    param.setValueAtTime(startVal, t0);
    param.linearRampToValueAtTime(targetValue, tEnd);
  } catch {
    // Ignore if AudioContext is closing
  }

  return tEnd;
}

/**
 * Creates (once) and returns the single native AudioContext using the device's
 * hardware sampleRate (no forced sampleRate) and initializes the simple master bus.
 */
export function getSharedAudioContext(): AudioContext {
  attachMobileUnlockListeners();

  if (state.ctx) {
    return state.ctx;
  }

  const AudioCtxCtor = getAudioContextConstructor();
  if (!AudioCtxCtor) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  // Native hardware sampleRate — never force sampleRate for iOS/Android compatibility
  // Búfer más grande: menos cortes y chasquidos a cambio de un poco de latencia
  const ctx = new AudioCtxCtor({ latencyHint: 'playback' });
  const now = ctx.currentTime;

  // 1. Master Compressor -> Master Gain (0.5) -> Destination
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, now);
  compressor.knee.setValueAtTime(12, now);
  compressor.ratio.setValueAtTime(6, now);
  compressor.attack.setValueAtTime(0.005, now);
  compressor.release.setValueAtTime(0.15, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.5, now);

  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  // 2. Piano Bus -> Single Moderate Low-Pass Filter -> Compressor
  const pianoFilter = ctx.createBiquadFilter();
  pianoFilter.type = 'lowpass';
  pianoFilter.frequency.setValueAtTime(2200, now);
  pianoFilter.Q.setValueAtTime(0.7, now);
  pianoFilter.connect(masterGain);

  const pianoBus = ctx.createGain();
  pianoBus.gain.setValueAtTime(state.pianoMuted ? 0 : state.pianoVolume, now);
  pianoBus.connect(pianoFilter);

  // 3. Rhythm Bus -> Compressor (completely separate from piano lowpass)
  const rhythmBus = ctx.createGain();
  rhythmBus.gain.setValueAtTime(state.rhythmVolume, now);
  rhythmBus.connect(masterGain);

  // Single shared snare bandpass filter (zero per-hit filter creation)
  const snareFilter = ctx.createBiquadFilter();
  snareFilter.type = 'bandpass';
  snareFilter.frequency.setValueAtTime(1900, now);
  snareFilter.Q.setValueAtTime(0.8, now);
  const snareNoiseBus = ctx.createGain();
  snareNoiseBus.gain.setValueAtTime(1, now);
  snareNoiseBus.connect(snareFilter);
  snareFilter.connect(rhythmBus);

  // Single shared hi-hat highpass filter (zero per-hit filter creation)
  const hiHatFilter = ctx.createBiquadFilter();
  hiHatFilter.type = 'highpass';
  hiHatFilter.frequency.setValueAtTime(6800, now);
  hiHatFilter.Q.setValueAtTime(0.7, now);
  const hiHatNoiseBus = ctx.createGain();
  hiHatNoiseBus.gain.setValueAtTime(1, now);
  hiHatNoiseBus.connect(hiHatFilter);
  hiHatFilter.connect(rhythmBus);

  state.ctx = ctx;
  state.compressor = compressor;
  state.masterGain = masterGain;
  state.pianoFilter = pianoFilter;
  state.pianoBus = pianoBus;
  state.rhythmBus = rhythmBus;
  state.snareNoiseBus = snareNoiseBus;
  state.hiHatNoiseBus = hiHatNoiseBus;

  return ctx;
}

/**
 * Must be called from a user touch/click gesture before triggering any audio.
 * Calls ctx.resume() synchronously inside the gesture and awaits until running.
 */
export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();

  // Trigger resume synchronously inside the user gesture stack (critical for iOS Safari)
  let resumePromise: Promise<void> | null = null;
  if (ctx.state !== 'running') {
    resumePromise = ctx.resume();
  }

  if (!state.iosUnlocked) {
    playSilentUnlockBuffer(ctx);
  }

  if (resumePromise) {
    try {
      await resumePromise;
    } catch {
      // If called outside a user gesture, browser keeps context suspended until next tap
    }
  }

  return ctx;
}

export function getPianoBus(): GainNode {
  getSharedAudioContext();
  return state.pianoBus!;
}

export function setPianoLowpassCutoff(hz: number): void {
  if (!state.pianoFilter || !state.ctx) return;
  const clamped = Math.max(900, Math.min(4500, hz));
  smoothRampParam(state.pianoFilter.frequency, state.ctx, clamped, 0.02);
}

export function getRhythmBus(): GainNode {
  getSharedAudioContext();
  return state.rhythmBus!;
}

export function getSnareNoiseBus(): GainNode {
  getSharedAudioContext();
  return state.snareNoiseBus!;
}

export function getHiHatNoiseBus(): GainNode {
  getSharedAudioContext();
  return state.hiHatNoiseBus!;
}

export function setPianoBusMuted(muted: boolean): void {
  const prevTarget = state.pianoMuted ? 0 : state.pianoVolume;
  state.pianoMuted = muted;
  if (state.pianoBus && state.ctx) {
    smoothRampParam(
      state.pianoBus.gain,
      state.ctx,
      muted ? 0 : state.pianoVolume,
      muted ? AUDIO_FADE_OUT_SEC : AUDIO_FADE_IN_SEC,
      undefined,
      prevTarget
    );
  }
}

export function setPianoBusVolume(linear: number): void {
  const prevTarget = state.pianoMuted ? 0 : state.pianoVolume;
  state.pianoVolume = Math.max(0, Math.min(1, linear));
  if (state.pianoBus && state.ctx && !state.pianoMuted) {
    smoothRampParam(
      state.pianoBus.gain,
      state.ctx,
      state.pianoVolume,
      AUDIO_FADE_OUT_SEC,
      undefined,
      prevTarget
    );
  }
}

export function getRhythmBusGainValue(): number {
  return state.rhythmVolume;
}

export function setRhythmBusVolume(linear: number): void {
  const prevTarget = state.rhythmVolume;
  state.rhythmVolume = Math.max(0.1, Math.min(1, linear));
  if (state.rhythmBus && state.ctx) {
    smoothRampParam(
      state.rhythmBus.gain,
      state.ctx,
      state.rhythmVolume,
      AUDIO_FADE_OUT_SEC,
      undefined,
      prevTarget
    );
  }
}
