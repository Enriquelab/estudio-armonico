import { Layers, Play, Square, Volume2 } from 'lucide-react';
import { TonalAreaBlueprint, TonalAreaChordMember } from '../music/functionalHarmonyAreas';
import { TonalFunctionId } from '../music/tonalLab';

interface TonalAreasSectionProps {
  keyLabel: string;
  areas: TonalAreaBlueprint[];
  selectedAreaMemberKey: string | null;
  activeSeqTag: string | null;
  onSelectMember: (area: TonalAreaBlueprint, member: TonalAreaChordMember) => void;
  onPlayAreaCycle: (area: TonalAreaBlueprint) => void;
  onStopPlayback: () => void;
}

const STABILITY_BADGE: Record<TonalFunctionId, string> = {
  tonica: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  subdominante: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  dominante: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function TonalAreasSection({
  keyLabel,
  areas,
  selectedAreaMemberKey,
  activeSeqTag,
  onSelectMember,
  onPlayAreaCycle,
  onStopPlayback,
}: TonalAreasSectionProps) {
  return (
    <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Mapa de Áreas Tonales (Armonía Funcional)</span>
        </div>
        <h3 className="text-lg font-bold text-white">
          Principal, Relativo de Área, Auxiliar y Super-Acorde en {keyLabel}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
          Cada área reúne acordes con la misma función tonal y nivel de estabilidad. Pulsa cualquier
          miembro o escucha el ciclo completo para comparar cómo suenan juntos dentro del área.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {areas.map((area) => {
          const isAreaPlaying = activeSeqTag === `area-${area.id}`;
          return (
            <div
              key={area.id}
              className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-white">{area.title}</h4>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${STABILITY_BADGE[area.id]}`}
                    >
                      {area.stabilityTag}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {area.stabilityDescription}
                  </p>
                </div>

                <div className="space-y-2">
                  {area.members.map((member) => {
                    const memberKey = `${area.id}:${member.role}`;
                    const isSelected = selectedAreaMemberKey === memberKey;
                    const isSuper = member.role === 'super-acorde';
                    return (
                      <button
                        key={memberKey}
                        type="button"
                        onClick={() => onSelectMember(area, member)}
                        aria-pressed={isSelected}
                        className={`w-full rounded-lg p-3 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                          isSelected
                            ? 'bg-[#1C2233] border-[#E5A93B]'
                            : isSuper
                              ? 'bg-[#171620] border-[#E5A93B]/35 hover:border-[#E5A93B]/75'
                              : 'bg-[#141722] border-[#242A3B] hover:border-[#3F4862]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                                isSuper
                                  ? 'bg-[#E5A93B]/20 text-[#F5D08A]'
                                  : 'bg-[#1F2536] text-zinc-300'
                              }`}
                            >
                              {member.roleLabel}
                            </span>
                            <span className="text-sm font-bold text-white leading-snug">
                              {member.symbol}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-mono text-[#E5A93B]">
                              {member.roman}
                            </span>
                            <Volume2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                          </div>
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed mt-1.5">
                          {member.explanation}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => (isAreaPlaying ? onStopPlayback() : onPlayAreaCycle(area))}
                className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  isAreaPlaying
                    ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                    : 'bg-[#1B2030] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] border border-[#2D344A] hover:border-[#E5A93B]'
                }`}
              >
                {isAreaPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Detener Ciclo</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Escuchar Ciclo del Área</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
