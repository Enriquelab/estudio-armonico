import * as Tone from 'tone';

/**
 * Single shared Web Audio API context with two strictly separated output buses
 * connected independently to audioCtx.destination:
 *
 * - pianoBus  : Exclusive to Rhodes and Acoustic Piano (never carries drums/click)
 * - rhythmBus : Exclusive to Click and Drums (Kick, Snare, Hi-Hat), completely
 *               bypassing all piano filters, envelopes, chorus, tremolo, and reverb.
 *
 * Anti-click discipline for Chrome Mobile / Android & desktop browsers:
 * - Strictly ONE shared AudioContext instance across the entire application.
 * - Standardized 10 ms fade-in and 15 ms fade-out gain ramps on all voices & bus changes.
 * - Safe scheduling lookahead (12 ms) so Chrome Mobile never receives attack ramps in the past.
 * - Never abruptly cuts active gain to 0; always holds current value and glides linearly to 0.
 */

export const AUDIO_FADE_IN_SEC = 0.01; // 10 ms smooth fade-in
export const AUDIO_FADE_OUT_SEC = 0.015; // 15 ms smooth fade-out
export const AUDIO_LOOKAHEAD_SEC = 0.012; // 12 ms Chrome Mobile safe scheduling lead-time
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.015; // stop oscillator after gain reaches 0

interface SharedBusState {
  ctx: AudioContext | null;
  pianoBus: GainNode | null;
  rhythmBus: GainNode | null;
  rhythmCompressor: DynamicsCompressorNode | null;
  pianoMuted: boolean;
  pianoVolume: number;
  rhythmVolume: number;
}

const state: SharedBusState = {
  ctx: null,
  pianoBus: null,
  rhythmBus: null,
  rhythmCompressor: null,
  pianoMuted: false,
  pianoVolume: 0.85,
  rhythmVolume: 0.74, // Clearly audible (0.6 - 0.8 range) alongside piano chords
};

/**
 * Returns a safe AudioContext start timestamp with enough lead time so Chrome Mobile
 * never executes an attack ramp in the past (which would skip the fade-in and click).
 */
export function getSafeStartTime(ctx: BaseAudioContext, requestedTime?: number): number {
  const minSafeTime = ctx.currentTime + AUDIO_LOOKAHEAD_SEC;
  if (requestedTime === undefined || !Number.isFinite(requestedTime)) {
    return minSafeTime;
  }
  return Math.max(minSafeTime, requestedTime);
}

/**
 * Anchors the current instantaneous AudioParam value without jumping and glides smoothly
 * to targetValue over rampDurationSec using a linear ramp (reaching true 0 cleanly).
 * Returns the timestamp at which the ramp finishes.
 */
export function smoothRampParam(
  param: AudioParam,
  ctx: BaseAudioContext,
  targetValue: number,
  rampDurationSec: number,
  startTime?: number
): number {
  const t0 = Math.max(ctx.currentTime, startTime ?? ctx.currentTime);
  const safeRamp = Math.max(0.005, rampDurationSec);
  const tEnd = t0 + safeRamp;

  try {
    if (typeof param.cancelAndHoldAtTime === 'function') {
      param.cancelAndHoldAtTime(t0);
    } else {
      const currentVal = Number.isFinite(param.value) ? param.value : 0;
      param.cancelScheduledValues(t0);
      param.setValueAtTime(currentVal, t0);
    }
  } catch {
    try {
      const currentVal = Number.isFinite(param.value) ? param.value : 0;
      param.cancelScheduledValues(t0);
      param.setValueAtTime(currentVal, t0);
    } catch {
      // Ignore if AudioContext is closing
    }
  }

  param.linearRampToValueAtTime(targetValue, tEnd);
  return tEnd;
}

function resolveRawAudioContext(): AudioContext {
  const raw = Tone.getContext().rawContext as unknown as AudioContext;
  return raw;
}

export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  if (Tone.getContext().state !== 'running') {
    await Tone.start();
  }
  const ctx = getSharedAudioContext();
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
}

export function getSharedAudioContext(): AudioContext {
  const raw = resolveRawAudioContext();
  if (state.ctx !== raw) {
    state.ctx = raw;
    const now = raw.currentTime;

    const pianoBus = raw.createGain();
    pianoBus.gain.setValueAtTime(0, now);
    if (!state.pianoMuted) {
      pianoBus.gain.linearRampToValueAtTime(state.pianoVolume, now + AUDIO_FADE_IN_SEC);
    }
    pianoBus.connect(raw.destination);
    state.pianoBus = pianoBus;

    const rhythmCompressor = raw.createDynamicsCompressor();
    rhythmCompressor.threshold.setValueAtTime(-10, now);
    rhythmCompressor.knee.setValueAtTime(12, now);
    rhythmCompressor.ratio.setValueAtTime(3.5, now);
    rhythmCompressor.attack.setValueAtTime(0.004, now);
    rhythmCompressor.release.setValueAtTime(0.12, now);
    rhythmCompressor.connect(raw.destination);
    state.rhythmCompressor = rhythmCompressor;

    const rhythmBus = raw.createGain();
    rhythmBus.gain.setValueAtTime(0, now);
    rhythmBus.gain.linearRampToValueAtTime(state.rhythmVolume, now + AUDIO_FADE_IN_SEC);
    rhythmBus.connect(rhythmCompressor);
    state.rhythmBus = rhythmBus;
  }
  return state.ctx;
}

export function getPianoBus(): GainNode {
  getSharedAudioContext();
  return state.pianoBus!;
}

export function getRhythmBus(): GainNode {
  getSharedAudioContext();
  return state.rhythmBus!;
}

export function setPianoBusMuted(muted: boolean): void {
  state.pianoMuted = muted;
  if (state.pianoBus && state.ctx) {
    smoothRampParam(
      state.pianoBus.gain,
      state.ctx,
      muted ? 0 : state.pianoVolume,
      muted ? AUDIO_FADE_OUT_SEC : AUDIO_FADE_IN_SEC
    );
  }
}

export function setPianoBusVolume(linear: number): void {
  state.pianoVolume = Math.max(0, Math.min(1, linear));
  if (state.pianoBus && state.ctx && !state.pianoMuted) {
    smoothRampParam(state.pianoBus.gain, state.ctx, state.pianoVolume, AUDIO_FADE_OUT_SEC);
  }
}

export function getRhythmBusGainValue(): number {
  return state.rhythmVolume;
}

export function setRhythmBusVolume(linear: number): void {
  state.rhythmVolume = Math.max(0.1, Math.min(1, linear));
  if (state.rhythmBus && state.ctx) {
    smoothRampParam(state.rhythmBus.gain, state.ctx, state.rhythmVolume, AUDIO_FADE_OUT_SEC);
  }
}
