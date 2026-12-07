import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  getPianoBus,
  getSafeStartTime,
  smoothRampParam,
} from './audioBuses';

/**
 * Native Web Audio API polyphonic Acoustic Grand Piano synthesizer.
 * Tuned for a warm, balanced studio grand character:
 * - Warm harmonic stack (fundamental + softened 2nd & 3rd harmonics with gentle unison detune)
 * - Brief percussive felt-hammer transient
 * - Dynamic lowpass filter that opens on strike and smoothly closes during decay
 * - Natural register-aware exponential decay & subtle studio room ambience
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
  private dryGain: GainNode | null = null;
  private wetSendGain: GainNode | null = null;
  private trimGain: GainNode | null = null;
  private hammerNoiseBuffer: AudioBuffer | null = null;

  private activeVoices: Set<ActiveVoiceHandle> = new Set();
  private readonly maxPolyphony = 24;

  public ensureInitialized(rawContext: BaseAudioContext): void {
    if (this.ctx === rawContext && this.trimGain && this.dryGain) {
      return;
    }

    this.ctx = rawContext;
    const pianoBus = getPianoBus();

    const compressor = rawContext.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, rawContext.currentTime);
    compressor.knee.setValueAtTime(14, rawContext.currentTime);
    compressor.ratio.setValueAtTime(3.2, rawContext.currentTime);
    compressor.attack.setValueAtTime(0.004, rawContext.currentTime);
    compressor.release.setValueAtTime(0.16, rawContext.currentTime);

    const trimGain = rawContext.createGain();
    trimGain.gain.setValueAtTime(0.92, rawContext.currentTime);

    // Subtle warm studio grand room EQ (gently warms lows, tames harsh 4k+ peaks)
    const warmthShelf = rawContext.createBiquadFilter();
    warmthShelf.type = 'lowshelf';
    warmthShelf.frequency.setValueAtTime(240, rawContext.currentTime);
    warmthShelf.gain.setValueAtTime(1.8, rawContext.currentTime);

    const dryGain = rawContext.createGain();
    dryGain.gain.setValueAtTime(0.92, rawContext.currentTime);

    const wetSendGain = rawContext.createGain();
    wetSendGain.gain.setValueAtTime(0.18, rawContext.currentTime);

    const convolver = rawContext.createConvolver();
    convolver.buffer = this.createStudioRoomImpulse(rawContext, 1.35);

    const reverbTone = rawContext.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(2800, rawContext.currentTime);

    dryGain.connect(warmthShelf);
    wetSendGain.connect(convolver);
    convolver.connect(reverbTone);
    reverbTone.connect(warmthShelf);

    warmthShelf.connect(compressor);
    compressor.connect(trimGain);
    trimGain.connect(pianoBus);

    this.dryGain = dryGain;
    this.wetSendGain = wetSendGain;
    this.trimGain = trimGain;
    this.hammerNoiseBuffer = this.createHammerNoiseBuffer(rawContext);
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
    if (!this.ctx || !this.dryGain || !this.wetSendGain || !this.hammerNoiseBuffer) {
      return;
    }

    const ctx = this.ctx;
    const now = getSafeStartTime(ctx, startTime);
    const vel = Math.max(0.15, Math.min(1, velocity));
    const midi = noteNameToMidi(toneName);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);

    // Normalized register: 0 in bass (~C3/48), 1 in upper treble (~B5/83)
    const registerNorm = Math.max(0, Math.min(1, (midi - 48) / 36));

    // Manage polyphony smoothly so rapid arpeggios/loops never overload mobile devices
    if (this.activeVoices.size >= this.maxPolyphony) {
      const oldest = this.activeVoices.values().next().value;
      if (oldest) {
        oldest.stopAt(now);
        this.activeVoices.delete(oldest);
      }
    }

    const holdSec = Math.max(0.08, Math.min(4.2, durationSec));
    const attackEnd = now + AUDIO_FADE_IN_SEC; // 10 ms smooth fade-in
    const naturalDecaySec = 2.35 - registerNorm * 1.15; // 2.35s in bass -> 1.2s in treble
    const releaseSec = 0.34 - registerNorm * 0.1; // smooth felt damper release
    const releaseStart = Math.max(attackEnd + 0.02, now + holdSec);
    const tailEnd = releaseStart + releaseSec;
    const finalZeroTime = tailEnd + AUDIO_FADE_OUT_SEC; // 15 ms final linear ramp to true 0
    const stopTime = finalZeroTime + AUDIO_POST_FADE_STOP_MARGIN_SEC;

    // 1. Dynamic lowpass filter (opens on strike, closes smoothly as harmonics fade)
    const voiceFilter = ctx.createBiquadFilter();
    voiceFilter.type = 'lowpass';
    voiceFilter.Q.setValueAtTime(0.75, now);

    const strikeCutoff = Math.min(
      5800,
      Math.max(1550, freq * (3.8 + vel * 3.1) * (1 - registerNorm * 0.18))
    );
    const restingCutoff = Math.min(2100, Math.max(460, freq * 1.75));
    const filterCloseSec = Math.max(0.28, Math.min(1.25, naturalDecaySec * 0.65));

    voiceFilter.frequency.setValueAtTime(strikeCutoff, now);
    voiceFilter.frequency.exponentialRampToValueAtTime(restingCutoff, now + filterCloseSec);

    // 2. Voice master envelope (10 ms fade-in from 0 -> natural string decay -> 15 ms fade-out to true 0)
    const voiceGain = ctx.createGain();
    const peakAmp = (0.22 + vel * 0.2) * (1 - registerNorm * 0.14);
    const endOfHoldAmp = Math.max(
      0.002,
      peakAmp * Math.exp(-Math.max(0.02, releaseStart - attackEnd) / Math.max(0.45, naturalDecaySec * 0.68))
    );

    voiceGain.gain.setValueAtTime(0, now);
    voiceGain.gain.linearRampToValueAtTime(peakAmp, attackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(endOfHoldAmp, releaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    voiceGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    voiceFilter.connect(voiceGain);
    voiceGain.connect(this.dryGain);
    voiceGain.connect(this.wetSendGain);

    // 3. Warm harmonic oscillators (Fundamental + softened 2nd & 3rd harmonics)
    // Fundamental sine
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.64, now);
    osc1.connect(g1);
    g1.connect(voiceFilter);

    // Subtle warm triangle fundamental blend for wooden acoustic body
    const oscBody = ctx.createOscillator();
    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq, now);
    oscBody.detune.setValueAtTime(-0.7, now);
    const gBody = ctx.createGain();
    gBody.gain.setValueAtTime(0.14, now);
    oscBody.connect(gBody);
    gBody.connect(voiceFilter);

    // Softened 2nd harmonic (with tiny grand-piano unison detune & slightly faster fade)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.setValueAtTime(1.2, now);
    const g2 = ctx.createGain();
    const h2Level = 0.24 * (1 - registerNorm * 0.26);
    g2.gain.setValueAtTime(Math.max(0.001, h2Level), now);
    g2.gain.exponentialRampToValueAtTime(Math.max(0.0008, h2Level * 0.22), now + naturalDecaySec * 0.7);
    osc2.connect(g2);
    g2.connect(voiceFilter);

    // Softened 3rd harmonic (rolls off gently in upper octaves & fades earlier for warmth)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3, now);
    osc3.detune.setValueAtTime(-1.5, now);
    const g3 = ctx.createGain();
    const h3Level = 0.1 * (1 - registerNorm * 0.48);
    g3.gain.setValueAtTime(Math.max(0.001, h3Level), now);
    g3.gain.exponentialRampToValueAtTime(Math.max(0.0005, h3Level * 0.12), now + naturalDecaySec * 0.42);
    osc3.connect(g3);
    g3.connect(voiceFilter);

    // 4. Brief percussive felt-hammer attack (filtered noise burst + subtle wood impulse)
    const hammerSource = ctx.createBufferSource();
    hammerSource.buffer = this.hammerNoiseBuffer;

    const hammerFilter = ctx.createBiquadFilter();
    hammerFilter.type = 'bandpass';
    hammerFilter.frequency.setValueAtTime(Math.min(2650, 1200 + freq * 1.15), now);
    hammerFilter.Q.setValueAtTime(1.5, now);

    const hammerGain = ctx.createGain();
    const hammerPeak = 0.1 * vel;
    hammerGain.gain.setValueAtTime(0, now);
    hammerGain.gain.linearRampToValueAtTime(hammerPeak, now + 0.008);
    hammerGain.gain.linearRampToValueAtTime(0, now + 0.028);

    hammerSource.connect(hammerFilter);
    hammerFilter.connect(hammerGain);
    hammerGain.connect(voiceGain);

    // Subtle low felt thump (smooth fade-in & linear ramp to true 0)
    const thumpOsc = ctx.createOscillator();
    thumpOsc.type = 'sine';
    thumpOsc.frequency.setValueAtTime(205, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(95, now + 0.024);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0, now);
    thumpGain.gain.linearRampToValueAtTime(0.045 * vel, now + 0.008);
    thumpGain.gain.linearRampToValueAtTime(0, now + 0.03);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(voiceGain);

    // Start & schedule stop cleanly AFTER reaching true 0
    osc1.start(now);
    oscBody.start(now);
    osc2.start(now);
    osc3.start(now);
    hammerSource.start(now);
    thumpOsc.start(now);

    osc1.stop(stopTime);
    oscBody.stop(stopTime);
    osc2.stop(stopTime);
    osc3.stop(stopTime);
    hammerSource.stop(now + 0.04);
    thumpOsc.stop(now + 0.042);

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
          oscBody.stop(hardStop);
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
        oscBody.disconnect();
        osc2.disconnect();
        osc3.disconnect();
        g1.disconnect();
        gBody.disconnect();
        g2.disconnect();
        g3.disconnect();
        hammerSource.disconnect();
        hammerFilter.disconnect();
        hammerGain.disconnect();
        thumpOsc.disconnect();
        thumpGain.disconnect();
        voiceFilter.disconnect();
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  private createHammerNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.05));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Gentle envelope baked into short noise buffer
      const decay = 1 - i / length;
      data[i] = (Math.random() * 2 - 1) * decay;
    }
    return buffer;
  }

  private createStudioRoomImpulse(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const decay = Math.pow(1 - progress, 2.7);
        const white = Math.random() * 2 - 1;
        // One-pole lowpass smoothing for warm studio wood reflections
        prev = prev * 0.65 + white * 0.35;
        data[i] = prev * decay * 0.55;
      }
    }

    return impulse;
  }
}
