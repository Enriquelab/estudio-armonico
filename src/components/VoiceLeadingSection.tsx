import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Ear,
  Eye,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  BridgeExample,
  VOICE_LEADING_PILLARS,
  VoiceLeadingLabAnalysis,
  VLQuizCategoryId,
  VLQuizChallenge,
} from '../music/voiceLeadingPolychords';
import { BaseLetter, VoicedNote } from '../music/theory';

interface VoiceLeadingSectionProps {
  analysis: VoiceLeadingLabAnalysis;
  activeSeqTag: string | null;
  activeStepIdx: number | null;
  onPlaySingleChord: (title: string, subtitle: string, formula: string, notes: VoicedNote[]) => void;
  onPlayProgression: (
    tag: string,
    steps: { title: string; subtitle: string; formula: string; notes: VoicedNote[] }[],
    stepMs?: number
  ) => void;
  onPlayQuizSequence: (
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean
  ) => void;
  onPrepareBlindQuestion: () => void;
  onStopPlayback: () => void;
}

const NOTE_SWATCH_CLASS: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6] text-white',
  D: 'bg-[#2E7D32] border-[#66BB6A] text-white',
  E: 'bg-[#EAB308] border-[#FEF08A] text-[#111318]',
  F: 'bg-[#EA580C] border-[#FDBA74] text-white',
  G: 'bg-[#DC2626] border-[#FCA5A5] text-white',
  A: 'bg-[#9333EA] border-[#D8B4FE] text-white',
  B: 'bg-[#FF80AB] border-[#FFC1D6] text-[#111318]',
};

const HATCH_CLASS: Record<BaseLetter, string> = {
  C: 'accidental-hatch-dark',
  D: 'accidental-hatch-dark',
  E: 'accidental-hatch-light',
  F: 'accidental-hatch-dark',
  G: 'accidental-hatch-dark',
  A: 'accidental-hatch-dark',
  B: 'accidental-hatch-light',
};

const VL_CONTRAST_HINTS: Record<VLQuizCategoryId, string> = {
  'dim-passing':
    'El disminuido de paso ascendente (#I°7) sube el bajo por semitono hacia ii-7 con tensión simétrica de dos tritonos.',
  'common-tones':
    'La resolución por notas comunes (Imaj7 → vi-7 → ii-7) mantiene varias voces agudas inmóviles mientras el bajo enlaza con suavidad.',
  'chromatic-approach':
    'La aproximación cromática descendente (ii-7 → bII7 → Imaj7) desliza el acorde bII7 medio tono hacia abajo hasta aterrizar en la tónica.',
};

function lowercaseFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function pickRandomQuiz(pool: VLQuizChallenge[], prevId?: VLQuizCategoryId): VLQuizCategoryId {
  const candidates = prevId ? pool.filter((x) => x.id !== prevId) : pool;
  return (candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0]).id;
}

export function VoiceLeadingSection({
  analysis,
  activeSeqTag,
  activeStepIdx,
  onPlaySingleChord,
  onPlayProgression,
  onPlayQuizSequence,
  onPrepareBlindQuestion,
  onStopPlayback,
}: VoiceLeadingSectionProps) {
  // Interactive Ear-Training Quiz state
  const [quizTargetId, setQuizTargetId] = useState<VLQuizCategoryId>(() =>
    pickRandomQuiz(analysis.quizPool)
  );
  const [selectedAnswer, setSelectedAnswer] = useState<VLQuizCategoryId | null>(null);
  const [hasPlayedQuiz, setHasPlayedQuiz] = useState<boolean>(false);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalAttempts, setTotalAttempts] = useState<number>(0);

  useEffect(() => {
    setSelectedAnswer(null);
    setHasPlayedQuiz(false);
  }, [analysis.keyRoot.id]);

  const activeQuizChallenge = useMemo(
    () => analysis.quizPool.find((q) => q.id === quizTargetId) ?? analysis.quizPool[0],
    [analysis.quizPool, quizTargetId]
  );

  const isBlockPlaying = activeSeqTag === 'vl-block';
  const isVoicedPlaying = activeSeqTag === 'vl-smooth';
  const isQuizPlaying = activeSeqTag === 'vl-quiz';
  const isQuizAnswered = selectedAnswer !== null;
  const isQuizCorrect = selectedAnswer === activeQuizChallenge.id;

  const handlePlayBlock = () => {
    onPlayProgression(
      'vl-block',
      analysis.blockSteps.map((st, idx) => ({
        title: `${st.symbol} (${st.roman}) — Saltos en Bloque`,
        subtitle: `Posición fundamental · Paso ${idx + 1} de ${analysis.blockSteps.length}`,
        formula: analysis.progressionSymbols,
        notes: st.notes,
      })),
      1100
    );
  };

  const handlePlayVoiced = () => {
    onPlayProgression(
      'vl-smooth',
      analysis.voicedSteps.map((st, idx) => ({
        title: `${st.symbol} (${st.roman}) — Conducción de Voces`,
        subtitle: `Voces conducidas por notas comunes y semitonos · Paso ${idx + 1} de ${analysis.voicedSteps.length}`,
        formula: analysis.progressionSymbols,
        notes: st.notes,
      })),
      1100
    );
  };

  const handlePlayBridge = (bridge: BridgeExample) => {
    onPlayProgression(
      `bridge-${bridge.id}`,
      bridge.steps.map((st, idx) => ({
        title: `${st.symbol} (${st.roman})`,
        subtitle: `${bridge.title} · Paso ${idx + 1} de ${bridge.steps.length}: ${st.roleTag}`,
        formula: bridge.symbolFormula,
        notes: st.notes,
      })),
      1080
    );
  };

  const handleAnswerQuiz = (choiceId: VLQuizCategoryId) => {
    if (isQuizAnswered) return;
    setSelectedAnswer(choiceId);
    setTotalAttempts((prev) => prev + 1);
    if (choiceId === activeQuizChallenge.id) {
      setCorrectCount((prev) => prev + 1);
    }
    onPlayQuizSequence(activeQuizChallenge.steps, true);
  };

  const handleNextQuiz = () => {
    onPrepareBlindQuestion();
    setQuizTargetId(pickRandomQuiz(analysis.quizPool, activeQuizChallenge.id));
    setSelectedAnswer(null);
    setHasPlayedQuiz(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. FUNDAMENTOS PEDAGÓGICOS PROFUNDOS DE CONDUCCIÓN DE VOCES */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {VOICE_LEADING_PILLARS.map((pillar, idx) => (
          <div
            key={`vl-pillar-${idx}`}
            className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-2.5"
          >
            <div className="text-xs font-mono text-[#E5A93B]">{pillar.source}</div>
            <h3 className="text-base font-bold text-white leading-snug">{pillar.title}</h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{pillar.body}</p>
          </div>
        ))}
      </section>

      {/* 2. COMPARADOR AUDITIVO: ENLACE EN BLOQUE VS. CONDUCCIÓN DE VOCES */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#E5A93B]">
            Comparador Auditivo y Visual · {analysis.progressionRoman} en {analysis.keyRoot.label}{' '}
            Mayor
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            Enlace en Bloque vs. Conducción de Voces ({analysis.progressionSymbols})
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Escucha la misma progresión de 4 acordes tocada primero con saltos en bloque en estado
            fundamental y luego con conducción de voces fluida. Observa en el teclado arriba cómo
            las teclas superiores casi no se desplazan en la segunda versión.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* A) Enlace en Bloque */}
          <div
            className={`rounded-xl p-4 sm:p-5 border flex flex-col justify-between gap-4 transition-colors ${
              isBlockPlaying
                ? 'bg-[#1B1F2E] border-[#E5A93B]'
                : 'bg-[#0F1117] border-[#222634]'
            }`}
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-xs font-mono text-zinc-400">
                  Versión A · Posición Fundamental
                </span>
                <h4 className="text-base font-bold text-white">
                  Enlace en Bloque (Saltos Paralelos)
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Todas las voces saltan simultáneamente a la siguiente posición fundamental. Se
                  percibe cada acorde como un bloque rígido y separado del anterior.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {analysis.blockSteps.map((step, idx) => {
                  const isLit = isBlockPlaying && activeStepIdx === idx;
                  return (
                    <button
                      key={`blk-${idx}`}
                      type="button"
                      onClick={() =>
                        onPlaySingleChord(
                          `${step.symbol} (${step.roman}) — En Bloque`,
                          `Posición fundamental: ${step.notes.map((n) => n.displayName).join(' – ')}`,
                          analysis.progressionSymbols,
                          step.notes
                        )
                      }
                      className={`rounded-lg p-3 border text-left transition-all cursor-pointer ${
                        isLit
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                          : 'bg-[#141824] border-[#252B3C] hover:border-[#4A536C] text-white'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-sm font-bold">{step.symbol}</span>
                        <span
                          className={`text-xs font-mono ${
                            isLit ? 'text-[#0B0C10]/80 font-semibold' : 'text-[#E5A93B]'
                          }`}
                        >
                          {step.roman}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-mono mt-1 ${
                          isLit ? 'text-[#0B0C10]/85' : 'text-zinc-400'
                        }`}
                      >
                        {step.notes.map((n) => n.displayName).join(' – ')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => (isBlockPlaying ? onStopPlayback() : handlePlayBlock())}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                isBlockPlaying
                  ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                  : 'bg-[#1B2030] hover:bg-[#272F46] border border-[#303952] text-white'
              }`}
            >
              {isBlockPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener Enlace en Bloque</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                  <span>Escuchar Saltos en Bloque</span>
                </>
              )}
            </button>
          </div>

          {/* B) Conducción de Voces */}
          <div
            className={`rounded-xl p-4 sm:p-5 border flex flex-col justify-between gap-4 transition-colors ${
              isVoicedPlaying
                ? 'bg-[#211B0F] border-[#E5A93B]'
                : 'bg-[#0F1117] border-[#E5A93B]/45'
            }`}
          >
            <div className="space-y-3">
              <div className="space-y-1">
                <span className="text-xs font-mono text-[#E5A93B]">
                  Versión B · Voice Leading Profesional
                </span>
                <h4 className="text-base font-bold text-white">
                  Conducción de Voces (Notas Comunes y Semitonos)
                </h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  El bajo lleva las fundamentales abajo mientras las 3 voces superiores se quedan en
                  la misma octava, conservando notas comunes y deslizándose solo por semitono o tono.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {analysis.voicedSteps.map((step, idx) => {
                  const isLit = isVoicedPlaying && activeStepIdx === idx;
                  return (
                    <button
                      key={`vl-${idx}`}
                      type="button"
                      onClick={() =>
                        onPlaySingleChord(
                          `${step.symbol} (${step.roman}) — Conducción de Voces`,
                          `Bajo: ${step.bassNote.displayName} · Voces conducidas: ${step.upperNotes.map((n) => n.displayName).join(' – ')}`,
                          analysis.progressionSymbols,
                          step.notes
                        )
                      }
                      className={`rounded-lg p-3 border text-left transition-all cursor-pointer ${
                        isLit
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                          : 'bg-[#151926] border-[#2C3349] hover:border-[#E5A93B] text-white'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-sm font-bold">{step.symbol}</span>
                        <span
                          className={`text-xs font-mono ${
                            isLit ? 'text-[#0B0C10]/80 font-semibold' : 'text-[#E5A93B]'
                          }`}
                        >
                          {step.roman}
                        </span>
                      </div>
                      <div
                        className={`text-[11px] font-mono mt-1 ${
                          isLit ? 'text-[#0B0C10]/85' : 'text-zinc-300'
                        }`}
                      >
                        Bajo {step.bassNote.displayName} ·{' '}
                        {step.upperNotes.map((n) => n.displayName).join('–')}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => (isVoicedPlaying ? onStopPlayback() : handlePlayVoiced())}
              className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                isVoicedPlaying
                  ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
              }`}
            >
              {isVoicedPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener Conducción de Voces</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Escuchar Conducción Fluida</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Detalle paso a paso de notas fijas vs. voces que se mueven */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-bold text-white">
            Qué Notas Permanecen Fijas y Cuáles se Desplazan en Cada Enlace
          </h4>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {analysis.transitions.map((tr, idx) => (
              <div
                key={`tr-${idx}`}
                className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono font-bold text-white">
                  <span>{tr.fromLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" aria-hidden="true" />
                  <span>{tr.toLabel}</span>
                </div>
                <div className="text-xs text-[#F5D08A] leading-relaxed">
                  <strong className="text-white">Notas comunes fijas: </strong>
                  {tr.fixedNoteNames.join(', ')}
                </div>
                <div className="text-xs text-zinc-200 leading-relaxed">
                  <strong className="text-white">Voces que se mueven: </strong>
                  {tr.movedVoices.join(' · ')}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{tr.contraryMotionNote}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. ACORDES DISMINUIDOS (°7) Y SEMIDISMINUIDOS (m7(b5)) COMO PUENTES */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#E5A93B]">
            Puentes Armónicos y Aproximaciones Cromáticas en {analysis.keyRoot.label} Mayor
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            Acordes Disminuidos (°7) y Semidisminuidos (m7(b5)) en Acción
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Explora cómo los acordes disminuidos de paso, los disminuidos auxiliares y los
            semidisminuidos enlazan acordes con suavidad cromática. Pulsa cualquier acorde individual
            o escucha el enlace completo.
          </p>
        </div>

        <div className="space-y-4">
          {analysis.bridgeExamples.map((bridge) => {
            const tag = `bridge-${bridge.id}`;
            const isPlaying = activeSeqTag === tag;
            return (
              <div
                key={bridge.id}
                className={`rounded-xl p-4 sm:p-5 border space-y-4 transition-colors ${
                  isPlaying
                    ? 'bg-[#191E2D] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">{bridge.title}</h4>
                    <div className="text-xs font-mono text-[#E5A93B]">
                      {bridge.symbolFormula} · ({bridge.romanFormula})
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-1">
                      {bridge.voiceResolutionExplanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => (isPlaying ? onStopPlayback() : handlePlayBridge(bridge))}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlaying
                        ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                        : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Detener Enlace</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        <span>Escuchar Enlace</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {bridge.steps.map((st, idx) => {
                    const isLit = isPlaying && activeStepIdx === idx;
                    return (
                      <button
                        key={`${bridge.id}-st-${idx}`}
                        type="button"
                        onClick={() =>
                          onPlaySingleChord(
                            `${st.symbol} (${st.roman})`,
                            `${bridge.title} · ${st.roleTag}`,
                            bridge.symbolFormula,
                            st.notes
                          )
                        }
                        className={`rounded-lg p-3 border text-left transition-all cursor-pointer space-y-1.5 ${
                          isLit
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#141824] border-[#252B3C] hover:border-[#4A536C] text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-sm font-bold">{st.symbol}</span>
                          <Volume2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isLit ? 'text-[#0B0C10]' : 'text-[#E5A93B]'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <div
                          className={`text-xs font-mono ${
                            isLit ? 'text-[#0B0C10]/85 font-semibold' : 'text-[#E5A93B]'
                          }`}
                        >
                          {st.roman}
                        </div>
                        <div
                          className={`text-[11px] leading-snug ${
                            isLit ? 'text-[#0B0C10]/80' : 'text-zinc-400'
                          }`}
                        >
                          {st.roleTag}
                        </div>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {st.notes.map((n, nIdx) => (
                            <span
                              key={`bn-${n.midi}-${nIdx}`}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono ${
                                isLit
                                  ? 'bg-[#0B0C10]/15 text-[#0B0C10]'
                                  : 'bg-[#0F1117] text-zinc-200 border border-[#242938]'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-[2px] border shrink-0 ${
                                  NOTE_SWATCH_CLASS[n.baseLetter]
                                } ${n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''}`}
                                aria-hidden="true"
                              />
                              {n.displayName}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. EJERCICIO AUDITIVO DE ENLACES Y APROXIMACIONES */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#222634] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ejercicio Auditivo · Enlaces y Aproximaciones ({analysis.keyRoot.label} Mayor)</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Identifica el Tipo de Enlace de Oído
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
              Escucha el enlace oculto sin mirar las notas y decide si corresponde a un acorde
              disminuido de paso ascendente, una resolución por notas comunes o una aproximación
              cromática descendente.
            </p>
          </div>

          <div className="text-xs font-mono text-zinc-300 tabular-nums shrink-0">
            Aciertos: <strong className="text-white">{correctCount}</strong> / {totalAttempts}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0F1117] border border-[#222634] p-4">
          <div className="text-xs sm:text-sm text-zinc-200">
            {isQuizAnswered
              ? `Enlace revelado: ${activeQuizChallenge.title} (${activeQuizChallenge.symbolFormula})`
              : hasPlayedQuiz
                ? 'Elige abajo qué técnica armónica acabas de escuchar o repite el audio.'
                : 'Pulsa para escuchar el enlace oculto en la tonalidad activa.'}
          </div>

          {isQuizPlaying ? (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Detener Audio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setHasPlayedQuiz(true);
                onPlayQuizSequence(activeQuizChallenge.steps, isQuizAnswered);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-bold cursor-pointer"
            >
              {hasPlayedQuiz ? (
                <>
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Repetir audio</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Escuchar Enlace Oculto</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {analysis.quizPool.map((opt) => {
            const isChosen = selectedAnswer === opt.id;
            const isRight = opt.id === activeQuizChallenge.id;
            let cls =
              'bg-[#0F1117] border-[#252A38] hover:border-[#E5A93B]/80 hover:bg-[#161B28] text-white';
            if (isQuizAnswered) {
              if (isRight) cls = 'bg-[#10241A] border-emerald-500 text-white';
              else if (isChosen) cls = 'bg-[#291417] border-red-500 text-red-100';
              else cls = 'bg-[#0F1117] border-[#1E2230] text-zinc-500';
            }

            return (
              <button
                key={`vlq-${opt.id}`}
                type="button"
                disabled={isQuizAnswered}
                onClick={() => handleAnswerQuiz(opt.id)}
                className={`rounded-xl p-4 border text-left transition-all flex items-start justify-between gap-2 ${
                  isQuizAnswered ? 'cursor-default' : 'cursor-pointer'
                } ${cls}`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold">{opt.title}</div>
                  <div className="text-xs text-zinc-400 leading-relaxed">{opt.shortCue}</div>
                </div>
                {isQuizAnswered && isRight && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-label="Correcto" />
                )}
                {isQuizAnswered && isChosen && !isRight && (
                  <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-label="Incorrecto" />
                )}
              </button>
            );
          })}
        </div>

        {isQuizAnswered && (
          <div
            className={`rounded-xl p-4 sm:p-5 border space-y-3 ${
              isQuizCorrect
                ? 'bg-[#101F18] border-emerald-500/50'
                : 'bg-[#221417] border-red-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-white">
                  {isQuizCorrect
                    ? `¡Exacto! Escuchaste: ${activeQuizChallenge.title}`
                    : `La respuesta correcta es: ${activeQuizChallenge.title}`}
                </h4>
                <div className="text-xs font-mono text-[#F5D08A] mt-0.5">
                  {activeQuizChallenge.symbolFormula} ({activeQuizChallenge.romanFormula})
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onPlayQuizSequence(activeQuizChallenge.steps, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#303952] text-xs font-semibold text-white cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Ver y escuchar voces</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextQuiz}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Siguiente reto</span>
                </button>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              {activeQuizChallenge.explanation}
            </p>
            {!isQuizCorrect && selectedAnswer && (
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-2 border-t border-white/10">
                <strong className="text-white">Cómo distinguirlo al oído: </strong>
                {VL_CONTRAST_HINTS[selectedAnswer]} En cambio,{' '}
                {lowercaseFirst(VL_CONTRAST_HINTS[activeQuizChallenge.id])}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
