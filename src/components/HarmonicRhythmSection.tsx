import { Activity, Play, Repeat, Square, Volume2 } from 'lucide-react';
import {
  HarmonicRhythmAnalysis,
  MetricBarStep,
  MetricPlacementExample,
  StationaryMotionExample,
  SyncopationAttack,
  SyncopationExample,
} from '../music/harmonicRhythmBlues';
import { VoicedNote } from '../music/theory';

interface HarmonicRhythmSectionProps {
  keyLabel: string;
  analysis: HarmonicRhythmAnalysis;
  activeSeqTag: string | null;
  activeStepIdx: number | null;
  activeEighthSlot: number | null;
  onPlaySingleChord: (title: string, subtitle: string, formula: string, notes: VoicedNote[]) => void;
  onPlayMetricExample: (example: MetricPlacementExample) => void;
  onPlaySyncopation: (example: SyncopationExample) => void;
  onPlayStationary: (example: StationaryMotionExample) => void;
  onStopPlayback: () => void;
}

const EIGHTH_LABELS = [
  '1',
  'y',
  '2',
  'y',
  '3',
  'y',
  '4',
  'y',
  '1',
  'y',
  '2',
  'y',
  '3',
  'y',
  '4',
  'y',
];

function getAttackCoveringSlot(
  attacks: SyncopationAttack[],
  slotIdx: number
): { attack: SyncopationAttack; isStart: boolean } | null {
  for (const att of attacks) {
    if (slotIdx >= att.eighthIndex && slotIdx < att.eighthIndex + att.durationEighths) {
      return { attack: att, isStart: slotIdx === att.eighthIndex };
    }
  }
  return null;
}

export function HarmonicRhythmSection({
  keyLabel,
  analysis,
  activeSeqTag,
  activeStepIdx,
  activeEighthSlot,
  onPlaySingleChord,
  onPlayMetricExample,
  onPlaySyncopation,
  onPlayStationary,
  onStopPlayback,
}: HarmonicRhythmSectionProps) {
  return (
    <div className="space-y-6">
      {/* 1. PESOS MÉTRICOS: ESTABLE EN FUERTE vs INESTABLE EN DÉBIL */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#E5A93B]">
            Armonía Funcional · Pesos Métricos y Estabilidad
          </div>
          <h3 className="text-lg font-bold text-white">
            Acordes Estables en Tiempos Fuertes vs. Inestables en Débiles ({keyLabel})
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            El ritmo armónico es la velocidad y el punto exacto del compás donde cambian los acordes.
            Compara cómo suena apoyar la Tónica estable en los compases fuertes frente a invertir el
            peso con tensión en el compás 1.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {analysis.metricExamples.map((example) => {
            const tag = `metric-${example.id}`;
            const isPlaying = activeSeqTag === tag;
            return (
              <div
                key={example.id}
                className={`rounded-xl p-4 sm:p-5 border flex flex-col justify-between gap-4 transition-colors ${
                  isPlaying
                    ? 'bg-[#191E2D] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white">{example.title}</h4>
                    <div className="text-xs font-mono text-[#E5A93B]">{example.subtitle}</div>
                  </div>

                  {/* Línea visual de 4 compases con peso métrico */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {example.steps.map((step: MetricBarStep, idx: number) => {
                      const isLit = isPlaying && activeStepIdx === idx;
                      const isStrong = step.metricWeight === 'Fuerte';
                      return (
                        <button
                          key={`${example.id}-bar-${step.barNumber}`}
                          type="button"
                          onClick={() =>
                            onPlaySingleChord(
                              `${step.symbol} (${step.roman})`,
                              `Compás ${step.barNumber} (${step.metricWeight}) · ${step.stabilityRole}`,
                              example.subtitle,
                              step.notes
                            )
                          }
                          className={`rounded-lg p-2.5 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            isLit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                              : isStrong
                                ? 'bg-[#161B29] border-[#36405C] hover:border-[#E5A93B]/70 text-white'
                                : 'bg-[#12151E] border-[#242938] hover:border-[#495370] text-zinc-200'
                          }`}
                        >
                          <div
                            className={`text-[10px] font-semibold tabular-nums ${
                              isLit ? 'text-[#0B0C10]/80' : isStrong ? 'text-[#E5A93B]' : 'text-zinc-400'
                            }`}
                          >
                            c.{step.barNumber} · {step.metricWeight}
                          </div>
                          <div className="text-sm font-bold mt-0.5 leading-snug">{step.symbol}</div>
                          <div
                            className={`text-[11px] font-mono ${
                              isLit ? 'text-[#0B0C10]/85 font-semibold' : 'text-zinc-400'
                            }`}
                          >
                            {step.roman}
                          </div>
                          <div
                            className={`text-[10px] mt-1 leading-tight ${
                              isLit ? 'text-[#0B0C10]/80' : 'text-zinc-400'
                            }`}
                          >
                            {step.stabilityRole}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-xs text-zinc-300 leading-relaxed">{example.pedagogicalNote}</p>
                </div>

                <button
                  type="button"
                  onClick={() => (isPlaying ? onStopPlayback() : onPlayMetricExample(example))}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isPlaying
                      ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      <span>Detener Ejemplo</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      <span>Escuchar Frase de 4 Compases</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. SÍNCOPA ARMÓNICA (ANTICIPACIÓN DE PULSO) */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Anticipación Rítmica · 2 Compases en 4/4 (Corcheas)</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Síncopa Armónica: Cambio Cuadrado vs. Anticipación en Tiempo Débil
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Cuando un acorde entra media negra antes del tiempo fuerte (por ejemplo en la{' '}
            <strong className="text-white">&ldquo;y&rdquo; del tiempo 4</strong>) y se sostiene
            cruzando la barra de compás, la armonía impulsa el pulso hacia adelante. Escucha y
            compara en la cuadrícula de 16 corcheas.
          </p>
        </div>

        <div className="space-y-4">
          {analysis.syncopationExamples.map((example) => {
            const tag = `sync-${example.id}`;
            const isPlaying = activeSeqTag === tag;
            return (
              <div
                key={example.id}
                className={`rounded-xl p-4 border space-y-3 transition-colors ${
                  isPlaying
                    ? 'bg-[#191E2D] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <h4 className="text-sm sm:text-base font-bold text-white">{example.title}</h4>
                      <span className="text-xs font-mono text-[#E5A93B]">{example.tag}</span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">{example.explanation}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => (isPlaying ? onStopPlayback() : onPlaySyncopation(example))}
                    className={`inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isPlaying
                        ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                        : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                    }`}
                  >
                    {isPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                        <span>Escuchar Patrón</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Cuadrícula interactiva de 2 compases (16 corcheas) */}
                <div className="overflow-x-auto pb-1">
                  <div className="min-w-[780px] grid grid-cols-16 gap-1">
                    {EIGHTH_LABELS.map((label, slotIdx) => {
                      const info = getAttackCoveringSlot(example.attacks, slotIdx);
                      const isCurrentSlot = isPlaying && activeEighthSlot === slotIdx;
                      const isBar2Start = slotIdx === 8;
                      const isDownbeat = slotIdx % 2 === 0;
                      const isSyncStart = Boolean(info?.isStart && info.attack.isSyncopated);

                      return (
                        <button
                          key={`${example.id}-slot-${slotIdx}`}
                          type="button"
                          onClick={() => {
                            if (info) {
                              onPlaySingleChord(
                                `${info.attack.symbol} (${info.attack.roman})`,
                                `${example.title} · Ataque en ${info.attack.beatLabel}`,
                                info.attack.isSyncopated
                                  ? 'Anticipación sincopada en parte débil'
                                  : 'Cambio sobre pulso fuerte',
                                info.attack.notes
                              );
                            }
                          }}
                          className={`rounded-md px-1 py-2 border text-center transition-all cursor-pointer tabular-nums ${
                            isBar2Start ? 'ml-1' : ''
                          } ${
                            isCurrentSlot
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                              : isSyncStart
                                ? 'bg-[#2C1F0E] border-[#E5A93B] text-[#F5D08A]'
                                : info?.isStart
                                  ? 'bg-[#1B2235] border-[#3E4C72] text-white'
                                  : 'bg-[#131620] border-[#1F2433] text-zinc-500'
                          }`}
                        >
                          <div
                            className={`text-[10px] leading-none ${
                              isCurrentSlot
                                ? 'text-[#0B0C10]'
                                : isDownbeat
                                  ? 'text-zinc-300 font-semibold'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {label}
                          </div>
                          <div className="text-[10px] font-mono mt-1.5 leading-tight">
                            {info?.isStart ? info.attack.symbol : '—'}
                          </div>
                          {isSyncStart && (
                            <div
                              className={`text-[9px] mt-1 font-semibold leading-none ${
                                isCurrentSlot ? 'text-[#0B0C10]' : 'text-[#E5A93B]'
                              }`}
                            >
                              síncopa
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. TÉCNICAS PARA DAR MOVIMIENTO A ACORDES ESTACIONARIOS (> 1 COMPÁS) */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Repeat className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Acordes Estacionarios · Movimiento sin Cambiar de Función</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Cómo Dinamizar un Acorde que Dura Varios Compases en {keyLabel}
          </h3>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Cuando una armonía permanece estática dos o más compases, aplica inversiones, clichés
            melódicos internos o alternancia dentro de la misma área tonal para mantener vivo el
            discurso.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {analysis.stationaryExamples.map((example) => {
            const tag = `stat-${example.id}`;
            const isPlaying = activeSeqTag === tag;
            return (
              <div
                key={example.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-4 transition-colors ${
                  isPlaying
                    ? 'bg-[#191E2D] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono text-[#E5A93B]">{example.methodTag}</div>
                    <h4 className="text-sm sm:text-base font-bold text-white">{example.title}</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">{example.explanation}</p>
                  </div>

                  <div className="space-y-1.5">
                    {example.steps.map((step, idx) => {
                      const isLit = isPlaying && activeStepIdx === idx;
                      return (
                        <button
                          key={`${example.id}-st-${idx}`}
                          type="button"
                          onClick={() =>
                            onPlaySingleChord(
                              `${step.symbol} (${step.roman})`,
                              `${example.title} · ${step.highlightNote}`,
                              example.methodTag,
                              step.notes
                            )
                          }
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            isLit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                              : 'bg-[#141824] border-[#252B3D] hover:border-[#495370] text-zinc-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                            <span className="text-xs font-mono font-bold shrink-0">
                              {step.symbol}
                            </span>
                            <span
                              className={`text-[11px] leading-snug ${
                                isLit ? 'text-[#0B0C10]/80 font-semibold' : 'text-zinc-400'
                              }`}
                            >
                              {step.highlightNote}
                            </span>
                          </div>
                          <Volume2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isLit ? 'text-[#0B0C10]' : 'text-[#E5A93B]'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => (isPlaying ? onStopPlayback() : onPlayStationary(example))}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    isPlaying
                      ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                      : 'bg-[#1B2030] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] border border-[#2D344A] hover:border-[#E5A93B]'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      <span>Detener</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                      <span>Escuchar Secuencia</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
