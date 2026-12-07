import * as Tone from 'tone';

/**
 * Single shared Web Audio API context with two strictly separated output buses
 * connected independently to audioCtx.destination:
 *
 * - pianoBus  : Exclusive to Rhodes and Acoustic Piano (never carries drums/click)
 * - rhythmBus : Exclusive to Click and Drums (Kick, Snare, Hi-Hat), completely
 *               bypassing all piano filters, envelopes, chorus, tremolo, and reverb.
 */

interface SharedBusState {
  ctx: AudioContext | null;
  pianoBus: GainNode | null;
  rhythmBus: GainNode | null;
  pianoMuted: boolean;
  pianoVolume: number;
  rhythmVolume: number;
}

const state: SharedBusState = {
  ctx: null,
  pianoBus: null,
  rhythmBus: null,
  pianoMuted: false,
  pianoVolume: 0.85,
  rhythmVolume: 0.74, // Clearly audible (0.6 - 0.8 range) alongside piano chords
};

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

    const pianoBus = raw.createGain();
    pianoBus.gain.setValueAtTime(
      state.pianoMuted ? 0 : state.pianoVolume,
      raw.currentTime
    );
    pianoBus.connect(raw.destination);
    state.pianoBus = pianoBus;

    const rhythmBus = raw.createGain();
    rhythmBus.gain.setValueAtTime(state.rhythmVolume, raw.currentTime);
    rhythmBus.connect(raw.destination);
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
    const now = state.ctx.currentTime;
    state.pianoBus.gain.cancelScheduledValues(now);
    state.pianoBus.gain.setTargetAtTime(muted ? 0 : state.pianoVolume, now, 0.015);
  }
}

export function setPianoBusVolume(linear: number): void {
  state.pianoVolume = Math.max(0, Math.min(1, linear));
  if (state.pianoBus && state.ctx && !state.pianoMuted) {
    const now = state.ctx.currentTime;
    state.pianoBus.gain.cancelScheduledValues(now);
    state.pianoBus.gain.setTargetAtTime(state.pianoVolume, now, 0.015);
  }
}

export function getRhythmBusGainValue(): number {
  return state.rhythmVolume;
}

export function setRhythmBusVolume(linear: number): void {
  state.rhythmVolume = Math.max(0.1, Math.min(1, linear));
  if (state.rhythmBus && state.ctx) {
    const now = state.ctx.currentTime;
    state.rhythmBus.gain.cancelScheduledValues(now);
    state.rhythmBus.gain.setTargetAtTime(state.rhythmVolume, now, 0.015);
  }
}
