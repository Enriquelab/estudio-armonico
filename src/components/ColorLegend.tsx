import { BaseLetter, NOTE_COLORS } from '../music/theory';

const ORDERED_NOTES: BaseLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

const SWATCH_CLASS: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
};

export function ColorLegend() {
  return (
    <div
      id="codigo-color"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 pt-3 text-sm text-zinc-400 border-t border-[#1E222D]"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="text-zinc-300 font-medium">Código de color:</span>
        {ORDERED_NOTES.map((letter) => {
          const spec = NOTE_COLORS[letter];
          return (
            <span key={letter} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span
                className={`w-3.5 h-3.5 rounded-[3px] border ${SWATCH_CLASS[letter]} shrink-0`}
                aria-hidden="true"
              />
              <span className="text-zinc-200 font-medium">
                {spec.spanishName} ({letter})
              </span>
              <span className="text-zinc-500">{spec.colorName}</span>
            </span>
          );
        })}
      </div>

      <div className="inline-flex items-center gap-2 whitespace-nowrap text-zinc-400">
        <span
          className="w-4 h-3.5 rounded-[3px] bg-[#1565C0] accidental-hatch-dark border border-[#64B5F6] shrink-0"
          aria-hidden="true"
        />
        <span>Alteración (# / b): color base + rayado diagonal</span>
      </div>
    </div>
  );
}
