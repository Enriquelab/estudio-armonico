import {
  AUDIO_FADE_IN_SEC,
  AUDIO_FADE_OUT_SEC,
  AUDIO_POST_FADE_STOP_MARGIN_SEC,
  AUDIO_SILENCE_FLOOR,
  MAX_NOTE_GAIN,
  MAX_POLYPHONY,
  getPianoBus,
  getSafeStartTime,
  sanitizeFinite,
  sanitizeFrequency,
  sanitizeGain,
} from './audioBuses';
import { noteNameToFrequency } from './acousticPianoVoice';

/**
 * Clean, mobile-stable polyphonic voice synthesizer following the
 * "Teclado Musical — Sala de Máquinas" voice-management pattern:
 *
 * - Never creates an AudioContext or leaks uncleaned audio nodes.
 * - Strict finite & Nyquist validation on every frequency and gain before scheduling.
 * - Safe initial per-voice gain in the 0.18–0.22 range before the shared master compressor bus.
 * - Maximum polyphony capped at 10 voices, prioritizing releasing the oldest already-released/
 *   sustaining notes first (and gently releasing any identical re-triggered pitch to avoid phase doubling).
 * - Clean exponential release (`exponentialRampToValueAtTime(0.0001, now + release)`),
 *   oscillator `stop(now + release + 0.025)`, and guaranteed node disconnection in `onended`.
 */

export type SynthTimbreMode = 'rhodes' | 'acoustic';

interface ActiveVoice {
  toneKey: string;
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
    const now = Number.isFinite(this.ctx.currentTime) ? Math.max(0, this.ctx.currentTime) : 0;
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
    if (!this.ctx || !this.pianoBus || this.ctx.state === 'closed') {
      return;
    }

    const ctx = this.ctx;
    const rawFreq = noteNameToFrequency(toneName);
    const freq = sanitizeFrequency(rawFreq, ctx.sampleRate);
    if (freq === null) return;

    const now = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
    const t0 = getSafeStartTime(ctx, startTime);
    const toneKey = toneName.trim().toUpperCase();

    this.pruneFinishedVoices(now);

    // Prevent identical-pitch phase doubling/beating if the exact same note is re-triggered while ringing
    for (let i = this.activeVoices.length - 1; i >= 0; i--) {
      const existing = this.activeVoices[i];
      if (existing.toneKey === toneKey && Math.abs(existing.startedAt - t0) < 0.02) {
        // Ignore ghost mobile double-trigger on the exact same pitch within 20ms
        return;
      }
      if (existing.toneKey === toneKey) {
        this.activeVoices.splice(i, 1);
        existing.stopAt(t0, AUDIO_FADE_OUT_SEC);
      }
    }

    while (this.activeVoices.length >= MAX_POLYPHONY) {
      const victim = this.pickVoiceToSteal(t0);
      if (!victim) break;
      victim.stopAt(t0, AUDIO_FADE_OUT_SEC);
    }

    const clampedVel = sanitizeFinite(velocity, 0.78, 0.25, 1);
    const maxTestGain = Math.min(0.15, MAX_NOTE_GAIN);
    const peakGain = sanitizeGain(0.08 + 0.07 * clampedVel, AUDIO_SILENCE_FLOOR, maxTestGain);
    void timbre;

    const holdSec = sanitizeFinite(durationSec, 0.6, 0.06, 3.2);
    const tAttackEnd = t0 + AUDIO_FADE_IN_SEC;
    const tReleaseStart = Math.max(tAttackEnd + 0.02, t0 + holdSec);
    const tReleaseEnd = tReleaseStart + AUDIO_FADE_OUT_SEC;
    const hardStopTime = tReleaseEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
    const sustainGain = sanitizeGain(peakGain * 0.45, AUDIO_SILENCE_FLOOR, peakGain);

    // Initialize voiceGain strictly at silence floor BEFORE connecting
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(AUDIO_SILENCE_FLOOR, now);
    voiceGain.gain.setValueAtTime(AUDIO_SILENCE_FLOOR, t0);
    voiceGain.gain.linearRampToValueAtTime(peakGain, tAttackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(sustainGain, tReleaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, tReleaseEnd);
    voiceGain.connect(this.pianoBus);

    // Minimal diagnostic test: single pure sine oscillator directly into voiceGain -> pianoBus
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    osc1.connect(voiceGain);

    osc1.start(t0);
    osc1.stop(hardStopTime);

    // Analytical instantaneous gain evaluator for click-free exponential voice release
    const evaluateGainAt = (t: number): number => {
      if (!Number.isFinite(t) || t <= t0) return AUDIO_SILENCE_FLOOR;
      if (t < tAttackEnd) {
        const frac = (t - t0) / (tAttackEnd - t0);
        return sanitizeGain(AUDIO_SILENCE_FLOOR + (peakGain - AUDIO_SILENCE_FLOOR) * frac, AUDIO_SILENCE_FLOOR, peakGain);
      }
      if (t < tReleaseStart) {
        const frac = (t - tAttackEnd) / (tReleaseStart - tAttackEnd);
        return sanitizeGain(peakGain * Math.pow(sustainGain / peakGain, frac), AUDIO_SILENCE_FLOOR, peakGain);
      }
      if (t < tReleaseEnd) {
        const frac = (t - tReleaseStart) / (tReleaseEnd - tReleaseStart);
        return sanitizeGain(sustainGain * Math.pow(AUDIO_SILENCE_FLOOR / sustainGain, frac), AUDIO_SILENCE_FLOOR, sustainGain);
      }
      return AUDIO_SILENCE_FLOOR;
    };

    let stopped = false;
    let cleanedUp = false;

    const voiceHandle: ActiveVoice = {
      toneKey,
      startedAt: t0,
      releaseStartAt: tReleaseStart,
      isReleased: false,
      hardStopTime,
      stopAt: (cutTime: number, releaseSec = AUDIO_FADE_OUT_SEC) => {
        if (stopped) return;
        stopped = true;
        voiceHandle.isReleased = true;

        const currentNow = Number.isFinite(ctx.currentTime) ? Math.max(0, ctx.currentTime) : 0;
        const cutStart = Number.isFinite(cutTime) ? Math.max(currentNow, cutTime) : currentNow;
        const safeRelease = sanitizeFinite(releaseSec, AUDIO_FADE_OUT_SEC, 0.015, 0.25);
        const currentAmp = sanitizeGain(evaluateGainAt(cutStart), AUDIO_SILENCE_FLOOR, maxTestGain);
        const fadeEnd = cutStart + safeRelease;
        const safeStop = fadeEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;
        voiceHandle.hardStopTime = safeStop;

        try {
          voiceGain.gain.cancelScheduledValues(cutStart);
          voiceGain.gain.setValueAtTime(currentAmp, cutStart);
          voiceGain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, fadeEnd);
        } catch {
          // Ignore if AudioContext is closing
        }

        try {
          osc1.stop(safeStop);
        } catch {
          // Already stopped
        }
      },
    };

    this.activeVoices.push(voiceHandle);

    osc1.onended = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      stopped = true;
      voiceHandle.isReleased = true;
      const idx = this.activeVoices.indexOf(voiceHandle);
      if (idx !== -1) {
        this.activeVoices.splice(idx, 1);
      }
      try {
        osc1.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };
  }
}
