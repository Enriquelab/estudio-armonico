import { useEffect, useState } from 'react';
import { ArrowRight, Play, Square } from 'lucide-react';
import { STYLE_PRESETS, StyleId } from '../music/styles';
import { BaseLetter } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { ProgressionRhythmToggle } from './ProgressionRhythmToggle';

interface StyleMixerProps {
  onOpenRecommendedScale: (rootId: string, scaleId: string) => void;
  masterBpm: number;
  onMasterBpmChange: (nextBpm: number) => void;
}

const NOTE_DOT_CLASSES: Record<BaseLetter, string> = {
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

export function StyleMixer({
  onOpenRecommendedScale,
  masterBpm,
  onMasterBpmChange,
}: StyleMixerProps) {
  const [selectedStyleId, setSelectedStyleId] = useState<StyleId>('salsa');
  const [activeProgressionIndex, setActiveProgressionIndex] = useState<number>(0);
  const [activeBarIndex, setActiveBarIndex] = useState<number>(0);
  const [activeBeatIndex, setActiveBeatIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const preset = STYLE_PRESETS.find((s) => s.id === selectedStyleId) ?? STYLE_PRESETS[0];
  const activeProgression = preset.typicalProgressions?.[activeProgressionIndex] ?? null;
  const activeMeasures = activeProgression ? activeProgression.measures : preset.measures;
  const activeKeyLabel = activeProgression ? activeProgression.keyLabel : preset.keyLabel;
  const safeBarIndex = Math.min(activeBarIndex, activeMeasures.length - 1);
  const currentMeasure = activeMeasures[safeBarIndex] ?? activeMeasures[0];

  // Detener el bucle limpiamente al salir del Modo 2
  useEffect(() => {
    return () => {
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  // Sincronizar cambios del BPM maestro en tiempo real durante la reproducción
  useEffect(() => {
    if (isPlaying) {
      rhodesEngine.updateLoopBpm(masterBpm);
    }
  }, [masterBpm, isPlaying]);

  const handleSelectStyle = (nextId: StyleId) => {
    const nextPreset = STYLE_PRESETS.find((s) => s.id === nextId) ?? STYLE_PRESETS[0];
    const nextMeasures = nextPreset.typicalProgressions?.[0]?.measures ?? nextPreset.measures;
    const barCountChanged = nextMeasures.length !== activeMeasures.length;
    setSelectedStyleId(nextId);
    setActiveProgressionIndex(0);
    setActiveBarIndex(0);
    setActiveBeatIndex(0);
    onMasterBpmChange(nextPreset.defaultBpm);

    if (isPlaying) {
      const nextConfig = {
        groovePattern: nextPreset.groovePattern,
        measures: nextMeasures.map((m) => ({
          toneNames: m.notes.map((n) => n.toneName),
        })),
      };
      if (barCountChanged) {
        void rhodesEngine.startProgressionLoop(nextConfig, nextPreset.defaultBpm, {
          onStep: (barIdx, beatIdx) => {
            setActiveBarIndex(barIdx);
            setActiveBeatIndex(beatIdx);
          },
        });
      } else {
        rhodesEngine.updateProgressionLoop(nextConfig);
        rhodesEngine.updateLoopBpm(nextPreset.defaultBpm);
      }
    } else {
      void rhodesEngine.playChordBlock(
        nextMeasures[0].notes.map((n) => n.toneName),
        1.5
      );
    }
  };

  const handleSelectProgression = (nextIdx: number) => {
    const variants = preset.typicalProgressions;
    if (!variants || !variants[nextIdx]) return;
    const nextVariant = variants[nextIdx];
    const barCountChanged = nextVariant.measures.length !== activeMeasures.length;
    setActiveProgressionIndex(nextIdx);
    setActiveBarIndex(0);
    setActiveBeatIndex(0);

    if (isPlaying) {
      const nextConfig = {
        groovePattern: preset.groovePattern,
        measures: nextVariant.measures.map((m) => ({
          toneNames: m.notes.map((n) => n.toneName),
        })),
      };
      if (barCountChanged) {
        void rhodesEngine.startProgressionLoop(nextConfig, masterBpm, {
          onStep: (barIdx, beatIdx) => {
            setActiveBarIndex(barIdx);
            setActiveBeatIndex(beatIdx);
          },
        });
      } else {
        rhodesEngine.updateProgressionLoop(nextConfig);
      }
    } else {
      void rhodesEngine.playChordBlock(
        nextVariant.measures[0].notes.map((n) => n.toneName),
        1.6
      );
    }
  };

  const handleTogglePlayback = async () => {
    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setActiveBeatIndex(0);
      return;
    }

    setIsPlaying(true);
    setActiveBarIndex(0);
    setActiveBeatIndex(0);
    await rhodesEngine.startProgressionLoop(
      {
        groovePattern: preset.groovePattern,
        measures: activeMeasures.map((m) => ({
          toneNames: m.notes.map((n) => n.toneName),
        })),
      },
      masterBpm,
      {
        onStep: (barIdx, beatIdx) => {
          setActiveBarIndex(barIdx);
          setActiveBeatIndex(beatIdx);
        },
      }
    );
  };

  const handleBpmChange = (nextBpm: number) => {
    onMasterBpmChange(nextBpm);
    if (isPlaying) {
      rhodesEngine.updateLoopBpm(nextBpm);
    }
  };

  const handleMeasureClick = (barIdx: number) => {
    setActiveBarIndex(barIdx);
    if (!isPlaying) {
      const measure = activeMeasures[barIdx];
      if (measure) {
        void rhodesEngine.playChordBlock(
          measure.notes.map((n) => n.toneName),
          1.65
        );
      }
    }
  };

  const handleJumpToScale = () => {
    rhodesEngine.stopStyleLoop();
    setIsPlaying(false);
    onOpenRecommendedScale(preset.recommendedScale.rootId, preset.recommendedScale.scaleId);
  };

  return (
    <div className="space-y-8">
      {/* Selector de Estilos */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Laboratorio de Estilos Musicales
          </h1>
          <span className="text-sm text-zinc-400">
            {STYLE_PRESETS.length} géneros · Elige un estilo para escuchar su ritmo, receta armónica
            y escala ideal
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {STYLE_PRESETS.map((style) => {
            const isSelected = style.id === selectedStyleId;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => handleSelectStyle(style.id)}
                aria-pressed={isSelected}
                className={`px-3.5 py-3 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-[#1D212E] border-[#E5A93B] text-white'
                    : 'bg-[#13151C] hover:bg-[#191C26] border-[#232734] text-zinc-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm sm:text-[15px] font-bold tracking-tight leading-snug">
                    {style.name}
                  </span>
                  <span
                    className={`text-[11px] font-mono tabular-nums shrink-0 mt-0.5 ${
                      isSelected ? 'text-[#E5A93B]' : 'text-zinc-500'
                    }`}
                  >
                    {style.defaultBpm} PPM
                  </span>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-1">{style.keyLabel}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reproductor en Bucle + Progresión + Piano */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-[#1F2330]">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void handleTogglePlayback()}
              className={`inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg font-semibold text-base transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] whitespace-nowrap shrink-0 cursor-pointer ${
                isPlaying
                  ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Detener Bucle</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  <span>Reproducir Progresión</span>
                </>
              )}
            </button>

            <ProgressionRhythmToggle />

            <div className="space-y-0.5">
              <div className="text-base font-semibold text-white">
                {preset.name} · {activeKeyLabel}
              </div>
              <div className="text-sm text-zinc-400">
                {activeProgression ? activeProgression.label : preset.subtitle}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3 min-w-[215px]">
              <label htmlFor="style-bpm-slider" className="text-sm text-zinc-400 whitespace-nowrap">
                Velocidad
              </label>
              <input
                id="style-bpm-slider"
                type="range"
                min={Math.min(45, preset.minBpm)}
                max={Math.max(180, preset.maxBpm)}
                value={masterBpm}
                onChange={(e) => handleBpmChange(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="text-sm font-mono font-semibold text-white tabular-nums w-[74px] text-right">
                {masterBpm} BPM
              </span>
            </div>

            <div
              className="flex items-center gap-2 font-mono text-sm tabular-nums"
              aria-label="Pulso del compás"
            >
              {[0, 1, 2, 3].map((beat) => {
                const isBeatActive = isPlaying && activeBeatIndex === beat;
                return (
                  <span
                    key={beat}
                    className={`w-7 h-7 rounded-md flex items-center justify-center border transition-colors duration-100 ${
                      isBeatActive
                        ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                        : 'bg-[#0F1117] border-[#232734] text-zinc-500'
                    }`}
                  >
                    {beat + 1}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Botones Interactivos de Progresiones Típicas (ej. Bolero Clásico y Filin) */}
        {preset.typicalProgressions && preset.typicalProgressions.length > 0 && (
          <div className="space-y-3 pb-5 border-b border-[#1F2330]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-zinc-200">
                Progresiones Típicas · {preset.name}
              </h2>
              <span className="text-xs sm:text-sm text-zinc-400">
                Elige una progresión para escucharla en el Rhodes y verla en colores
              </span>
            </div>

            <div
              className={`grid gap-2.5 ${
                preset.typicalProgressions.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
              role="group"
              aria-label={`Progresiones típicas de ${preset.name}`}
            >
              {preset.typicalProgressions.map((variant, idx) => {
                const isSelected = idx === activeProgressionIndex;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => handleSelectProgression(idx)}
                    aria-pressed={isSelected}
                    className={`p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] space-y-1 ${
                      isSelected
                        ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                        : 'bg-[#0F1117] hover:bg-[#171A24] border-[#232734] text-zinc-200'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-bold leading-snug ${
                          isSelected ? 'text-[#E5A93B]' : 'text-white'
                        }`}
                      >
                        {variant.label}
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                        {variant.keyLabel}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-zinc-300 tabular-nums">
                      {variant.romanSummary}
                    </div>
                  </button>
                );
              })}
            </div>

            {activeProgression && (
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {activeProgression.description}
              </p>
            )}
          </div>
        )}

        {/* Cuadrícula Interactiva de Compases (4 o 12 compases) */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-zinc-200">
              Progresión de {activeMeasures.length} Compases
            </h2>
            <span className="text-sm text-zinc-400">
              Haz clic en cualquier compás para escucharlo e inspeccionar sus notas
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeMeasures.map((measure, idx) => {
              const isCurrent = idx === safeBarIndex;
              return (
                <button
                  key={`${preset.id}-${activeProgression?.id ?? 'base'}-bar-${measure.bar}`}
                  type="button"
                  onClick={() => handleMeasureClick(idx)}
                  aria-pressed={isCurrent}
                  className={`p-4 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer space-y-2 ${
                    isCurrent
                      ? 'bg-[#1D2230] border-[#E5A93B]'
                      : 'bg-[#0F1117] hover:bg-[#171A24] border-[#222633]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className={isCurrent ? 'text-[#E5A93B] font-semibold' : 'text-zinc-500'}>
                      Compás {measure.bar}
                    </span>
                    <span className="text-zinc-400">{measure.romanNumeral}</span>
                  </div>

                  <div className="text-3xl font-bold text-white tracking-tight leading-none pt-1">
                    {measure.symbol}
                  </div>

                  <div className="text-sm text-zinc-300 leading-snug">{measure.functionLabel}</div>

                  <div className="text-xs font-mono text-zinc-400 pt-1 tabular-nums">
                    {measure.formula}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Resumen de Notas del Compás Activo */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1F2330]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-sm font-medium text-zinc-400">
              Sonando ahora — <strong className="text-white">{currentMeasure.symbol}</strong>:
            </span>
            {currentMeasure.notes.map((note, idx) => (
              <div key={`${note.midi}-${idx}`} className="inline-flex items-center gap-2">
                <span
                  className={`w-3.5 h-3.5 rounded-[3px] border shrink-0 ${NOTE_DOT_CLASSES[note.baseLetter]} ${
                    note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="text-base font-bold text-white">
                  {note.displayName}
                  <span className="text-xs font-mono font-normal text-zinc-400 ml-0.5">
                    {note.octave}
                  </span>
                </span>
                <span className="text-xs font-mono text-zinc-500">({note.degree})</span>
              </div>
            ))}
          </div>

          <span className="text-sm font-mono text-[#E5A93B] tabular-nums">
            {currentMeasure.formula}
          </span>
        </div>

        {/* Piano Visual Sincronizado */}
        <PianoKeyboard activeNotes={currentMeasure.notes} arpeggioMidi={null} />

        {/* Leyenda de Colores */}
        <ColorLegend />
      </section>

      {/* Escala Ideal para Improvisar / Requintear */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-mono text-[#E5A93B]">
            Escala recomendada para improvisar o requintear
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            {preset.recommendedScale.label}
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            {preset.recommendedScale.tip}
          </p>
        </div>

        <button
          type="button"
          onClick={handleJumpToScale}
          className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#1D2230] hover:bg-[#262D40] border border-[#E5A93B] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
        >
          <span>Ver escala ideal en el piano</span>
          <ArrowRight className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
        </button>
      </section>

      {/* Estructura y Receta Armónica */}
      <section className="space-y-5 pt-1">
        <div className="space-y-2 max-w-3xl">
          <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
            Estructura y Receta Armónica · {preset.name}
          </h2>
          <p className="text-base text-zinc-300 leading-relaxed">{preset.recipeSummary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-[#1E222D]">
          {preset.recipePoints.map((point, idx) => (
            <div key={point.title} className="space-y-2">
              <div className="text-xs font-mono text-[#E5A93B] tabular-nums">0{idx + 1}.</div>
              <h3 className="text-lg font-semibold text-white">{point.title}</h3>
              <p className="text-base text-zinc-400 leading-relaxed">{point.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
