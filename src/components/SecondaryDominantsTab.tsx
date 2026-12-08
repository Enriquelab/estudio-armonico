import { ArrowRight, GitBranch, Play, Square, Volume2 } from 'lucide-react';
import {
  SecondaryDomChain,
  SecondaryDominantItem,
  SecondaryDominantsAnalysis,
  SecondaryDomTargetId,
} from '../music/functionalHarmonyAreas';

interface SecondaryDominantsTabProps {
  keyLabel: string;
  analysis: SecondaryDominantsAnalysis;
  selectedTargetId: SecondaryDomTargetId;
  activeSeqTag: string | null;
  activeStepIdx: number | null;
  onPlaySingleV7: (item: SecondaryDominantItem) => void;
  onPlayResolution: (item: SecondaryDominantItem) => void;
  onPlayTwoFiveOne: (item: SecondaryDominantItem) => void;
  onPlaySubV7Resolution: (item: SecondaryDominantItem) => void;
  onPlayChain: (chain: SecondaryDomChain) => void;
  onStopPlayback: () => void;
}

export function SecondaryDominantsTab({
  keyLabel,
  analysis,
  selectedTargetId,
  activeSeqTag,
  activeStepIdx,
  onPlaySingleV7,
  onPlayResolution,
  onPlayTwoFiveOne,
  onPlaySubV7Resolution,
  onPlayChain,
  onStopPlayback,
}: SecondaryDominantsTabProps) {
  return (
    <div className="space-y-6">
      {/* Introducción */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
          <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Dominantes Secundarios, Módulos II-7 → V7 y Sustitutos (SubV7)</span>
        </div>
        <h3 className="text-lg font-bold text-white">
          Tonicizaciones Temporales en {keyLabel}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
          Cualquier acorde diatónico mayor o menor (grados II, III, IV, V y VI) puede ser precedido
          por su propio dominante (<strong className="text-white">V7/X</strong>), ampliado con su
          módulo <strong className="text-white">II-7 → V7</strong> o reemplazado por su{' '}
          <strong className="text-[#E5A93B]">Sustituto Tritonal (SubV7/X)</strong> que resuelve
          descendiendo medio tono.
        </p>
      </section>

      {/* Los 5 Dominantes Secundarios (V7/II, V7/III, V7/IV, V7/V, V7/VI) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {analysis.items.map((item) => {
          const isSelected = selectedTargetId === item.id;
          const isResPlaying = activeSeqTag === `sec-res-${item.id}`;
          const isTwoFivePlaying = activeSeqTag === `sec-251-${item.id}`;
          const isSubPlaying = activeSeqTag === `sec-sub-${item.id}`;

          return (
            <div
              key={item.id}
              className={`rounded-xl p-5 border flex flex-col justify-between gap-4 transition-all ${
                isSelected || isResPlaying || isTwoFivePlaying || isSubPlaying
                  ? 'bg-[#181D2B] border-[#E5A93B]'
                  : 'bg-[#13151C] border-[#232734]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-[#251E11] border border-[#E5A93B]/50 text-[#F5D08A]">
                      {item.romanV7}
                    </span>
                    <h4 className="text-lg font-bold text-white">
                      {item.v7Symbol}{' '}
                      <ArrowRight className="inline w-4 h-4 text-[#E5A93B]" aria-hidden="true" />{' '}
                      {item.targetSymbol}
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-zinc-400">
                    Objetivo: {item.targetRoman}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {item.explanation}
                </p>

                {/* Desglose compacto de Módulo II-7 -> V7 y SubV7 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#0F1117] border border-[#222634] p-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-zinc-400">
                      Módulo {item.romanRelII} → {item.romanV7}
                    </div>
                    <div className="font-mono font-bold text-zinc-100">
                      {item.relIISymbol} → {item.v7Symbol} → {item.targetSymbol}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#0F1117] border border-[#E5A93B]/35 p-2.5 space-y-1">
                    <div className="text-[11px] font-semibold text-[#F5D08A]">
                      {item.romanSubV7} (Tritono: {item.sharedTritoneLabel})
                    </div>
                    <div className="font-mono font-bold text-[#E5A93B]">
                      {item.subV7Symbol} → {item.targetSymbol} (baja ½ tono)
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Botones de Escucha Directa */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onPlaySingleV7(item)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#0F1117] hover:bg-[#1B2030] border border-[#252A38] text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#E5A93B] shrink-0" aria-hidden="true" />
                  <span className="leading-snug text-center">Solo {item.v7Symbol}</span>
                </button>

                <button
                  type="button"
                  onClick={() => (isResPlaying ? onStopPlayback() : onPlayResolution(item))}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isResPlaying
                      ? 'bg-[#7F1D1D] border-[#EF4444] text-white'
                      : 'bg-[#1A1F2E] hover:bg-[#252C40] border-[#2E364D] text-white'
                  }`}
                >
                  {isResPlaying ? (
                    <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  ) : (
                    <Play className="w-3 h-3 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
                  )}
                  <span className="leading-snug text-center">
                    {item.v7Symbol} → {item.targetSymbol}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => (isTwoFivePlaying ? onStopPlayback() : onPlayTwoFiveOne(item))}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    isTwoFivePlaying
                      ? 'bg-[#7F1D1D] border-[#EF4444] text-white'
                      : 'bg-[#1A1F2E] hover:bg-[#252C40] border-[#2E364D] text-zinc-100'
                  }`}
                >
                  {isTwoFivePlaying ? (
                    <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  ) : (
                    <Play className="w-3 h-3 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
                  )}
                  <span className="leading-snug text-center">II-7 → V7 → {item.targetRoman}</span>
                </button>

                <button
                  type="button"
                  onClick={() => (isSubPlaying ? onStopPlayback() : onPlaySubV7Resolution(item))}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    isSubPlaying
                      ? 'bg-[#7F1D1D] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                  }`}
                >
                  {isSubPlaying ? (
                    <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  ) : (
                    <Play className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  )}
                  <span className="leading-snug text-center">
                    SubV7 ({item.subV7Symbol})
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Cadenas Encadenadas de Dominantes Secundarios y SubV7 */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
        <div className="space-y-0.5">
          <h4 className="text-base font-bold text-white">
            Cadenas de Dominantes en {keyLabel}
          </h4>
          <p className="text-xs text-zinc-400">
            Escucha el encadenamiento continuo por quintas y cómo al alternar con SubV7 el bajo se
            vuelve cromático descendente.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {analysis.chains.map((chain) => {
            const isChainPlaying = activeSeqTag === `sec-chain-${chain.id}`;
            return (
              <div
                key={chain.id}
                className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                  isChainPlaying
                    ? 'bg-[#191E2D] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-white">{chain.title}</span>
                    <span className="text-[11px] font-mono text-[#E5A93B]">
                      {chain.romanSummary}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{chain.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {chain.steps.map((st, idx) => {
                      const lit = isChainPlaying && activeStepIdx === idx;
                      return (
                        <span
                          key={`${chain.id}-${idx}`}
                          className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                            lit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                              : 'bg-[#161923] border-[#252A38] text-zinc-200'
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
                  onClick={() => (isChainPlaying ? onStopPlayback() : onPlayChain(chain))}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    isChainPlaying
                      ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                  }`}
                >
                  {isChainPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Detener Cadena</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Escuchar {chain.title}</span>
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
