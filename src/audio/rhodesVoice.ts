import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  AUDIO_SILENCE_FLOOR,
  MAX_NOTE_GAIN,
  MAX_POLYPHONY,
  getPianoBus,
  getSafeStartTime,
} from './audioBuses';
import { noteNameToFrequency } from './acousticPianoVoice';

/**
 * Clean, mobile-stable polyphonic voice synthesizer following the
 * "Teclado Musical — Sala de Máquinas" voice-management pattern:
 *
 * - Routes voices through envelope and shared piano low-pass filter into the master compressor bus.
 * - Maximum polyphony capped at 10 voices (`MAX_POLYPHONY`).
 * - Voice stealing prioritizes releasing the oldest already-released/sustaining notes first,
 *   then falls back to the oldest active note.
 * - Closes notes cleanly with `exponentialRampToValueAtTime(0.0001, now + release)` and
 *   `stop(now + release + 0.025)` with full node disconnection in `onended`.
 */

export type SynthTimbreMode = 'rhodes' | 'acoustic';

interface ActiveVoice {
  startedAt: number;
  releaseStartAt: number;
  isReleased: boolean;
  hardStopTime: number;
  stopAt: (cutTime: number, releaseSec?: number) => void;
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
      voice.stopAt(now, AUDIO_FADE_OUT_SEC);
    }
  }

  private pruneFinishedVoices(currentTime: number): void {
    if (this.activeVoices.length === 0) return;
    this.activeVoices = this.activeVoices.filter((v) => v.hardStopTime > currentTime);
  }

  /**
   * Selects the best voice to steal when polyphony reaches MAX_POLYPHONY (10):
   * 1) Prioritize the oldest voice already in its release/sustain tail (`isReleased` or past `releaseStartAt`).
   * 2) Otherwise steal the oldest active voice (`startedAt`).
   */
  private pickVoiceToSteal(now: number): ActiveVoice | null {
    if (this.activeVoices.length === 0) return null;

    let bestIndex = -1;
    let bestIsReleased = false;
    let oldestStart = Infinity;

    for (let i = 0; i < this.activeVoices.length; i++) {
      const voice = this.activeVoices[i];
      const released = voice.isReleased || now >= voice.releaseStartAt;

      if (bestIndex === -1) {
        bestIndex = i;
        bestIsReleased = released;
        oldestStart = voice.startedAt;
        continue;
      }

      if (released && !bestIsReleased) {
        bestIndex = i;
        bestIsReleased = true;
        oldestStart = voice.startedAt;
      } else if (released === bestIsReleased && voice.startedAt < oldestStart) {
        bestIndex = i;
        oldestStart = voice.startedAt;
      }
    }

    if (bestIndex === -1) return null;
    const [stolen] = this.activeVoices.splice(bestIndex, 1);
    return stolen ?? null;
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

    while (this.activeVoices.length >= MAX_POLYPHONY) {
      const victim = this.pickVoiceToSteal(t0);
      if (!victim) break;
      victim.stopAt(t0, AUDIO_FADE_OUT_SEC);
    }

    const clampedVel = Math.max(0.25, Math.min(1, velocity));
    const peakGain = Math.min(MAX_NOTE_GAIN, MAX_NOTE_GAIN * (0.48 + 0.52 * clampedVel));

    const holdSec = Math.max(0.06, Math.min(3.2, Number.isFinite(durationSec) ? durationSec : 0.6));
    const tAttackEnd = t0 + AUDIO_FADE_IN_SEC;
    const tReleaseStart = Math.max(tAttackEnd + 0.02, t0 + holdSec);
    const naturalReleaseSec = timbre === 'acoustic' ? 0.14 : 0.18;
    const tReleaseEnd = tReleaseStart + naturalReleaseSec;
    const hardStopTime = tReleaseEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
    const sustainGain = Math.max(AUDIO_SILENCE_FLOOR, peakGain * 0.36);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(AUDIO_SILENCE_FLOOR, t0);
    voiceGain.gain.linearRampToValueAtTime(peakGain, tAttackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(sustainGain, tReleaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, tReleaseEnd);
    voiceGain.connect(this.pianoBus);

    // Lightweight 2-oscillator synthesis (sine + triangle, weights sum to 1.0)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    if (timbre === 'acoustic') {
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.64, t0);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.36, t0);
    } else {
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

    // Analytical instantaneous gain evaluator for click-free exponential voice stealing on iOS/Android
    const evaluateGainAt = (t: number): number => {
      if (t <= t0) return AUDIO_SILENCE_FLOOR;
      if (t < tAttackEnd) {
        const frac = (t - t0) / (tAttackEnd - t0);
        return AUDIO_SILENCE_FLOOR + (peakGain - AUDIO_SILENCE_FLOOR) * frac;
      }
      if (t < tReleaseStart) {
        const frac = (t - tAttackEnd) / (tReleaseStart - tAttackEnd);
        return peakGain * Math.pow(sustainGain / peakGain, frac);
      }
      if (t < tReleaseEnd) {
        const frac = (t - tReleaseStart) / (tReleaseEnd - tReleaseStart);
        return sustainGain * Math.pow(AUDIO_SILENCE_FLOOR / sustainGain, frac);
      }
      return AUDIO_SILENCE_FLOOR;
    };

    let stopped = false;
    const voiceHandle: ActiveVoice = {
      startedAt: t0,
      releaseStartAt: tReleaseStart,
      isReleased: false,
      hardStopTime,
      stopAt: (cutTime: number, releaseSec = AUDIO_FADE_OUT_SEC) => {
        if (stopped) return;
        stopped = true;
        voiceHandle.isReleased = true;

        const now = Math.max(ctx.currentTime, cutTime);
        const safeRelease = Math.max(0.015, releaseSec);
        const currentAmp = Math.max(AUDIO_SILENCE_FLOOR, evaluateGainAt(now));
        const fadeEnd = now + safeRelease;
        const safeStop = fadeEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
        voiceHandle.hardStopTime = safeStop;

        try {
          voiceGain.gain.cancelScheduledValues(now);
          voiceGain.gain.setValueAtTime(currentAmp, now);
          voiceGain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, fadeEnd);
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
      voiceHandle.isReleased = true;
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
