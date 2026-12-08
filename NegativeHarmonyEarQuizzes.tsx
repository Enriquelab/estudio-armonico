import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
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
  MirrorPair,
  NegativeChordVoicing,
  NegativeHarmonyKeyData,
  Reto1PolarityItem,
  Reto2PhraseItem,
  SongMirrorMode,
} from '../music/negativeHarmony';
import { BaseLetter, VoicedNote } from '../music/theory';

interface NegativeHarmonyEarQuizzesProps {
  keyData: NegativeHarmonyKeyData;
  isPlayingQuiz: boolean;
  activeQuizTag: string | null;
  onPlayHiddenSequence: (
    tag: string,
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean,
    stepMs?: number,
    revealedPolarityTag?: 'Positiva' | 'Híbrida' | 'Negativa'
  ) => void;
  onInspectChord: (chord: NegativeChordVoicing, tag: 'Positiva' | 'Negativa') => void;
  onInspectMirrorPair: (pair: MirrorPair) => void;
  onPrepareBlindQuestion: () => void;
  onStopPlayback: () => void;
}

const NOTE_SWATCH_CLASS: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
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

const RETO1_OPTIONS: {
  id: 'original' | 'negative';
  title: string;
  cue: string;
}[] = [
  {
    id: 'original',
    title: 'Original (Gravedad Dominante)',
    cue: 'Empuje brillante ascendente hacia la tónica (sensible 7 → 1 y dominante clásico V7).',
  },
  {
    id: 'negative',
    title: 'Armonía Negativa (Espejo Plagal Menor)',
    cue: 'Resolución cálida y descendente por el espejo (grado b6 → 5 con color ivm6 / iiø7).',
  },
];

const RETO2_OPTIONS: {
  id: SongMirrorMode;
  title: string;
  cue: string;
}[] = [
  {
    id: 'original',
    title: 'Original (100% Positiva)',
    cue: 'Los 4 compases se mantienen dentro de la armonía tradicional sin acordes espejados.',
  },
  {
    id: 'hybrid',
    title: 'Mezcla Híbrida (Estilo Jacob Collier)',
    cue: 'Comienza en armonía positiva para anclar el tono y refleja solo la segunda mitad o el cierre.',
  },
  {
    id: 'negative',
    title: '100% Negativa (Espejo Completo)',
    cue: 'Los grados estructurales entran ya transformados por el eje espejo desde el primer compás.',
  },
];

function pickRandomIndex(length: number, previousIdx?: number): number {
  if (length <= 1) return 0;
  let candidate = Math.floor(Math.random() * length);
  if (previousIdx !== undefined && candidate === previousIdx) {
    candidate = (candidate + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return candidate;
}

export function NegativeHarmonyEarQuizzes({
  keyData,
  isPlayingQuiz,
  activeQuizTag,
  onPlayHiddenSequence,
  onInspectChord,
  onInspectMirrorPair,
  onPrepareBlindQuestion,
  onStopPlayback,
}: NegativeHarmonyEarQuizzesProps) {
  // Reto 1 State
  const [reto1Index, setReto1Index] = useState<number>(() =>
    pickRandomIndex(keyData.reto1Pool.length)
  );
  const [reto1Answer, setReto1Answer] = useState<'original' | 'negative' | null>(null);
  const [reto1Played, setReto1Played] = useState<boolean>(false);
  const [reto1IncludeRef, setReto1IncludeRef] = useState<boolean>(true);
  const [reto1Score, setReto1Score] = useState<{ correct: number; total: number; streak: number }>({
    correct: 0,
    total: 0,
    streak: 0,
  });

  // Reto 2 State
  const [reto2Index, setReto2Index] = useState<number>(() =>
    pickRandomIndex(keyData.reto2Pool.length)
  );
  const [reto2Answer, setReto2Answer] = useState<SongMirrorMode | null>(null);
  const [reto2Played, setReto2Played] = useState<boolean>(false);
  const [reto2IncludeRef, setReto2IncludeRef] = useState<boolean>(true);
  const [reto2Score, setReto2Score] = useState<{ correct: number; total: number; streak: number }>({
    correct: 0,
    total: 0,
    streak: 0,
  });

  // Reset active questions cleanly when the global key changes
  useEffect(() => {
    setReto1Answer(null);
    setReto1Played(false);
    setReto2Answer(null);
    setReto2Played(false);
  }, [keyData.root.id]);

  const currentReto1: Reto1PolarityItem =
    keyData.reto1Pool[reto1Index] ?? keyData.reto1Pool[0];
  const currentReto2: Reto2PhraseItem =
    keyData.reto2Pool[reto2Index] ?? keyData.reto2Pool[0];

  const reto1RevealedPairs = useMemo(() => {
    return currentReto1.highlightPairIds
      .map((pairId) => keyData.mirrorPairs.find((p) => p.id === pairId))
      .filter((pair): pair is MirrorPair => Boolean(pair));
  }, [currentReto1, keyData.mirrorPairs]);

  const tonicChord = keyData.gravityComparison.tonicChord;

  const reto1PolarityTag: 'Positiva' | 'Negativa' =
    currentReto1.polarity === 'original' ? 'Positiva' : 'Negativa';
  const reto2PolarityTag: 'Positiva' | 'Híbrida' | 'Negativa' =
    currentReto2.answerMode === 'original'
      ? 'Positiva'
      : currentReto2.answerMode === 'hybrid'
        ? 'Híbrida'
        : 'Negativa';

  // Reto 1 Handlers
  const playReto1 = (revealOnKeyboard: boolean) => {
    setReto1Played(true);
    const cadenceChords = currentReto1.chords.map((ch) => ({
      symbol: ch.symbol,
      roman: ch.roman,
      notes: ch.notes,
    }));
    const steps = reto1IncludeRef
      ? [
          {
            symbol: tonicChord.symbol,
            roman: 'Referencia I',
            notes: tonicChord.notes,
          },
          ...cadenceChords,
        ]
      : cadenceChords;

    onPlayHiddenSequence('quiz-reto1', steps, revealOnKeyboard, 1150, reto1PolarityTag);
  };

  const handleAnswerReto1 = (choice: 'original' | 'negative') => {
    if (reto1Answer !== null) return;
    setReto1Answer(choice);
    const isCorrect = choice === currentReto1.polarity;
    setReto1Score((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
      streak: isCorrect ? prev.streak + 1 : 0,
    }));
    onPlayHiddenSequence(
      'quiz-reto1',
      currentReto1.chords.map((ch) => ({
        symbol: ch.symbol,
        roman: ch.roman,
        notes: ch.notes,
      })),
      true,
      1100,
      reto1PolarityTag
    );
  };

  const handleNextReto1 = () => {
    onPrepareBlindQuestion();
    setReto1Index((prev) => pickRandomIndex(keyData.reto1Pool.length, prev));
    setReto1Answer(null);
    setReto1Played(false);
  };

  const handleResetReto1 = () => {
    onPrepareBlindQuestion();
    setReto1Score({ correct: 0, total: 0, streak: 0 });
    setReto1Index((prev) => pickRandomIndex(keyData.reto1Pool.length, prev));
    setReto1Answer(null);
    setReto1Played(false);
  };

  // Reto 2 Handlers
  const playReto2 = (revealOnKeyboard: boolean) => {
    setReto2Played(true);
    const phraseChords = currentReto2.chords.map((ch) => ({
      symbol: ch.symbol,
      roman: ch.roman,
      notes: ch.notes,
    }));
    const steps = reto2IncludeRef
      ? [
          {
            symbol: tonicChord.symbol,
            roman: 'Referencia I',
            notes: tonicChord.notes,
          },
          ...phraseChords,
        ]
      : phraseChords;

    onPlayHiddenSequence('quiz-reto2', steps, revealOnKeyboard, 1100, reto2PolarityTag);
  };

  const handleAnswerReto2 = (choice: SongMirrorMode) => {
    if (reto2Answer !== null) return;
    setReto2Answer(choice);
    const isCorrect = choice === currentReto2.answerMode;
    setReto2Score((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
      streak: isCorrect ? prev.streak + 1 : 0,
    }));
    onPlayHiddenSequence(
      'quiz-reto2',
      currentReto2.chords.map((ch) => ({
        symbol: ch.symbol,
        roman: ch.roman,
        notes: ch.notes,
      })),
      true,
      1050,
      reto2PolarityTag
    );
  };

  const handleNextReto2 = () => {
    onPrepareBlindQuestion();
    setReto2Index((prev) => pickRandomIndex(keyData.reto2Pool.length, prev));
    setReto2Answer(null);
    setReto2Played(false);
  };

  const handleResetReto2 = () => {
    onPrepareBlindQuestion();
    setReto2Score({ correct: 0, total: 0, streak: 0 });
    setReto2Index((prev) => pickRandomIndex(keyData.reto2Pool.length, prev));
    setReto2Answer(null);
    setReto2Played(false);
  };

  const isReto1Answered = reto1Answer !== null;
  const isReto1Correct = reto1Answer === currentReto1.polarity;
  const isPlayingReto1 = isPlayingQuiz && activeQuizTag === 'quiz-reto1';

  const isReto2Answered = reto2Answer !== null;
  const isReto2Correct = reto2Answer === currentReto2.answerMode;
  const isPlayingReto2 = isPlayingQuiz && activeQuizTag === 'quiz-reto2';

  const modeDisplayLabel: Record<SongMirrorMode, string> = {
    original: 'Original (100% Positiva)',
    hybrid: 'Mezcla Híbrida (Re-armonización parcial)',
    negative: '100% Negativa (Espejo Completo)',
  };

  return (
    <div className="space-y-6">
      {/* RETO 1: Polaridad (Original vs. Armonía Negativa) */}
      <section
        aria-label="Reto 1: Identifica el Par Espejo y la Polaridad"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#222634] pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Reto Auditivo 1 · Polaridad en {keyData.root.spanish} Mayor ({keyData.root.label})
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Identifica el Par Espejo / Polaridad (Original vs. Armonía Negativa)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
              Escucha una cadencia oculta en{' '}
              <strong className="text-white">{keyData.root.spanish} Mayor</strong> sin ver las
              notas en el piano e identifica si utiliza la gravedad dominante tradicional o el
              reflejo plagal menor de la armonía negativa. Al responder se revelarán las parejas
              espejo clave en el teclado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-300 tabular-nums shrink-0">
            <span>
              Aciertos: <strong className="text-white">{reto1Score.correct}</strong> /{' '}
              {reto1Score.total}
            </span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span>
              Racha: <strong className="text-[#E5A93B]">{reto1Score.streak}</strong>
            </span>
            {reto1Score.total > 0 && (
              <button
                type="button"
                onClick={handleResetReto1}
                className="text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Reiniciar
              </button>
            )}
          </div>
        </div>

        {/* Barra de reproducción oculta Reto 1 */}
        <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">
              {isReto1Answered
                ? `Enlace revelado: ${currentReto1.symbolFormula} (${currentReto1.romanFormula})`
                : reto1Played
                  ? 'Cadencia oculta lista — elige Original o Armonía Negativa abajo'
                  : 'Pulsa el botón para escuchar la cadencia oculta'}
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {reto1IncludeRef
                ? `Primero suena el acorde de tónica (${tonicChord.symbol}) como referencia auditiva y después el enlace oculto.`
                : 'Suena directamente el enlace armónico oculto en la tonalidad activa.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setReto1IncludeRef((prev) => !prev)}
              aria-pressed={reto1IncludeRef}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                reto1IncludeRef
                  ? 'bg-[#251E11] border-[#E5A93B]/75 text-[#F5D08A]'
                  : 'bg-[#161923] border-[#2B3143] text-zinc-300 hover:text-white'
              }`}
            >
              Referencia I ({tonicChord.symbol}): {reto1IncludeRef ? 'Sí' : 'No'}
            </button>

            {isPlayingReto1 ? (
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
                onClick={() => playReto1(isReto1Answered)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {reto1Played ? (
                  <>
                    <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Repetir audio</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                    <span>Escuchar Reto 1</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Opciones de respuesta Reto 1 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {RETO1_OPTIONS.map((option) => {
            const isThisChoice = reto1Answer === option.id;
            const isRightOption = option.id === currentReto1.polarity;

            let stateClasses =
              'bg-[#0F1117] border-[#252A38] hover:border-[#E5A93B]/80 hover:bg-[#161B28] text-white';
            if (isReto1Answered) {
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
                disabled={isReto1Answered}
                onClick={() => handleAnswerReto1(option.id)}
                className={`rounded-xl p-4 border text-left transition-all flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isReto1Answered ? 'cursor-default' : 'cursor-pointer'
                } ${stateClasses}`}
              >
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-bold">{option.title}</div>
                  <div className="text-xs text-zinc-400 leading-relaxed">{option.cue}</div>
                </div>
                {isReto1Answered && isRightOption && (
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                    aria-label="Respuesta correcta"
                  />
                )}
                {isReto1Answered && isThisChoice && !isRightOption && (
                  <XCircle
                    className="w-5 h-5 text-red-400 shrink-0 mt-0.5"
                    aria-label="Respuesta incorrecta"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Retroalimentación Reto 1 + Parejas Espejo Reveladas */}
        {isReto1Answered && (
          <div
            className={`rounded-xl p-5 border space-y-4 ${
              isReto1Correct
                ? 'bg-[#101F18] border-emerald-500/50'
                : 'bg-[#221417] border-red-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {isReto1Correct ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isReto1Correct
                      ? `¡Excelente oído! ${currentReto1.title}`
                      : `Respuesta correcta: ${currentReto1.title}`}
                  </h3>
                  <div className="text-xs font-mono text-[#F5D08A] mt-0.5">
                    {currentReto1.symbolFormula} · {currentReto1.romanFormula}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playReto1(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#313950] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Escuchar viendo notas</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextReto1}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Siguiente reto</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              <p>{currentReto1.revealExplanation}</p>
              <p className="text-[#F5D08A]">{currentReto1.contrastTip}</p>
            </div>

            {/* Parejas espejo reveladas clicables en el teclado */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-zinc-300">
                Parejas espejo involucradas (haz clic para iluminarlas y escucharlas en el piano):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {reto1RevealedPairs.map((pair) => (
                  <button
                    key={`r1-pair-${pair.id}`}
                    type="button"
                    onClick={() => onInspectMirrorPair(pair)}
                    className="rounded-lg bg-[#0F1117] border border-[#262C3D] hover:border-[#E5A93B] p-3 text-left transition-colors cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-white">
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.positive.baseLetter]} ${
                            pair.positive.isAccidental ? HATCH_CLASS[pair.positive.baseLetter] : ''
                          }`}
                          aria-hidden="true"
                        />
                        {pair.positive.displayName}
                      </span>
                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-white">
                        {pair.negative.displayName}
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.negative.baseLetter]} ${
                            pair.negative.isAccidental ? HATCH_CLASS[pair.negative.baseLetter] : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
                      <span>
                        Grados {pair.positiveDegree} ↔ {pair.negativeDegree}
                      </span>
                      <span className="text-[#E5A93B]">{pair.distanceLabel}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* RETO 2: Reconoce el Nivel de Espejo en una Frase de 4 Compases */}
      <section
        aria-label="Reto 2: Reconoce el Nivel de Espejo en una Frase"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#222634] pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Reto Auditivo 2 · Frase de 4 Compases en {keyData.root.spanish} Mayor (
                {keyData.root.label})
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Reconoce el Nivel de Espejo en una Frase (Original, Híbrida o 100% Negativa)
            </h2>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
              Escucha una progresión oculta de 4 compases y distingue si se mantuvo 100% original,
              si aplicó una re-armonización híbrida (solo una parte pasó por el espejo) o si toda
              la frase sonó en armonía negativa. Al responder verás el desglose compás por compás.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-300 tabular-nums shrink-0">
            <span>
              Aciertos: <strong className="text-white">{reto2Score.correct}</strong> /{' '}
              {reto2Score.total}
            </span>
            <span className="text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span>
              Racha: <strong className="text-[#E5A93B]">{reto2Score.streak}</strong>
            </span>
            {reto2Score.total > 0 && (
              <button
                type="button"
                onClick={handleResetReto2}
                className="text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
              >
                Reiniciar
              </button>
            )}
          </div>
        </div>

        {/* Barra de reproducción oculta Reto 2 */}
        <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">
              {isReto2Answered
                ? `${currentReto2.exampleTitle}: ${currentReto2.symbolFormula}`
                : reto2Played
                  ? 'Frase oculta de 4 compases lista — elige tu diagnóstico abajo'
                  : 'Pulsa el botón para escuchar la progresión oculta de 4 compases'}
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {reto2IncludeRef
                ? `Escucharás primero el acorde hogar (${tonicChord.symbol}) y enseguida los 4 compases ocultos.`
                : 'Escucharás directamente los 4 compases de la progresión oculta.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setReto2IncludeRef((prev) => !prev)}
              aria-pressed={reto2IncludeRef}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                reto2IncludeRef
                  ? 'bg-[#251E11] border-[#E5A93B]/75 text-[#F5D08A]'
                  : 'bg-[#161923] border-[#2B3143] text-zinc-300 hover:text-white'
              }`}
            >
              Referencia I ({tonicChord.symbol}): {reto2IncludeRef ? 'Sí' : 'No'}
            </button>

            {isPlayingReto2 ? (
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
                onClick={() => playReto2(isReto2Answered)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {reto2Played ? (
                  <>
                    <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Repetir audio</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                    <span>Escuchar Reto 2</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* 3 Opciones de Respuesta Reto 2 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {RETO2_OPTIONS.map((option) => {
            const isThisChoice = reto2Answer === option.id;
            const isRightOption = option.id === currentReto2.answerMode;

            let stateClasses =
              'bg-[#0F1117] border-[#252A38] hover:border-[#E5A93B]/80 hover:bg-[#161B28] text-white';
            if (isReto2Answered) {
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
                disabled={isReto2Answered}
                onClick={() => handleAnswerReto2(option.id)}
                className={`rounded-xl p-4 border text-left transition-all flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isReto2Answered ? 'cursor-default' : 'cursor-pointer'
                } ${stateClasses}`}
              >
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-bold">{option.title}</div>
                  <div className="text-xs text-zinc-400 leading-relaxed">{option.cue}</div>
                </div>
                {isReto2Answered && isRightOption && (
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5"
                    aria-label="Respuesta correcta"
                  />
                )}
                {isReto2Answered && isThisChoice && !isRightOption && (
                  <XCircle
                    className="w-5 h-5 text-red-400 shrink-0 mt-0.5"
                    aria-label="Respuesta incorrecta"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Retroalimentación Reto 2: Análisis compás por compás */}
        {isReto2Answered && (
          <div
            className={`rounded-xl p-5 border space-y-4 ${
              isReto2Correct
                ? 'bg-[#101F18] border-emerald-500/50'
                : 'bg-[#221417] border-red-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {isReto2Correct ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isReto2Correct
                      ? `¡Correcto! Escuchaste ${modeDisplayLabel[currentReto2.answerMode]}`
                      : `Lo que sonó fue: ${modeDisplayLabel[currentReto2.answerMode]}`}
                  </h3>
                  <div className="text-xs font-mono text-[#F5D08A] mt-0.5">
                    {currentReto2.exampleTitle} · {currentReto2.romanFormula}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playReto2(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#313950] text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Escuchar viendo notas</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextReto2}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Siguiente reto</span>
                </button>
              </div>
            </div>

            {/* Desglose compás por compás */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {currentReto2.chords.map((chord, idx) => {
                const origChord = currentReto2.originalReferenceChords[idx];
                const isMirrored = currentReto2.isMirroredStep[idx];
                const isPlagalTonicArrival =
                  currentReto2.answerMode === 'negative' && !isMirrored;
                return (
                  <button
                    key={`r2-bar-${idx}-${chord.symbol}`}
                    type="button"
                    onClick={() => onInspectChord(chord, isMirrored ? 'Negativa' : 'Positiva')}
                    className={`rounded-lg p-3.5 border text-left transition-colors cursor-pointer space-y-2 ${
                      isMirrored
                        ? 'bg-[#1A160E] border-[#6E5320] hover:border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#252B3B] hover:border-[#4A536C]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-zinc-400">Compás {idx + 1}</span>
                      <span
                        className={
                          isMirrored
                            ? 'text-[#E5A93B] font-semibold'
                            : isPlagalTonicArrival
                              ? 'text-emerald-300 font-semibold'
                              : 'text-zinc-400'
                        }
                      >
                        {isMirrored
                          ? 'Espejado'
                          : isPlagalTonicArrival
                            ? 'Resolución a I'
                            : 'Original'}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-bold font-mono text-white">
                        {chord.symbol}
                      </span>
                      <span className="text-xs font-mono text-[#F5D08A]">{chord.roman}</span>
                    </div>

                    {origChord && (
                      <div className="text-[11px] text-zinc-400 pt-1.5 border-t border-white/10">
                        {isMirrored ? (
                          <span>
                            Reflejo de{' '}
                            <strong className="font-mono text-zinc-200">{origChord.symbol}</strong>
                          </span>
                        ) : isPlagalTonicArrival ? (
                          <span>Hogar tonal donde aterriza la cadena plagal</span>
                        ) : (
                          <span>Conservado de la progresión original</span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 text-xs sm:text-sm text-zinc-200 leading-relaxed">
              <p>{currentReto2.revealExplanation}</p>
              <p className="text-[#F5D08A]">{currentReto2.contrastTip}</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
