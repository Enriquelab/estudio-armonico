import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  FlipHorizontal2,
  GraduationCap,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  getNegativeHarmonyForKey,
  MirrorPair,
  NegativeChordVoicing,
} from '../music/negativeHarmony';
import { BaseLetter, NOTE_COLORS, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { ProgressionRhythmToggle } from './ProgressionRhythmToggle';

interface NegativeHarmonyModeProps {
  masterBpm: number;
  onMasterBpmChange: (nextBpm: number) => void;
}

type Polarity = 'positive' | 'negative';
type ProgressionId = 'ii-v-i' | 'pop-jazz';

interface ActiveDisplayState {
  title: string;
  subtitle: string;
  polarityTag: 'Positiva' | 'Negativa' | 'Eje Espejo';
  formula: string;
  notes: VoicedNote[];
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

const NOTE_HATCH_CLASS: Record<BaseLetter, string> = {
  C: 'accidental-hatch-dark',
  D: 'accidental-hatch-dark',
  E: 'accidental-hatch-light',
  F: 'accidental-hatch-dark',
  G: 'accidental-hatch-dark',
  A: 'accidental-hatch-dark',
  B: 'accidental-hatch-light',
};

export function NegativeHarmonyMode({
  masterBpm,
  onMasterBpmChange,
}: NegativeHarmonyModeProps) {
  const [selectedRootId, setSelectedRootId] = useState<string>('C');
  const [selectedProgId, setSelectedProgId] = useState<ProgressionId>('ii-v-i');
  const [polarity, setPolarity] = useState<Polarity>('positive');
  const [isLoopPlaying, setIsLoopPlaying] = useState<boolean>(false);
  const [loopStepIndex, setLoopStepIndex] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  const [selectedConverterId, setSelectedConverterId] = useState<string | null>('v7-ivm6-negative');
  const [selectedMirrorPairId, setSelectedMirrorPairId] = useState<string | null>(null);
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [customDisplay, setCustomDisplay] = useState<ActiveDisplayState | null>(null);

  const keyData = useMemo(() => getNegativeHarmonyForKey(selectedRootId), [selectedRootId]);

  const activeProgression = useMemo(() => {
    return (
      keyData.progressions.find((p) => p.id === selectedProgId) ?? keyData.progressions[0]
    );
  }, [keyData, selectedProgId]);

  const activeProgressionChords =
    polarity === 'positive' ? activeProgression.positiveChords : activeProgression.negativeChords;
  const contrastingProgressionChords =
    polarity === 'positive' ? activeProgression.negativeChords : activeProgression.positiveChords;

  const fallbackDisplay: ActiveDisplayState = useMemo(() => {
    const defaultPair = keyData.conversions[0]; // V7 <-> ivm6
    const chord = defaultPair.negative;
    return {
      title: chord.symbol,
      subtitle: `${chord.roman} · ${chord.roleLabel}`,
      polarityTag: 'Negativa',
      formula: chord.formula,
      notes: chord.notes,
    };
  }, [keyData]);

  const activeDisplay: ActiveDisplayState = useMemo(() => {
    if (isLoopPlaying) {
      const chord = activeProgressionChords[loopStepIndex] ?? activeProgressionChords[0];
      return {
        title: chord.symbol,
        subtitle: `${chord.roman} · ${chord.roleLabel}`,
        polarityTag: polarity === 'positive' ? 'Positiva' : 'Negativa',
        formula: chord.formula,
        notes: chord.notes,
      };
    }
    return customDisplay ?? fallbackDisplay;
  }, [isLoopPlaying, activeProgressionChords, loopStepIndex, polarity, customDisplay, fallbackDisplay]);

  useEffect(() => {
    return () => {
      rhodesEngine.stopStyleLoop();
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopLoopIfRunning = () => {
    if (isLoopPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsLoopPlaying(false);
      setCurrentBeat(0);
    }
    rhodesEngine.cancelArpeggio();
    setArpeggioMidi(null);
  };

  const handleRootChange = (nextRootId: string) => {
    if (nextRootId === selectedRootId) return;
    stopLoopIfRunning();
    setSelectedRootId(nextRootId);
    setLoopStepIndex(0);
    setSelectedMirrorPairId(null);
    setSelectedConverterId('v7-ivm6-negative');
    setCustomDisplay(null);
  };

  const playSingleChord = (
    chord: NegativeChordVoicing,
    tag: 'Positiva' | 'Negativa',
    converterSelectionId: string | null = null
  ) => {
    stopLoopIfRunning();
    setSelectedMirrorPairId(null);
    setSelectedConverterId(converterSelectionId);
    setCustomDisplay({
      title: chord.symbol,
      subtitle: `${chord.roman} · ${chord.roleLabel}`,
      polarityTag: tag,
      formula: chord.formula,
      notes: chord.notes,
    });
    void rhodesEngine.playChordBlock(
      chord.notes.map((n) => n.toneName),
      1.75
    );
  };

  const handleMirrorPairClick = (pair: MirrorPair) => {
    stopLoopIfRunning();
    setSelectedConverterId(null);
    setSelectedMirrorPairId(pair.id);
    setCustomDisplay({
      title: `${pair.positive.displayName} ↔ ${pair.negative.displayName}`,
      subtitle: `Pareja espejo (${pair.positive.spanishName} ↔ ${pair.negative.spanishName}) · Grados ${pair.positiveDegree} ↔ ${pair.negativeDegree}`,
      polarityTag: 'Eje Espejo',
      formula: `${pair.positiveDegree} ↔ ${pair.negativeDegree}`,
      notes: [pair.positive.voiced, pair.negative.voiced],
    });
    void rhodesEngine.playIntervalPair(
      { midi: pair.positive.voiced.midi, toneName: pair.positive.voiced.toneName },
      { midi: pair.negative.voiced.midi, toneName: pair.negative.voiced.toneName },
      (midi) => setArpeggioMidi(midi)
    );
  };

  const handleQuickCadenceDemo = (mode: Polarity) => {
    stopLoopIfRunning();
    setSelectedMirrorPairId(null);
    const v7OrIvm6 =
      mode === 'positive' ? keyData.conversions[0].positive : keyData.conversions[0].negative;
    const tonic = keyData.conversions[4].positive; // IMaj7
    const pairChords = [v7OrIvm6, tonic];

    setSelectedConverterId(mode === 'positive' ? 'v7-ivm6-positive' : 'v7-ivm6-negative');
    void rhodesEngine.playChordSequence(
      pairChords.map((ch) => ({ toneNames: ch.notes.map((n) => n.toneName) })),
      1050,
      (idx) => {
        if (idx === null) return;
        const ch = pairChords[idx];
        setCustomDisplay({
          title: ch.symbol,
          subtitle: `${ch.roman} · ${ch.roleLabel}`,
          polarityTag: mode === 'positive' ? 'Positiva' : 'Negativa',
          formula: ch.formula,
          notes: ch.notes,
        });
      }
    );
  };

  const buildLoopMeasures = (chords: NegativeChordVoicing[]) => ({
    groovePattern: 'simple' as const,
    measures: chords.map((ch) => ({
      toneNames: ch.notes.map((n) => n.toneName),
    })),
  });

  const handleToggleLoop = async () => {
    if (isLoopPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsLoopPlaying(false);
      setCurrentBeat(0);
      return;
    }

    rhodesEngine.cancelArpeggio();
    setArpeggioMidi(null);
    setSelectedMirrorPairId(null);
    setSelectedConverterId(null);
    setIsLoopPlaying(true);
    setLoopStepIndex(0);
    setCurrentBeat(0);

    await rhodesEngine.startProgressionLoop(buildLoopMeasures(activeProgressionChords), masterBpm, {
      onStep: (barIndex, beatIndex) => {
        setLoopStepIndex(barIndex);
        setCurrentBeat(beatIndex);
      },
    });
  };

  const handlePolaritySwitch = (nextPolarity: Polarity) => {
    if (nextPolarity === polarity) return;
    setPolarity(nextPolarity);
    const nextChords =
      nextPolarity === 'positive'
        ? activeProgression.positiveChords
        : activeProgression.negativeChords;

    if (isLoopPlaying) {
      rhodesEngine.updateProgressionLoop(buildLoopMeasures(nextChords));
    } else {
      const idx = Math.min(loopStepIndex, nextChords.length - 1);
      const chord = nextChords[idx];
      if (chord) {
        playSingleChord(chord, nextPolarity === 'positive' ? 'Positiva' : 'Negativa', null);
      }
    }
  };

  const handleSelectProgression = (nextId: ProgressionId) => {
    if (nextId === selectedProgId) return;
    stopLoopIfRunning();
    setSelectedProgId(nextId);
    setLoopStepIndex(0);
    const nextProg = keyData.progressions.find((p) => p.id === nextId) ?? keyData.progressions[0];
    const nextChords =
      polarity === 'positive' ? nextProg.positiveChords : nextProg.negativeChords;
    if (nextChords[0]) {
      playSingleChord(nextChords[0], polarity === 'positive' ? 'Positiva' : 'Negativa', null);
    }
  };

  const handleComparatorChordClick = (index: number) => {
    setLoopStepIndex(index);
    const chord = activeProgressionChords[index];
    if (chord) {
      playSingleChord(chord, polarity === 'positive' ? 'Positiva' : 'Negativa', null);
    }
  };

  const v7Chord = keyData.conversions[0].positive;
  const ivm6Chord = keyData.conversions[0].negative;
  const tonicChord = keyData.conversions[4].positive;

  return (
    <div className="space-y-7">
      {/* Cabecera y selector de las 12 tonalidades */}
      <section className="space-y-5 border-b border-[#1D212C] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A93B]">
              Inspirada en Ernst Levy y Jacob Collier
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Armonía Negativa
            </h1>
            <p className="text-sm text-zinc-400 max-w-2xl">
              Descubre cómo invertir la gravedad armónica mediante el eje espejo y transforma
              progresiones clásicas en colores oscuros, cálidos y cinematográficos en las 12
              tonalidades.
            </p>
          </div>

          <div className="text-xs font-mono text-zinc-400 shrink-0">
            Tonalidad activa:{' '}
            <span className="text-white font-semibold">
              {keyData.root.spanish} Mayor ({keyData.root.label})
            </span>
          </div>
        </div>

        {/* Transpositor de 12 tonalidades */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="font-medium text-zinc-300">Transponer a cualquiera de las 12 tonalidades</span>
            <span>Todo el eje espejo, acordes y comparador A/B se actualizan al instante</span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2" role="group" aria-label="Tonalidad">
            {ROOT_OPTIONS.map((option) => {
              const isSelected = option.id === selectedRootId;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleRootChange(option.id)}
                  aria-pressed={isSelected}
                  className={`py-2 px-1.5 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelected
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                      : 'bg-[#13151C] border-[#232734] text-zinc-200 hover:border-[#3A4154] hover:bg-[#181B25]'
                  }`}
                >
                  <div className="text-sm font-bold leading-none">{option.label}</div>
                  <div
                    className={`text-[11px] mt-1 leading-none ${
                      isSelected ? 'text-[#0B0C10]/80 font-medium' : 'text-zinc-400'
                    }`}
                  >
                    {option.spanish}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* BLOQUE 1: ¿Qué es esto? (Explicado fácil) */}
      <section
        aria-label="¿Qué es la armonía negativa?"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
          <h2 className="text-lg font-bold text-white">1. ¿Qué es esto? (Explicado fácil)</h2>
        </div>

        <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed">
          La armonía negativa funciona como <strong className="text-white font-semibold">poner un espejo frente a la escala</strong>.
          En la armonía normal, la tensión «empuja hacia arriba» para volver a casa (por ejemplo,{' '}
          <span className="font-mono text-white font-semibold">{v7Chord.symbol}</span> resolviendo hacia{' '}
          <span className="font-mono text-white font-semibold">{keyData.tonicMajorSymbol}</span>).
          Al pasar esos mismos acordes por el espejo, la gravedad se invierte y la resolución ocurre{' '}
          <strong className="text-white font-semibold">«cayendo suavemente hacia abajo»</strong> (como{' '}
          <span className="font-mono text-[#E5A93B] font-semibold">{ivm6Chord.symbol}</span> hacia{' '}
          <span className="font-mono text-white font-semibold">{keyData.tonicMajorSymbol}</span>),
          logrando un sonido oscuro, cálido y cinematográfico sin perder la sensación de descanso.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => handleQuickCadenceDemo('positive')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F1117] border border-[#2A3040] text-xs sm:text-sm font-medium text-zinc-200 hover:border-[#4A536C] hover:text-white transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            <span>
              Escuchar gravedad normal:{' '}
              <strong className="font-mono text-white">
                {v7Chord.symbol} → {tonicChord.symbol}
              </strong>
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleQuickCadenceDemo('negative')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1A1710] border border-[#5C451A] text-xs sm:text-sm font-medium text-[#F5D08A] hover:border-[#E5A93B] hover:text-white transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
            <span>
              Escuchar espejo negativo:{' '}
              <strong className="font-mono text-[#E5A93B]">
                {ivm6Chord.symbol} → {tonicChord.symbol}
              </strong>
            </span>
          </button>
        </div>
      </section>

      {/* BLOQUE 2: El Eje Espejo y Conversor Interactivo */}
      <section aria-label="El Eje Espejo y Conversor Interactivo" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FlipHorizontal2 className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">
              2. El Eje Espejo y Conversor Interactivo
            </h2>
          </div>
          <span className="text-xs text-zinc-400">
            Haz clic en cualquier pareja de notas o acorde para escucharlo en el piano Rhodes
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Izquierda: 6 Parejas Espejo */}
          <div className="lg:col-span-5 rounded-2xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">
                Las 6 Parejas Espejo en {keyData.root.spanish} Mayor
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                El eje espejo pasa exactamente entre{' '}
                <strong className="text-zinc-100 font-mono">
                  {keyData.axisUpper.displayName} ({keyData.axisUpper.spanishName})
                </strong>{' '}
                y{' '}
                <strong className="text-zinc-100 font-mono">
                  {keyData.axisLower.displayName} ({keyData.axisLower.spanishName})
                </strong>
                . Cada nota se refleja a la misma distancia del lado opuesto.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
              {keyData.mirrorPairs.map((pair) => {
                const isSelected = selectedMirrorPairId === pair.id;
                return (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={() => handleMirrorPairClick(pair)}
                    aria-pressed={isSelected}
                    className={`rounded-xl p-3 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                      isSelected
                        ? 'bg-[#1B202E] border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#222634] hover:border-[#3A4154] hover:bg-[#161923]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[pair.positive.baseLetter]} ${
                            pair.positive.isAccidental
                              ? NOTE_HATCH_CLASS[pair.positive.baseLetter]
                              : ''
                          } shrink-0`}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-bold font-mono text-white">
                          {pair.positive.displayName}
                        </span>
                      </span>

                      <ArrowLeftRight className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" aria-hidden="true" />

                      <span className="inline-flex items-center gap-1.5">
                        <span className="text-sm font-bold font-mono text-white">
                          {pair.negative.displayName}
                        </span>
                        <span
                          className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[pair.negative.baseLetter]} ${
                            pair.negative.isAccidental
                              ? NOTE_HATCH_CLASS[pair.negative.baseLetter]
                              : ''
                          } shrink-0`}
                          aria-hidden="true"
                        />
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                      <span>{pair.positive.spanishName}</span>
                      <span className="font-mono text-zinc-500">
                        {pair.positiveDegree} ↔ {pair.negativeDegree}
                      </span>
                      <span>{pair.negative.spanishName}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Derecha: Conversor Positivo <-> Negativo */}
          <div className="lg:col-span-7 rounded-2xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                Acordes Principales: Positiva ↔ Reflejo Negativo
              </h3>
              <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
                Toca cada lado para comparar
              </span>
            </div>

            <div className="space-y-2.5">
              {keyData.conversions.map((pair) => {
                const posId = `${pair.id}-positive`;
                const negId = `${pair.id}-negative`;
                const isPosSelected = selectedConverterId === posId && !isLoopPlaying;
                const isNegSelected = selectedConverterId === negId && !isLoopPlaying;

                return (
                  <div
                    key={pair.id}
                    className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3"
                  >
                    {/* Botón Positivo */}
                    <button
                      type="button"
                      onClick={() => playSingleChord(pair.positive, 'Positiva', posId)}
                      aria-pressed={isPosSelected}
                      className={`text-left rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isPosSelected
                          ? 'bg-[#1B202E] border-[#E5A93B]'
                          : 'bg-[#0F1117] border-[#222634] hover:border-[#3A4154] hover:bg-[#161923]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-zinc-400">
                          {pair.positive.roman}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.positive.rootLetter]} ${
                            pair.positive.isRootAccidental
                              ? NOTE_HATCH_CLASS[pair.positive.rootLetter]
                              : ''
                          } shrink-0`}
                          title={`Fundamental: ${NOTE_COLORS[pair.positive.rootLetter].spanishName}`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-base font-bold font-mono text-white mt-0.5">
                        {pair.positive.symbol}
                      </div>
                    </button>

                    {/* Indicador Espejo */}
                    <div
                      className="flex flex-col items-center justify-center px-1 text-zinc-500"
                      aria-hidden="true"
                    >
                      <ArrowLeftRight className="w-4 h-4 text-[#E5A93B]" />
                    </div>

                    {/* Botón Negativo */}
                    <button
                      type="button"
                      onClick={() => playSingleChord(pair.negative, 'Negativa', negId)}
                      aria-pressed={isNegSelected}
                      className={`text-left rounded-xl px-3.5 py-2.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isNegSelected
                          ? 'bg-[#211C13] border-[#E5A93B]'
                          : 'bg-[#11131B] border-[#2A2D3B] hover:border-[#E5A93B]/60 hover:bg-[#191B25]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[#E5A93B]">
                          {pair.negative.roman}
                        </span>
                        <span
                          className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.negative.rootLetter]} ${
                            pair.negative.isRootAccidental
                              ? NOTE_HATCH_CLASS[pair.negative.rootLetter]
                              : ''
                          } shrink-0`}
                          title={`Fundamental: ${NOTE_COLORS[pair.negative.rootLetter].spanishName}`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-base font-bold font-mono text-white mt-0.5">
                        {pair.negative.symbol}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Teclado Rhodes de 3 Octavas Sincronizado */}
      <section
        aria-label="Piano Rhodes sincronizado"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-xl font-bold font-mono text-white">{activeDisplay.title}</span>
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                activeDisplay.polarityTag === 'Negativa'
                  ? 'text-[#E5A93B]'
                  : activeDisplay.polarityTag === 'Eje Espejo'
                    ? 'text-sky-300'
                    : 'text-zinc-300'
              }`}
            >
              {activeDisplay.polarityTag}
            </span>
            <span className="text-xs text-zinc-400">{activeDisplay.subtitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeDisplay.notes.map((note) => (
              <span
                key={`${note.midi}-${note.degree}-${note.displayName}`}
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#0F1117] border border-[#252A38] text-xs"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[note.baseLetter]} ${
                    note.isAccidental ? NOTE_HATCH_CLASS[note.baseLetter] : ''
                  } shrink-0`}
                  aria-hidden="true"
                />
                <span className="font-semibold text-zinc-100">{note.spanishName}</span>
                <span className="text-zinc-500 font-mono">{note.degree}</span>
              </span>
            ))}
          </div>
        </div>

        <PianoKeyboard activeNotes={activeDisplay.notes} arpeggioMidi={arpeggioMidi} />

        <ColorLegend />
      </section>

      {/* BLOQUE 3: Comparador A/B Estilo Jacob Collier */}
      <section
        aria-label="Comparador A/B Estilo Jacob Collier"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#202431]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
              <h2 className="text-lg font-bold text-white">
                3. Comparador A/B Estilo Jacob Collier
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">
              Alterna con un clic entre la versión original y su reflejo negativo — incluso mientras
              está sonando — para percibir el cambio instantáneo de color.
            </p>
          </div>

          {/* Selector entre las 2 progresiones */}
          <div
            className="inline-flex rounded-lg bg-[#0E1016] border border-[#262B3A] p-1 gap-1 self-start lg:self-auto"
            role="tablist"
            aria-label="Seleccionar progresión"
          >
            {keyData.progressions.map((prog) => {
              const isSelected = prog.id === selectedProgId;
              return (
                <button
                  key={prog.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectProgression(prog.id)}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-[#232838] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {prog.id === 'ii-v-i' ? 'Cadencia ii – V – I' : 'Círculo I – vi – ii – V – I'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Barra de Switch A/B + Controles de Audio */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Switch A / B */}
          <div
            className="grid grid-cols-2 rounded-xl bg-[#0D0F15] border border-[#272C3B] p-1 gap-1 w-full md:w-auto"
            role="group"
            aria-label="Alternar entre armonía positiva y negativa"
          >
            <button
              type="button"
              onClick={() => handlePolaritySwitch('positive')}
              aria-pressed={polarity === 'positive'}
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                polarity === 'positive'
                  ? 'bg-[#23293A] text-white border border-[#3E4761]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              A · Versión Original (Positiva)
            </button>

            <button
              type="button"
              onClick={() => handlePolaritySwitch('negative')}
              aria-pressed={polarity === 'negative'}
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                polarity === 'negative'
                  ? 'bg-[#E5A93B] text-[#0B0C10] border border-[#E5A93B]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              B · Versión Armonía Negativa
            </button>
          </div>

          {/* Controles de reproducción */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isLoopPlaying && (
              <div
                className="flex items-center gap-1 text-xs font-mono text-zinc-400 mr-1"
                aria-label={`Pulso ${currentBeat + 1} de 4`}
              >
                {[0, 1, 2, 3].map((beat) => (
                  <span
                    key={beat}
                    className={`w-5 h-5 rounded flex items-center justify-center text-[11px] font-bold ${
                      currentBeat === beat
                        ? 'bg-[#E5A93B] text-[#0B0C10]'
                        : 'bg-[#1A1E29] text-zinc-500'
                    }`}
                  >
                    {beat + 1}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onMasterBpmChange(activeProgression.defaultBpm)}
              disabled={masterBpm === activeProgression.defaultBpm}
              className={`px-3 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                masterBpm === activeProgression.defaultBpm
                  ? 'bg-[#101218] border-[#222634] text-zinc-500 cursor-default'
                  : 'bg-[#161922] border-[#2B3142] text-zinc-300 hover:text-white'
              }`}
            >
              {activeProgression.defaultBpm} BPM sugerido
            </button>

            <button
              type="button"
              onClick={handleToggleLoop}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isLoopPlaying
                  ? 'bg-[#2A1B1D] border border-[#991B1B] text-red-100 hover:bg-[#3A2225]'
                  : 'bg-[#E5A93B] text-[#0B0C10] hover:bg-[#F0B94D]'
              }`}
            >
              {isLoopPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener Ciclo</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Reproducir Comparación</span>
                </>
              )}
            </button>

            <ProgressionRhythmToggle compact />
          </div>
        </div>

        {/* Tarjetas de acordes de la progresión activa + contraste 1 a 1 */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              <strong className="text-zinc-200">{activeProgression.title}:</strong>{' '}
              <span className="font-mono text-[#E5A93B]">
                {polarity === 'positive'
                  ? activeProgression.positiveRomanLabel
                  : activeProgression.negativeRomanLabel}
              </span>
            </span>
            <span>Toca cualquier acorde individual para inspeccionarlo en el teclado</span>
          </div>

          <div
            className={`grid gap-3 ${
              activeProgressionChords.length === 3
                ? 'grid-cols-1 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-5'
            }`}
          >
            {activeProgressionChords.map((chord, idx) => {
              const oppositeChord = contrastingProgressionChords[idx];
              const isCurrentStep = isLoopPlaying && loopStepIndex === idx;
              const isChanged = oppositeChord && oppositeChord.symbol !== chord.symbol;
              return (
                <button
                  key={`${activeProgression.id}-${polarity}-${idx}-${chord.symbol}`}
                  type="button"
                  onClick={() => handleComparatorChordClick(idx)}
                  className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isCurrentStep
                      ? 'bg-[#1D2230] border-[#E5A93B] shadow-[0_0_0_1px_rgba(229,169,59,0.28)]'
                      : 'bg-[#0F1117] border-[#232734] hover:border-[#3A4154] hover:bg-[#151822]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`text-[11px] font-mono ${
                        polarity === 'negative' && isChanged ? 'text-[#E5A93B]' : 'text-zinc-400'
                      }`}
                    >
                      {chord.roman}
                    </span>
                    <span
                      className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[chord.rootLetter]} ${
                        chord.isRootAccidental ? NOTE_HATCH_CLASS[chord.rootLetter] : ''
                      } shrink-0`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="text-lg font-bold font-mono text-white">{chord.symbol}</div>
                  {oppositeChord && (
                    <div className="mt-2 pt-2 border-t border-[#1E222E] text-[11px] text-zinc-400 flex items-center justify-between gap-1">
                      <span>{polarity === 'positive' ? 'Negativa:' : 'Original:'}</span>
                      <span
                        className={`font-mono ${
                          isChanged ? 'text-zinc-200 font-semibold' : 'text-zinc-500'
                        }`}
                      >
                        {oppositeChord.symbol}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* BLOQUE 4: Cómo empezar a practicarlo hoy (3 pasos rápidos) */}
      <section
        aria-label="Cómo empezar a practicarlo hoy"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-[#E5A93B] shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-bold text-white">
              4. Cómo empezar a practicarlo hoy (3 pasos rápidos)
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleQuickCadenceDemo('negative')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#191D28] border border-[#2F3548] text-xs font-medium text-zinc-200 hover:border-[#E5A93B] hover:text-white transition-colors self-start sm:self-auto cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
            <span>
              Probar final de película:{' '}
              <strong className="font-mono text-[#E5A93B]">
                {ivm6Chord.symbol} → {tonicChord.symbol}
              </strong>
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
              Paso 1 · El truco instantáneo
            </div>
            <h3 className="text-sm font-semibold text-white">
              Reemplaza {v7Chord.symbol} por {ivm6Chord.symbol}
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              En cualquier canción que ya toques en {keyData.root.spanish} Mayor, sustituye el
              acorde dominante <span className="font-mono text-zinc-200">{v7Chord.symbol}</span>{' '}
              (V7) por <span className="font-mono text-[#E5A93B]">{ivm6Chord.symbol}</span> (ivm6)
              justo antes de regresar al acorde principal{' '}
              <span className="font-mono text-zinc-200">{tonicChord.symbol}</span>.
            </p>
          </article>

          <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
              Paso 2 · Mantén la melodía
            </div>
            <h3 className="text-sm font-semibold text-white">
              Conserva la voz superior intacta
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Toca la melodía original con tu mano derecha mientras pruebas el acorde negativo con
              la mano izquierda: notarás cómo cambia por completo la emoción hacia un tono más
              íntimo sin sonar desafinado.
            </p>
          </article>

          <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
              Paso 3 · Finales de película
            </div>
            <h3 className="text-sm font-semibold text-white">
              Cierra con la cadencia plagal menor
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Practica terminar tus progresiones enlazando{' '}
              <span className="font-mono text-[#E5A93B]">
                {ivm6Chord.symbol} → {tonicChord.symbol}
              </span>{' '}
              (ivm6 → IMaj7) dejando resonar el acorde final para lograr un acabado moderno de jazz
              o banda sonora.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
