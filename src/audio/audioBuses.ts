/**
 * Single shared native Web Audio API core modeled after the proven mobile-stable
 * audio architecture of "Teclado Musical — Sala de Máquinas".
 *
 * Mobile reliability guarantees (iOS Safari/WebKit + Android Chrome):
 * - Single shared AudioContext (`{ latencyHint: 'interactive' }` with argument-free fallback,
 *   never forcing sampleRate).
 * - Immediate first-gesture unlock listeners attached once at module load, calling `resume()`
 *   when suspended/interrupted and playing a 1-sample silent AudioBuffer ONCE.
 * - Strict finite & range sanitization helpers so NaN / Infinity / out-of-range values
 *   never reach any AudioParam.
 * - Master output bus created ONCE:
 *     pianoBus -> shared pianoFilter ──┐
 *                                      ├──> DynamicsCompressorNode (-14 dB, knee 18, ratio 8, 3ms/180ms)
 *     rhythmBus ───────────────────────┘        -> masterGain -> audioCtx.destination
 * - Shared percussion noise AudioBuffer & filter buses created ONCE and reused on every hit.
 */

export const AUDIO_FADE_IN_SEC = 0.01; // 10 ms clean attack ramp
export const AUDIO_FADE_OUT_SEC = 0.025; // 25 ms clean exponential release ramp
export const AUDIO_LOOKAHEAD_SEC = 0.012; // 12 ms safe scheduling lead time
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.025; // exact +0.025s oscillator stop margin
export const AUDIO_SILENCE_FLOOR = 0.0001; // strictly > 0 floor for exponentialRampToValueAtTime
export const MAX_NOTE_GAIN = 0.22; // safe per-voice gain ceiling (0.18-0.25 range before master bus)
export const MAX_POLYPHONY = 10; // max simultaneous voices

export function sanitizeFinite(value: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeFrequency(freq: number, sampleRate: number): number | null {
  if (!Number.isFinite(freq) || freq <= 0) return null;
  const nyquistSafe = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate * 0.45 : 18000;
  return Math.min(freq, Math.max(200, nyquistSafe));
}

export function sanitizeGain(gain: number, min = AUDIO_SILENCE_FLOOR, max = 1): number {
  return sanitizeFinite(gain, min, min, max);
}

interface SharedBusState {
  ctx: AudioContext | null;
  compressor: DynamicsCompressorNode | null;
  masterGain: GainNode | null;
  pianoBus: GainNode | null;
  pianoFilter: BiquadFilterNode | null;
  pianoFilterCutoff: number;
  rhythmBus: GainNode | null;
  snareNoiseBus: GainNode | null;
  hiHatNoiseBus: GainNode | null;
  sharedNoiseBuffer: AudioBuffer | null;
  pianoMuted: boolean;
  pianoVolume: number;
  rhythmVolume: number;
  silentUnlockDone: boolean;
}

const state: SharedBusState = {
  ctx: null,
  compressor: null,
  masterGain: null,
  pianoBus: null,
  pianoFilter: null,
  pianoFilterCutoff: 2400,
  rhythmBus: null,
  snareNoiseBus: null,
  hiHatNoiseBus: null,
  sharedNoiseBuffer: null,
  pianoMuted: false,
  pianoVolume: 1.0,
  rhythmVolume: 0.72,
  silentUnlockDone: false,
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

function createInteractiveAudioContext(AudioCtxCtor: typeof AudioContext): AudioContext {
  try {
    return new AudioCtxCtor({ latencyHint: 'interactive' });
  } catch {
    return new AudioCtxCtor();
  }
}

/**
 * Plays a 1-sample silent AudioBuffer ONCE on the first user touch/click gesture
 * to reliably unlock iOS WebKit and Android Chrome audio output.
 */
function runOneTimeSilentUnlock(ctx: AudioContext): void {
  if (state.silentUnlockDone) return;
  try {
    const sr = Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100;
    const buffer = ctx.createBuffer(1, 1, sr);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      try {
        source.disconnect();
      } catch {
        // Already disconnected
      }
    };
    source.start(0);
    state.silentUnlockDone = true;
  } catch {
    // Will retry on next user gesture if context wasn't ready
  }
}

function attachMobileUnlockListeners(): void {
  if (unlockListenersAttached || typeof window === 'undefined') return;
  unlockListenersAttached = true;

  const removeListeners = () => {
    window.removeEventListener('touchstart', unlockHandler);
    window.removeEventListener('touchend', unlockHandler);
    window.removeEventListener('pointerdown', unlockHandler);
    window.removeEventListener('click', unlockHandler);
    window.removeEventListener('keydown', unlockHandler);
  };

  const unlockHandler = () => {
    let ctx: AudioContext;
    try {
      ctx = getSharedAudioContext();
    } catch {
      return;
    }

    if (ctx.state !== 'running') {
      try {
        void ctx.resume();
      } catch {
        // Ignore
      }
    }

    runOneTimeSilentUnlock(ctx);

    if (state.silentUnlockDone && ctx.state === 'running') {
      removeListeners();
    }
  };

  window.addEventListener('touchstart', unlockHandler, { passive: true });
  window.addEventListener('touchend', unlockHandler, { passive: true });
  window.addEventListener('pointerdown', unlockHandler, { passive: true });
  window.addEventListener('click', unlockHandler, { passive: true });
  window.addEventListener('keydown', unlockHandler, { passive: true });
}

// Attach first-gesture unlock listeners immediately so touchstart unlocks audio BEFORE click fires
if (typeof window !== 'undefined') {
  attachMobileUnlockListeners();
}

/**
 * Returns a safe, finite AudioContext timestamp slightly ahead of currentTime so
 * mobile browsers never schedule envelope ramps in the past.
 */
export function getSafeStartTime(ctx: BaseAudioContext, requestedTime?: number): number {
  const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  const minSafe = now + AUDIO_LOOKAHEAD_SEC;
  if (requestedTime === undefined || !Number.isFinite(requestedTime)) {
    return minSafe;
  }
  return Math.max(minSafe, requestedTime);
}

export function smoothRampParam(
  param: AudioParam,
  ctx: BaseAudioContext,
  targetValue: number,
  rampDurationSec: number,
  startTime?: number,
  knownCurrentValue?: number
): number {
  const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  const t0 = startTime !== undefined && Number.isFinite(startTime) ? Math.max(now, startTime) : now;
  const safeRamp = sanitizeFinite(rampDurationSec, 0.015, 0.005, 1);
  const safeTarget = Number.isFinite(targetValue) ? targetValue : 0;
  const tEnd = t0 + safeRamp;
  const startVal =
    knownCurrentValue !== undefined && Number.isFinite(knownCurrentValue)
      ? knownCurrentValue
      : Number.isFinite(param.value)
        ? param.value
        : safeTarget;

  try {
    param.cancelScheduledValues(t0);
    param.setValueAtTime(startVal, t0);
    param.linearRampToValueAtTime(safeTarget, tEnd);
  } catch {
    // Ignore if AudioContext is closing
  }

  return tEnd;
}

/**
 * Creates (strictly ONCE) and returns the single shared AudioContext + master bus graph.
 */
export function getSharedAudioContext(): AudioContext {
  attachMobileUnlockListeners();

  if (state.ctx && state.ctx.state !== 'closed') {
    return state.ctx;
  }

  const AudioCtxCtor = getAudioContextConstructor();
  if (!AudioCtxCtor) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  const ctx = createInteractiveAudioContext(AudioCtxCtor);
  const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
  const sampleRate = Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100;
  const maxFilterHz = Math.max(1200, sampleRate * 0.42);

  // 1. Shared Master Bus: DynamicsCompressorNode -> Master Gain -> audioCtx.destination
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.003, now);
  compressor.release.setValueAtTime(0.18, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.7, now);

  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  // 2. Shared Piano Bus -> Moderate Lowpass Filter -> Master Compressor
  const pianoFilter = ctx.createBiquadFilter();
  pianoFilter.type = 'lowpass';
  const safePianoCutoff = Math.min(state.pianoFilterCutoff, maxFilterHz);
  pianoFilter.frequency.setValueAtTime(safePianoCutoff, now);
  pianoFilter.Q.setValueAtTime(0.7, now);
  pianoFilter.connect(compressor);

  const pianoBus = ctx.createGain();
  pianoBus.gain.setValueAtTime(state.pianoMuted ? 0 : state.pianoVolume, now);
  pianoBus.connect(pianoFilter);

  // 3. Shared Rhythm Bus -> Master Compressor (isolated from piano filter)
  const rhythmBus = ctx.createGain();
  rhythmBus.gain.setValueAtTime(state.rhythmVolume, now);
  rhythmBus.connect(compressor);

  // Shared Snare bandpass filter bus (created ONCE)
  const snareFilter = ctx.createBiquadFilter();
  snareFilter.type = 'bandpass';
  snareFilter.frequency.setValueAtTime(Math.min(1900, maxFilterHz), now);
  snareFilter.Q.setValueAtTime(0.85, now);
  const snareNoiseBus = ctx.createGain();
  snareNoiseBus.gain.setValueAtTime(1, now);
  snareNoiseBus.connect(snareFilter);
  snareFilter.connect(rhythmBus);

  // Shared Hi-Hat highpass filter bus (created ONCE)
  const hiHatFilter = ctx.createBiquadFilter();
  hiHatFilter.type = 'highpass';
  hiHatFilter.frequency.setValueAtTime(Math.min(6800, maxFilterHz), now);
  hiHatFilter.Q.setValueAtTime(0.7, now);
  const hiHatNoiseBus = ctx.createGain();
  hiHatNoiseBus.gain.setValueAtTime(1, now);
  hiHatNoiseBus.connect(hiHatFilter);
  hiHatFilter.connect(rhythmBus);

  // Shared 1-second white noise buffer created ONCE and reused for all percussion hits
  const noiseLength = Math.max(1024, Math.floor(sampleRate));
  const noiseBuffer = ctx.createBuffer(1, noiseLength, sampleRate);
  const noiseChannel = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseLength; i++) {
    noiseChannel[i] = Math.random() * 2 - 1;
  }

  state.ctx = ctx;
  state.compressor = compressor;
  state.masterGain = masterGain;
  state.pianoFilter = pianoFilter;
  state.pianoBus = pianoBus;
  state.rhythmBus = rhythmBus;
  state.snareNoiseBus = snareNoiseBus;
  state.hiHatNoiseBus = hiHatNoiseBus;
  state.sharedNoiseBuffer = noiseBuffer;

  return ctx;
}

/**
 * Ensures the single shared AudioContext is resumed and unlocked inside a user gesture.
 */
export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();

  // Trigger resume synchronously inside the user gesture stack (handles both 'suspended' and iOS 'interrupted')
  let resumePromise: Promise<void> | null = null;
  if (ctx.state !== 'running') {
    resumePromise = ctx.resume();
  }

  runOneTimeSilentUnlock(ctx);

  if (resumePromise) {
    try {
      await resumePromise;
    } catch {
      // Context remains suspended until next user gesture
    }
  }

  return ctx;
}

export function getPianoBus(): GainNode {
  getSharedAudioContext();
  return state.pianoBus!;
}

export function setPianoLowpassCutoff(hz: number): void {
  const safeHz = sanitizeFinite(hz, 2400, 900, 4500);
  if (Math.abs(safeHz - state.pianoFilterCutoff) < 1) return;
  const prevHz = state.pianoFilterCutoff;
  state.pianoFilterCutoff = safeHz;
  if (!state.pianoFilter || !state.ctx) return;
  const maxFilterHz = Math.max(1200, state.ctx.sampleRate * 0.42);
  smoothRampParam(
    state.pianoFilter.frequency,
    state.ctx,
    Math.min(safeHz, maxFilterHz),
    0.02,
    undefined,
    Math.min(prevHz, maxFilterHz)
  );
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

export function getSharedNoiseBuffer(): AudioBuffer {
  getSharedAudioContext();
  return state.sharedNoiseBuffer!;
}

export function setPianoBusMuted(muted: boolean): void {
  if (state.pianoMuted === muted) return;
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
  const nextVolume = sanitizeFinite(linear, 1.0, 0, 1);
  if (Math.abs(nextVolume - state.pianoVolume) < 0.001) return;
  const prevTarget = state.pianoMuted ? 0 : state.pianoVolume;
  state.pianoVolume = nextVolume;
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
  const nextVolume = sanitizeFinite(linear, 0.72, 0.1, 1);
  if (Math.abs(nextVolume - state.rhythmVolume) < 0.001) return;
  const prevTarget = state.rhythmVolume;
  state.rhythmVolume = nextVolume;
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
