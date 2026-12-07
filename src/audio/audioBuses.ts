import * as Tone from 'tone';

/**
 * Single shared Web Audio API context initialized explicitly with
 * `{ latencyHint: 'playback' }` for stable, underrun-free audio on Android / mobile Chrome.
 *
 * All global audio effects are created ONCE on this shared master graph (never per note):
 *
 * - Master output stage:
 *     masterGain -> soft DynamicsCompressorNode -> audioCtx.destination
 *
 * - Piano master chain (strictly isolated from rhythmBus):
 *     rhodesBus (shared subtle tremolo) ----+
 *                                           +-> pianoBus (mute/volume) -> warmthShelf -> lowpass -> masterGain
 *     acousticBus --------------------------+         ^
 *     pianoAmbienceSend -> lightweight shared room ---+
 *
 * - Rhythm master chain (strictly bypasses all piano filters/tremolo/ambience):
 *     snareNoiseBus (shared bandpass + highpass) --+
 *     hiHatNoiseBus (shared highpass) -------------+-> rhythmBus -> masterGain
 *     kick / click / snare body -------------------+
 */

export const AUDIO_FADE_IN_SEC = 0.01; // 10 ms smooth fade-in
export const AUDIO_FADE_OUT_SEC = 0.015; // 15 ms smooth fade-out
export const AUDIO_LOOKAHEAD_SEC = 0.02; // 20 ms safe Android playback-buffer lead time
export const AUDIO_POST_FADE_STOP_MARGIN_SEC = 0.015; // stop oscillator after gain reaches 0

interface SharedBusState {
  ctx: AudioContext | null;
  masterGain: GainNode | null;
  masterCompressor: DynamicsCompressorNode | null;
  pianoBus: GainNode | null;
  rhodesBus: GainNode | null;
  acousticBus: GainNode | null;
  pianoAmbienceSend: GainNode | null;
  rhythmBus: GainNode | null;
  snareNoiseBus: GainNode | null;
  hiHatNoiseBus: GainNode | null;
  tremoloLfo: OscillatorNode | null;
  pianoMuted: boolean;
  pianoVolume: number;
  rhythmVolume: number;
}

const state: SharedBusState = {
  ctx: null,
  masterGain: null,
  masterCompressor: null,
  pianoBus: null,
  rhodesBus: null,
  acousticBus: null,
  pianoAmbienceSend: null,
  rhythmBus: null,
  snareNoiseBus: null,
  hiHatNoiseBus: null,
  tremoloLfo: null,
  pianoMuted: false,
  pianoVolume: 0.85,
  rhythmVolume: 0.68,
};

let hasConfiguredPlaybackContext = false;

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
  if (!hasConfiguredPlaybackContext) {
    hasConfiguredPlaybackContext = true;
    // Explicitly initialize the single AudioContext with { latencyHint: 'playback' }
    // for a wider, stable hardware buffer on mobile Chrome / Android devices.
    const playbackContext = new Tone.Context({
      latencyHint: 'playback',
      lookAhead: 0.12,
      updateInterval: 0.05,
    });
    Tone.setContext(playbackContext, true);
  }
  return Tone.getContext().rawContext as unknown as AudioContext;
}

export async function ensureSharedAudioRunning(): Promise<AudioContext> {
  const ctx = getSharedAudioContext();
  if (Tone.getContext().state !== 'running') {
    await Tone.start();
  }
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  return ctx;
}

export function getSharedAudioContext(): AudioContext {
  const raw = resolveRawAudioContext();
  if (state.ctx !== raw) {
    if (state.tremoloLfo) {
      try {
        state.tremoloLfo.stop();
        state.tremoloLfo.disconnect();
      } catch {
        // Ignore
      }
      state.tremoloLfo = null;
    }

    state.ctx = raw;
    const now = raw.currentTime;

    // 1. Master soft DynamicsCompressorNode right before audioCtx.destination
    // Prevents digital clipping when multiple chord voices + drums sum together.
    const masterCompressor = raw.createDynamicsCompressor();
    masterCompressor.threshold.setValueAtTime(-16, now);
    masterCompressor.knee.setValueAtTime(20, now);
    masterCompressor.ratio.setValueAtTime(4, now);
    masterCompressor.attack.setValueAtTime(0.008, now);
    masterCompressor.release.setValueAtTime(0.18, now);
    masterCompressor.connect(raw.destination);
    state.masterCompressor = masterCompressor;

    const masterGain = raw.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.88, now + AUDIO_FADE_IN_SEC);
    masterGain.connect(masterCompressor);
    state.masterGain = masterGain;

    // 2. Shared Piano Bus & Global Piano Effects (created ONCE)
    const pianoLowpass = raw.createBiquadFilter();
    pianoLowpass.type = 'lowpass';
    pianoLowpass.frequency.setValueAtTime(3300, now);
    pianoLowpass.Q.setValueAtTime(0.65, now);
    pianoLowpass.connect(masterGain);

    const pianoWarmthShelf = raw.createBiquadFilter();
    pianoWarmthShelf.type = 'lowshelf';
    pianoWarmthShelf.frequency.setValueAtTime(220, now);
    pianoWarmthShelf.gain.setValueAtTime(1.5, now);
    pianoWarmthShelf.connect(pianoLowpass);

    const pianoBus = raw.createGain();
    pianoBus.gain.setValueAtTime(0, now);
    if (!state.pianoMuted) {
      pianoBus.gain.linearRampToValueAtTime(state.pianoVolume, now + AUDIO_FADE_IN_SEC);
    }
    pianoBus.connect(pianoWarmthShelf);
    state.pianoBus = pianoBus;

    // Lightweight shared studio-room ambience using 2 short filtered delay taps
    // (dramatically lower CPU than stereo FFT ConvolverNode on Android Chrome)
    const pianoAmbienceSend = raw.createGain();
    pianoAmbienceSend.gain.setValueAtTime(0.16, now);

    const roomDamp = raw.createBiquadFilter();
    roomDamp.type = 'lowpass';
    roomDamp.frequency.setValueAtTime(2100, now);

    const delayA = raw.createDelay(0.1);
    delayA.delayTime.setValueAtTime(0.031, now);
    const fbA = raw.createGain();
    fbA.gain.setValueAtTime(0.24, now);

    const delayB = raw.createDelay(0.1);
    delayB.delayTime.setValueAtTime(0.047, now);
    const fbB = raw.createGain();
    fbB.gain.setValueAtTime(0.22, now);

    const roomReturn = raw.createGain();
    roomReturn.gain.setValueAtTime(0.5, now);

    pianoAmbienceSend.connect(roomDamp);
    roomDamp.connect(delayA);
    roomDamp.connect(delayB);
    delayA.connect(fbA);
    fbA.connect(delayA);
    delayB.connect(fbB);
    fbB.connect(delayB);
    delayA.connect(roomReturn);
    delayB.connect(roomReturn);
    roomReturn.connect(pianoBus);
    state.pianoAmbienceSend = pianoAmbienceSend;

    // Shared Rhodes Bus with single gentle vintage tremolo stage (created ONCE)
    const rhodesTremoloGain = raw.createGain();
    rhodesTremoloGain.gain.setValueAtTime(0.93, now);
    rhodesTremoloGain.connect(pianoBus);

    const tremoloLfo = raw.createOscillator();
    tremoloLfo.type = 'sine';
    tremoloLfo.frequency.setValueAtTime(4.0, now);
    const tremoloDepth = raw.createGain();
    tremoloDepth.gain.setValueAtTime(0.06, now);
    tremoloLfo.connect(tremoloDepth);
    tremoloDepth.connect(rhodesTremoloGain.gain);
    tremoloLfo.start(now);
    state.tremoloLfo = tremoloLfo;

    const rhodesBus = raw.createGain();
    rhodesBus.gain.setValueAtTime(0.9, now);
    rhodesBus.connect(rhodesTremoloGain);
    state.rhodesBus = rhodesBus;

    // Shared Acoustic Piano Bus (created ONCE)
    const acousticBus = raw.createGain();
    acousticBus.gain.setValueAtTime(0.92, now);
    acousticBus.connect(pianoBus);
    state.acousticBus = acousticBus;

    // 3. Shared Rhythm Bus & Global Drum Filter Sub-Buses (created ONCE, bypassing piano FX)
    const rhythmBus = raw.createGain();
    rhythmBus.gain.setValueAtTime(0, now);
    rhythmBus.gain.linearRampToValueAtTime(state.rhythmVolume, now + AUDIO_FADE_IN_SEC);
    rhythmBus.connect(masterGain);
    state.rhythmBus = rhythmBus;

    // Shared Snare noise filter chain (eliminates per-hit BiquadFilter allocations)
    const snareBandpass = raw.createBiquadFilter();
    snareBandpass.type = 'bandpass';
    snareBandpass.frequency.setValueAtTime(1950, now);
    snareBandpass.Q.setValueAtTime(0.85, now);

    const snareHighpass = raw.createBiquadFilter();
    snareHighpass.type = 'highpass';
    snareHighpass.frequency.setValueAtTime(950, now);

    const snareNoiseBus = raw.createGain();
    snareNoiseBus.gain.setValueAtTime(1, now);
    snareNoiseBus.connect(snareBandpass);
    snareBandpass.connect(snareHighpass);
    snareHighpass.connect(rhythmBus);
    state.snareNoiseBus = snareNoiseBus;

    // Shared Hi-Hat noise filter chain (eliminates per-hit BiquadFilter allocations)
    const hiHatHighpass = raw.createBiquadFilter();
    hiHatHighpass.type = 'highpass';
    hiHatHighpass.frequency.setValueAtTime(7000, now);
    hiHatHighpass.Q.setValueAtTime(0.7, now);

    const hiHatNoiseBus = raw.createGain();
    hiHatNoiseBus.gain.setValueAtTime(1, now);
    hiHatNoiseBus.connect(hiHatHighpass);
    hiHatHighpass.connect(rhythmBus);
    state.hiHatNoiseBus = hiHatNoiseBus;
  }
  return state.ctx;
}

export function getPianoBus(): GainNode {
  getSharedAudioContext();
  return state.pianoBus!;
}

export function getRhodesBus(): GainNode {
  getSharedAudioContext();
  return state.rhodesBus!;
}

export function getAcousticPianoBus(): GainNode {
  getSharedAudioContext();
  return state.acousticBus!;
}

export function getPianoAmbienceSend(): GainNode {
  getSharedAudioContext();
  return state.pianoAmbienceSend!;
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
