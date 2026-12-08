import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Ear,
  Eye,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  POLYCHORD_PILLARS,
  PolychordCardBlueprint,
  PolychordPresetId,
  PolychordsLabAnalysis,
} from '../music/voiceLeadingPolychords';
import { BaseLetter, VoicedNote } from '../music/theory';

interface PolychordsSectionProps {
  analysis: PolychordsLabAnalysis;
  selectedPolychordId: PolychordPresetId;
  activeSeqTag: string | null;
  onInspectPolychord: (
    card: PolychordCardBlueprint,
    part: 'lower' | 'upper' | 'combined' | 'arpeggio'
  ) => void;
  onPlayHiddenPolychord: (card: PolychordCardBlueprint, revealOnKeyboard: boolean) => void;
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

const POLY_CONTRAST_HINTS: Record<PolychordPresetId, string> = {
  'dom-sharp11':
    'La Dominante #11 brillante superpone la tríada mayor del II sobre I7, generando un brillo lidio dominante (9, #11, 13) sin fricción alterada oscura.',
  'dom-altered':
    'La Dominante alterada tensa superpone la tríada mayor del bVI sobre I7, destacando el choque dramático de b13, raíz y #9.',
  'lydian-maj':
    'El Color Lidio luminoso reposa sobre un acorde mayor con 7ª mayor (Imaj7) y suma la tríada del II arriba (9, #11, 13) con sensación flotante y cinematográfica.',
  'bitonal-tritone':
    'El Contraste bitonal enfrenta dos tríadas mayores separadas por un tritono exacto (bV / I), produciendo máxima tensión bipolar.',
};

function lowercaseFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function pickRandomPoly(
  list: PolychordCardBlueprint[],
  prevId?: PolychordPresetId
): PolychordPresetId {
  const candidates = prevId ? list.filter((p) => p.id !== prevId) : list;
  return (candidates[Math.floor(Math.random() * candidates.length)] ?? list[0]).id;
}

export function PolychordsSection({
  analysis,
  selectedPolychordId,
  activeSeqTag,
  onInspectPolychord,
  onPlayHiddenPolychord,
  onPrepareBlindQuestion,
  onStopPlayback,
}: PolychordsSectionProps) {
  const [quizTargetId, setQuizTargetId] = useState<PolychordPresetId>(() =>
    pickRandomPoly(analysis.polychords)
  );
  const [selectedAnswer, setSelectedAnswer] = useState<PolychordPresetId | null>(null);
  const [hasPlayedQuiz, setHasPlayedQuiz] = useState<boolean>(false);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [totalAttempts, setTotalAttempts] = useState<number>(0);

  useEffect(() => {
    setSelectedAnswer(null);
    setHasPlayedQuiz(false);
  }, [analysis.keyRoot.id]);

  const activeQuizCard = useMemo(
    () => analysis.polychords.find((p) => p.id === quizTargetId) ?? analysis.polychords[0],
    [analysis.polychords, quizTargetId]
  );

  const isQuizAnswered = selectedAnswer !== null;
  const isQuizCorrect = selectedAnswer === activeQuizCard.id;
  const isQuizPlaying = activeSeqTag === 'poly-quiz';

  const handleAnswerQuiz = (choiceId: PolychordPresetId) => {
    if (isQuizAnswered) return;
    setSelectedAnswer(choiceId);
    setTotalAttempts((prev) => prev + 1);
    if (choiceId === activeQuizCard.id) {
      setCorrectCount((prev) => prev + 1);
    }
    onPlayHiddenPolychord(activeQuizCard, true);
  };

  const handleNextQuiz = () => {
    onPrepareBlindQuestion();
    setQuizTargetId(pickRandomPoly(analysis.polychords, activeQuizCard.id));
    setSelectedAnswer(null);
    setHasPlayedQuiz(false);
  };

  const renderNoteChips = (notes: VoicedNote[], keyPrefix: string) => (
    <div className="flex flex-wrap gap-1.5">
      {notes.map((n, idx) => (
        <span
          key={`${keyPrefix}-${n.midi}-${idx}`}
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161924] border border-[#272D40] text-xs font-mono text-zinc-100"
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
  );

  return (
    <div className="space-y-6">
      {/* 1. EXPLICACIÓN PEDAGÓGICA PROFUNDA: EXTENSIONES VS HÍBRIDOS VS POLIACORDES */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {POLYCHORD_PILLARS.map((pillar, idx) => (
          <div
            key={`poly-pillar-${idx}`}
            className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-2.5"
          >
            <div className="text-xs font-mono text-[#E5A93B]">{pillar.source}</div>
            <h3 className="text-base font-bold text-white leading-snug">{pillar.title}</h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{pillar.body}</p>
          </div>
        ))}
      </section>

      {/* 2. LABORATORIO DE SUPERPOSICIÓN (4 POLIACORDES EN LAS 12 TONALIDADES) */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Laboratorio de Poliacordes y Upper Structures · Raíz Activa {analysis.keyRoot.label} (
              {analysis.keyRoot.spanish})
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-white">
            4 Superposiciones Musicales: Escucha Mano Izquierda, Mano Derecha y Poliacorde Completo
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            En cada tarjeta puedes escuchar primero la <strong className="text-white">Estructura Inferior (MI)</strong>,
            después la <strong className="text-white">Estructura Superior (MD)</strong> y finalmente
            ambas juntas (<strong className="text-[#F5D08A]">Poliacorde Completo</strong>) para oír
            cómo dos estructuras sencillas producen tensiones orquestales.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {analysis.polychords.map((card) => {
            const isSelected = selectedPolychordId === card.id;
            return (
              <article
                key={card.id}
                className={`rounded-xl p-5 border flex flex-col justify-between gap-4 transition-colors ${
                  isSelected
                    ? 'bg-[#181D2B] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-base font-bold text-white">{card.title}</h4>
                    <span className="text-xs font-mono text-[#E5A93B]">{card.romanRatio}</span>
                  </div>

                  {/* Estructura Superior e Inferior claramente diferenciadas */}
                  <div className="space-y-2.5">
                    <div className="rounded-lg bg-[#151824] border border-[#E5A93B]/35 p-3 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#F5D08A]">
                          Estructura Superior (MD): {card.upperStructureSymbol}
                        </span>
                        <span className="font-mono text-zinc-400">Registro agudo</span>
                      </div>
                      {renderNoteChips(card.upperNotes, `${card.id}-up`)}
                    </div>

                    <div className="rounded-lg bg-[#141722] border border-[#262C3D] p-3 space-y-1.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-zinc-200">
                          Estructura Inferior (MI): {card.lowerStructureSymbol}
                        </span>
                        <span className="font-mono text-zinc-400">Registro grave-medio</span>
                      </div>
                      {renderNoteChips(card.lowerNotes, `${card.id}-lo`)}
                    </div>
                  </div>

                  {/* Tensiones resultantes + Efecto auditivo + Espaciado registral */}
                  <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
                    <div className="text-[#F5D08A]">
                      <strong className="text-white">Resultado ({card.resultingChordSymbol}): </strong>
                      {card.resultingTensionsLabel}
                    </div>
                    <p className="text-zinc-200">{card.auditoryEffect}</p>
                    <p className="text-xs text-zinc-400">{card.spacingExplanation}</p>
                  </div>
                </div>

                {/* 4 Botones de Escucha Analítica */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1E2230]">
                  <button
                    type="button"
                    onClick={() => onInspectPolychord(card, 'lower')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#141722] hover:bg-[#1E2436] border border-[#262C3E] text-zinc-200 text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                    <span>Solo Inferior (MI)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPolychord(card, 'upper')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#141722] hover:bg-[#1E2436] border border-[#262C3E] text-zinc-200 text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" aria-hidden="true" />
                    <span>Solo Superior (MD)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPolychord(card, 'combined')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Poliacorde Completo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectPolychord(card, 'arpeggio')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
                    <span>Arpegiar (MI → MD)</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. EJERCICIO AUDITIVO DE POLIACORDES */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#222634] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Ejercicio Auditivo de Poliacordes · Base en {analysis.keyRoot.label}</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Reconoce el Color de la Estructura Superior de Oído
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
              Escucha la superposición oculta sin ver las teclas e identifica si corresponde a
              Color Lidio luminoso, Dominante alterada tensa, Dominante #11 brillante o Contraste
              bitonal.
            </p>
          </div>

          <div className="text-xs font-mono text-zinc-300 tabular-nums shrink-0">
            Aciertos: <strong className="text-white">{correctCount}</strong> / {totalAttempts}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0F1117] border border-[#222634] p-4">
          <div className="text-xs sm:text-sm text-zinc-200">
            {isQuizAnswered
              ? `Poliacorde revelado: ${activeQuizCard.polychordNotation} (${activeQuizCard.quizLabel})`
              : hasPlayedQuiz
                ? 'Selecciona abajo la sonoridad que acabas de escuchar o repite el audio.'
                : 'Pulsa para escuchar la superposición oculta en la tonalidad activa.'}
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
                onPlayHiddenPolychord(activeQuizCard, isQuizAnswered);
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
                  <span>Escuchar Poliacorde Oculto</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {analysis.polychords.map((opt) => {
            const isChosen = selectedAnswer === opt.id;
            const isRight = opt.id === activeQuizCard.id;
            let cls =
              'bg-[#0F1117] border-[#252A38] hover:border-[#E5A93B]/80 hover:bg-[#161B28] text-white';
            if (isQuizAnswered) {
              if (isRight) cls = 'bg-[#10241A] border-emerald-500 text-white';
              else if (isChosen) cls = 'bg-[#291417] border-red-500 text-red-100';
              else cls = 'bg-[#0F1117] border-[#1E2230] text-zinc-500';
            }

            return (
              <button
                key={`pq-${opt.id}`}
                type="button"
                disabled={isQuizAnswered}
                onClick={() => handleAnswerQuiz(opt.id)}
                className={`rounded-xl p-4 border text-left transition-all flex items-start justify-between gap-2 ${
                  isQuizAnswered ? 'cursor-default' : 'cursor-pointer'
                } ${cls}`}
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold">{opt.quizLabel}</div>
                  <div className="text-xs text-zinc-400 leading-relaxed">{opt.quizCue}</div>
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
                    ? `¡Correcto! Escuchaste ${activeQuizCard.quizLabel}`
                    : `Lo que sonó fue: ${activeQuizCard.quizLabel}`}
                </h4>
                <div className="text-xs font-mono text-[#F5D08A] mt-0.5">
                  {activeQuizCard.polychordNotation} → {activeQuizCard.resultingChordSymbol}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onInspectPolychord(activeQuizCard, 'arpeggio')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#303952] text-xs font-semibold text-white cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Arpegiar viendo notas</span>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#0F1117] border border-[#242A3A] p-3 space-y-1.5">
                <div className="text-xs font-semibold text-zinc-200">
                  Estructura Inferior (MI): {activeQuizCard.lowerStructureSymbol}
                </div>
                {renderNoteChips(activeQuizCard.lowerNotes, 'pq-lo')}
              </div>
              <div className="rounded-lg bg-[#0F1117] border border-[#E5A93B]/40 p-3 space-y-1.5">
                <div className="text-xs font-semibold text-[#F5D08A]">
                  Estructura Superior (MD): {activeQuizCard.upperStructureSymbol}
                </div>
                {renderNoteChips(activeQuizCard.upperNotes, 'pq-up')}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
              <strong className="text-white">Tensiones resultantes: </strong>
              {activeQuizCard.resultingTensionsLabel}. {activeQuizCard.auditoryEffect}
            </p>
            {!isQuizCorrect && selectedAnswer && (
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-2 border-t border-white/10">
                <strong className="text-white">Clave para diferenciar el color al oído: </strong>
                {POLY_CONTRAST_HINTS[selectedAnswer]} En cambio,{' '}
                {lowercaseFirst(POLY_CONTRAST_HINTS[activeQuizCard.id])}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
