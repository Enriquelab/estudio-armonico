import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  getPianoAmbienceSend,
  getRhodesBus,
  getSafeStartTime,
  smoothRampParam,
} from './audioBuses';
import { noteNameToMidi } from './acousticPianoVoice';

/**
 * Ultra-lightweight native Web Audio API polyphonic Rhodes Electric Piano voice generator.
 *
 * Mobile / Android audio-thread stability:
 * - ZERO global effects (no filters, convolvers, compressors, or LFOs) created per note;
 *   all voices feed the single shared rhodesBus + pianoAmbienceSend from audioBuses.ts.
 * - Only 2 lightweight sine oscillators + 2 gain nodes per note (minimum audio-thread CPU).
 * - Conservative per-oscillator base gain so 5-6 note jazz voicings never clip digitally.
 * - Guaranteed 10 ms linear fade-in from 0 and 15 ms linear fade-out to true 0 before stop.
 */

interface ActiveRhodesVoice {
  stopAt: (time: number) => void;
}

export class RhodesVoiceSynth {
  private ctx: BaseAudioContext | null = null;
  private rhodesBus: GainNode | null = null;
  private ambienceSend: GainNode | null = null;
  private activeVoices: Set<ActiveRhodesVoice> = new Set();
  private readonly maxPolyphony = 16;

  public ensureInitialized(rawContext: BaseAudioContext): void {
    if (this.ctx === rawContext && this.rhodesBus && this.ambienceSend) {
      return;
    }

    this.ctx = rawContext;
    this.rhodesBus = getRhodesBus();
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
    startTime?: number,
    velocity = 0.78
  ): void {
    if (!this.ctx || !this.rhodesBus || !this.ambienceSend) {
      return;
    }

    const ctx = this.ctx;
    const t0 = getSafeStartTime(ctx, startTime);
    const vel = Math.max(0.15, Math.min(1, velocity));
    const midi = noteNameToMidi(toneName);
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const registerNorm = Math.max(0, Math.min(1, (midi - 48) / 36));

    // Smooth polyphony cap for Android audio-thread headroom (15 ms fade-out on oldest voice)
    if (this.activeVoices.size >= this.maxPolyphony) {
      const oldest = this.activeVoices.values().next().value;
      if (oldest) {
        oldest.stopAt(t0);
        this.activeVoices.delete(oldest);
      }
    }

    const holdSec = Math.max(0.06, Math.min(4.2, durationSec));
    const attackEnd = t0 + AUDIO_FADE_IN_SEC; // 10 ms smooth fade-in
    const releaseStart = Math.max(attackEnd + 0.02, t0 + holdSec);
    const naturalReleaseSec = 0.48 - registerNorm * 0.12;
    const tailEnd = releaseStart + naturalReleaseSec;
    const finalZeroTime = tailEnd + AUDIO_FADE_OUT_SEC; // 15 ms final ramp to true 0
    const hardStopTime = finalZeroTime + AUDIO_POST_FADE_STOP_MARGIN_SEC;

    // Conservative base gain per oscillator so dense chords never clip digitally
    const voiceGain = ctx.createGain();
    const peakAmp = (0.11 + vel * 0.085) * (1 - registerNorm * 0.12);
    const decayTimeConstant = 1.55 - registerNorm * 0.5;
    const endOfHoldAmp = Math.max(
      0.003,
      peakAmp * Math.exp(-Math.max(0.02, releaseStart - attackEnd) / decayTimeConstant)
    );

    voiceGain.gain.setValueAtTime(0, t0);
    voiceGain.gain.linearRampToValueAtTime(peakAmp, attackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(endOfHoldAmp, releaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, tailEnd);
    voiceGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    voiceGain.connect(this.rhodesBus);
    voiceGain.connect(this.ambienceSend);

    // Lightweight FM Rhodes tine pair: carrier sine + 2x modulator sine
    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, t0);

    const modulator = ctx.createOscillator();
    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2, t0);

    const modGain = ctx.createGain();
    const modPeakHz = freq * (0.85 + vel * 0.65) * (1 - registerNorm * 0.28);
    const modSustainHz = Math.max(1.2, modPeakHz * 0.05);
    const modDecayEnd = Math.max(attackEnd + 0.04, Math.min(releaseStart, attackEnd + 0.32));

    modGain.gain.setValueAtTime(0, t0);
    modGain.gain.linearRampToValueAtTime(modPeakHz, attackEnd);
    modGain.gain.exponentialRampToValueAtTime(modSustainHz, modDecayEnd);
    modGain.gain.linearRampToValueAtTime(0, finalZeroTime);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(voiceGain);

    carrier.start(t0);
    modulator.start(t0);

    carrier.stop(hardStopTime);
    modulator.stop(hardStopTime);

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
          // Already stopped
        }
        try {
          modulator.stop(safeHardStop);
        } catch {
          // Already stopped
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
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }
}
