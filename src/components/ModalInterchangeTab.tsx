import { Play, Sparkles, Square, Volume2 } from 'lucide-react';
import { BaseLetter, VoicedNote } from '../music/theory';
import { ModalInterchangeChord, ModalInterchangeId } from '../music/functionalHarmonyAreas';

interface ModalInterchangeTabProps {
  keyLabel: string;
  chords: ModalInterchangeChord[];
  selectedId: ModalInterchangeId;
  activeSeqTag: string | null;
  activeStepIdx: number | null;
  onPlayChord: (chord: ModalInterchangeChord, mode: 'block' | 'arpeggio') => void;
  onPlayProgression: (chord: ModalInterchangeChord) => void;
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

export function ModalInterchangeTab({
  keyLabel,
  chords,
  selectedId,
  activeSeqTag,
  activeStepIdx,
  onPlayChord,
  onPlayProgression,
  onStopPlayback,
}: ModalInterchangeTabProps) {
  return (
    <div className="space-y-5">
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Intercambio Modal · Préstamos de Modos Paralelos</span>
        </div>
        <h3 className="text-lg font-bold text-white">
          Acordes Prestados en {keyLabel} sin Cambiar de Tónica
        </h3>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-3xl">
          El intercambio modal toma acordes de modos paralelos con la misma tónica (Eólico/Menor
          Natural, Frigio, Mixolidio o Dórico) para inyectar nostalgia, dramatismo o épica en una
          progresión mayor. Haz clic en cada acorde o escúchalo dentro de su cadencia real.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {chords.map((chord) => {
          const isSelected = selectedId === chord.id;
          const isProgPlaying = activeSeqTag === `mi-${chord.id}`;

          return (
            <div
              key={chord.id}
              className={`rounded-xl p-5 border flex flex-col justify-between gap-4 transition-all ${
                isSelected || isProgPlaying
                  ? 'bg-[#191E2D] border-[#E5A93B]'
                  : 'bg-[#13151C] border-[#232734]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-[#E5A93B]">{chord.roman}</div>
                    <h4 className="text-xl font-bold text-white leading-tight mt-0.5">
                      {chord.symbol}
                    </h4>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#0F1117] border border-[#252A38] text-zinc-300 text-right">
                    {chord.sourceMode}
                  </span>
                </div>

                {/* Notas con código de color oficial */}
                <div className="flex flex-wrap gap-1.5">
                  {chord.chordNotes.map((n: VoicedNote, idx: number) => (
                    <span
                      key={`${n.midi}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#0F1117] border border-[#252A38] text-xs font-mono text-zinc-200"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                          NOTE_SWATCH_CLASS[n.baseLetter]
                        } ${n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''}`}
                        aria-hidden="true"
                      />
                      <span>{n.displayName}</span>
                    </span>
                  ))}
                </div>

                {chord.borrowedNoteNames.length > 0 && (
                  <div className="text-[11px] text-[#F5D08A] bg-[#211A0E] border border-[#E5A93B]/35 rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold text-white">Nota(s) prestada(s): </span>
                    {chord.borrowedNoteNames.join(', ')} · {chord.borrowedDegrees}
                  </div>
                )}

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {chord.emotionalEffect}
                </p>

                {/* Cadencia de ejemplo */}
                <div className="pt-2 border-t border-[#222634] space-y-1.5">
                  <div className="text-[11px] text-zinc-400">Ejemplo en contexto:</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {chord.progressionSteps.map((step, idx) => {
                      const isLit = isProgPlaying && activeStepIdx === idx;
                      return (
                        <span
                          key={`${chord.id}-step-${idx}`}
                          className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${
                            isLit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                              : idx === 1 || (chord.id === 'ii-m7b5' && idx === 0)
                                ? 'bg-[#251E11] border-[#E5A93B]/50 text-[#F5D08A]'
                                : 'bg-[#0F1117] border-[#252A38] text-zinc-300'
                          }`}
                        >
                          {step.symbol}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayChord(chord, 'block')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2D3448] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                    <span>Acorde</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayChord(chord, 'arpeggio')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0F1117] hover:bg-[#1B2030] border border-[#252A38] text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                    <span>Arpegiar</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => (isProgPlaying ? onStopPlayback() : onPlayProgression(chord))}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    isProgPlaying
                      ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                  }`}
                >
                  {isProgPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Detener Progresión</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Escuchar en Progresión</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
