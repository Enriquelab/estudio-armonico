import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  getAcousticPianoBus,
  getPianoAmbienceSend,
  getSafeStartTime,
  smoothRampParam,
} from './audioBuses';

/**
 * Lightweight native Web Audio API polyphonic Acoustic Grand Piano synthesizer.
 *
 * Mobile / Android audio-thread stability:
 * - ZERO global effects (no BiquadFilterNode, ConvolverNode, or DynamicsCompressorNode)
 *   created per note or per synth — routes straight into the single shared acousticBus
 *   and pianoAmbienceSend in audioBuses.ts.
 * - Natural acoustic brightness decay achieved via independent decay rates on 2nd & 3rd
 *   harmonics (no per-note filter CPU cost).
 * - Conservative per-oscillator base gain so dense chords never clip digitally.
 * - Guaranteed 10 ms fade-in from 0 and 15 ms linear fade-out to true 0 before stop.
 */

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function noteNameToMidi(toneName: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(toneName.trim());
  if (!match) return 60; // fallback C4
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number(match[3]);
  const base = NOTE_OFFSETS[letter] ?? 0;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + base + shift;
}

export function noteNameToFrequency(toneName: string): number {
  const midi = noteNameToMidi(toneName);
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface ActiveVoiceHandle {
  stopAt: (time: number) => void;
}

export class AcousticPianoSynth {
  private ctx: BaseAudioContext | null = null;
  private acousticBus: GainNode | null = null;
  private ambienceSend: GainNode | null = null;

  private activeVoices: Set<ActiveVoiceHandle> = new Set();
  private readonly maxPolyphony = 16;

  public ensureInitialized(rawContext: BaseAudioContext): void {
    if (this.ctx === rawContext && this.acousticBus && this.ambienceSend) {
      return;
    }

    this.ctx = rawContext;
    this.acousticBus = getAcousticPianoBus();
    this.ambienceSend = getPianoAmbienceSend();
  }

  public releaseAll(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.activeVoices.forEach((voice) => {
      voice.stopAt(now);
    });
    this.activeVoices.clear();
  }

  public triggerNote(
    toneName: string,
    durationSec: number,
    startTime: number,
    velocity = 0.75
  ): void {
    if (!this.ctx || !this.acousticBus || !this.ambienceSend) {
      return;
    }

    const ctx = this.ctx;
    const now = getSafeStartTime(ctx, startTime);
    const vel = Math.max(0.15, Math.min(1, velocity));
    const midi = noteNameToMidi(toneName);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    // Normalized register: 0 in bass (~C3/48), 1 in upper treble (~B5/83)
    const registerNorm = Math.max(0, Math.min(1, (midi - 48) / 36));

    // Smooth polyphony cap for Android audio-thread stability (15 ms fade-out on oldest voice)
    if (this.activeVoices.size >= this.maxPolyphony) {
      const oldest = this.activeVoices.values().next().value;
      if (oldest) {
        oldest.stopAt(now);
        this.activeVoices.delete(oldest);
      }
    }

    const holdSec = Math.max(0.08, Math.min(4.2, durationSec));
    const attackEnd = now + AUDIO_FADE_IN_SEC; // 10 ms smooth fade-in
    const naturalDecaySec = 2.2 - registerNorm * 1.05; // 2.2s in bass -> 1.15s in treble
    const releaseSec = 0.32 - registerNorm * 0.08;
    const releaseStart = Math.max(attackEnd + 0.02, now + holdSec);
    const tailEnd = releaseStart + releaseSec;
    const finalZeroTime = tailEnd + AUDIO_FADE_OUT_SEC; // 15 ms final linear ramp to true 0
    const stopTime = finalZeroTime + AUDIO_POST_FADE_STOP_MARGIN_SEC;

    // 1. Voice master envelope with conservative base gain (prevents clipping in dense chords)
    const voiceGain = ctx.createGain();
    const peakAmp = (0.12 + vel * 0.095) * (1 - registerNorm * 0.14);
    const endOfHoldAmp = Math.max(
      0.002,
      peakAmp *
        Math.exp(-Math.max(0.02, releaseStart - attackEnd) / Math.max(0.45, naturalDecaySec * 0.68))
    );

    voiceGain.gain.setValueAtTime(0, now);
    voiceGain.gain.linearRampToValueAtTime(peakAmp, attackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(endOfHoldAmp, releaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    voiceGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    voiceGain.connect(this.acousticBus);
    voiceGain.connect(this.ambienceSend);

    // 2. Lean 3-oscillator harmonic stack (no per-note filters; natural brightness roll-off via harmonic decay)
    // Fundamental warm triangle/sine hybrid: fundamental sine (warm core)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.68, now);
    osc1.connect(g1);
    g1.connect(voiceGain);

    // 2nd harmonic sine with subtle piano unison detune & natural brightness decay
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.setValueAtTime(1.1, now);
    const g2 = ctx.createGain();
    const h2Level = Math.max(0.002, 0.24 * (1 - registerNorm * 0.28));
    const h2DecayEnd = Math.max(attackEnd + 0.05, now + naturalDecaySec * 0.62);
    g2.gain.setValueAtTime(h2Level, now);
    g2.gain.exponentialRampToValueAtTime(Math.max(0.0008, h2Level * 0.18), h2DecayEnd);
    osc2.connect(g2);
    g2.connect(voiceGain);

    // 3rd harmonic triangle (adds acoustic wood strike presence, decays quickly for warm sustain)
    const osc3 = ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 3, now);
    osc3.detune.setValueAtTime(-1.3, now);
    const g3 = ctx.createGain();
    const h3Level = Math.max(0.001, 0.1 * (1 - registerNorm * 0.45));
    const h3DecayEnd = Math.max(attackEnd + 0.04, now + naturalDecaySec * 0.34);
    g3.gain.setValueAtTime(h3Level, now);
    g3.gain.exponentialRampToValueAtTime(Math.max(0.0005, h3Level * 0.08), h3DecayEnd);
    osc3.connect(g3);
    g3.connect(voiceGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    osc1.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);

    let stopped = false;
    const handle: ActiveVoiceHandle = {
      stopAt: (cutTime: number) => {
        if (stopped) return;
        stopped = true;
        const fadeEnd = smoothRampParam(voiceGain.gain, ctx, 0, AUDIO_FADE_OUT_SEC, cutTime);
        const hardStop = fadeEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
        try {
          osc1.stop(hardStop);
        } catch {
          // Already stopped
        }
        try {
          osc2.stop(hardStop);
        } catch {
          // Already stopped
        }
        try {
          osc3.stop(hardStop);
        } catch {
          // Already stopped
        }
      },
    };

    this.activeVoices.add(handle);

    osc1.onended = () => {
      stopped = true;
      this.activeVoices.delete(handle);
      try {
        osc1.disconnect();
        osc2.disconnect();
        osc3.disconnect();
        g1.disconnect();
        g2.disconnect();
        g3.disconnect();
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }
}
