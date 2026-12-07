import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Heart,
  Lightbulb,
  ListMusic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  COMPOSER_PROFILES,
  ComposerCharacteristicScale,
  ComposerChordStep,
  ComposerProfile,
  getComposerOriginalKeyId,
  resolveTransposedCharacteristicScale,
  transposeComposerChords,
} from '../music/composers';
import { BaseLetter, NOTE_COLORS, ROOT_OPTIONS } from '../music/theory';
import { GroovePatternId, rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { ProgressionRhythmToggle } from './ProgressionRhythmToggle';

interface ComposersModeProps {
  masterBpm: number;
  onMasterBpmChange: (nextBpm: number) => void;
  onOpenNegativeHarmony?: () => void;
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

export function ComposersMode({
  masterBpm,
  onMasterBpmChange,
  onOpenNegativeHarmony,
}: ComposersModeProps) {
  const [selectedComposerId, setSelectedComposerId] = useState<string>(COMPOSER_PROFILES[0].id);
  const [selectedKeyId, setSelectedKeyId] = useState<string>(() =>
    getComposerOriginalKeyId(COMPOSER_PROFILES[0])
  );
  const [useAlternateProg, setUseAlternateProg] = useState<boolean>(false);
  const [activeChordIndex, setActiveChordIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [useStyleGroove, setUseStyleGroove] = useState<boolean>(true);

  const [activeScaleId, setActiveScaleId] = useState<string | null>(null);
  const [isPlayingScale, setIsPlayingScale] = useState<boolean>(false);
  const [scaleHighlightMidi, setScaleHighlightMidi] = useState<number | null>(null);

  const selectedComposer: ComposerProfile = useMemo(() => {
    return (
      COMPOSER_PROFILES.find((composer) => composer.id === selectedComposerId) ??
      COMPOSER_PROFILES[0]
    );
  }, [selectedComposerId]);

  const originalKeyId = useMemo(
    () => getComposerOriginalKeyId(selectedComposer),
    [selectedComposer]
  );

  const selectedKeyOption = useMemo(
    () => ROOT_OPTIONS.find((r) => r.id === selectedKeyId) ?? ROOT_OPTIONS[0],
    [selectedKeyId]
  );

  const isOriginalKey = selectedKeyId === originalKeyId;

  const baseChords: ComposerChordStep[] = useMemo(() => {
    if (useAlternateProg && selectedComposer.alternateProgression) {
      return selectedComposer.alternateProgression.chords;
    }
    return selectedComposer.chords;
  }, [selectedComposer, useAlternateProg]);

  const transposedChords: ComposerChordStep[] = useMemo(
    () => transposeComposerChords(baseChords, originalKeyId, selectedKeyId),
    [baseChords, originalKeyId, selectedKeyId]
  );

  const activeProgressionSummary = useMemo(() => {
    if (isOriginalKey) {
      if (useAlternateProg && selectedComposer.alternateProgression) {
        return selectedComposer.alternateProgression.progressionSummary;
      }
      return selectedComposer.progressionSummary;
    }
    return transposedChords.map((c) => c.symbol).join(' – ');
  }, [isOriginalKey, useAlternateProg, selectedComposer, transposedChords]);

  const activeChord = transposedChords[activeChordIndex] ?? transposedChords[0];

  const activeScaleDef: ComposerCharacteristicScale | null = useMemo(() => {
    if (!activeScaleId) return null;
    return (
      selectedComposer.characteristicScales.find((sc) => sc.id === activeScaleId) ?? null
    );
  }, [activeScaleId, selectedComposer]);

  const activeScaleResolved = useMemo(() => {
    if (!activeScaleDef) return null;
    return resolveTransposedCharacteristicScale(activeScaleDef, originalKeyId, selectedKeyId);
  }, [activeScaleDef, originalKeyId, selectedKeyId]);

  useEffect(() => {
    return () => {
      rhodesEngine.stopStyleLoop();
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopScalePlayback = () => {
    rhodesEngine.cancelArpeggio();
    setIsPlayingScale(false);
    setScaleHighlightMidi(null);
  };

  const buildLoopConfig = (
    composer: ComposerProfile,
    chords: ComposerChordStep[],
    withStyleGroove: boolean
  ) => {
    const pattern: GroovePatternId =
      withStyleGroove && composer.groovePattern !== 'simple' ? composer.groovePattern : 'simple';
    return {
      groovePattern: pattern,
      measures: chords.map((step) => ({
        toneNames: step.notes.map((n) => n.toneName),
      })),
    };
  };

  const handleSelectComposer = (composer: ComposerProfile) => {
    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setCurrentBeat(0);
    }
    stopScalePlayback();
    setActiveScaleId(null);
    setSelectedComposerId(composer.id);
    setSelectedKeyId(getComposerOriginalKeyId(composer));
    setUseAlternateProg(false);
    setActiveChordIndex(0);
    const firstChord = composer.chords[0];
    if (firstChord) {
      void rhodesEngine.playChordBlock(
        firstChord.notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleSelectKey = (nextKeyId: string) => {
    stopScalePlayback();
    setSelectedKeyId(nextKeyId);
    const nextChords = transposeComposerChords(baseChords, originalKeyId, nextKeyId);

    if (isPlaying) {
      rhodesEngine.updateProgressionLoop(
        buildLoopConfig(selectedComposer, nextChords, useStyleGroove)
      );
      return;
    }

    if (activeScaleDef) {
      const resolved = resolveTransposedCharacteristicScale(
        activeScaleDef,
        originalKeyId,
        nextKeyId
      );
      setIsPlayingScale(true);
      void rhodesEngine.playScaleRun(
        resolved.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
        (midi) => setScaleHighlightMidi(midi),
        () => {
          setIsPlayingScale(false);
          setScaleHighlightMidi(null);
        },
        210
      );
      return;
    }

    const chord = nextChords[activeChordIndex] ?? nextChords[0];
    if (chord) {
      void rhodesEngine.playChordBlock(
        chord.notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleSwitchAlternateProgression = (nextAlternate: boolean) => {
    if (nextAlternate === useAlternateProg) return;
    stopScalePlayback();
    setActiveScaleId(null);
    setUseAlternateProg(nextAlternate);
    setActiveChordIndex(0);

    const nextBase =
      nextAlternate && selectedComposer.alternateProgression
        ? selectedComposer.alternateProgression.chords
        : selectedComposer.chords;
    const nextChords = transposeComposerChords(nextBase, originalKeyId, selectedKeyId);

    if (isPlaying) {
      rhodesEngine.updateProgressionLoop(
        buildLoopConfig(selectedComposer, nextChords, useStyleGroove)
      );
    } else if (nextChords[0]) {
      void rhodesEngine.playChordBlock(
        nextChords[0].notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleChordClick = (index: number) => {
    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setCurrentBeat(0);
    }
    stopScalePlayback();
    setActiveScaleId(null);
    setActiveChordIndex(index);
    const chord = transposedChords[index];
    if (chord) {
      void rhodesEngine.playChordBlock(
        chord.notes.map((n) => n.toneName),
        1.75
      );
    }
  };

  const handleTogglePlay = async () => {
    stopScalePlayback();
    setActiveScaleId(null);

    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setCurrentBeat(0);
      return;
    }

    setIsPlaying(true);
    setActiveChordIndex(0);
    setCurrentBeat(0);

    await rhodesEngine.startProgressionLoop(
      buildLoopConfig(selectedComposer, transposedChords, useStyleGroove),
      masterBpm,
      {
        onStep: (barIndex, beatIndex) => {
          setActiveChordIndex(barIndex);
          setCurrentBeat(beatIndex);
        },
      }
    );
  };

  const handleToggleGrooveMode = (nextUseStyle: boolean) => {
    setUseStyleGroove(nextUseStyle);
    if (isPlaying) {
      rhodesEngine.updateProgressionLoop(
        buildLoopConfig(selectedComposer, transposedChords, nextUseStyle)
      );
    }
  };

  const playCharacteristicScale = (scale: ComposerCharacteristicScale) => {
    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setCurrentBeat(0);
    }
    stopScalePlayback();
    setActiveScaleId(scale.id);
    const { notes } = resolveTransposedCharacteristicScale(scale, originalKeyId, selectedKeyId);
    setIsPlayingScale(true);
    void rhodesEngine.playScaleRun(
      notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setScaleHighlightMidi(midi),
      () => {
        setIsPlayingScale(false);
        setScaleHighlightMidi(null);
      },
      210
    );
  };

  const chordGridClass =
    transposedChords.length === 5 || transposedChords.length === 10
      ? 'grid-cols-2 sm:grid-cols-5'
      : transposedChords.length === 6
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        : transposedChords.length === 9
          ? 'grid-cols-2 sm:grid-cols-3'
          : 'grid-cols-2 sm:grid-cols-4';

  const keyboardActiveNotes = activeScaleResolved ? activeScaleResolved.notes : activeChord.notes;

  return (
    <div className="space-y-7">
      {/* Encabezado de sección */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A93B]">
            Análisis Armónico de {COMPOSER_PROFILES.length} Maestros
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Compositores y su Lenguaje Armónico
          </h1>
          <p className="text-sm text-zinc-400 max-w-3xl">
            Explora el ADN armónico, la intención emocional, un recurso práctico aplicable al
            teclado, las escalas características y la progresión de cada compositor en las 12
            tonalidades.
          </p>
        </div>

        <div className="text-xs text-zinc-400 font-mono shrink-0">
          {COMPOSER_PROFILES.length} compositores · 12 tonalidades
        </div>
      </section>

      {/* Selector unificado de los 24 Compositores */}
      <section aria-label="Selector de compositores" className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {COMPOSER_PROFILES.map((composer, idx) => {
            const isSelected = composer.id === selectedComposer.id;
            const firstRoot = composer.chords[0]?.rootLetter ?? 'C';
            const isFirstAccidental = Boolean(composer.chords[0]?.notes[0]?.isAccidental);
            return (
              <button
                key={composer.id}
                type="button"
                onClick={() => handleSelectComposer(composer)}
                aria-pressed={isSelected}
                className={`group text-left rounded-xl p-3.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isSelected
                    ? 'bg-[#191D28] border-[#E5A93B] shadow-[0_0_0_1px_rgba(229,169,59,0.28)]'
                    : 'bg-[#13151C] border-[#232734] hover:border-[#3A4154] hover:bg-[#171A23]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[firstRoot]} ${
                      isFirstAccidental ? NOTE_HATCH_CLASS[firstRoot] : ''
                    } shrink-0`}
                    aria-hidden="true"
                  />
                </div>
                <div
                  className={`text-sm font-semibold leading-snug truncate ${
                    isSelected ? 'text-white' : 'text-zinc-200 group-hover:text-white'
                  }`}
                >
                  {composer.name}
                </div>
                <div
                  className={`text-xs mt-1 truncate ${
                    isSelected ? 'text-[#E5A93B]' : 'text-zinc-400'
                  }`}
                >
                  {composer.styleLabel}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel de Análisis Armónico del Compositor Seleccionado */}
      <section
        aria-label={`Análisis de ${selectedComposer.name}`}
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-6"
      >
        {/* Cabecera del maestro */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#202431]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {selectedComposer.name}
              </h2>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#E5A93B]">
                {selectedComposer.styleLabel}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">
              {isOriginalKey
                ? selectedComposer.keyLabel
                : `Transpuesto a ${selectedKeyOption.label} (${selectedKeyOption.spanish}) · Base: ${selectedComposer.keyLabel}`}{' '}
              · Progresión:{' '}
              <span className="font-mono text-zinc-200">{activeProgressionSummary}</span>
            </p>
          </div>

          {/* Controles de reproducción */}
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedComposer.groovePattern !== 'simple' && (
              <div
                className="inline-flex rounded-lg bg-[#0E1016] border border-[#262B3A] p-0.5 text-xs"
                role="group"
                aria-label="Modo de acompañamiento"
              >
                <button
                  type="button"
                  onClick={() => handleToggleGrooveMode(true)}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    useStyleGroove
                      ? 'bg-[#232838] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {selectedComposer.grooveLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleGrooveMode(false)}
                  className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    !useStyleGroove
                      ? 'bg-[#232838] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Acordes en Bloque
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onMasterBpmChange(selectedComposer.defaultBpm)}
              disabled={masterBpm === selectedComposer.defaultBpm}
              className={`px-3 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                masterBpm === selectedComposer.defaultBpm
                  ? 'bg-[#101218] border-[#222634] text-zinc-500 cursor-default'
                  : 'bg-[#161922] border-[#2B3142] text-zinc-300 hover:text-white hover:border-[#3D455C]'
              }`}
            >
              Tempo sugerido: {selectedComposer.defaultBpm} BPM
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isPlaying
                  ? 'bg-[#2A1B1D] border border-[#991B1B] text-red-100 hover:bg-[#3A2225]'
                  : 'bg-[#E5A93B] text-[#0B0C10] hover:bg-[#F0B94D]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Reproducir Progresión</span>
                </>
              )}
            </button>

            <ProgressionRhythmToggle compact />
          </div>
        </div>

        {/* ADN Armónico + Truco Aplicable */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              <Sparkles className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
              <span>ADN Armónico</span>
            </div>
            <ul className="space-y-2.5 text-sm text-zinc-300 leading-relaxed">
              {selectedComposer.harmonicDna.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E5A93B] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E5A93B]">
                <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Truco Aplicable</span>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {selectedComposer.applicableTrick}
              </p>
            </div>

            {selectedComposer.id === 'jacob-collier' && onOpenNegativeHarmony && (
              <button
                type="button"
                onClick={onOpenNegativeHarmony}
                className="inline-flex items-center justify-between gap-2 w-full px-3.5 py-2.5 rounded-lg bg-[#1A1710] border border-[#5C451A] hover:border-[#E5A93B] text-xs font-semibold text-[#F5D08A] hover:text-white transition-colors cursor-pointer"
              >
                <span>Practicar en nuestra pestaña de Armonía Negativa</span>
                <ArrowRight className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Qué busca expresar emocionalmente */}
        {selectedComposer.emotionalIntent && (
          <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E5A93B]">
              <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Qué busca expresar emocionalmente</span>
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">
              {selectedComposer.emotionalIntent}
            </p>
          </div>
        )}

        {/* Selector de 12 Tonalidades */}
        <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Tonalidad (12 tonos)
              </span>
              <span className="text-xs text-zinc-400">
                Sonando en{' '}
                <strong className="text-[#E5A93B]">
                  {selectedKeyOption.label} ({selectedKeyOption.spanish})
                </strong>
              </span>
            </div>

            {!isOriginalKey && (
              <button
                type="button"
                onClick={() => handleSelectKey(originalKeyId)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#171B26] border border-[#2C3346] text-xs font-medium text-zinc-300 hover:text-white hover:border-[#E5A93B] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#E5A93B]" aria-hidden="true" />
                <span>Volver al tono original ({originalKeyId})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
            {ROOT_OPTIONS.map((root) => {
              const isSelected = root.id === selectedKeyId;
              const isOrig = root.id === originalKeyId;
              return (
                <button
                  key={root.id}
                  type="button"
                  onClick={() => handleSelectKey(root.id)}
                  aria-pressed={isSelected}
                  className={`rounded-lg px-2 py-1.5 border text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelected
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                      : isOrig
                        ? 'bg-[#171B26] border-[#4A536C] text-white hover:border-[#E5A93B]/70'
                        : 'bg-[#13151C] border-[#232734] text-zinc-300 hover:border-[#4A536C] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`w-2 h-2 rounded-[2px] border shrink-0 ${NOTE_SWATCH_CLASS[root.baseLetter]} ${
                        root.isAccidental ? NOTE_HATCH_CLASS[root.baseLetter] : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-bold leading-none">{root.label}</span>
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 leading-none ${
                      isSelected ? 'text-[#0B0C10]/80 font-semibold' : 'text-zinc-400'
                    }`}
                  >
                    {root.spanish}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Progresión Característica Tocable */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-white">Progresión Característica</h3>
              <span className="text-xs text-zinc-400">
                (Haz clic en cualquier acorde para escucharlo en el piano)
              </span>
            </div>

            {selectedComposer.alternateProgression && (
              <div
                className="inline-flex rounded-lg bg-[#0E1016] border border-[#262B3A] p-0.5 text-xs"
                role="group"
                aria-label="Seleccionar ejemplo armónico del compositor"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchAlternateProgression(false)}
                  aria-pressed={!useAlternateProg}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    !useAlternateProg
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {selectedComposer.primaryProgressionLabel ?? 'Ejemplo Principal'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchAlternateProgression(true)}
                  aria-pressed={useAlternateProg}
                  className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    useAlternateProg
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {selectedComposer.alternateProgression.label}
                </button>
              </div>
            )}

            {isPlaying && (
              <div
                className="flex items-center gap-1.5 text-xs font-mono text-zinc-400"
                aria-label={`Pulso ${currentBeat + 1} de 4`}
              >
                <span className="mr-1">Pulso</span>
                {[0, 1, 2, 3].map((beat) => (
                  <span
                    key={beat}
                    className={`w-5 h-5 rounded flex items-center justify-center text-[11px] font-bold transition-colors ${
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
          </div>

          <div className={`grid ${chordGridClass} gap-3`}>
            {transposedChords.map((step, index) => {
              const isActive = !activeScaleDef && index === activeChordIndex;
              const rootSpec = NOTE_COLORS[step.rootLetter];
              return (
                <button
                  key={`${selectedComposer.id}-${selectedKeyId}-${useAlternateProg ? 'alt' : 'main'}-${step.bar}-${step.symbol}`}
                  type="button"
                  onClick={() => handleChordClick(index)}
                  aria-pressed={isActive}
                  className={`text-left rounded-xl p-3.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isActive
                      ? 'bg-[#1B202E] border-[#E5A93B] shadow-[0_0_0_1px_rgba(229,169,59,0.28)]'
                      : 'bg-[#0F1117] border-[#232734] hover:border-[#3A4154] hover:bg-[#151822]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-mono text-zinc-400">{step.roman}</span>
                    <span
                      className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[step.rootLetter]} ${
                        step.notes[0]?.isAccidental ? NOTE_HATCH_CLASS[step.rootLetter] : ''
                      } shrink-0`}
                      title={`Fundamental: ${step.notes[0]?.spanishName ?? rootSpec.spanishName} (${rootSpec.colorName})`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="text-lg font-bold text-white tracking-tight font-mono">
                    {step.symbol}
                  </div>
                  <div className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-snug">
                    {step.functionNote}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Escala Característica (Ver en Teclado) */}
        <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListMusic className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-white">
                Escala Característica (Ver en Teclado)
              </h3>
            </div>
            <span className="text-xs text-zinc-400">
              Presiona una escala para iluminarla en colores y escucharla nota por nota
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedComposer.characteristicScales.map((scale) => {
              const isSelectedScale = activeScaleId === scale.id;
              const previewResolved = resolveTransposedCharacteristicScale(
                scale,
                originalKeyId,
                selectedKeyId
              );
              return (
                <button
                  key={scale.id}
                  type="button"
                  onClick={() => playCharacteristicScale(scale)}
                  aria-pressed={isSelectedScale}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelectedScale
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                      : 'bg-[#151822] border-[#2C3245] text-zinc-100 hover:border-[#E5A93B]/70 hover:bg-[#1B1F2C]'
                  }`}
                >
                  <Play
                    className={`w-3.5 h-3.5 fill-current shrink-0 ${
                      isSelectedScale ? 'text-[#0B0C10]' : 'text-[#E5A93B]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {scale.label}
                    {!isOriginalKey ? ` · ${previewResolved.transposedRootLabel}` : ''}
                  </span>
                </button>
              );
            })}

            {activeScaleDef && (
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() =>
                    isPlayingScale
                      ? stopScalePlayback()
                      : playCharacteristicScale(activeScaleDef)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#191D28] border border-[#32384C] text-xs font-medium text-zinc-200 hover:text-white hover:border-[#E5A93B] transition-colors cursor-pointer"
                >
                  {isPlayingScale ? (
                    <>
                      <Square className="w-3 h-3 fill-current text-red-400" aria-hidden="true" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                      <span>Escuchar de nuevo</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    stopScalePlayback();
                    setActiveScaleId(null);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#12151E] border border-[#252A38] text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Ver acorde
                </button>
              </div>
            )}
          </div>

          {activeScaleDef && activeScaleResolved && (
            <div className="pt-2 border-t border-[#1D212E] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-300">
              <span>{activeScaleDef.contextTip}</span>
              <span className="font-mono text-[#E5A93B] shrink-0">
                Fórmula: {activeScaleResolved.formula}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Teclado de 3 Octavas Sincronizado */}
      <section
        aria-label="Piano visual sincronizado"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {activeScaleDef && activeScaleResolved ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-lg sm:text-xl font-bold text-white">
                {activeScaleDef.label}
                {!isOriginalKey ? ` (${activeScaleResolved.transposedRootLabel})` : ''}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#E5A93B]">
                Escala Característica
              </span>
              <span className="text-xs text-zinc-400">
                Fórmula:{' '}
                <span className="font-mono text-zinc-200">{activeScaleResolved.formula}</span>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-xl font-bold font-mono text-white">{activeChord.symbol}</span>
              <span className="text-sm font-mono text-[#E5A93B]">{activeChord.roman}</span>
              <span className="text-xs text-zinc-400">
                Fórmula: <span className="font-mono text-zinc-200">{activeChord.formula}</span>
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {keyboardActiveNotes.map((note, idx) => (
              <span
                key={`${note.midi}-${note.degree}-${idx}`}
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

            {activeScaleDef ? (
              <button
                type="button"
                onClick={() => playCharacteristicScale(activeScaleDef)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#191D28] border border-[#2D3346] text-xs font-medium text-zinc-200 hover:text-white hover:border-[#454E68] transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>Escuchar escala</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleChordClick(activeChordIndex)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#191D28] border border-[#2D3346] text-xs font-medium text-zinc-200 hover:text-white hover:border-[#454E68] transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>Escuchar</span>
              </button>
            )}
          </div>
        </div>

        <PianoKeyboard activeNotes={keyboardActiveNotes} arpeggioMidi={scaleHighlightMidi} />

        <ColorLegend />
      </section>
    </div>
  );
}
