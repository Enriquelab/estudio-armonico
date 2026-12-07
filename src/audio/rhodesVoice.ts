import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  getPianoBus,
  getSafeStartTime,
  smoothRampParam,
} from './audioBuses';
import { noteNameToMidi } from './acousticPianoVoice';

/**
 * Native Web Audio API polyphonic Rhodes Electric Piano synthesizer.
 *
 * Built specifically to eliminate clicks/pops on Google Chrome for Mobile:
 * - Dedicated per-voice nodes (re-triggering the same pitch in common-tone chords NEVER
 *   forces an abrupt setValueAtTime(0) reset on an active voice).
 * - Guaranteed 10 ms linear fade-in from true 0 on every voice & FM tine modulator.
 * - Guaranteed 15 ms linear fade-out to true 0 before stopping/disconnecting any oscillator,
 *   both on natural release and on early stop / releaseAll() / polyphony stealing.
 * - Uses the single shared AudioContext and pianoBus from audioBuses.ts.
 */

interface ActiveRhodesVoice {
  stopAt: (time: number) => void;
}

export class RhodesVoiceSynth {
  private ctx: BaseAudioContext | null = null;
  private dryGain: GainNode | null = null;
  private wetSendGain: GainNode | null = null;
  private tremoloLfo: OscillatorNode | null = null;
  private activeVoices: Set<ActiveRhodesVoice> = new Set();
  private readonly maxPolyphony = 28;

  public ensureInitialized(rawContext: BaseAudioContext): void {
    if (this.ctx === rawContext && this.dryGain && this.wetSendGain) {
      return;
    }

    // Stop previous LFO cleanly if context ever changed
    if (this.tremoloLfo) {
      try {
        this.tremoloLfo.stop();
        this.tremoloLfo.disconnect();
      } catch {
        // Ignore
      }
      this.tremoloLfo = null;
    }

    this.ctx = rawContext;
    const now = rawContext.currentTime;
    const pianoBus = getPianoBus();

    // Soft studio limiter/compressor so dense mobile chords never clip > 0 dBFS
    const compressor = rawContext.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(16, now);
    compressor.ratio.setValueAtTime(3.6, now);
    compressor.attack.setValueAtTime(0.005, now);
    compressor.release.setValueAtTime(0.18, now);

    // Warm Rhodes cabinet lowpass & subtle low-mid warmth
    const toneLowpass = rawContext.createBiquadFilter();
    toneLowpass.type = 'lowpass';
    toneLowpass.frequency.setValueAtTime(3200, now);
    toneLowpass.Q.setValueAtTime(0.65, now);

    const warmthShelf = rawContext.createBiquadFilter();
    warmthShelf.type = 'lowshelf';
    warmthShelf.frequency.setValueAtTime(220, now);
    warmthShelf.gain.setValueAtTime(2.2, now);

    // Subtle vintage Rhodes tremolo (continuous sine LFO on persistent stage — zero clicks)
    const tremoloGain = rawContext.createGain();
    tremoloGain.gain.setValueAtTime(0.91, now);

    const tremoloLfo = rawContext.createOscillator();
    tremoloLfo.type = 'sine';
    tremoloLfo.frequency.setValueAtTime(4.1, now);

    const tremoloDepth = rawContext.createGain();
    tremoloDepth.gain.setValueAtTime(0.085, now);

    tremoloLfo.connect(tremoloDepth);
    tremoloDepth.connect(tremoloGain.gain);
    tremoloLfo.start(now);
    this.tremoloLfo = tremoloLfo;

    // Gentle studio room ambience
    const dryGain = rawContext.createGain();
    dryGain.gain.setValueAtTime(0.86, now);

    const wetSendGain = rawContext.createGain();
    wetSendGain.gain.setValueAtTime(0.2, now);

    const convolver = rawContext.createConvolver();
    convolver.buffer = this.createRhodesRoomImpulse(rawContext, 1.65);

    const reverbDamping = rawContext.createBiquadFilter();
    reverbDamping.type = 'lowpass';
    reverbDamping.frequency.setValueAtTime(2500, now);

    const trimGain = rawContext.createGain();
    trimGain.gain.setValueAtTime(0.92, now);

    dryGain.connect(toneLowpass);
    wetSendGain.connect(convolver);
    convolver.connect(reverbDamping);
    reverbDamping.connect(toneLowpass);

    toneLowpass.connect(warmthShelf);
    warmthShelf.connect(tremoloGain);
    tremoloGain.connect(compressor);
    compressor.connect(trimGain);
    trimGain.connect(pianoBus);

    this.dryGain = dryGain;
    this.wetSendGain = wetSendGain;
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
    startTime?: number,
    velocity = 0.78
  ): void {
    if (!this.ctx || !this.dryGain || !this.wetSendGain) {
      return;
    }

    const ctx = this.ctx;
    const t0 = getSafeStartTime(ctx, startTime);
    const vel = Math.max(0.15, Math.min(1, velocity));
    const midi = noteNameToMidi(toneName);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const registerNorm = Math.max(0, Math.min(1, (midi - 48) / 36));

    // Smooth polyphony management: fade out oldest voice over 15 ms before releasing
    if (this.activeVoices.size >= this.maxPolyphony) {
      const oldest = this.activeVoices.values().next().value;
      if (oldest) {
        oldest.stopAt(t0);
        this.activeVoices.delete(oldest);
      }
    }

    const holdSec = Math.max(0.06, Math.min(4.5, durationSec));
    const attackEnd = t0 + AUDIO_FADE_IN_SEC; // 10 ms smooth fade-in
    const releaseStart = Math.max(attackEnd + 0.02, t0 + holdSec);
    const naturalReleaseSec = 0.55 - registerNorm * 0.14;
    const tailEnd = releaseStart + naturalReleaseSec;
    const finalZeroTime = tailEnd + AUDIO_FADE_OUT_SEC; // 15 ms final ramp to true 0
    const hardStopTime = finalZeroTime + AUDIO_POST_FADE_STOP_MARGIN_SEC;

    // 1. Voice master gain envelope (starts at true 0, 10 ms fade-in, warm decay, 15 ms fade-out to true 0)
    const voiceGain = ctx.createGain();
    const peakAmp = (0.16 + vel * 0.14) * (1 - registerNorm * 0.14);
    const decayTimeConstant = 1.65 - registerNorm * 0.55;
    const endOfHoldAmp = Math.max(
      0.004,
      peakAmp * Math.exp(-Math.max(0.02, releaseStart - attackEnd) / decayTimeConstant)
    );

    voiceGain.gain.setValueAtTime(0, t0);
    voiceGain.gain.linearRampToValueAtTime(peakAmp, attackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(endOfHoldAmp, releaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    voiceGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    voiceGain.connect(this.dryGain);
    voiceGain.connect(this.wetSendGain);

    // 2. FM Carrier (warm sine body) + FM Tine Modulator (harmonicity 2, gentle tine bark)
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t0);

    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2, t0);

    // FM modulation depth (Hz) fades in smoothly over 10 ms so there is zero phase-jump click
    const modGain = ctx.createGain();
    const modPeakHz = freq * (0.95 + vel * 0.72) * (1 - registerNorm * 0.28);
    const modSustainHz = Math.max(1.5, modPeakHz * 0.05);
    const modDecayEnd = Math.min(releaseStart, attackEnd + 0.34);

    modGain.gain.setValueAtTime(0, t0);
    modGain.gain.linearRampToValueAtTime(modPeakHz, attackEnd);
    modGain.gain.exponentialRampToValueAtTime(modSustainHz, Math.max(attackEnd + 0.04, modDecayEnd));
    modGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    // 3. Soft Rhodes bell overtone (gentle 3rd partial that decays quickly for electric-piano shimmer)
    const bellOsc = ctx.createOscillator();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(freq * 3, t0);
    bellOsc.detune.setValueAtTime(1.4, t0);

    const bellGain = ctx.createGain();
    const bellPeak = 0.045 * vel * (1 - registerNorm * 0.42);
    const safeBellDecayEnd = Math.max(attackEnd + 0.04, Math.min(releaseStart, attackEnd + 0.28));
    const bellZeroTime = safeBellDecayEnd + AUDIO_FADE_OUT_SEC;

    bellGain.gain.setValueAtTime(0, t0);
    bellGain.gain.linearRampToValueAtTime(Math.max(0.001, bellPeak), attackEnd);
    bellGain.gain.exponentialRampToValueAtTime(0.0005, safeBellDecayEnd);
    bellGain.gain.linearRampToValueAtTime(0, bellZeroTime);

    carrier.connect(voiceGain);
    bellOsc.connect(bellGain);
    bellGain.connect(voiceGain);

    carrier.start(t0);
    modulator.start(t0);
    bellOsc.start(t0);

    carrier.stop(hardStopTime);
    modulator.stop(hardStopTime);
    bellOsc.stop(Math.min(hardStopTime, bellZeroTime + AUDIO_POST_FADE_STOP_MARGIN_SEC));

    let stopped = false;
    const handle: ActiveRhodesVoice = {
      stopAt: (cutTime: number) => {
        if (stopped) return;
        stopped = true;
        const fadeEnd = smoothRampParam(voiceGain.gain, ctx, 0, AUDIO_FADE_OUT_SEC, cutTime);
        const safeHardStop = fadeEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
        try {
          carrier.stop(safeHardStop);
        } catch {
          // Already scheduled/stopped
        }
        try {
          modulator.stop(safeHardStop);
        } catch {
          // Already scheduled/stopped
        }
        try {
          bellOsc.stop(safeHardStop);
        } catch {
          // Already scheduled/stopped
        }
      },
    };

    this.activeVoices.add(handle);

    carrier.onended = () => {
      stopped = true;
      this.activeVoices.delete(handle);
      try {
        carrier.disconnect();
        modulator.disconnect();
        modGain.disconnect();
        bellOsc.disconnect();
        bellGain.disconnect();
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }

  private createRhodesRoomImpulse(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const impulse = ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        // Soft onset fade on impulse buffer too so convolution tail is velvety smooth
        const onset = Math.min(1, i / Math.max(1, sampleRate * 0.008));
        const decay = Math.pow(1 - progress, 2.5);
        const white = Math.random() * 2 - 1;
        prev = prev * 0.7 + white * 0.3;
        data[i] = prev * onset * decay * 0.52;
      }
    }

    return impulse;
  }
}
