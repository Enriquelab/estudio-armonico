import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Ear,
  Eye,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import {
  CadenceCategoryId,
  CadencesLabAnalysis,
  CadenceVariantDetail,
} from '../music/cadencesLab';
import { BaseLetter, VoicedNote } from '../music/theory';

interface CadenceEarQuizProps {
  analysis: CadencesLabAnalysis;
  isPlayingQuiz: boolean;
  onPlayHiddenCadence: (
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean
  ) => void;
  onPrepareBlindQuestion: () => void;
  onStopPlayback: () => void;
}

interface QuizTarget {
  categoryId: CadenceCategoryId;
  variantIndex: number;
}

const ANSWER_OPTIONS: {
  id: CadenceCategoryId;
  title: string;
  cue: string;
}[] = [
  {
    id: 'autentica',
    title: 'Cadencia Auténtica',
    cue: 'V7 → Imaj7 · Cierre conclusivo fuerte',
  },
  {
    id: 'plagal',
    title: 'Cadencia Plagal',
    cue: 'IVmaj7 → Imaj7 · Reposo cálido y sereno',
  },
  {
    id: 'media',
    title: 'Cadencia Media / Semicadencia',
    cue: 'ii-7 o IVmaj7 → V7 · Pausa abierta en suspenso',
  },
  {
    id: 'rota',
    title: 'Cadencia Rota / Engañosa',
    cue: 'V7 → vi-7 o bVImaj7 · Desvío inesperado',
  },
];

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

const CONTRAST_HINTS: Record<CadenceCategoryId, string> = {
  autentica:
    'La Auténtica resuelve el tritono del V7 con máxima firmeza sobre Imaj7 (cierre definitivo).',
  plagal:
    'La Plagal evita el V7 y aterriza desde IVmaj7 hacia Imaj7 con suavidad y sin tensión de sensible.',
  media:
    'La Media nunca aterriza en reposo: termina detenida sobre el Dominante V7 pidiendo continuación.',
  rota:
    'La Rota arranca con la tensión clara del V7, pero desvía la llegada hacia vi-7 (drama menor) o bVImaj7 (giro épico).',
};

function lowercaseFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function pickNextTarget(
  analysis: CadencesLabAnalysis,
  previousCategory?: CadenceCategoryId
): QuizTarget {
  const categories = analysis.cadences.map((c) => c.id);
  const candidates = previousCategory
    ? categories.filter((id) => id !== previousCategory)
    : categories;
  const categoryId = candidates[Math.floor(Math.random() * candidates.length)] ?? 'autentica';
  const card = analysis.cadences.find((c) => c.id === categoryId) ?? analysis.cadences[0];
  const variantIndex = Math.floor(Math.random() * card.variants.length);
  return { categoryId, variantIndex };
}

export function CadenceEarQuiz({
  analysis,
  isPlayingQuiz,
  onPlayHiddenCadence,
  onPrepareBlindQuestion,
  onStopPlayback,
}: CadenceEarQuizProps) {
  const [target, setTarget] = useState<QuizTarget>(() => pickNextTarget(analysis));
  const [selectedAnswer, setSelectedAnswer] = useState<CadenceCategoryId | null>(null);
  const [includeTonicReference, setIncludeTonicReference] = useState<boolean>(true);
  const [hasPlayedCurrent, setHasPlayedCurrent] = useState<boolean>(false);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalAttempts, setTotalAttempts] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);

  // Reset current question cleanly when key changes so chords match the active key
  useEffect(() => {
    setSelectedAnswer(null);
    setHasPlayedCurrent(false);
  }, [analysis.keyRoot.id]);

  const activeCard = useMemo(
    () => analysis.cadences.find((c) => c.id === target.categoryId) ?? analysis.cadences[0],
    [analysis, target.categoryId]
  );

  const activeVariant: CadenceVariantDetail =
    activeCard.variants[target.variantIndex] ?? activeCard.variants[0];

  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === activeCard.id;

  const buildPlaybackChords = () => {
    const cadenceChords = activeVariant.chords.map((ch) => ({
      symbol: ch.symbol,
      roman: ch.roman,
      notes: ch.notes,
    }));
    if (includeTonicReference) {
      return [
        {
          symbol: analysis.tonicChord.symbol,
          roman: 'Referencia I',
          notes: analysis.tonicChord.notes,
        },
        ...cadenceChords,
      ];
    }
    return cadenceChords;
  };

  const handlePlayQuestion = (revealOnKeyboard: boolean) => {
    setHasPlayedCurrent(true);
    onPlayHiddenCadence(buildPlaybackChords(), revealOnKeyboard);
  };

  const handleChooseAnswer = (choiceId: CadenceCategoryId) => {
    if (isAnswered) return;
    setSelectedAnswer(choiceId);
    setTotalAttempts((prev) => prev + 1);
    if (choiceId === activeCard.id) {
      setCorrectCount((prev) => prev + 1);
      setStreak((prev) => prev + 1);
    } else {
      setStreak(0);
    }
    // Replay revealing chords on the keyboard so the student immediately connects ear and sight
    onPlayHiddenCadence(
      activeVariant.chords.map((ch) => ({
        symbol: ch.symbol,
        roman: ch.roman,
        notes: ch.notes,
      })),
      true
    );
  };

  const handleNextChallenge = () => {
    onPrepareBlindQuestion();
    const next = pickNextTarget(analysis, activeCard.id);
    setTarget(next);
    setSelectedAnswer(null);
    setHasPlayedCurrent(false);
  };

  const handleResetScore = () => {
    onPrepareBlindQuestion();
    setCorrectCount(0);
    setTotalAttempts(0);
    setStreak(0);
    setTarget(pickNextTarget(analysis));
    setSelectedAnswer(null);
    setHasPlayedCurrent(false);
  };

  return (
    <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-6">
      {/* Cabecera del Ejercicio Auditivo */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#222634] pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Entrenamiento Auditivo Activo · Tonalidad de {analysis.keyRoot.label} Mayor</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            Ejercicio Auditivo de Cadencias Formales
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Escucha la cadencia oculta en{' '}
            <strong className="text-white">
              {analysis.keyRoot.label} Mayor ({analysis.keyRoot.spanish})
            </strong>{' '}
            sin ver las notas en el teclado e identifica si corresponde a una Cadencia Auténtica,
            Plagal, Media o Rota/Engañosa. Al responder recibirás el análisis completo de voces y
            notas comunes.
          </p>
        </div>

        {/* Marcador limpio sin pills */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-300 tabular-nums shrink-0">
          <span>
            Aciertos: <strong className="text-white">{correctCount}</strong> / {totalAttempts}
          </span>
          <span className="text-zinc-600" aria-hidden="true">
            ·
          </span>
          <span>
            Racha: <strong className="text-[#E5A93B]">{streak}</strong>
          </span>
          {totalAttempts > 0 && (
            <button
              type="button"
              onClick={handleResetScore}
              className="text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
            >
              Reiniciar
            </button>
          )}
        </div>
      </div>

      {/* Controles de Reproducción Oculta */}
      <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-sm font-bold text-white">
            {isAnswered
              ? `Cadencia revelada: ${activeCard.title} (${activeVariant.symbolFormula})`
              : hasPlayedCurrent
                ? 'Cadencia oculta lista — elige tu respuesta abajo o repite el audio'
                : 'Pulsa el botón para escuchar la cadencia oculta'}
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {includeTonicReference
              ? `Primero sonará una breve referencia de tónica (${analysis.tonicChord.symbol}) para ubicar tu oído y enseguida los 2 acordes de la cadencia oculta.`
              : 'Sonarán únicamente los 2 acordes de la cadencia oculta en la tonalidad activa.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIncludeTonicReference((prev) => !prev)}
            aria-pressed={includeTonicReference}
            className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              includeTonicReference
                ? 'bg-[#251E11] border-[#E5A93B]/75 text-[#F5D08A]'
                : 'bg-[#161923] border-[#2B3143] text-zinc-300 hover:text-white'
            }`}
          >
            Referencia de Tónica (I): {includeTonicReference ? 'Sí' : 'No'}
          </button>

          {isPlayingQuiz ? (
            <button
              type="button"
              onClick={onStopPlayback}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>Detener Audio</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handlePlayQuestion(isAnswered)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              {hasPlayedCurrent ? (
                <>
                  <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Repetir audio</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>Escuchar Cadencia Oculta</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* 4 Opciones de Respuesta */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ANSWER_OPTIONS.map((option) => {
          const isThisChoice = selectedAnswer === option.id;
          const isRightOption = option.id === activeCard.id;

          let stateClasses =
            'bg-[#0F1117] border-[#252A38] hover:border-[#E5A93B]/80 hover:bg-[#161B28] text-white';
          if (isAnswered) {
            if (isRightOption) {
              stateClasses = 'bg-[#11241B] border-emerald-500 text-white';
            } else if (isThisChoice && !isRightOption) {
              stateClasses = 'bg-[#291417] border-red-500 text-red-100';
            } else {
              stateClasses = 'bg-[#0F1117] border-[#1E2230] text-zinc-500';
            }
          }

          return (
            <button
              key={option.id}
              type="button"
              disabled={isAnswered}
              onClick={() => handleChooseAnswer(option.id)}
              className={`rounded-xl p-4 border text-left transition-all flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isAnswered ? 'cursor-default' : 'cursor-pointer'
              } ${stateClasses}`}
            >
              <div className="space-y-1">
                <div className="text-sm sm:text-base font-bold">{option.title}</div>
                <div className="text-xs text-zinc-400 leading-relaxed">{option.cue}</div>
              </div>

              {isAnswered && isRightOption && (
                <CheckCircle2
                  className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                  aria-label="Respuesta correcta"
                />
              )}
              {isAnswered && isThisChoice && !isRightOption && (
                <XCircle
                  className="w-5 h-5 text-red-400 shrink-0 mt-0.5"
                  aria-label="Respuesta incorrecta"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Retroalimentación Didáctica Completa */}
      {isAnswered && (
        <div
          className={`rounded-xl p-5 border space-y-4 ${
            isCorrect
              ? 'bg-[#101F18] border-emerald-500/50'
              : 'bg-[#221417] border-red-500/50'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
              )}
              <div>
                <h4 className="text-base font-bold text-white">
                  {isCorrect
                    ? `¡Correcto! Escuchaste una ${activeCard.title}`
                    : `Casi — lo que sonó fue una ${activeCard.title}`}
                </h4>
                <div className="text-xs font-mono text-[#F5D08A] mt-0.5">
                  {activeVariant.variantLabel} · {activeVariant.romanFormula}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handlePlayQuestion(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#313950] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>Escuchar viendo notas</span>
              </button>
              <button
                type="button"
                onClick={handleNextChallenge}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Siguiente reto</span>
              </button>
            </div>
          </div>

          {/* Acordes y notas exactas en la tonalidad activa */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeVariant.chords.map((chord, idx) => (
              <div
                key={`quiz-reveal-${idx}`}
                className="rounded-lg bg-[#0F1117] border border-[#242A3A] p-3.5 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-white">{chord.symbol}</span>
                  <span className="text-xs font-mono text-[#E5A93B]">{chord.roman}</span>
                </div>
                <div className="text-xs text-zinc-400">{chord.functionRole}</div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {chord.notes.map((n, nIdx) => (
                    <span
                      key={`qnote-${n.midi}-${nIdx}`}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161923] border border-[#262C3D] text-xs font-mono text-zinc-200"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                          NOTE_SWATCH_CLASS[n.baseLetter]
                        } ${n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''}`}
                        aria-hidden="true"
                      />
                      <span>
                        {n.displayName} ({n.spanishName})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Explicación didáctica profunda */}
          <div className="space-y-2 text-xs sm:text-sm text-zinc-200 leading-relaxed">
            <p>{activeVariant.deepAnalysis}</p>
            <p className="text-[#F5D08A]">{activeVariant.commonToneSummary}</p>
            {!isCorrect && selectedAnswer && (
              <p className="text-zinc-300 pt-1 border-t border-white/10">
                <strong className="text-white">Clave para diferenciarla de tu elección: </strong>
                {CONTRAST_HINTS[selectedAnswer]} En cambio, {lowercaseFirst(CONTRAST_HINTS[activeCard.id])}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
