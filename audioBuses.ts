/**
 * Minimal diagnostic mobile-safe Web Audio bus.
 *
 * Isolates the audio path to the absolute minimum to pinpoint mobile distortion/cutoffs:
 * - Single shared native AudioContext initialized with `{ latencyHint: 'playback' }`
 *   (avoids Android Chrome's glitchy low-latency AAudio fast-track underruns; falls back to default).
 * - Direct piano path: pianoBus -> masterGain (0.5) -> audioCtx.destination
 *   (ZERO DynamicsCompressorNode, ZERO BiquadFilterNode permanently wired on pianoBus).
 * - Percussion buses (snare/hi-hat filters + noise buffer) are created LAZILY only if drums play,
 *   so zero extra DSP nodes run when playing single piano notes.
 */

export const AUDIO_FADE_IN_SEC = 0.015; // 15 ms smooth linear fade-in
export const AUDIO_FADE_OUT_SEC = 0.03; // 30 ms smooth linear fade-out
export const AUDIO_LOOKAHEAD_SEC = 0.04; // 40 ms safe mobile scheduling margin
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.025; // +25 ms stop margin after reaching 0
export const AUDIO_SILENCE_FLOOR = 0.0001;
export const MAX_NOTE_GAIN = 0.15;
export const MAX_POLYPHONY = 10;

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
  masterGain: GainNode | null;
  pianoBus: GainNode | null;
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
  masterGain: null,
  pianoBus: null,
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

function createPlaybackAudioContext(AudioCtxCtor: typeof AudioContext): AudioContext {
  try {
    return new AudioCtxCtor({ latencyHint: 'playback' });
  } catch {
    return new AudioCtxCtor();
  }
}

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
        // Ignore
      }
    };
    source.start(0);
    state.silentUnlockDone = true;
  } catch {
    // Retry on next gesture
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

if (typeof window !== 'undefined') {
  attachMobileUnlockListeners();
}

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
    // Ignore
  }

  return tEnd;
}

export function getSharedAudioContext(): AudioContext {
  attachMobileUnlockListeners();

  if (state.ctx && state.ctx.state !== 'closed') {
    return state.ctx;
  }

  const AudioCtxCtor = getAudioContextConstructor();
  if (!AudioCtxCtor) {
    throw new Error('Web Audio API is not supported in this browser.');
  }

  const ctx = createPlaybackAudioContext(AudioCtxCtor);
  const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;

  // Minimal direct output path: pianoBus -> masterGain (0.5) -> ctx.destination
  // ZERO DynamicsCompressorNode and ZERO BiquadFilterNode wired on startup
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.5, now);
  masterGain.connect(ctx.destination);

  const pianoBus = ctx.createGain();
  pianoBus.gain.setValueAtTime(state.pianoMuted ? 0 : state.pianoVolume, now);
  pianoBus.connect(masterGain);

  state.ctx = ctx;
  state.masterGain = masterGain;
  state.pianoBus = pianoBus;
  state.rhythmBus = null;
  state.snareNoiseBus = null;
  state.hiHatNoiseBus = null;
  state.sharedNoiseBuffer = null;

  return ctx;
}

export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();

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

export function setPianoLowpassCutoff(_hz: number): void {
  // No-op during minimal direct-path bypass (zero filters in signal path)
}

export function getRhythmBus(): GainNode {
  const ctx = getSharedAudioContext();
  if (!state.rhythmBus) {
    const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const rhythmBus = ctx.createGain();
    rhythmBus.gain.setValueAtTime(state.rhythmVolume, now);
    rhythmBus.connect(state.masterGain!);
    state.rhythmBus = rhythmBus;
  }
  return state.rhythmBus;
}

export function getSnareNoiseBus(): GainNode {
  const ctx = getSharedAudioContext();
  if (!state.snareNoiseBus) {
    const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const maxFilterHz = Math.max(1200, ctx.sampleRate * 0.42);
    const snareFilter = ctx.createBiquadFilter();
    snareFilter.type = 'bandpass';
    snareFilter.frequency.setValueAtTime(Math.min(1900, maxFilterHz), now);
    snareFilter.Q.setValueAtTime(0.85, now);
    const snareNoiseBus = ctx.createGain();
    snareNoiseBus.gain.setValueAtTime(1, now);
    snareNoiseBus.connect(snareFilter);
    snareFilter.connect(getRhythmBus());
    state.snareNoiseBus = snareNoiseBus;
  }
  return state.snareNoiseBus;
}

export function getHiHatNoiseBus(): GainNode {
  const ctx = getSharedAudioContext();
  if (!state.hiHatNoiseBus) {
    const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const maxFilterHz = Math.max(1200, ctx.sampleRate * 0.42);
    const hiHatFilter = ctx.createBiquadFilter();
    hiHatFilter.type = 'highpass';
    hiHatFilter.frequency.setValueAtTime(Math.min(6800, maxFilterHz), now);
    hiHatFilter.Q.setValueAtTime(0.7, now);
    const hiHatNoiseBus = ctx.createGain();
    hiHatNoiseBus.gain.setValueAtTime(1, now);
    hiHatNoiseBus.connect(hiHatFilter);
    hiHatFilter.connect(getRhythmBus());
    state.hiHatNoiseBus = hiHatNoiseBus;
  }
  return state.hiHatNoiseBus;
}

export function getSharedNoiseBuffer(): AudioBuffer {
  const ctx = getSharedAudioContext();
  if (!state.sharedNoiseBuffer) {
    const sampleRate = Number.isFinite(ctx.sampleRate) && ctx.sampleRate > 0 ? ctx.sampleRate : 44100;
    const noiseLength = Math.max(1024, Math.floor(sampleRate));
    const noiseBuffer = ctx.createBuffer(1, noiseLength, sampleRate);
    const noiseChannel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) {
      noiseChannel[i] = Math.random() * 2 - 1;
    }
    state.sharedNoiseBuffer = noiseBuffer;
  }
  return state.sharedNoiseBuffer;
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
