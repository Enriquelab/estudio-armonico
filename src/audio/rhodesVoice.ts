import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  MAX_NOTE_GAIN,
  MAX_POLYPHONY,
  getPianoBus,
  getSafeStartTime,
} from './audioBuses';
import { noteNameToFrequency } from './acousticPianoVoice';

/**
 * Clean, mobile-first native Web Audio API polyphonic voice synthesizer
 * engineered for distortion-free playback on iOS (WebKit/Safari) and Android Chrome.
 *
 * Strict rules enforced:
 * - At most 2 simple oscillators per note (sine + soft triangle) feeding the single shared
 *   moderate low-pass filter on pianoBus (ZERO WaveShaperNode, ZERO FM, ZERO per-note effects).
 * - Strict 6-voice simultaneous polyphony cap, cleanly recycling the oldest voice.
 * - Individual note gain strictly capped at <= 0.12 (so a 5-note chord never exceeds 0.60).
 * - Pure linearRampToValueAtTime envelopes: 0.01s fade-in and 0.02s fade-out.
 */

export type SynthTimbreMode = 'rhodes' | 'acoustic';

interface ActiveVoice {
  hardStopTime: number;
  stopAt: (cutTime: number) => void;
}

export class MobilePolySynth {
  private ctx: AudioContext | null = null;
  private pianoBus: GainNode | null = null;
  private activeVoices: ActiveVoice[] = [];

  public ensureInitialized(ctx: AudioContext): void {
    if (this.ctx === ctx && this.pianoBus) {
      return;
    }
    this.ctx = ctx;
    this.pianoBus = getPianoBus();
  }

  public releaseAll(): void {
    if (!this.ctx) {
      this.activeVoices = [];
      return;
    }
    const now = this.ctx.currentTime;
    const voicesToStop = this.activeVoices;
    this.activeVoices = [];
    for (const voice of voicesToStop) {
      voice.stopAt(now);
    }
  }

  private pruneFinishedVoices(currentTime: number): void {
    if (this.activeVoices.length === 0) return;
    this.activeVoices = this.activeVoices.filter((v) => v.hardStopTime > currentTime);
  }

  public triggerNote(
    toneName: string,
    durationSec: number,
    startTime: number,
    velocity = 0.78,
    timbre: SynthTimbreMode = 'rhodes'
  ): void {
    if (!this.ctx || !this.pianoBus) {
      return;
    }

    const ctx = this.ctx;
    const t0 = getSafeStartTime(ctx, startTime);
    const freq = noteNameToFrequency(toneName);
    if (!Number.isFinite(freq) || freq <= 0) return;

    this.pruneFinishedVoices(ctx.currentTime);

    // Strict 6-voice polyphony cap: recycle the oldest voice with a clean 0.02s fade-out
    while (this.activeVoices.length >= MAX_POLYPHONY) {
      const oldest = this.activeVoices.shift();
      if (oldest) {
        oldest.stopAt(t0);
      }
    }

    const clampedVel = Math.max(0.25, Math.min(1, velocity));
    // Strict ceiling: individual note gain NEVER exceeds 0.12 (5 notes <= 0.60)
    const peakGain = Math.min(MAX_NOTE_GAIN, MAX_NOTE_GAIN * (0.48 + 0.52 * clampedVel));

    const holdSec = Math.max(0.06, Math.min(3.0, Number.isFinite(durationSec) ? durationSec : 0.6));
    const tAttackEnd = t0 + AUDIO_FADE_IN_SEC; // exact 0.01s linear fade-in
    const tDecayEnd = Math.max(tAttackEnd + 0.02, t0 + holdSec);
    const tReleaseEnd = tDecayEnd + 0.08; // release suave de 80 ms
    const hardStopTime = tReleaseEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
    const endHoldGain = peakGain * 0.28;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0, t0);
    voiceGain.gain.linearRampToValueAtTime(peakGain, tAttackEnd);
    voiceGain.gain.linearRampToValueAtTime(endHoldGain, tDecayEnd);
    voiceGain.gain.linearRampToValueAtTime(0, tReleaseEnd);
    voiceGain.connect(this.pianoBus);

    // Two simple, clean oscillators whose mix weights sum to 1.0 (guaranteeing output <= peakGain)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    if (timbre === 'acoustic') {
      // Clear acoustic piano blend: warm triangle fundamental + gentle octave sine
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.65, t0);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.35, t0);
    } else {
      // Warm Rhodes electric piano blend: smooth sine fundamental + soft triangle body
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.76, t0);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq, t0);
      g2.gain.setValueAtTime(0.24, t0);
    }

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(voiceGain);
    g2.connect(voiceGain);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(hardStopTime);
    osc2.stop(hardStopTime);

    // Analytical piecewise-linear gain evaluator (prevents iOS WebKit AudioParam.value bugs)
    const evaluateGainAt = (t: number): number => {
      if (t <= t0) return 0;
      if (t < tAttackEnd) {
        return peakGain * ((t - t0) / (tAttackEnd - t0));
      }
      if (t < tDecayEnd) {
        const progress = (t - tAttackEnd) / (tDecayEnd - tAttackEnd);
        return peakGain + (endHoldGain - peakGain) * progress;
      }
      if (t < tReleaseEnd) {
        const progress = (t - tDecayEnd) / (tReleaseEnd - tDecayEnd);
        return endHoldGain * (1 - progress);
      }
      return 0;
    };

    let stopped = false;
    const voiceHandle: ActiveVoice = {
      hardStopTime,
      stopAt: (cutTime: number) => {
        if (stopped) return;
        stopped = true;
        const cutStart = Math.max(ctx.currentTime, cutTime);
        const currentAmp = evaluateGainAt(cutStart);
        const fadeEnd = cutStart + AUDIO_FADE_OUT_SEC; // exact 0.02s linear fade-out
        const safeStop = fadeEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
        voiceHandle.hardStopTime = safeStop;

        try {
          voiceGain.gain.cancelScheduledValues(cutStart);
          if (cutStart > t0 && cutStart < tReleaseEnd) {
            // Reconstruye la rampa hasta el punto de corte, sin saltos de volumen
            voiceGain.gain.linearRampToValueAtTime(currentAmp, cutStart);
          } else {
            voiceGain.gain.setValueAtTime(currentAmp, cutStart);
          }
          voiceGain.gain.linearRampToValueAtTime(0, fadeEnd);
        } catch {
          // Ignore if AudioContext is closing
        }

        try {
          osc1.stop(safeStop);
        } catch {
          // Already stopped
        }
        try {
          osc2.stop(safeStop);
        } catch {
          // Already stopped
        }
      },
    };

    this.activeVoices.push(voiceHandle);

    osc1.onended = () => {
      stopped = true;
      const idx = this.activeVoices.indexOf(voiceHandle);
      if (idx !== -1) {
        this.activeVoices.splice(idx, 1);
      }
      try {
        osc1.disconnect();
        osc2.disconnect();
        g1.disconnect();
        g2.disconnect();
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }
}
