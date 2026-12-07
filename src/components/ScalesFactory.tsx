import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Headphones,
  Layers,
  Play,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Table2,
  Volume2,
  X,
} from 'lucide-react';
import { BaseLetter, ROOT_OPTIONS } from '../music/theory';
import {
  CHORD_STACK_LEVELS,
  ChordStackLevelId,
  computeHarmonicField,
  computeScale,
  HarmonicFieldChord,
  HarmonicFunctionType,
  SCALE_CATEGORIES,
  ScaleDefinition,
  SCALES,
  StepCode,
} from '../music/scales';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { MasterHarmonizationTable } from './MasterHarmonizationTable';
import { ScalesChromaticIntervalsTab } from './ScalesChromaticIntervalsTab';

type ScalesSubTab = 'explorador' | 'cromatica-intervalos' | 'tabla-maestra';

export interface ScalePresetRequest {
  rootId: string;
  scaleId: string;
  requestId: number;
}

interface ScalesFactoryProps {
  externalSelection?: ScalePresetRequest | null;
}

const NOTE_SWATCH_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] text-white border-[#64B5F6]',
  D: 'bg-[#2E7D32] text-white border-[#66BB6A]',
  E: 'bg-[#EAB308] text-[#111318] border-[#FEF08A]',
  F: 'bg-[#EA580C] text-white border-[#FDBA74]',
  G: 'bg-[#DC2626] text-white border-[#FCA5A5]',
  A: 'bg-[#9333EA] text-white border-[#D8B4FE]',
  B: 'bg-[#FF80AB] text-[#111318] border-[#FFC1D6]',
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

const STEP_BLOCK_STYLES: Record<StepCode, string> = {
  T: 'bg-[#1B2130] border-[#334155] text-zinc-100 hover:border-[#E5A93B]',
  S: 'bg-[#231B26] border-[#5B3256] text-fuchsia-200 hover:border-[#E5A93B]',
  'T+S': 'bg-[#262016] border-[#6B4F1D] text-[#F5C563] hover:border-[#E5A93B]',
};

const FUNCTION_BADGE_STYLES: Record<HarmonicFunctionType, string> = {
  tonica: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
  subdominante: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
  dominante: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
};

const FUNCTION_SHORT_TEXT: Record<HarmonicFunctionType, { title: string; subtitle: string }> = {
  tonica: { title: 'Tónica', subtitle: 'Reposo' },
  subdominante: { title: 'Subdominante', subtitle: 'Movimiento' },
  dominante: { title: 'Dominante', subtitle: 'Tensión' },
};

// Escalas acústicamente únicas para el reto auditivo
const QUIZ_POOL_IDS = [
  'mayor',
  'menor-natural',
  'menor-armonica',
  'menor-melodica',
  'pentatonica-mayor',
  'pentatonica-menor',
  'blues',
  'dorico',
  'frigio',
  'lidio',
  'mixolidio',
  'locrio',
];

const QUIZ_ROOTS = ['C', 'D', 'Eb', 'E', 'F', 'G', 'A'];

interface EarChallengeRound {
  rootId: string;
  targetScale: ScaleDefinition;
  options: ScaleDefinition[];
  selectedId: string | null;
}

function createChallengeRound(previousScaleId?: string): EarChallengeRound {
  const pool = SCALES.filter((s) => QUIZ_POOL_IDS.includes(s.id));
  const candidates = previousScaleId ? pool.filter((s) => s.id !== previousScaleId) : pool;
  const targetScale = candidates[Math.floor(Math.random() * candidates.length)];

  const distractorsPool = pool.filter((s) => s.id !== targetScale.id);
  const shuffledDistractors = [...distractorsPool].sort(() => Math.random() - 0.5).slice(0, 2);
  const options = [targetScale, ...shuffledDistractors].sort(() => Math.random() - 0.5);

  const rootId = QUIZ_ROOTS[Math.floor(Math.random() * QUIZ_ROOTS.length)];

  return {
    rootId,
    targetScale,
    options,
    selectedId: null,
  };
}

export function ScalesFactory({ externalSelection }: ScalesFactoryProps) {
  const [activeSubTab, setActiveSubTab] = useState<ScalesSubTab>('explorador');
  const [rootId, setRootId] = useState<string>(externalSelection?.rootId ?? 'C');
  const [scaleId, setScaleId] = useState<string>(externalSelection?.scaleId ?? 'menor-armonica');
  const [activeMidi, setActiveMidi] = useState<number | null>(null);
  const [isPlayingScale, setIsPlayingScale] = useState<boolean>(false);

  // Selector de 5 niveles de apilamiento por terceras en el Campo Armónico
  const [stackLevel, setStackLevel] = useState<ChordStackLevelId>('triadas');
  const [selectedFieldDegree, setSelectedFieldDegree] = useState<number | null>(null);

  // Mini-Reto Auditivo ("Adivina el Color")
  const [isChallengeOpen, setIsChallengeOpen] = useState<boolean>(false);
  const [round, setRound] = useState<EarChallengeRound>(() => createChallengeRound());
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);

  // Sincronizar si el alumno llegó desde "Ver escala ideal en el piano" en Modo 2
  useEffect(() => {
    if (!externalSelection) return;
    rhodesEngine.cancelArpeggio();
    setActiveSubTab('explorador');
    setIsPlayingScale(false);
    setActiveMidi(null);
    setIsChallengeOpen(false);
    setSelectedFieldDegree(null);
    setRootId(externalSelection.rootId);
    setScaleId(externalSelection.scaleId);
  }, [externalSelection]);

  const computed = useMemo(() => computeScale(rootId, scaleId), [rootId, scaleId]);
  const harmonicField = useMemo(() => computeHarmonicField(rootId, scaleId), [rootId, scaleId]);
  const quizComputed = useMemo(
    () => computeScale(round.rootId, round.targetScale.id),
    [round.rootId, round.targetScale.id]
  );

  const activeLevelInfo =
    CHORD_STACK_LEVELS.find((l) => l.id === stackLevel) ?? CHORD_STACK_LEVELS[0];

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopPlayback = () => {
    rhodesEngine.cancelArpeggio();
    setIsPlayingScale(false);
    setActiveMidi(null);
  };

  const handleSubTabChange = (nextTab: ScalesSubTab) => {
    if (nextTab === activeSubTab) return;
    stopPlayback();
    setActiveSubTab(nextTab);
  };

  const playCurrentScale = (targetNotes = computed.notes, highlightKeyboard = true) => {
    setSelectedFieldDegree(null);
    setIsPlayingScale(true);
    void rhodesEngine.playScaleRun(
      targetNotes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setActiveMidi(highlightKeyboard ? midi : null),
      () => {
        setIsPlayingScale(false);
        setActiveMidi(null);
      },
      235
    );
  };

  const handleTogglePlayScale = () => {
    if (isPlayingScale) {
      stopPlayback();
      return;
    }
    playCurrentScale(computed.notes, true);
  };

  const handleNoteBlockClick = (midi: number, toneName: string, keepFieldSelection = false) => {
    stopPlayback();
    if (!keepFieldSelection) {
      setSelectedFieldDegree(null);
    }
    setActiveMidi(midi);
    void rhodesEngine.playSingleNote(toneName, '4n', 0.8);
    window.setTimeout(() => {
      setActiveMidi((current) => (current === midi ? null : current));
    }, 320);
  };

  const handleStepBlockClick = (
    from: { midi: number; toneName: string },
    to: { midi: number; toneName: string }
  ) => {
    setIsPlayingScale(false);
    setSelectedFieldDegree(null);
    void rhodesEngine.playIntervalPair(from, to, (midi) => setActiveMidi(midi));
  };

  const handleFieldChordClick = (chord: HarmonicFieldChord) => {
    stopPlayback();
    setSelectedFieldDegree(chord.degreeIndex);
    const variant = chord.levels[stackLevel];
    void rhodesEngine.playChordBlock(
      variant.notes.map((n) => n.toneName),
      1.75
    );
  };

  const handleStackLevelChange = (nextLevel: ChordStackLevelId) => {
    setStackLevel(nextLevel);
    // Si ya hay un grado seleccionado, sonar y actualizar inmediatamente su nueva extensión en el piano
    if (selectedFieldDegree !== null) {
      const chord = harmonicField[selectedFieldDegree];
      if (chord) {
        const variant = chord.levels[nextLevel];
        void rhodesEngine.playChordBlock(
          variant.notes.map((n) => n.toneName),
          1.75
        );
      }
    }
  };

  const handleToggleChallenge = () => {
    stopPlayback();
    setSelectedFieldDegree(null);
    if (!isChallengeOpen) {
      const fresh = createChallengeRound();
      setRound(fresh);
      setIsChallengeOpen(true);
      const freshComputed = computeScale(fresh.rootId, fresh.targetScale.id);
      playCurrentScale(freshComputed.notes, false);
    } else {
      setIsChallengeOpen(false);
    }
  };

  const handlePlayMysteryScale = () => {
    const reveal = round.selectedId !== null;
    playCurrentScale(quizComputed.notes, reveal);
  };

  const handleGuessOption = (optionId: string) => {
    if (round.selectedId !== null) return;
    stopPlayback();

    const isCorrect = optionId === round.targetScale.id;
    setRound((prev) => ({ ...prev, selectedId: optionId }));

    setRootId(round.rootId);
    setScaleId(round.targetScale.id);
    setSelectedFieldDegree(null);

    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
      setScore((prev) => prev + 10 + (nextStreak > 1 ? 5 : 0));
    } else {
      setStreak(0);
    }
  };

  const handleNextRound = () => {
    stopPlayback();
    setSelectedFieldDegree(null);
    const next = createChallengeRound(round.targetScale.id);
    setRound(next);
    const nextComputed = computeScale(next.rootId, next.targetScale.id);
    playCurrentScale(nextComputed.notes, false);
  };

  const isMysteryHidden = isChallengeOpen && round.selectedId === null;
  const blueNote = computed.notes.find((n) => n.isBlueNote);

  const selectedFieldChord =
    selectedFieldDegree !== null ? harmonicField[selectedFieldDegree] ?? null : null;
  const selectedFieldVariant = selectedFieldChord ? selectedFieldChord.levels[stackLevel] : null;

  // Para el diagrama educativo de apilamiento por terceras, mostramos el grado elegido o el Grado I por defecto
  const inspectedChord = selectedFieldChord ?? harmonicField[0];
  const inspectedVariant = inspectedChord ? inspectedChord.levels[stackLevel] : null;

  const displayedPianoNotes = isMysteryHidden
    ? []
    : selectedFieldVariant
      ? selectedFieldVariant.notes
      : computed.notes;

  return (
    <div className="space-y-8">
      {/* Navegación interna de Escalas y Modos */}
      <nav
        aria-label="Vistas de Escalas y Modos"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        <button
          type="button"
          onClick={() => handleSubTabChange('explorador')}
          aria-pressed={activeSubTab === 'explorador'}
          className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
            activeSubTab === 'explorador'
              ? 'bg-[#1A1F2C] border-[#E5A93B] text-white'
              : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              activeSubTab === 'explorador'
                ? 'bg-[#E5A93B] text-[#0B0C10]'
                : 'bg-[#1B1F2B] text-zinc-400'
            }`}
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-base font-bold leading-snug">
              Explorador de Escalas y Modos
            </div>
            <div className="text-xs text-zinc-400 leading-snug mt-0.5">
              24 escalas y modos, campo armónico y reto auditivo
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSubTabChange('cromatica-intervalos')}
          aria-pressed={activeSubTab === 'cromatica-intervalos'}
          className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
            activeSubTab === 'cromatica-intervalos'
              ? 'bg-[#1A1F2C] border-[#E5A93B] text-white'
              : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              activeSubTab === 'cromatica-intervalos'
                ? 'bg-[#E5A93B] text-[#0B0C10]'
                : 'bg-[#1B1F2B] text-zinc-400'
            }`}
          >
            <Sliders className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-base font-bold leading-snug">
              Cromática, Intervalos y Escala Momentánea
            </div>
            <div className="text-xs text-zinc-400 leading-snug mt-0.5">
              12 semitonos, enarmonía, puntos críticos e inversión
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleSubTabChange('tabla-maestra')}
          aria-pressed={activeSubTab === 'tabla-maestra'}
          className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
            activeSubTab === 'tabla-maestra'
              ? 'bg-[#1A1F2C] border-[#E5A93B] text-white'
              : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              activeSubTab === 'tabla-maestra'
                ? 'bg-[#E5A93B] text-[#0B0C10]'
                : 'bg-[#1B1F2B] text-zinc-400'
            }`}
          >
            <Table2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="text-base font-bold leading-snug">
              Tabla Maestra de Armonización
            </div>
            <div className="text-xs text-zinc-400 leading-snug mt-0.5">
              Modos Griegos, Jazz Avanzado y Pentatónicas/Simétricas
            </div>
          </div>
        </button>
      </nav>

      {activeSubTab === 'tabla-maestra' ? (
        <MasterHarmonizationTable rootId={rootId} onRootChange={setRootId} />
      ) : activeSubTab === 'cromatica-intervalos' ? (
        <ScalesChromaticIntervalsTab rootId={rootId} onRootChange={setRootId} />
      ) : (
        <>
          {/* Escenario Principal: Escala, Paso a Paso y Piano */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400">
              <span>Fábrica de Escalas, Modos y Campo Armónico</span>
              {computed.definition.modeDegreeLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-300">{computed.definition.modeDegreeLabel}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono text-zinc-300 tabular-nums">
                {computed.notes.length - 1} notas por octava
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
                {isMysteryHidden
                  ? 'Escala Misteriosa'
                  : `${computed.rootSpanish} (${computed.rootLabel}) · ${computed.definition.name}`}
              </h1>
            </div>

            {!isMysteryHidden && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                <span className="text-lg sm:text-xl font-mono font-medium text-[#E5A93B] tabular-nums">
                  {computed.definition.degrees.slice(0, -1).join(' - ')}
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="text-sm sm:text-base font-mono text-zinc-400 tabular-nums">
                  {computed.formulaString}
                </span>
                {blueNote && (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8]">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Blue Note: {blueNote.displayName} ({blueNote.spanishName} · {blueNote.degree})
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={isChallengeOpen ? handlePlayMysteryScale : handleTogglePlayScale}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg font-semibold text-base transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] whitespace-nowrap shrink-0 cursor-pointer ${
                isPlayingScale && !isChallengeOpen
                  ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
              }`}
            >
              {isPlayingScale && !isChallengeOpen ? (
                <>
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Detener Escala</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>{isChallengeOpen ? 'Escuchar Reto' : 'Tocar Escala'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleChallenge}
              aria-pressed={isChallengeOpen}
              className={`inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg border font-semibold text-base transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] whitespace-nowrap shrink-0 cursor-pointer ${
                isChallengeOpen
                  ? 'bg-[#1D2536] border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#1B1E28] hover:bg-[#232736] border-[#2E3445] text-zinc-100'
              }`}
            >
              <Headphones className="w-5 h-5" aria-hidden="true" />
              <span>{isChallengeOpen ? 'Salir del Reto' : 'Mini-Reto Auditivo'}</span>
            </button>
          </div>
        </div>

        {/* Mini-Reto Auditivo ("Adivina el Color") */}
        {isChallengeOpen && (
          <div className="rounded-xl bg-[#0F1117] border border-[#2B3345] p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1E2330]">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Mini-Reto Auditivo: Adivina el Color
                </h2>
                <p className="text-sm text-zinc-400">
                  Escucha la escala ascendente y descendente en{' '}
                  <strong className="text-zinc-200">
                    {quizComputed.rootSpanish} ({quizComputed.rootLabel})
                  </strong>{' '}
                  y elige su nombre entre las 3 opciones.
                </p>
              </div>

              <div className="flex items-center gap-4 text-sm font-mono tabular-nums shrink-0">
                <span className="text-zinc-300">
                  Puntos: <strong className="text-[#E5A93B]">{score}</strong>
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="text-zinc-300">
                  Racha: <strong className="text-emerald-400">{streak}</strong>
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="text-zinc-400">
                  Récord: <strong className="text-zinc-200">{bestStreak}</strong>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {round.options.map((opt) => {
                const isAnswered = round.selectedId !== null;
                const isTarget = opt.id === round.targetScale.id;
                const isPicked = opt.id === round.selectedId;

                let stateClasses =
                  'bg-[#161923] hover:bg-[#1E2230] border-[#282E3E] text-zinc-100 cursor-pointer';
                if (isAnswered) {
                  if (isTarget) {
                    stateClasses = 'bg-[#12261E] border-[#22C55E] text-emerald-100';
                  } else if (isPicked && !isTarget) {
                    stateClasses = 'bg-[#2A1417] border-[#EF4444] text-red-100';
                  } else {
                    stateClasses = 'bg-[#11131A] border-[#1F2330] text-zinc-500';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleGuessOption(opt.id)}
                    className={`p-4 rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] flex items-center justify-between gap-3 ${stateClasses}`}
                  >
                    <div>
                      <div className="text-base font-bold leading-snug">{opt.name}</div>
                      {isAnswered && (
                        <div className="text-xs text-zinc-300/80 mt-1 leading-snug">
                          {opt.moodTitle}
                        </div>
                      )}
                    </div>
                    {isAnswered && isTarget && (
                      <Check className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
                    )}
                    {isAnswered && isPicked && !isTarget && (
                      <X className="w-5 h-5 text-red-400 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <button
                type="button"
                onClick={handlePlayMysteryScale}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1A1E29] hover:bg-[#232838] border border-[#2D3446] text-sm font-medium text-zinc-100 transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
                <span>Volver a escuchar</span>
              </button>

              {round.selectedId !== null && (
                <div className="flex flex-wrap items-center gap-4">
                  <span
                    className={`text-sm font-semibold ${
                      round.selectedId === round.targetScale.id
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {round.selectedId === round.targetScale.id
                      ? `¡Excelente oído! Era ${round.targetScale.name} (${round.targetScale.moodTitle}).`
                      : `Era ${round.targetScale.name}: ${round.targetScale.moodTitle}.`}
                  </span>

                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Siguiente Reto</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Construcción Visual Paso a Paso (T, S, T+S) */}
        {!isMysteryHidden && (
          <div className="space-y-3 pt-4 border-t border-[#1F2330]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-zinc-200">
                Construcción Paso a Paso
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-400">
                <span>T = Tono (2 semitonos)</span>
                <span aria-hidden="true">·</span>
                <span className="text-fuchsia-300">S = Semitono (1 semitono)</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#F5C563]">T+S = Tono y Medio (3 semitonos)</span>
              </div>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="flex items-center gap-1.5 min-w-max py-1">
                {computed.notes.map((note, idx) => {
                  const isHighlighted = activeMidi === note.midi;
                  const stepAfter = computed.steps[idx];

                  return (
                    <div key={`${note.midi}-${idx}`} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleNoteBlockClick(note.midi, note.toneName)}
                        aria-label={`Escuchar nota ${note.displayName}${note.octave}`}
                        className={`relative min-w-[64px] px-2.5 py-2.5 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                          NOTE_SWATCH_CLASSES[note.baseLetter]
                        } ${note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''} ${
                          isHighlighted
                            ? 'scale-105 ring-2 ring-[#E5A93B] ring-offset-2 ring-offset-[#13151C]'
                            : note.isBlueNote
                              ? 'ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-[#13151C]'
                              : 'hover:brightness-110'
                        }`}
                      >
                        <span className="text-[10px] font-mono font-semibold opacity-90 leading-none">
                          {note.isBlueNote ? `★ ${note.degree}` : note.degree}
                        </span>
                        <span className="text-base font-bold leading-tight mt-0.5">
                          {note.displayName}
                        </span>
                        <span className="text-[11px] font-medium opacity-85 leading-none">
                          {note.spanishName}
                        </span>
                      </button>

                      {stepAfter && (
                        <button
                          type="button"
                          onClick={() =>
                            handleStepBlockClick(
                              {
                                midi: stepAfter.fromNote.midi,
                                toneName: stepAfter.fromNote.toneName,
                              },
                              {
                                midi: stepAfter.toNote.midi,
                                toneName: stepAfter.toNote.toneName,
                              }
                            )
                          }
                          title={`Escuchar salto de ${stepAfter.labelSpanish} (${stepAfter.fromNote.displayName} → ${stepAfter.toNote.displayName})`}
                          className={`px-2.5 py-1.5 rounded-md border text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            STEP_BLOCK_STYLES[stepAfter.code]
                          }`}
                        >
                          {stepAfter.code}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-xs text-zinc-500">
              Haz clic en cualquier nota o en un bloque de distancia (T, S, T+S) para escuchar ese salto en el piano eléctrico.
            </p>
          </div>
        )}

        {/* Indicador cuando el teclado muestra un acorde del Campo Armónico */}
        {!isMysteryHidden && selectedFieldChord && selectedFieldVariant && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-[#1A1E2A] border border-[#E5A93B]/60 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-[#E5A93B] font-semibold">
                Grado {selectedFieldChord.romanNumeral}
              </span>
              <span className="text-white font-bold text-base">
                {selectedFieldVariant.symbol}
              </span>
              <span className="text-zinc-300">({selectedFieldVariant.nameSpanish})</span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="font-mono text-zinc-200 tabular-nums">
                {selectedFieldVariant.formula}
              </span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="text-zinc-400">{selectedFieldChord.functionLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedFieldDegree(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93B] hover:text-[#F5C563] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver a ver toda la escala</span>
            </button>
          </div>
        )}

        {/* Teclado Visual de 3 Octavas */}
        <PianoKeyboard
          activeNotes={displayedPianoNotes}
          arpeggioMidi={isMysteryHidden ? null : activeMidi}
        />

        {/* Leyenda Exacta de Colores */}
        <ColorLegend />
      </section>

      {/* Generador Universal de Campo Armónico (solo escalas con campo diatónico de 7 grados) */}
      {!isMysteryHidden && harmonicField.length > 0 && (
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                  Campo Armónico Completo · {computed.rootSpanish} {computed.definition.shortName}
                </h2>
                <p className="text-sm text-zinc-400">
                  Elige el nivel de apilamiento por terceras y haz clic en cualquier grado (I al VII) para escucharlo, verlo en el piano y descubrir qué notas se apilan y cuáles se saltan.
                </p>
              </div>
              <span className="text-sm font-mono text-[#E5A93B] tabular-nums shrink-0">
                {activeLevelInfo.noteCount} notas · {activeLevelInfo.formulaLabel}
              </span>
            </div>

            {/* Selector de exactamente 5 niveles de apilamiento por terceras */}
            <div
              role="group"
              aria-label="Niveles de apilamiento por terceras"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
            >
              {CHORD_STACK_LEVELS.map((level) => {
                const isSelected = stackLevel === level.id;
                return (
                  <button
                    key={level.id}
                    type="button"
                    onClick={() => handleStackLevelChange(level.id)}
                    aria-pressed={isSelected}
                    className={`px-3.5 py-3 rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
                      isSelected
                        ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                        : 'bg-[#0F1117] hover:bg-[#191D28] border-[#252A38] text-zinc-200'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-sm font-bold leading-snug">
                        {level.label}
                      </span>
                      <span
                        className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                          isSelected ? 'text-[#0B0C10]/80' : 'text-[#E5A93B]'
                        }`}
                      >
                        {level.noteCount}n
                      </span>
                    </div>
                    <div
                      className={`text-[11px] font-mono mt-1 tabular-nums leading-snug ${
                        isSelected ? 'text-[#0B0C10]/85 font-medium' : 'text-zinc-400'
                      }`}
                    >
                      {level.formulaLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fila interactiva de los 7 Grados (I al VII) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {harmonicField.map((chord) => {
              const isSelected = selectedFieldDegree === chord.degreeIndex;
              const variant = chord.levels[stackLevel];
              const funcText = FUNCTION_SHORT_TEXT[chord.functionType];

              return (
                <button
                  key={`${rootId}-${scaleId}-deg-${chord.degreeIndex}`}
                  type="button"
                  onClick={() => handleFieldChordClick(chord)}
                  aria-pressed={isSelected}
                  className={`p-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#1F2433] border-[#E5A93B]'
                      : 'bg-[#0F1117] hover:bg-[#171B26] border-[#222633]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span
                        className={isSelected ? 'text-[#E5A93B] font-semibold' : 'text-zinc-500'}
                      >
                        Grado {chord.romanNumeral}
                      </span>
                    </div>

                    <div className="text-lg sm:text-xl font-bold text-white tracking-tight leading-tight break-words">
                      {variant.symbol}
                    </div>

                    <div className="text-[11px] font-mono text-zinc-400 tabular-nums leading-snug">
                      {variant.formula}
                    </div>
                  </div>

                  {/* Etiqueta suave de Función Armónica */}
                  <div
                    className={`px-2 py-1.5 rounded-md border text-[11px] leading-tight ${FUNCTION_BADGE_STYLES[chord.functionType]}`}
                  >
                    <div className="font-semibold">{funcText.title}</div>
                    <div className="opacity-85">{funcText.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mapa Visual de Apilamiento por Terceras: Notas Apiladas vs. Notas Saltadas */}
          {inspectedChord && inspectedVariant && (
            <div className="rounded-xl bg-[#0F1117] border border-[#232838] p-4 md:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                    <Layers className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
                    <span>
                      Cómo se forma{' '}
                      <span className="text-[#E5A93B]">{inspectedVariant.symbol}</span> (Grado{' '}
                      {inspectedChord.romanNumeral}) apilando por terceras
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-400">
                    Se toma una nota de la escala y se salta la siguiente de forma alternada. Haz clic en cualquier nota apilada para escucharla.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleFieldChordClick(inspectedChord)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1A1F2C] hover:bg-[#232A3C] border border-[#E5A93B]/60 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                  <span>Tocar {inspectedVariant.symbol}</span>
                </button>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="flex items-stretch gap-2 min-w-max py-1">
                  {inspectedVariant.stackingSlots.map((slot) => {
                    if (slot.isStacked) {
                      const isKeyActive = activeMidi === slot.note.midi;
                      return (
                        <button
                          key={`slot-${slot.positionNumber}`}
                          type="button"
                          onClick={() =>
                            handleNoteBlockClick(slot.note.midi, slot.note.toneName, true)
                          }
                          aria-label={`Nota apilada ${slot.note.displayName} (${slot.chordRoleLabel})`}
                          className={`min-w-[68px] px-2.5 py-2.5 rounded-lg border-2 flex flex-col items-center justify-between gap-1 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            NOTE_SWATCH_CLASSES[slot.note.baseLetter]
                          } ${slot.note.isAccidental ? HATCH_CLASS[slot.note.baseLetter] : ''} ${
                            isKeyActive
                              ? 'scale-105 ring-2 ring-[#E5A93B] ring-offset-2 ring-offset-[#0F1117]'
                              : 'hover:brightness-110'
                          }`}
                        >
                          <span className="text-[10px] font-mono font-bold leading-none opacity-90">
                            {slot.chordRoleLabel}
                          </span>
                          <span className="text-base font-bold leading-none">
                            {slot.note.displayName}
                          </span>
                          <span className="text-[10px] font-semibold leading-none opacity-90">
                            Apilada
                          </span>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={`slot-${slot.positionNumber}`}
                        className="min-w-[58px] px-2 py-2.5 rounded-lg border border-dashed border-zinc-700/80 bg-[#0B0C10]/80 text-zinc-500 flex flex-col items-center justify-between gap-1 select-none"
                        title={`${slot.note.displayName} (${slot.note.spanishName}) pertenece a la escala pero se salta al apilar por terceras`}
                      >
                        <span className="text-[10px] font-mono leading-none text-zinc-600">
                          {slot.positionNumber}ª
                        </span>
                        <span className="text-sm font-semibold line-through decoration-zinc-600 leading-none">
                          {slot.note.displayName}
                        </span>
                        <span className="text-[10px] leading-none text-zinc-500">se salta</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Leyenda de Funciones Armónicas */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-[#1F2330] text-xs text-zinc-400">
            <span className="text-zinc-300 font-medium">Funciones armónicas:</span>
            <span className="text-emerald-300">Tónica = Reposo y estabilidad</span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-300">Subdominante = Puente y movimiento</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Dominante = Tensión que pide resolver</span>
          </div>
        </section>
      )}

      {/* Personalidad y Superpoder de cada Escala */}
      {!isMysteryHidden && (
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Personalidad y Superpoder · {computed.definition.name}
            </h2>
            <span className="text-sm font-mono text-[#E5A93B]">{computed.formulaString}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#1F2330]">
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-[#E5A93B]">01. Personalidad sonora</div>
              <h3 className="text-lg font-semibold text-white">{computed.definition.moodTitle}</h3>
              <p className="text-base text-zinc-400 leading-relaxed">
                {computed.definition.moodDescription}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono text-[#E5A93B]">02. Nota clave</div>
              <h3 className="text-lg font-semibold text-white">El secreto del color</h3>
              <p className="text-base text-zinc-400 leading-relaxed">
                {computed.definition.characteristicNote}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-mono text-[#E5A93B]">03. Dónde se escucha</div>
              <h3 className="text-lg font-semibold text-white">Estilos y referencias</h3>
              <p className="text-base text-zinc-400 leading-relaxed">
                {computed.definition.musicalExamples}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Selectores de Nota Raíz y Escala / Modo */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-1">
        <div className="lg:col-span-5 space-y-3.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-white">1. Nota Raíz</h2>
            <span className="text-sm text-zinc-400">12 tonalidades</span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2">
            {ROOT_OPTIONS.map((root) => {
              const isSelected = root.id === rootId && !isMysteryHidden;
              return (
                <button
                  key={root.id}
                  type="button"
                  onClick={() => {
                    stopPlayback();
                    setSelectedFieldDegree(null);
                    if (isChallengeOpen) setIsChallengeOpen(false);
                    setRootId(root.id);
                    const next = computeScale(root.id, scaleId);
                    void rhodesEngine.playSingleNote(next.notes[0].toneName, '4n', 0.8);
                  }}
                  aria-pressed={isSelected}
                  className={`min-h-[56px] px-3 py-2.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
                    isSelected
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                      : 'bg-[#13151C] hover:bg-[#1B1F2A] border-[#242836] text-zinc-100'
                  }`}
                >
                  <span className="text-lg font-bold leading-tight">{root.label}</span>
                  <span
                    className={`text-xs leading-tight mt-0.5 ${
                      isSelected ? 'text-[#0B0C10]/80 font-medium' : 'text-zinc-400'
                    }`}
                  >
                    {root.spanish}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6 lg:border-l lg:border-[#1E222D] lg:pl-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-white">2. Escala o Modo</h2>
            <span className="text-sm text-zinc-400">
              4 categorías · 24 escalas y modos transponibles
            </span>
          </div>

          <div className="space-y-6">
            {SCALE_CATEGORIES.map((category) => {
              const items = SCALES.filter((s) => s.category === category.id);
              return (
                <div key={category.id} className="space-y-2.5">
                  <h3 className="text-sm font-medium text-zinc-400">{category.label}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {items.map((scale) => {
                      const isSelected = scale.id === scaleId && !isMysteryHidden;
                      return (
                        <button
                          key={scale.id}
                          type="button"
                          onClick={() => {
                            stopPlayback();
                            setSelectedFieldDegree(null);
                            if (isChallengeOpen) setIsChallengeOpen(false);
                            setScaleId(scale.id);
                          }}
                          aria-pressed={isSelected}
                          className={`min-h-[52px] px-3.5 py-2.5 rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#222736] border-[#E5A93B] text-white'
                              : 'bg-[#13151C] hover:bg-[#1B1F2A] border-[#242836] text-zinc-200'
                          }`}
                        >
                          <span className="text-sm sm:text-base font-semibold leading-snug">
                            {scale.shortName}
                          </span>
                          <span
                            className={`text-xs font-mono shrink-0 ${
                              scale.id === 'blues'
                                ? 'text-[#38BDF8]'
                                : isSelected
                                  ? 'text-[#E5A93B]'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {scale.id === 'blues'
                              ? '★ #4'
                              : scale.modeDegreeLabel
                                ? scale.modeDegreeLabel.replace('Grado ', '').replace(' Menor Melódica', ' MM').replace(' Menor Armónica', ' MA')
                                : `${scale.intervals.length - 1}n`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
