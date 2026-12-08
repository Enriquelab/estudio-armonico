import { useEffect, useMemo, useState } from 'react';
import {
  BaseLetter,
  getThreeOctaveKeys,
  NOTE_COLORS,
  PianoKeyDescriptor,
  VoicedNote,
} from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';

interface PianoKeyboardProps {
  activeNotes: VoicedNote[];
  arpeggioMidi: number | null;
}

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
const ALL_WHITE_KEYS = ALL_KEYS.filter((k) => !k.isBlack);
const TOTAL_WHITE_KEYS = ALL_WHITE_KEYS.length; // 21 white keys (C3..B5)
const TWO_OCTAVE_WHITE_COUNT = 14;

// Map every MIDI note (48..83) to the white-key index span [leftWhiteIdx, rightWhiteIdx] it requires
const MIDI_TO_WHITE_INDEX = new Map<number, number>();
ALL_WHITE_KEYS.forEach((key, idx) => {
  MIDI_TO_WHITE_INDEX.set(key.midi, idx);
});

interface BlackKeyGeometry {
  key: PianoKeyDescriptor;
  leftWhiteIndex: number; // White key immediately to the left of this black key
  seamOffsetRatio: number; // Realistic acoustic offset relative to the white-key seam
}

const BLACK_SEAM_OFFSETS: Record<number, number> = {
  1: -0.04, // C# slightly left
  3: 0.04, // D# slightly right
  6: -0.04, // F# slightly left
  8: 0, // G# centered
  10: 0.04, // A# slightly right
};

const ALL_BLACK_KEYS: BlackKeyGeometry[] = ALL_KEYS.filter((k) => k.isBlack).map((key) => {
  const leftWhiteIndex = MIDI_TO_WHITE_INDEX.get(key.midi - 1) ?? 0;
  return {
    key,
    leftWhiteIndex,
    seamOffsetRatio: BLACK_SEAM_OFFSETS[key.pitchClass] ?? 0,
  };
});

const EXTENDED_DEGREE_REGEX = /(9|11|13)/;

interface DynamicKeyboardWindow {
  startWhiteIndex: number;
  whiteCount: number; // 14 (2 octaves) or 21 (3 octaves)
  octaveSpan: 2 | 3;
}

function computeDynamicWindow(
  activeNotes: VoicedNote[],
  arpeggioMidi: number | null
): DynamicKeyboardWindow {
  const midis = activeNotes.map((n) => n.midi);
  if (arpeggioMidi !== null) {
    midis.push(arpeggioMidi);
  }

  if (midis.length === 0) {
    return { startWhiteIndex: 0, whiteCount: TWO_OCTAVE_WHITE_COUNT, octaveSpan: 2 };
  }

  const minMidi = Math.min(...midis);
  const maxMidi = Math.max(...midis);
  const semitoneSpan = maxMidi - minMidi;

  let requiredMinWhite = TOTAL_WHITE_KEYS - 1;
  let requiredMaxWhite = 0;

  for (const midi of midis) {
    const exactWhite = MIDI_TO_WHITE_INDEX.get(midi);
    if (exactWhite !== undefined) {
      requiredMinWhite = Math.min(requiredMinWhite, exactWhite);
      requiredMaxWhite = Math.max(requiredMaxWhite, exactWhite);
    } else {
      const leftW = MIDI_TO_WHITE_INDEX.get(midi - 1) ?? 0;
      const rightW = MIDI_TO_WHITE_INDEX.get(midi + 1) ?? TOTAL_WHITE_KEYS - 1;
      requiredMinWhite = Math.min(requiredMinWhite, leftW);
      requiredMaxWhite = Math.max(requiredMaxWhite, rightW);
    }
  }

  const requiredWhiteSpan = requiredMaxWhite - requiredMinWhite + 1;
  const hasExtendedTension = activeNotes.some((note) => EXTENDED_DEGREE_REGEX.test(note.degree));

  // If active notes fit comfortably within 2 octaves (triads, 7th chords, basic 1-octave scales)
  // and do not require upper extensions (9th/11th/13th/polychords), frame exactly 2 octaves centered on them.
  if (!hasExtendedTension && semitoneSpan <= 13 && requiredWhiteSpan <= 12) {
    const centerWhite = (requiredMinWhite + requiredMaxWhite) / 2;
    let startWhite = Math.round(centerWhite - (TWO_OCTAVE_WHITE_COUNT - 1) / 2);

    // Clamp to keyboard boundaries and guarantee every active note is strictly inside the window
    startWhite = Math.max(0, Math.min(TOTAL_WHITE_KEYS - TWO_OCTAVE_WHITE_COUNT, startWhite));
    if (startWhite > requiredMinWhite) {
      startWhite = requiredMinWhite;
    }
    if (startWhite + TWO_OCTAVE_WHITE_COUNT - 1 < requiredMaxWhite) {
      startWhite = Math.max(0, requiredMaxWhite - TWO_OCTAVE_WHITE_COUNT + 1);
    }

    return {
      startWhiteIndex: startWhite,
      whiteCount: TWO_OCTAVE_WHITE_COUNT,
      octaveSpan: 2,
    };
  }

  // Extended chords (9ths, 11ths, 13ths, polychords, wide voicings) expand smoothly to 3 full octaves
  return {
    startWhiteIndex: 0,
    whiteCount: TOTAL_WHITE_KEYS,
    octaveSpan: 3,
  };
}

function useIsMobileLandscape(): boolean {
  const [isMobileLandscape, setIsMobileLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 520px)');
    const handleChange = (event: MediaQueryListEvent) => setIsMobileLandscape(event.matches);
    setIsMobileLandscape(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isMobileLandscape;
}

export function PianoKeyboard({ activeNotes, arpeggioMidi }: PianoKeyboardProps) {
  const [pressedMidi, setPressedMidi] = useState<number | null>(null);
  const isMobileLandscape = useIsMobileLandscape();

  const activeMap = useMemo(() => {
    const map = new Map<number, VoicedNote>();
    for (const note of activeNotes) {
      map.set(note.midi, note);
    }
    return map;
  }, [activeNotes]);

  const keyboardWindow = useMemo(
    () => computeDynamicWindow(activeNotes, arpeggioMidi),
    [activeNotes, arpeggioMidi]
  );

  const { startWhiteIndex, whiteCount, octaveSpan } = keyboardWindow;
  const endWhiteIndex = startWhiteIndex + whiteCount - 1;

  const visibleWhiteKeys = useMemo(
    () => ALL_WHITE_KEYS.slice(startWhiteIndex, endWhiteIndex + 1),
    [startWhiteIndex, endWhiteIndex]
  );

  // Render only black keys whose left and right white-key neighbors are both visible (never clipped)
  const visibleBlackKeys = useMemo(
    () =>
      ALL_BLACK_KEYS.filter(
        (bk) => bk.leftWhiteIndex >= startWhiteIndex && bk.leftWhiteIndex + 1 <= endWhiteIndex
      ),
    [startWhiteIndex, endWhiteIndex]
  );

  const firstVisibleKey = visibleWhiteKeys[0];
  const lastVisibleKey = visibleWhiteKeys[visibleWhiteKeys.length - 1];
  const rangeLabelSpanish = `${NOTE_COLORS[firstVisibleKey.defaultBaseLetter].spanishName}${firstVisibleKey.octave} – ${NOTE_COLORS[lastVisibleKey.defaultBaseLetter].spanishName}${lastVisibleKey.octave}`;

  // Authentic proportional black-key width (68% of one white key across both 2- and 3-octave ranges)
  const blackWidthRatio = 0.68;
  const blackWidthPercent = (blackWidthRatio / whiteCount) * 100;

  const isCompactThreeOctave = isMobileLandscape && octaveSpan === 3;

  const handleKeyPress = (key: PianoKeyDescriptor) => {
    setPressedMidi(key.midi);
    void rhodesEngine.playSingleNote(key.toneName, '4n', 0.8);
    window.setTimeout(() => {
      setPressedMidi((current) => (current === key.midi ? null : current));
    }, 260);
  };

  return (
    <div className="piano-scroll-shell w-full overflow-x-auto pb-2">
      <div
        className={`piano-chassis w-full rounded-xl bg-[#0F1117] border border-[#242834] p-2.5 sm:p-3 md:p-4 select-none ${
          octaveSpan === 2 ? 'min-w-[500px]' : 'min-w-[740px]'
        }`}
        role="group"
        aria-label={`Teclado de piano interactivo de ${octaveSpan} octavas de ${rangeLabelSpanish}`}
      >
        {/* Subtle studio keybed rail with dynamic octave range indicator */}
        <div className="piano-rail h-5 w-full rounded-t-md bg-gradient-to-b from-[#1E222D] to-[#0A0B0E] border-b border-[#2C3140] mb-0.5 flex items-center justify-between px-3">
          <span className="text-[10px] font-mono text-zinc-400">
            Rango visual: <strong className="text-zinc-200">{rangeLabelSpanish}</strong>
          </span>
          <span className="text-[10px] font-mono text-[#E5A93B]">
            {octaveSpan === 2 ? '2 octavas (Auto)' : '3 octavas completas (Auto)'}
          </span>
        </div>

        {/* Dynamic 2- or 3-Octave Proportional Keybed */}
        <div className="piano-keybed relative flex w-full h-[210px] md:h-[246px] rounded-b-lg overflow-hidden bg-[#0A0B0E] border border-[#1E222D]">
          {/* White Keys */}
          {visibleWhiteKeys.map((key) => {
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
                className={`relative flex-1 h-full flex flex-col justify-end items-center pb-2.5 sm:pb-3 pt-2 rounded-b-[5px] transition-all duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-[#E5A93B] focus-visible:z-30 cursor-pointer ${keyColorClass} ${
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
                  <div className="flex flex-col items-center gap-0.5 sm:gap-1 pointer-events-none">
                    {isBlue && (
                      <span
                        className="text-[10px] font-bold leading-none px-1 py-0.5 rounded bg-[#0B0C10]/80 text-[#38BDF8] border border-[#38BDF8]/70 mb-0.5"
                        title="Nota Azul"
                      >
                        {isCompactThreeOctave ? '★' : '★ Azul'}
                      </span>
                    )}
                    <span
                      className={`px-1 sm:px-1.5 py-0.5 rounded font-mono font-semibold leading-none ${
                        isCompactThreeOctave ? 'text-[9px]' : 'text-[11px]'
                      } ${DEGREE_PILL_CLASSES[activeBase]}`}
                    >
                      {activeNote.degree}
                    </span>
                    <span
                      className={`font-bold tracking-tight leading-none ${
                        octaveSpan === 2
                          ? 'text-base md:text-lg'
                          : isCompactThreeOctave
                            ? 'text-xs'
                            : 'text-sm md:text-base'
                      }`}
                    >
                      {activeNote.displayName}
                    </span>
                    <span
                      className={`font-medium opacity-85 leading-none ${
                        isCompactThreeOctave ? 'text-[9px]' : 'text-[11px]'
                      }`}
                    >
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

          {/* Black Keys (proportionally anchored to white-key seams, never distorted) */}
          {visibleBlackKeys.map(({ key, leftWhiteIndex, seamOffsetRatio }) => {
            const activeNote = activeMap.get(key.midi);
            const isArpFocused = arpeggioMidi === key.midi;
            const isManuallyPressed = pressedMidi === key.midi;
            const isActive = Boolean(activeNote);
            const isBlue = Boolean(activeNote?.isBlueNote);

            const activeBase = activeNote?.baseLetter ?? key.defaultBaseLetter;

            const relativeSeamIndex = leftWhiteIndex - startWhiteIndex + 1 + seamOffsetRatio;
            const leftPercent = (relativeSeamIndex / whiteCount) * 100 - blackWidthPercent / 2;

            const blackKeyClass = isActive
              ? `${ACTIVE_KEY_CLASSES[activeBase]} ${HATCH_CLASS[activeBase]} border-2 shadow-lg`
              : isManuallyPressed
                ? `${ACTIVE_KEY_CLASSES[key.defaultBaseLetter]} ${HATCH_CLASS[key.defaultBaseLetter]} border-2 shadow-lg`
                : 'bg-gradient-to-b from-[#232733] to-[#12141A] hover:from-[#2C3140] hover:to-[#181B24] text-zinc-400 border border-[#0B0C10] shadow-md';

            return (
              <button
                key={key.midi}
                type="button"
                style={{
                  left: `${leftPercent.toFixed(4)}%`,
                  width: `${blackWidthPercent.toFixed(4)}%`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleKeyPress(key);
                }}
                aria-label={`Nota ${activeNote ? activeNote.displayName : key.defaultLabel}${key.octave}${isBlue ? ' — Nota Azul' : ''}`}
                className={`absolute top-0 h-[61%] z-20 rounded-b-md flex flex-col justify-end items-center pb-2 px-0.5 transition-all duration-150 touch-manipulation focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${blackKeyClass} ${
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
                  <div className="flex flex-col items-center gap-0.5 sm:gap-1 pointer-events-none">
                    {isBlue && (
                      <span
                        className="text-[9px] font-bold leading-none px-1 py-0.5 rounded bg-[#0B0C10]/85 text-[#38BDF8] border border-[#38BDF8]/70"
                        title="Nota Azul"
                      >
                        ★
                      </span>
                    )}
                    <span
                      className={`px-1 py-0.5 rounded font-mono font-semibold leading-none ${
                        isCompactThreeOctave ? 'text-[8px]' : 'text-[10px]'
                      } ${DEGREE_PILL_CLASSES[activeBase]}`}
                    >
                      {activeNote.degree}
                    </span>
                    <span
                      className={`font-bold leading-none tracking-tight ${
                        octaveSpan === 2
                          ? 'text-xs sm:text-sm'
                          : isCompactThreeOctave
                            ? 'text-[10px]'
                            : 'text-xs md:text-[13px]'
                      }`}
                    >
                      {activeNote.displayName}
                    </span>
                  </div>
                ) : (
                  <span
                    className={`font-mono text-zinc-500/80 pointer-events-none ${
                      isCompactThreeOctave ? 'text-[8px]' : 'text-[9px]'
                    }`}
                  >
                    {key.defaultLabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
