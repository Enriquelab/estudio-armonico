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
import { noteNameToFrequency, noteNameToMidi } from './acousticPianoVoice';

/**
 * Expressive, mobile-stable polyphonic synthesizer for Estudio Armónico.
 *
 * - Differentiated multi-oscillator harmonic & envelope synthesis for:
 *     * 'rhodes': warm electric fundamental + silky reed body + delicate tine/bell attack shimmer
 *     * 'acoustic': defined percussive string core + mellowing 2nd harmonic + crisp hammer-strike 3rd harmonic
 * - Enforces MAX_POLYPHONY (10) with smart voice stealing (oldest released/sustained voices first)
 *   and same-pitch re-trigger damping.
 * - Uses AUDIO_SILENCE_FLOOR (0.0001) on all exponential ramps, strict finite/Nyquist sanitization,
 *   safe pre-bus gain ceilings, and guaranteed node disconnection in onended.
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
    const midi = noteNameToMidi(toneName);
    const registerNorm = sanitizeFinite((midi - 48) / 36, 0.5, 0, 1);

    this.pruneFinishedVoices(now);

    // Prevent identical-pitch phase doubling/beating if the exact same note is re-triggered while ringing
    for (let i = this.activeVoices.length - 1; i >= 0; i--) {
      const existing = this.activeVoices[i];
      if (existing.toneKey === toneKey && Math.abs(existing.startedAt - t0) < 0.02) {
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
    const registerScale = 1 - registerNorm * 0.14;
    const peakGain = sanitizeGain(
      (0.078 + 0.072 * clampedVel) * registerScale,
      AUDIO_SILENCE_FLOOR,
      MAX_NOTE_GAIN
    );

    const holdSec = sanitizeFinite(durationSec, 0.65, 0.06, 3.2);
    const attackSec = timbre === 'acoustic' ? Math.min(AUDIO_FADE_IN_SEC, 0.01) : AUDIO_FADE_IN_SEC;
    const tAttackEnd = t0 + attackSec;
    const tReleaseStart = Math.max(tAttackEnd + 0.025, t0 + holdSec);

    const naturalReleaseSec =
      timbre === 'acoustic'
        ? Math.max(AUDIO_FADE_OUT_SEC, 0.15 - registerNorm * 0.04)
        : Math.max(AUDIO_FADE_OUT_SEC, 0.24 - registerNorm * 0.06);
    const tReleaseEnd = tReleaseStart + naturalReleaseSec;
    const hardStopTime = tReleaseEnd + AUDIO_POST_FADE_STOP_MARGIN_SEC;

    // Natural decay during hold: acoustic decays slightly faster in treble, Rhodes sustains more fluidly
    const decayTimeConstant =
      timbre === 'acoustic'
        ? Math.max(0.55, 1.45 - registerNorm * 0.65)
        : Math.max(0.85, 2.05 - registerNorm * 0.55);
    const sustainFactor = Math.exp(-Math.max(0.02, tReleaseStart - tAttackEnd) / decayTimeConstant);
    const sustainGain = sanitizeGain(
      peakGain * sanitizeFinite(sustainFactor, 0.45, 0.12, 0.88),
      AUDIO_SILENCE_FLOOR,
      peakGain
    );

    // Master voice envelope initialized strictly at AUDIO_SILENCE_FLOOR BEFORE connecting
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(AUDIO_SILENCE_FLOOR, now);
    voiceGain.gain.setValueAtTime(AUDIO_SILENCE_FLOOR, t0);
    voiceGain.gain.linearRampToValueAtTime(peakGain, tAttackEnd);
    voiceGain.gain.exponentialRampToValueAtTime(sustainGain, tReleaseStart);
    voiceGain.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, tReleaseEnd);
    voiceGain.connect(this.pianoBus);

    // Multi-oscillator differentiated synthesis (harmonic mix weights sum <= 1.0)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();

    if (timbre === 'acoustic') {
      // Acoustic Grand Piano: defined string core + mellowing 2nd harmonic + percussive 3rd-harmonic strike
      const h2Freq = sanitizeFrequency(freq * 2, ctx.sampleRate);
      const h3Freq = sanitizeFrequency(freq * 3, ctx.sampleRate);

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.56, now);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(h2Freq ?? freq, t0);
      osc2.detune.setValueAtTime(1.2, t0);
      const h2Peak = sanitizeGain(
        h2Freq && h2Freq > freq ? 0.28 * (1 - registerNorm * 0.24) : AUDIO_SILENCE_FLOOR,
        AUDIO_SILENCE_FLOOR,
        0.3
      );
      const h2Floor = sanitizeGain(h2Peak * 0.18, AUDIO_SILENCE_FLOOR, h2Peak);
      const h2DecayEnd = Math.max(tAttackEnd + 0.04, t0 + Math.min(holdSec * 0.72, 1.05));
      g2.gain.setValueAtTime(h2Peak, now);
      g2.gain.setValueAtTime(h2Peak, tAttackEnd);
      g2.gain.exponentialRampToValueAtTime(h2Floor, h2DecayEnd);

      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(h3Freq ?? freq, t0);
      osc3.detune.setValueAtTime(-1.4, t0);
      const h3Peak = sanitizeGain(
        h3Freq && h3Freq > freq * 1.5
          ? 0.16 * (0.62 + 0.38 * clampedVel) * (1 - registerNorm * 0.38)
          : AUDIO_SILENCE_FLOOR,
        AUDIO_SILENCE_FLOOR,
        0.18
      );
      const h3DecayEnd = Math.max(tAttackEnd + 0.03, Math.min(tReleaseStart, tAttackEnd + 0.14));
      g3.gain.setValueAtTime(h3Peak, now);
      g3.gain.setValueAtTime(h3Peak, tAttackEnd);
      g3.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, h3DecayEnd);
    } else {
      // Fender Rhodes Electric Piano: warm sine body + subtle triangle reed warmth + gentle bell/tine shimmer
      const tineFreq =
        sanitizeFrequency(freq * 3, ctx.sampleRate) ??
        sanitizeFrequency(freq * 2, ctx.sampleRate);

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.68, now);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq, t0);
      osc2.detune.setValueAtTime(0.8, t0);
      const bodyPeak = sanitizeGain(0.2 * (1 - registerNorm * 0.22), AUDIO_SILENCE_FLOOR, 0.22);
      const bodySustain = sanitizeGain(bodyPeak * 0.32, AUDIO_SILENCE_FLOOR, bodyPeak);
      const bodyDecayEnd = Math.max(tAttackEnd + 0.05, Math.min(tReleaseStart, tAttackEnd + 0.75));
      g2.gain.setValueAtTime(bodyPeak, now);
      g2.gain.setValueAtTime(bodyPeak, tAttackEnd);
      g2.gain.exponentialRampToValueAtTime(bodySustain, bodyDecayEnd);

      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(tineFreq ?? freq, t0);
      osc3.detune.setValueAtTime(-1.1, t0);
      const tinePeak = sanitizeGain(
        tineFreq && tineFreq > freq * 1.5
          ? 0.12 * (0.58 + 0.42 * clampedVel) * (1 - registerNorm * 0.32)
          : AUDIO_SILENCE_FLOOR,
        AUDIO_SILENCE_FLOOR,
        0.14
      );
      const tineDecayEnd = Math.max(tAttackEnd + 0.035, Math.min(tReleaseStart, tAttackEnd + 0.19));
      g3.gain.setValueAtTime(tinePeak, now);
      g3.gain.setValueAtTime(tinePeak, tAttackEnd);
      g3.gain.exponentialRampToValueAtTime(AUDIO_SILENCE_FLOOR, tineDecayEnd);
    }

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(voiceGain);
    g2.connect(voiceGain);
    g3.connect(voiceGain);

    osc1.start(t0);
    osc2.start(t0);
    osc3.start(t0);
    osc1.stop(hardStopTime);
    osc2.stop(hardStopTime);
    osc3.stop(hardStopTime);

    // Analytical instantaneous gain evaluator for click-free exponential voice stealing/release
    const evaluateGainAt = (t: number): number => {
      if (!Number.isFinite(t) || t <= t0) return AUDIO_SILENCE_FLOOR;
      if (t < tAttackEnd) {
        const frac = (t - t0) / (tAttackEnd - t0);
        return sanitizeGain(
          AUDIO_SILENCE_FLOOR + (peakGain - AUDIO_SILENCE_FLOOR) * frac,
          AUDIO_SILENCE_FLOOR,
          peakGain
        );
      }
      if (t < tReleaseStart) {
        const frac = (t - tAttackEnd) / (tReleaseStart - tAttackEnd);
        return sanitizeGain(
          peakGain * Math.pow(sustainGain / peakGain, frac),
          AUDIO_SILENCE_FLOOR,
          peakGain
        );
      }
      if (t < tReleaseEnd) {
        const frac = (t - tReleaseStart) / (tReleaseEnd - tReleaseStart);
        return sanitizeGain(
          sustainGain * Math.pow(AUDIO_SILENCE_FLOOR / sustainGain, frac),
          AUDIO_SILENCE_FLOOR,
          sustainGain
        );
      }
      return AUDIO_SILENCE_FLOOR;
    };

    let stopped = false;
    let cleanedUp = false;
    let endedCount = 0;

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
        const currentAmp = sanitizeGain(
          evaluateGainAt(cutStart),
          AUDIO_SILENCE_FLOOR,
          MAX_NOTE_GAIN
        );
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
        try {
          osc2.stop(safeStop);
        } catch {
          // Already stopped
        }
        try {
          osc3.stop(safeStop);
        } catch {
          // Already stopped
        }
      },
    };

    this.activeVoices.push(voiceHandle);

    const handleOscEnded = () => {
      endedCount += 1;
      if (endedCount < 3 || cleanedUp) return;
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
        osc2.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        osc3.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        g1.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        g2.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        g3.disconnect();
      } catch {
        // Already disconnected
      }
      try {
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };

    osc1.onended = handleOscEnded;
    osc2.onended = handleOscEnded;
    osc3.onended = handleOscEnded;
  }
}
