/**
 * Single shared native Web Audio API core adapted from the proven mobile-stable
 * architecture of "Teclado Musical — Sala de Máquinas".
 *
 * Mobile reliability guarantees (iOS WebKit + Android Chrome):
 * - Single shared AudioContext initialized with `{ latencyHint: 'interactive' }` (with safe fallback,
 *   never forcing sampleRate).
 * - Automatically calls `resume()` when suspended and executes a one-time silent AudioBuffer
 *   on the first touch/pointer gesture to unlock mobile audio hardware.
 * - Shared master bus created ONCE:
 *     pianoBus -> shared pianoFilter ──┐
 *                                      ├──> DynamicsCompressorNode (-14 dB, knee 18, ratio 8, 3ms/180ms)
 *     rhythmBus ───────────────────────┘        -> masterGain -> audioCtx.destination
 * - Shared percussion filter buses (snareNoiseBus, hiHatNoiseBus) and shared white-noise AudioBuffer
 *   created ONCE and reused on every hit (zero per-hit filter or buffer allocations).
 */

export const AUDIO_FADE_IN_SEC = 0.01; // 10 ms clean attack ramp
export const AUDIO_FADE_OUT_SEC = 0.025; // 25 ms smooth release/steal close
export const AUDIO_LOOKAHEAD_SEC = 0.015; // 15 ms safe scheduling lead time
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.025; // exact +0.025s stop margin after release ramp
export const AUDIO_SILENCE_FLOOR = 0.0001; // strictly > 0 floor for exponentialRampToValueAtTime
export const MAX_NOTE_GAIN = 0.12; // controlled per-note ceiling preventing pre-compressor clipping
export const MAX_POLYPHONY = 10; // max simultaneous voices (steals oldest released/sustained first)

interface SharedBusState {
  ctx: AudioContext | null;
  compressor: DynamicsCompressorNode | null;
  masterGain: GainNode | null;
  pianoBus: GainNode | null;
  pianoFilter: BiquadFilterNode | null;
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
 * to unlock iOS WebKit and Android Chrome audio output reliably.
 */
function runOneTimeSilentUnlock(ctx: AudioContext): void {
  if (state.silentUnlockDone) return;
  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      try {
        source.disconnect();
      } catch {
        // Ignore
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
  };

  const unlockHandler = () => {
    const ctx = getSharedAudioContext();
    if (ctx.state === 'suspended') {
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
}

/**
 * Returns a safe AudioContext timestamp slightly ahead of currentTime so
 * mobile browsers never schedule envelope ramps in the past.
 */
export function getSafeStartTime(ctx: BaseAudioContext, requestedTime?: number): number {
  const minSafe = ctx.currentTime + AUDIO_LOOKAHEAD_SEC;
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
 * Creates (once) and returns the single shared AudioContext + master bus graph.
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

  const ctx = createInteractiveAudioContext(AudioCtxCtor);
  const now = ctx.currentTime;

  // 1. Shared Master Bus: DynamicsCompressorNode -> Master Gain -> destination
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-14, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.003, now);
  compressor.release.setValueAtTime(0.18, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.58, now);

  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);

  // 2. Shared Piano Bus -> Moderate Lowpass Filter -> Master Compressor
  const pianoFilter = ctx.createBiquadFilter();
  pianoFilter.type = 'lowpass';
  pianoFilter.frequency.setValueAtTime(2400, now);
  pianoFilter.Q.setValueAtTime(0.7, now);
  pianoFilter.connect(compressor);

  const pianoBus = ctx.createGain();
  pianoBus.gain.setValueAtTime(state.pianoMuted ? 0 : state.pianoVolume, now);
  pianoBus.connect(pianoFilter);

  // 3. Shared Rhythm Bus -> Master Compressor (isolated from piano filter)
  const rhythmBus = ctx.createGain();
  rhythmBus.gain.setValueAtTime(state.rhythmVolume, now);
  rhythmBus.connect(compressor);

  // Shared Snare noise bandpass filter bus (created ONCE)
  const snareFilter = ctx.createBiquadFilter();
  snareFilter.type = 'bandpass';
  snareFilter.frequency.setValueAtTime(1900, now);
  snareFilter.Q.setValueAtTime(0.85, now);
  const snareNoiseBus = ctx.createGain();
  snareNoiseBus.gain.setValueAtTime(1, now);
  snareNoiseBus.connect(snareFilter);
  snareFilter.connect(rhythmBus);

  // Shared Hi-Hat noise highpass filter bus (created ONCE)
  const hiHatFilter = ctx.createBiquadFilter();
  hiHatFilter.type = 'highpass';
  hiHatFilter.frequency.setValueAtTime(7000, now);
  hiHatFilter.Q.setValueAtTime(0.7, now);
  const hiHatNoiseBus = ctx.createGain();
  hiHatNoiseBus.gain.setValueAtTime(1, now);
  hiHatNoiseBus.connect(hiHatFilter);
  hiHatFilter.connect(rhythmBus);

  // Shared 1-second white noise buffer created ONCE and reused for all percussion hits
  const noiseSampleRate = ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, noiseSampleRate, noiseSampleRate);
  const noiseChannel = noiseBuffer.getChannelData(0);
  for (let i = 0; i < noiseSampleRate; i++) {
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
 * Ensures the single AudioContext is unlocked and running inside a user gesture.
 */
export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();

  let resumePromise: Promise<void> | null = null;
  if (ctx.state === 'suspended') {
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

export function getSharedNoiseBuffer(): AudioBuffer {
  getSharedAudioContext();
  return state.sharedNoiseBuffer!;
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
