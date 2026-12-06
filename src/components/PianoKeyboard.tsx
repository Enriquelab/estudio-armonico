import { useState } from 'react';
import { BaseLetter, getThreeOctaveKeys, PianoKeyDescriptor, VoicedNote } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';

interface PianoKeyboardProps {
  activeNotes: VoicedNote[];
  arpeggioMidi: number | null;
}

const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_KEYS_CONFIG: { pc: number; leftClass: string }[] = [
  { pc: 1, leftClass: 'left-[9.2%]' },
  { pc: 3, leftClass: 'left-[25.4%]' },
  { pc: 6, leftClass: 'left-[52.0%]' },
  { pc: 8, leftClass: 'left-[67.5%]' },
  { pc: 10, leftClass: 'left-[83.2%]' },
];

const ACTIVE_KEY_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] text-white border-[#64B5F6]',
  D: 'bg-[#2E7D32] text-white border-[#66BB6A]',
  E: 'bg-[#EAB308] text-[#111318] border-[#FEF08A]',
  F: 'bg-[#EA580C] text-white border-[#FDBA74]',
  G: 'bg-[#DC2626] text-white border-[#FCA5A5]',
  A: 'bg-[#9333EA] text-white border-[#D8B4FE]',
  B: 'bg-[#FF80AB] text-[#111318] border-[#FFC1D6]',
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

const DEGREE_PILL_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-black/25 text-white',
  D: 'bg-black/25 text-white',
  E: 'bg-black/15 text-[#111318]',
  F: 'bg-black/25 text-white',
  G: 'bg-black/25 text-white',
  A: 'bg-black/25 text-white',
  B: 'bg-black/15 text-[#111318]',
};

const ALL_KEYS = getThreeOctaveKeys();
const OCTAVES = [3, 4, 5];

export function PianoKeyboard({ activeNotes, arpeggioMidi }: PianoKeyboardProps) {
  const [pressedMidi, setPressedMidi] = useState<number | null>(null);

  const activeMap = new Map<number, VoicedNote>();
  for (const note of activeNotes) {
    activeMap.set(note.midi, note);
  }

  const handleKeyPress = (key: PianoKeyDescriptor) => {
    setPressedMidi(key.midi);
    void rhodesEngine.playSingleNote(key.toneName, '4n', 0.8);
    window.setTimeout(() => {
      setPressedMidi((current) => (current === key.midi ? null : current));
    }, 260);
  };

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div
        className="min-w-[760px] w-full rounded-xl bg-[#0F1117] border border-[#242834] p-3 md:p-4 select-none"
        role="group"
        aria-label="Teclado de piano interactivo de 3 octavas de Do3 a Si5"
      >
        {/* Subtle studio keybed rail */}
        <div className="h-2.5 w-full rounded-t-md bg-gradient-to-b from-[#1E222D] to-[#0A0B0E] border-b border-[#2C3140] mb-0.5 flex items-center justify-between px-3">
          <span className="text-[10px] font-mono text-zinc-500">Octava 3</span>
          <span className="text-[10px] font-mono text-zinc-500">Octava 4 (Central)</span>
          <span className="text-[10px] font-mono text-zinc-500">Octava 5</span>
        </div>

        {/* 3 Octave Flex Container */}
        <div className="flex w-full h-[215px] md:h-[246px] rounded-b-lg overflow-hidden bg-[#0A0B0E] border border-[#1E222D]">
          {OCTAVES.map((octave) => {
            const octaveKeys = ALL_KEYS.filter((k) => k.octave === octave);
            const whiteKeys = WHITE_PCS.map(
              (pc) => octaveKeys.find((k) => k.pitchClass === pc)!
            );

            return (
              <div key={octave} className="relative flex flex-1 h-full">
                {/* 7 White Keys */}
                {whiteKeys.map((key) => {
                  const activeNote = activeMap.get(key.midi);
                  const isArpFocused = arpeggioMidi === key.midi;
                  const isManuallyPressed = pressedMidi === key.midi;
                  const isActive = Boolean(activeNote);

                  const activeBase = activeNote?.baseLetter ?? key.defaultBaseLetter;
                  const showAccidentalHatch = Boolean(activeNote?.isAccidental);

                  const keyColorClass = isActive
                    ? `${ACTIVE_KEY_CLASSES[activeBase]} ${showAccidentalHatch ? HATCH_CLASS[activeBase] : ''} border-2`
                    : isManuallyPressed
                      ? `${ACTIVE_KEY_CLASSES[key.defaultBaseLetter]} border-2`
                      : 'bg-[#EAECEF] hover:bg-[#F5F6F8] text-zinc-600 border-r border-b border-zinc-300';

                  const isBlue = Boolean(activeNote?.isBlueNote);

                  return (
                    <button
                      key={key.midi}
                      type="button"
                      onClick={() => handleKeyPress(key)}
                      aria-label={`Nota ${activeNote ? activeNote.displayName : key.defaultLabel}${key.octave}${isBlue ? ' — Nota Azul' : ''}`}
                      className={`relative flex-1 h-full flex flex-col justify-end items-center pb-3 pt-2 rounded-b-[5px] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:z-30 cursor-pointer ${keyColorClass} ${
                        isArpFocused
                          ? 'translate-y-[3px] ring-3 ring-[#E5A93B] ring-inset z-10'
                          : isBlue
                            ? 'ring-2 ring-[#38BDF8] ring-inset shadow-[inset_0_0_18px_rgba(56,189,248,0.55)] z-10'
                            : isManuallyPressed
                              ? 'translate-y-[2px]'
                              : ''
                      }`}
                    >
                      {activeNote ? (
                        <div className="flex flex-col items-center gap-1 pointer-events-none">
                          {isBlue && (
                            <span
                              className="text-[11px] font-bold leading-none px-1.5 py-0.5 rounded bg-[#0B0C10]/80 text-[#38BDF8] border border-[#38BDF8]/70 mb-0.5"
                              title="Nota Azul"
                            >
                              ★ Azul
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold leading-none ${DEGREE_PILL_CLASSES[activeBase]}`}
                          >
                            {activeNote.degree}
                          </span>
                          <span className="text-sm md:text-base font-bold tracking-tight leading-none">
                            {activeNote.displayName}
                          </span>
                          <span className="text-[11px] font-medium opacity-85 leading-none">
                            {activeNote.spanishName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] font-mono text-zinc-400 pointer-events-none">
                          {key.pitchClass === 0 ? `C${key.octave}` : ''}
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* 5 Black Keys */}
                {BLACK_KEYS_CONFIG.map(({ pc, leftClass }) => {
                  const key = octaveKeys.find((k) => k.pitchClass === pc)!;
                  const activeNote = activeMap.get(key.midi);
                  const isArpFocused = arpeggioMidi === key.midi;
                  const isManuallyPressed = pressedMidi === key.midi;
                  const isActive = Boolean(activeNote);
                  const isBlue = Boolean(activeNote?.isBlueNote);

                  const activeBase = activeNote?.baseLetter ?? key.defaultBaseLetter;

                  const blackKeyClass = isActive
                    ? `${ACTIVE_KEY_CLASSES[activeBase]} ${HATCH_CLASS[activeBase]} border-2 shadow-lg`
                    : isManuallyPressed
                      ? `${ACTIVE_KEY_CLASSES[key.defaultBaseLetter]} ${HATCH_CLASS[key.defaultBaseLetter]} border-2 shadow-lg`
                      : 'bg-gradient-to-b from-[#232733] to-[#12141A] hover:from-[#2C3140] hover:to-[#181B24] text-zinc-400 border border-[#0B0C10] shadow-md';

                  return (
                    <button
                      key={key.midi}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleKeyPress(key);
                      }}
                      aria-label={`Nota ${activeNote ? activeNote.displayName : key.defaultLabel}${key.octave}${isBlue ? ' — Nota Azul' : ''}`}
                      className={`absolute top-0 ${leftClass} w-[10.4%] h-[61%] z-20 rounded-b-md flex flex-col justify-end items-center pb-2.5 px-0.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${blackKeyClass} ${
                        isArpFocused
                          ? 'translate-y-[3px] ring-3 ring-[#E5A93B]'
                          : isBlue
                            ? 'ring-2 ring-[#38BDF8] shadow-[0_0_18px_rgba(56,189,248,0.65)]'
                            : isManuallyPressed
                              ? 'translate-y-[2px]'
                              : ''
                      }`}
                    >
                      {activeNote ? (
                        <div className="flex flex-col items-center gap-1 pointer-events-none">
                          {isBlue && (
                            <span
                              className="text-[10px] font-bold leading-none px-1 py-0.5 rounded bg-[#0B0C10]/85 text-[#38BDF8] border border-[#38BDF8]/70"
                              title="Nota Azul"
                            >
                              ★
                            </span>
                          )}
                          <span
                            className={`px-1 py-0.5 rounded text-[10px] font-mono font-semibold leading-none ${DEGREE_PILL_CLASSES[activeBase]}`}
                          >
                            {activeNote.degree}
                          </span>
                          <span className="text-xs md:text-[13px] font-bold leading-none tracking-tight">
                            {activeNote.displayName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[9px] font-mono text-zinc-500/80 pointer-events-none">
                          {key.defaultLabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
