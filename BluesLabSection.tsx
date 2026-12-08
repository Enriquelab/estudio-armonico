import { Disc3, Flame, Music2, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { ProgressionAccompanimentMode } from '../audio/rhodesEngine';
import {
  BluesBarCell,
  BluesLabAnalysis,
  BluesVariantId,
} from '../music/harmonicRhythmBlues';
import { BaseLetter, VoicedNote } from '../music/theory';

interface BluesLabSectionProps {
  keyLabel: string;
  analysis: BluesLabAnalysis;
  selectedVariant: BluesVariantId;
  quickChange: boolean;
  masterBpm: number;
  accompanimentMode: ProgressionAccompanimentMode;
  isLoopPlaying: boolean;
  activeLoopBarIndex: number | null;
  activeSeqTag: string | null;
  activeStepIdx: number | null;
  onSelectVariant: (variant: BluesVariantId) => void;
  onToggleQuickChange: () => void;
  onChangeAccompaniment: (mode: ProgressionAccompanimentMode) => void;
  onTogglePlay12Bars: () => void;
  onSelectBar: (bar: BluesBarCell) => void;
  onPlayBlock: (blockId: 'planteo' | 'desarrollo' | 'resolucion') => void;
  onPlayTurnaround: () => void;
  onPlaySignatureSequence: () => void;
  onPlayBluesScale: () => void;
  onPlayComparison: (mode: 'dom7' | 'blue-notes' | 'dom7sharp9') => void;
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

const BLOCK_META: {
  id: 'planteo' | 'desarrollo' | 'resolucion';
  title: string;
  barsLabel: string;
  narrativeDesc: string;
}[] = [
  {
    id: 'planteo',
    title: 'Bloque 1 · Planteo',
    barsLabel: 'Compases 1–4',
    narrativeDesc: 'Establece el centro tonal (I7 / i7) y prepara la salida hacia el IV grado.',
  },
  {
    id: 'desarrollo',
    title: 'Bloque 2 · Desarrollo',
    barsLabel: 'Compases 5–8',
    narrativeDesc: 'Se desplaza hacia el área Subdominante (IV7 / iv7) y retorna al centro.',
  },
  {
    id: 'resolucion',
    title: 'Bloque 3 · Resolución + Turnaround',
    barsLabel: 'Compases 9–12',
    narrativeDesc: 'Clímax dominante, llegada a tónica y Turnback en compases 11–12 para reiniciar.',
  },
];

export function BluesLabSection({
  keyLabel,
  analysis,
  selectedVariant,
  quickChange,
  masterBpm,
  accompanimentMode,
  isLoopPlaying,
  activeLoopBarIndex,
  activeSeqTag,
  activeStepIdx,
  onSelectVariant,
  onToggleQuickChange,
  onChangeAccompaniment,
  onTogglePlay12Bars,
  onSelectBar,
  onPlayBlock,
  onPlayTurnaround,
  onPlaySignatureSequence,
  onPlayBluesScale,
  onPlayComparison,
  onStopPlayback,
}: BluesLabSectionProps) {
  const activeChart = analysis.variants[selectedVariant];
  const isTurnaroundPlaying = activeSeqTag === `blues-turnaround-${selectedVariant}`;
  const isSignaturePlaying = activeSeqTag === `blues-sig-${selectedVariant}`;
  const isScalePlaying = activeSeqTag === 'blues-scale-run';

  return (
    <div className="space-y-6">
      {/* 1. COMPARADOR DE 12 COMPASES: BLUES MAYOR / MENOR / JAZZ */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#E5A93B]">
              Estructura de 12 Compases · Fusión Modal-Tonal (Gabis · Berklee · Dick Grove)
            </div>
            <h3 className="text-lg font-bold text-white">{activeChart.title}</h3>
            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl">{activeChart.subtitle}</p>
          </div>

          {/* Selector de Variante de Blues */}
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0F1117] border border-[#252A38] shrink-0"
            role="tablist"
            aria-label="Variantes del Blues de 12 compases"
          >
            {(['major', 'minor', 'jazz'] as BluesVariantId[]).map((variantId) => {
              const v = analysis.variants[variantId];
              const isSelected = selectedVariant === variantId;
              return (
                <button
                  key={variantId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectVariant(variantId)}
                  className={`px-3 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelected
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-300 hover:text-white hover:bg-[#1A1F2C]'
                  }`}
                >
                  {v.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        {/* Controles del Reproductor de 12 Compases */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0F1117] border border-[#222634] p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay12Bars}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                isLoopPlaying
                  ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
              }`}
            >
              {isLoopPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>Detener 12 Compases</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>Tocar 12 Compases ({masterBpm} BPM)</span>
                </>
              )}
            </button>

            {selectedVariant !== 'jazz' && (
              <button
                type="button"
                onClick={onToggleQuickChange}
                aria-pressed={quickChange}
                className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  quickChange
                    ? 'bg-[#262013] border-[#E5A93B] text-[#F5D08A]'
                    : 'bg-[#161923] border-[#2A3042] text-zinc-300 hover:text-white'
                }`}
              >
                Quick Change c.2: {quickChange ? 'Activado' : 'Clásico'}
              </button>
            )}
          </div>

          <div
            className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#161923] border border-[#282E40]"
            role="group"
            aria-label="Modo de acompañamiento del loop de blues"
          >
            {(
              [
                { id: 'chords-only', label: 'Solo Acordes' },
                { id: 'click', label: '+ Click' },
                { id: 'drums', label: '+ Batería' },
              ] as { id: ProgressionAccompanimentMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeAccompaniment(opt.id)}
                aria-pressed={accompanimentMode === opt.id}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  accompanimentMode === opt.id
                    ? 'bg-[#E5A93B] text-[#0B0C10]'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mapa de los 3 Bloques Narrativos (4 + 4 + 4 compases) */}
        <div className="space-y-3">
          {BLOCK_META.map((block) => {
            const blockBars = activeChart.bars.filter((b) => b.blockId === block.id);
            const blockTag = `blues-block-${selectedVariant}-${block.id}`;
            const isBlockPlaying = activeSeqTag === blockTag;

            return (
              <div
                key={block.id}
                className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h4 className="text-sm font-bold text-white">{block.title}</h4>
                      <span className="text-xs font-mono text-[#E5A93B]">{block.barsLabel}</span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{block.narrativeDesc}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => (isBlockPlaying ? onStopPlayback() : onPlayBlock(block.id))}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isBlockPlaying
                        ? 'bg-[#7F1D1D] text-white'
                        : 'bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-zinc-100'
                    }`}
                  >
                    {isBlockPlaying ? (
                      <>
                        <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                        <span>Detener Bloque</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                        <span>Escuchar Bloque</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {blockBars.map((bar, localIdx) => {
                    const globalIdx = bar.barNumber - 1;
                    const isLit =
                      (isLoopPlaying && activeLoopBarIndex === globalIdx) ||
                      (isBlockPlaying && activeStepIdx === localIdx);

                    return (
                      <button
                        key={`bar-${bar.barNumber}`}
                        type="button"
                        onClick={() => onSelectBar(bar)}
                        className={`rounded-lg p-3 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                          isLit
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : bar.isTurnaroundBar
                              ? 'bg-[#191620] border-[#E5A93B]/45 hover:border-[#E5A93B] text-white'
                              : 'bg-[#141722] border-[#252B3C] hover:border-[#495370] text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] tabular-nums">
                          <span className={isLit ? 'text-[#0B0C10]/80 font-bold' : 'text-zinc-400'}>
                            Compás {bar.barNumber}
                          </span>
                          {bar.isTurnaroundBar && (
                            <span
                              className={`font-semibold ${
                                isLit ? 'text-[#0B0C10]' : 'text-[#E5A93B]'
                              }`}
                            >
                              Turnaround
                            </span>
                          )}
                        </div>
                        <div className="text-base font-bold mt-1 leading-tight">{bar.symbol}</div>
                        <div
                          className={`text-xs font-mono mt-0.5 ${
                            isLit ? 'text-[#0B0C10]/85 font-semibold' : 'text-[#E5A93B]'
                          }`}
                        >
                          {bar.roman}
                        </div>
                        <div
                          className={`text-[11px] mt-1 leading-tight ${
                            isLit ? 'text-[#0B0C10]/80' : 'text-zinc-400'
                          }`}
                        >
                          {bar.roleHint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Nota armónica + Turnaround c.11–12 + Enlace característico (Menor / Jazz) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Turnback / Turnaround (c.11–12) */}
          <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Turnback / Turnaround (Compases 11–12)</span>
              </div>
              <div className="text-sm font-mono font-bold text-white">
                {activeChart.turnaroundLabel}
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {activeChart.harmonicHighlight}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeChart.turnaroundSteps.map((st, idx) => {
                  const lit = isTurnaroundPlaying && activeStepIdx === idx;
                  return (
                    <span
                      key={`ta-${idx}`}
                      className={`px-2 py-0.5 rounded text-xs font-mono border ${
                        lit
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                          : 'bg-[#161924] border-[#252B3C] text-zinc-200'
                      }`}
                    >
                      {st.symbol} <span className="opacity-75">({st.roman})</span>
                    </span>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => (isTurnaroundPlaying ? onStopPlayback() : onPlayTurnaround())}
              className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                isTurnaroundPlaying
                  ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
              }`}
            >
              {isTurnaroundPlaying ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener Turnaround</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Escuchar Turnaround (c.11–12)</span>
                </>
              )}
            </button>
          </div>

          {/* Enlace Característico (Blues Menor / Blues de Jazz) o Comparador Rápido para Mayor */}
          {activeChart.signatureSequence ? (
            <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <Disc3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Recurso Armónico Clave</span>
                </div>
                <h4 className="text-sm font-bold text-white">
                  {activeChart.signatureSequence.title}
                </h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {activeChart.signatureSequence.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeChart.signatureSequence.steps.map((st, idx) => {
                    const lit = isSignaturePlaying && activeStepIdx === idx;
                    return (
                      <span
                        key={`sig-${idx}`}
                        className={`px-2 py-0.5 rounded text-xs font-mono border ${
                          lit
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                            : 'bg-[#161924] border-[#252B3C] text-zinc-200'
                        }`}
                      >
                        {st.symbol}
                      </span>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => (isSignaturePlaying ? onStopPlayback() : onPlaySignatureSequence())}
                className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  isSignaturePlaying
                    ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                    : 'bg-[#1B2030] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] border border-[#2D344A] hover:border-[#E5A93B]'
                }`}
              >
                {isSignaturePlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Detener Secuencia</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Escuchar Enlace Armónico</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <Disc3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Por qué I7, IV7 y V7 son todos Dominantes</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  En la armonía funcional clásica solo el V grado lleva séptima menor. En el Blues
                  Mayor, el choque de las Blue Notes (b3 y b7) convierte a <strong className="text-white">I7</strong>{' '}
                  y <strong className="text-white">IV7</strong> en acordes estables con color
                  dominante sin perder su función de reposo o subdominante.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectVariant('minor')}
                  className="py-2 px-3 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                >
                  Comparar Blues Menor
                </button>
                <button
                  type="button"
                  onClick={() => onSelectVariant('jazz')}
                  className="py-2 px-3 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                >
                  Comparar Blues de Jazz
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. ESCALA DE BLUES, BLUE NOTES Y EL CHOQUE AGRIDULCE I7(#9) */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Fusión Modal-Tonal · Escala de Blues y Blue Notes</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Escala de Blues (1, b3, 4, b5, 5, b7) y Acorde {analysis.tonicDom7Sharp9.symbol} en{' '}
              {keyLabel}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
              {analysis.clashExplanation}
            </p>
          </div>

          <button
            type="button"
            onClick={() => (isScalePlaying ? onStopPlayback() : onPlayBluesScale())}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isScalePlaying
                ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
            }`}
          >
            {isScalePlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Detener Escala</span>
              </>
            ) : (
              <>
                <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Escuchar Escala de Blues</span>
              </>
            )}
          </button>
        </div>

        {/* Grados de la Escala de Blues con código de color oficial */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {analysis.bluesScale.map((tone) => {
            const n: VoicedNote = tone.note;
            return (
              <button
                key={`bs-${tone.degree}`}
                type="button"
                onClick={() => onPlayBluesScale()}
                className={`rounded-lg p-3 border text-left transition-all cursor-pointer ${
                  tone.isBlueNote
                    ? 'bg-[#221A0E] border-[#E5A93B]/75 hover:border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634] hover:border-[#3F4862]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-mono font-bold text-[#E5A93B]">{tone.degree}</span>
                  {tone.isBlueNote && (
                    <span className="text-[10px] font-semibold text-[#F5D08A]">Blue Note</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span
                    className={`w-3 h-3 rounded-[3px] border shrink-0 ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                      n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-white">{n.displayName}</span>
                  <span className="text-[11px] text-zinc-400">({n.spanishName})</span>
                </div>
                <div className="text-[10px] text-zinc-400 mt-1.5 leading-snug">{tone.roleLabel}</div>
              </button>
            );
          })}
        </div>

        {/* Comparador Audible: I7 vs Blue Notes vs I7(#9) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onPlayComparison('dom7')}
            className="rounded-xl bg-[#0F1117] hover:bg-[#161B28] border border-[#242A3A] hover:border-[#E5A93B]/70 p-4 text-left transition-all cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">1. Base {analysis.tonicDom7.symbol}</span>
              <Volume2 className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xs font-mono text-zinc-400">
              {analysis.tonicDom7.notes.map((n) => n.displayName).join(' – ')}
            </div>
            <p className="text-xs text-zinc-400">
              Acorde dominante puro (1–3–5–b7) con 3ª mayor brillante.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onPlayComparison('blue-notes')}
            className="rounded-xl bg-[#0F1117] hover:bg-[#161B28] border border-[#242A3A] hover:border-[#E5A93B]/70 p-4 text-left transition-all cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#F5D08A]">2. Las 3 Blue Notes</span>
              <Volume2 className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xs font-mono text-zinc-300">
              {analysis.blueNotesOnly.map((n) => `${n.displayName} (${n.degree})`).join(' · ')}
            </div>
            <p className="text-xs text-zinc-400">
              Inflexiones modales (b3, b5, b7) que aportan expresividad y tensión vocal.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onPlayComparison('dom7sharp9')}
            className="rounded-xl bg-[#1F180D] hover:bg-[#292011] border border-[#E5A93B]/75 p-4 text-left transition-all cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white">
                3. Choque Agridulce {analysis.tonicDom7Sharp9.symbol}
              </span>
              <Volume2 className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
            </div>
            <div className="text-xs font-mono text-[#F5D08A]">
              {analysis.tonicDom7Sharp9.notes.map((n) => n.displayName).join(' – ')}
            </div>
            <p className="text-xs text-zinc-300">
              3ª mayor abajo + #9 (b3) arriba: el acorde emblemático del blues, funk y rock.
            </p>
          </button>
        </div>
      </section>
    </div>
  );
}
