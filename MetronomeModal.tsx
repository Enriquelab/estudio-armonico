import { useEffect, useMemo, useRef, useState } from 'react';
import { Drum, Hand, Play, Square, Volume2, X } from 'lucide-react';
import {
  getStepPlaybackPlan,
  getTimeSignatureSpec,
  MAX_METRONOME_BPM,
  METRONOME_TIME_SIGNATURES,
  MetronomePulseEvent,
  MetronomeSoundMode,
  MetronomeSubdivision,
  MetronomeTimeSignatureId,
  MIN_METRONOME_BPM,
} from '../audio/metronomeEngine';

interface MetronomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  bpm: number;
  onBpmChange: (nextBpm: number) => void;
  timeSignature: MetronomeTimeSignatureId;
  onTimeSignatureChange: (nextSig: MetronomeTimeSignatureId) => void;
  subdivision: MetronomeSubdivision;
  onSubdivisionChange: (nextSub: MetronomeSubdivision) => void;
  soundMode: MetronomeSoundMode;
  onSoundModeChange: (nextMode: MetronomeSoundMode) => void;
  activePulse: MetronomePulseEvent | null;
}

interface VisualPulseCell {
  slotIndex: number;
  label: string;
  isDownbeat: boolean;
  isSubgroupStart: boolean;
  isOffbeat: boolean;
  hasKick: boolean;
  hasSnare: boolean;
  hasHiHat: boolean;
  clickActive: boolean;
  addGroupGapBefore: boolean;
}

export function MetronomeModal({
  isOpen,
  onClose,
  isPlaying,
  onTogglePlay,
  bpm,
  onBpmChange,
  timeSignature,
  onTimeSignatureChange,
  subdivision,
  onSubdivisionChange,
  soundMode,
  onSoundModeChange,
  activePulse,
}: MetronomeModalProps) {
  const tapTimestampsRef = useRef<number[]>([]);
  const [tapFlash, setTapFlash] = useState(false);
  const tapFlashTimerRef = useRef<number | null>(null);

  const spec = useMemo(() => getTimeSignatureSpec(timeSignature), [timeSignature]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (tapFlashTimerRef.current !== null) {
        window.clearTimeout(tapFlashTimerRef.current);
      }
    };
  }, []);

  const visualCells = useMemo<VisualPulseCell[]>(() => {
    const cells: VisualPulseCell[] = [];

    if (spec.denominator === 4) {
      for (let slot = 0; slot < spec.totalEighths; slot++) {
        const isQuarter = slot % 2 === 0;
        if (subdivision === 'negras' && !isQuarter) continue;

        const plan = getStepPlaybackPlan(spec, slot, subdivision);
        const quarterNumber = Math.floor(slot / 2) + 1;

        cells.push({
          slotIndex: slot,
          label: isQuarter ? String(quarterNumber) : '&',
          isDownbeat: plan.isDownbeat,
          isSubgroupStart: plan.isSubgroupStart,
          isOffbeat: !isQuarter,
          hasKick: plan.hasKick,
          hasSnare: plan.hasSnare,
          hasHiHat: plan.hasHiHat,
          clickActive: plan.clickLevel !== null,
          addGroupGapBefore: plan.isSubgroupStart,
        });
      }
      return cells;
    }

    // /8 meters: display all eighth steps with clear subgroup separation
    for (let slot = 0; slot < spec.totalEighths; slot++) {
      const plan = getStepPlaybackPlan(spec, slot, subdivision);
      cells.push({
        slotIndex: slot,
        label: String(slot + 1),
        isDownbeat: plan.isDownbeat,
        isSubgroupStart: plan.isSubgroupStart,
        isOffbeat: !plan.isDownbeat && !plan.isSubgroupStart,
        hasKick: plan.hasKick,
        hasSnare: plan.hasSnare,
        hasHiHat: plan.hasHiHat,
        clickActive: plan.clickLevel !== null,
        addGroupGapBefore: plan.isSubgroupStart,
      });
    }
    return cells;
  }, [spec, subdivision]);

  const patternDescription = useMemo(() => {
    if (soundMode === 'bateria') {
      const hiHatText =
        subdivision === 'corcheas'
          ? spec.denominator === 4
            ? 'todas las corcheas (1, &, 2, &...)'
            : 'todas las corcheas'
          : spec.negrasHiHatSummary;
      return `${spec.drumPatternSummary} · Contratiempo: ${hiHatText}.`;
    }

    if (spec.subgroupStarts.length > 0) {
      const subgroupLabels = spec.subgroupStarts
        .map((slot) => (spec.denominator === 4 ? slot / 2 + 1 : slot + 1))
        .join(' y ');
      const subText =
        subdivision === 'corcheas'
          ? 'con subdivisión en corcheas'
          : spec.denominator === 8
            ? 'marcando inicios de subgrupo'
            : 'en negras';
      return `Acento en 3 niveles: fuerte (1), inicio de subgrupo (${subgroupLabels}) y pulso normal, ${subText}.`;
    }

    return subdivision === 'corcheas'
      ? 'Acento en tiempo 1, pulsos normales en negras y subdivisión suave en corcheas (&).'
      : 'Acento limpio en tiempo 1 y pulsos normales en cada negra.';
  }, [soundMode, subdivision, spec]);

  if (!isOpen) return null;

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimestampsRef.current;

    // Reset tap chain if more than 2.2s elapsed since last tap
    if (recent.length > 0 && now - recent[recent.length - 1] > 2200) {
      tapTimestampsRef.current = [now];
    } else {
      recent.push(now);
      if (recent.length > 6) {
        recent.shift();
      }
      if (recent.length >= 2) {
        let sumDiffs = 0;
        for (let i = 1; i < recent.length; i++) {
          sumDiffs += recent[i] - recent[i - 1];
        }
        const avgMs = sumDiffs / (recent.length - 1);
        if (avgMs > 0) {
          const detectedBpm = Math.round(60000 / avgMs);
          onBpmChange(Math.max(MIN_METRONOME_BPM, Math.min(MAX_METRONOME_BPM, detectedBpm)));
        }
      }
    }

    setTapFlash(true);
    if (tapFlashTimerRef.current !== null) {
      window.clearTimeout(tapFlashTimerRef.current);
    }
    tapFlashTimerRef.current = window.setTimeout(() => setTapFlash(false), 140);
  };

  const activeSlot =
    isPlaying && activePulse && activePulse.timeSignature === spec.id
      ? activePulse.slotIndex
      : -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="metronome-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="metronome-modal-panel w-full max-w-[660px] max-h-[92vh] overflow-y-auto rounded-2xl bg-[#13151C] border border-[#262B3A] shadow-2xl">
        {/* Encabezado del modal */}
        <div className="metronome-modal-header flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#1E2230]">
          <div className="min-w-0">
            <h2
              id="metronome-modal-title"
              className="text-base sm:text-lg font-bold tracking-tight text-white truncate"
            >
              Metrónomo de Precisión
            </h2>
            <p className="metronome-modal-subtitle text-xs text-zinc-400 mt-0.5">
              Compás {spec.label}
              {spec.groupingLabel ? ` (${spec.groupingLabel})` : ''} ·{' '}
              {soundMode === 'bateria' ? 'Modo Batería' : 'Modo Click'} ·{' '}
              {subdivision === 'corcheas' ? 'Corcheas' : 'Negras'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana del metrónomo"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#191D28] border border-[#282E3E] text-zinc-300 hover:text-white hover:border-zinc-500 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Cuerpo principal (1 columna en vertical, 2 columnas compactas en celular horizontal) */}
        <div className="metronome-modal-body p-4 sm:p-6 space-y-5">
          {/* Indicadores visuales de pulso sincronizados */}
          <div className="metronome-pulse-section rounded-xl bg-[#0D0F15] border border-[#1E2331] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-2 mb-2.5 text-xs text-zinc-400">
              <span>Pulsos sincronizados</span>
              <span className="font-mono tabular-nums text-zinc-300">
                {spec.label}
                {spec.groupingLabel ? ` · ${spec.groupingLabel}` : ''}
              </span>
            </div>

            <div className="flex items-stretch justify-center gap-1 sm:gap-1.5 flex-wrap">
              {visualCells.map((cell) => {
                const isLit = activeSlot === cell.slotIndex;
                const isDimmedInNegras =
                  spec.denominator === 8 && subdivision === 'negras' && !cell.clickActive && soundMode === 'click';

                let cellStyle =
                  'bg-[#151822] border-[#242938] text-zinc-400';

                if (isLit) {
                  if (cell.isDownbeat) {
                    cellStyle =
                      'bg-[#E5A93B] border-[#F5D08A] text-[#0B0C10] scale-[1.04] shadow-lg shadow-[#E5A93B]/25';
                  } else if (cell.isSubgroupStart) {
                    cellStyle =
                      'bg-[#2563EB] border-[#60A5FA] text-white scale-[1.03] shadow-md shadow-[#2563EB]/25';
                  } else if (cell.isOffbeat) {
                    cellStyle =
                      'bg-[#2B3245] border-[#64748B] text-white';
                  } else {
                    cellStyle =
                      'bg-[#334155] border-[#94A3B8] text-white scale-[1.02]';
                  }
                } else if (cell.isDownbeat) {
                  cellStyle = 'bg-[#1A1A1F] border-[#E5A93B]/45 text-[#F5D08A]';
                } else if (cell.isSubgroupStart) {
                  cellStyle = 'bg-[#151B28] border-[#3B82F6]/45 text-sky-300';
                } else if (isDimmedInNegras) {
                  cellStyle = 'bg-[#11131B] border-[#1C202C] text-zinc-600';
                }

                const drumHint =
                  soundMode === 'bateria'
                    ? cell.hasKick && cell.hasSnare
                      ? 'B+T'
                      : cell.hasKick
                        ? 'B'
                        : cell.hasSnare
                          ? 'T'
                          : cell.hasHiHat
                            ? 'H'
                            : '·'
                    : cell.isDownbeat
                      ? 'F'
                      : cell.isSubgroupStart
                        ? 'S'
                        : cell.clickActive
                          ? '·'
                          : '';

                return (
                  <div
                    key={cell.slotIndex}
                    className={`flex-1 min-w-[30px] max-w-[68px] py-2 px-1 rounded-lg border flex flex-col items-center justify-center transition-transform duration-100 ${cellStyle} ${
                      cell.addGroupGapBefore ? 'ml-1.5 sm:ml-2' : ''
                    }`}
                  >
                    <span
                      className={`font-mono font-bold tabular-nums leading-none ${
                        cell.isOffbeat ? 'text-xs' : 'text-sm sm:text-base'
                      }`}
                    >
                      {cell.label}
                    </span>
                    <span
                      className={`text-[10px] font-mono leading-none mt-1 ${
                        isLit
                          ? cell.isDownbeat
                            ? 'text-[#0B0C10]/85 font-semibold'
                            : 'text-white/90'
                          : 'text-zinc-500'
                      }`}
                    >
                      {drumHint || '\u00A0'}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] sm:text-xs text-zinc-400 mt-2.5 leading-relaxed">
              {patternDescription}
            </p>
          </div>

          <div className="metronome-modal-grid space-y-5">
            {/* Columna / Bloque A: Tempo + Controles principales */}
            <div className="space-y-3.5">
              {/* Lectura de BPM + botones -5 / +5 */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onBpmChange(bpm - 5)}
                  disabled={bpm <= MIN_METRONOME_BPM}
                  className="px-3 py-2 rounded-lg bg-[#181C26] border border-[#2A3042] text-xs sm:text-sm font-mono font-semibold text-zinc-200 hover:text-white hover:border-[#E5A93B]/60 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
                >
                  -5 BPM
                </button>

                <div className="text-center">
                  <div className="text-3xl sm:text-4xl font-mono font-bold text-white tabular-nums leading-none">
                    {bpm}
                  </div>
                  <label
                    htmlFor="precision-metronome-bpm-slider"
                    className="block text-[11px] text-zinc-400 mt-1"
                  >
                    BPM ({MIN_METRONOME_BPM} – {MAX_METRONOME_BPM})
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => onBpmChange(bpm + 5)}
                  disabled={bpm >= MAX_METRONOME_BPM}
                  className="px-3 py-2 rounded-lg bg-[#181C26] border border-[#2A3042] text-xs sm:text-sm font-mono font-semibold text-zinc-200 hover:text-white hover:border-[#E5A93B]/60 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
                >
                  +5 BPM
                </button>
              </div>

              {/* Deslizador de BPM */}
              <div className="px-0.5">
                <input
                  id="precision-metronome-bpm-slider"
                  type="range"
                  min={MIN_METRONOME_BPM}
                  max={MAX_METRONOME_BPM}
                  value={bpm}
                  onChange={(e) => onBpmChange(Number(e.target.value))}
                  aria-label="Deslizador de tempo del metrónomo en BPM"
                  className="studio-slider w-full"
                />
              </div>

              {/* Botones de acción: Iniciar/Detener y Tap Tempo */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isPlaying
                      ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white border border-[#EF4444]/50'
                      : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] border border-[#E5A93B]'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>Iniciar</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleTapTempo}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    tapFlash
                      ? 'bg-[#2A2315] border-[#E5A93B] text-[#F5D08A]'
                      : 'bg-[#181C26] hover:bg-[#202534] border-[#2A3042] text-zinc-100'
                  }`}
                >
                  <Hand className="w-4 h-4 shrink-0 text-[#E5A93B]" aria-hidden="true" />
                  <span>Tap Tempo</span>
                </button>
              </div>
            </div>

            {/* Columna / Bloque B: Compás, Subdivisión y Sonido */}
            <div className="space-y-3.5">
              {/* Selector de Compás (7 compases) */}
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                  <span className="font-semibold text-zinc-200">Compás</span>
                  <span>7 compases (simples y amalgama)</span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                  {METRONOME_TIME_SIGNATURES.map((item) => {
                    const isSelected = item.id === timeSignature;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onTimeSignatureChange(item.id)}
                        aria-pressed={isSelected}
                        className={`py-2 px-1 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                          isSelected
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#161923] border-[#252B3B] text-zinc-200 hover:border-zinc-500'
                        }`}
                      >
                        <div className="text-sm font-mono font-bold leading-none tabular-nums">
                          {item.label}
                        </div>
                        <div
                          className={`text-[10px] font-mono leading-none mt-1 ${
                            isSelected ? 'text-[#0B0C10]/80 font-semibold' : 'text-zinc-500'
                          }`}
                        >
                          {item.groupingLabel ?? '\u00A0'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selectores de Subdivisión y Sonido */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Subdivisión */}
                <div>
                  <span className="block text-xs font-semibold text-zinc-200 mb-1.5">
                    Subdivisión
                  </span>
                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0F15] border border-[#222736]"
                    role="group"
                    aria-label="Selector de subdivisión"
                  >
                    <button
                      type="button"
                      onClick={() => onSubdivisionChange('negras')}
                      aria-pressed={subdivision === 'negras'}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        subdivision === 'negras'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      Negras
                    </button>
                    <button
                      type="button"
                      onClick={() => onSubdivisionChange('corcheas')}
                      aria-pressed={subdivision === 'corcheas'}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        subdivision === 'corcheas'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      Corcheas (Octavos)
                    </button>
                  </div>
                </div>

                {/* Sonido */}
                <div>
                  <span className="block text-xs font-semibold text-zinc-200 mb-1.5">Sonido</span>
                  <div
                    className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0D0F15] border border-[#222736]"
                    role="group"
                    aria-label="Selector de sonido del metrónomo"
                  >
                    <button
                      type="button"
                      onClick={() => onSoundModeChange('click')}
                      aria-pressed={soundMode === 'click'}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        soundMode === 'click'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Click</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSoundModeChange('bateria')}
                      aria-pressed={soundMode === 'bateria'}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        soundMode === 'bateria'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Drum className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Batería</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="metronome-modal-footer-note text-[11px] text-zinc-500 text-center pt-1 border-t border-[#1D212F]">
            Puedes cerrar esta ventana y el metrónomo seguirá sonando mientras tocas en el piano Rhodes.
          </p>
        </div>
      </div>
    </div>
  );
}
