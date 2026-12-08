export type BaseLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export interface NoteColorSpec {
  baseLetter: BaseLetter;
  spanishName: string;
  colorName: string;
  bgHex: string;
  bgSoftHex: string;
  borderHex: string;
  textHex: string;
  isLightSurface: boolean;
}

export const NOTE_COLORS: Record<BaseLetter, NoteColorSpec> = {
  C: {
    baseLetter: 'C',
    spanishName: 'Do',
    colorName: 'Azul',
    bgHex: '#1565C0',
    bgSoftHex: '#0D47A1',
    borderHex: '#64B5F6',
    textHex: '#FFFFFF',
    isLightSurface: false,
  },
  D: {
    baseLetter: 'D',
    spanishName: 'Re',
    colorName: 'Verde',
    bgHex: '#2E7D32',
    bgSoftHex: '#1B5E20',
    borderHex: '#66BB6A',
    textHex: '#FFFFFF',
    isLightSurface: false,
  },
  E: {
    baseLetter: 'E',
    spanishName: 'Mi',
    colorName: 'Amarillo',
    bgHex: '#EAB308',
    bgSoftHex: '#CA8A04',
    borderHex: '#FEF08A',
    textHex: '#111318',
    isLightSurface: true,
  },
  F: {
    baseLetter: 'F',
    spanishName: 'Fa',
    colorName: 'Naranja',
    bgHex: '#EA580C',
    bgSoftHex: '#C2410C',
    borderHex: '#FDBA74',
    textHex: '#FFFFFF',
    isLightSurface: false,
  },
  G: {
    baseLetter: 'G',
    spanishName: 'Sol',
    colorName: 'Rojo',
    bgHex: '#DC2626',
    bgSoftHex: '#B91C1C',
    borderHex: '#FCA5A5',
    textHex: '#FFFFFF',
    isLightSurface: false,
  },
  A: {
    baseLetter: 'A',
    spanishName: 'La',
    colorName: 'Morado',
    bgHex: '#9333EA',
    bgSoftHex: '#7E22CE',
    borderHex: '#D8B4FE',
    textHex: '#FFFFFF',
    isLightSurface: false,
  },
  B: {
    baseLetter: 'B',
    spanishName: 'Si',
    colorName: 'Rosa Cielo',
    bgHex: '#FF80AB',
    bgSoftHex: '#F06292',
    borderHex: '#FFC1D6',
    textHex: '#111318',
    isLightSurface: true,
  },
};

export interface RootNoteOption {
  id: string;
  label: string;
  spanish: string;
  pitchClass: number;
  baseLetter: BaseLetter;
  preferFlats: boolean;
  isAccidental: boolean;
}

export const ROOT_OPTIONS: RootNoteOption[] = [
  { id: 'C', label: 'C', spanish: 'Do', pitchClass: 0, baseLetter: 'C', preferFlats: false, isAccidental: false },
  { id: 'C#', label: 'C#', spanish: 'Do#', pitchClass: 1, baseLetter: 'C', preferFlats: false, isAccidental: true },
  { id: 'D', label: 'D', spanish: 'Re', pitchClass: 2, baseLetter: 'D', preferFlats: false, isAccidental: false },
  { id: 'Eb', label: 'Eb', spanish: 'Mib', pitchClass: 3, baseLetter: 'E', preferFlats: true, isAccidental: true },
  { id: 'E', label: 'E', spanish: 'Mi', pitchClass: 4, baseLetter: 'E', preferFlats: false, isAccidental: false },
  { id: 'F', label: 'F', spanish: 'Fa', pitchClass: 5, baseLetter: 'F', preferFlats: true, isAccidental: false },
  { id: 'F#', label: 'F#', spanish: 'Fa#', pitchClass: 6, baseLetter: 'F', preferFlats: false, isAccidental: true },
  { id: 'G', label: 'G', spanish: 'Sol', pitchClass: 7, baseLetter: 'G', preferFlats: false, isAccidental: false },
  { id: 'Ab', label: 'Ab', spanish: 'Lab', pitchClass: 8, baseLetter: 'A', preferFlats: true, isAccidental: true },
  { id: 'A', label: 'A', spanish: 'La', pitchClass: 9, baseLetter: 'A', preferFlats: false, isAccidental: false },
  { id: 'Bb', label: 'Bb', spanish: 'Sib', pitchClass: 10, baseLetter: 'B', preferFlats: true, isAccidental: true },
  { id: 'B', label: 'B', spanish: 'Si', pitchClass: 11, baseLetter: 'B', preferFlats: false, isAccidental: false },
];

export type ChordCategory = 'triadas' | 'septimas' | 'tensiones';

export interface ChordTypeDefinition {
  id: string;
  label: string;
  symbol: string;
  fullNameSpanish: string;
  category: ChordCategory;
  intervals: number[];
  degrees: string[];
  formula: string;
  characterNote: string;
}

export const CHORD_CATEGORIES: { id: ChordCategory; label: string }[] = [
  { id: 'triadas', label: 'Tríadas' },
  { id: 'septimas', label: 'Séptimas' },
  { id: 'tensiones', label: 'Tensiones' },
];

export const CHORD_TYPES: ChordTypeDefinition[] = [
  // Tríadas
  {
    id: 'major',
    label: 'Mayor',
    symbol: '',
    fullNameSpanish: 'Tríada Mayor',
    category: 'triadas',
    intervals: [0, 4, 7],
    degrees: ['1', '3', '5'],
    formula: '1 - 3 - 5',
    characterNote: 'Estable, luminoso y fundamental en armonía tonal.',
  },
  {
    id: 'minor',
    label: 'Menor',
    symbol: 'm',
    fullNameSpanish: 'Tríada Menor',
    category: 'triadas',
    intervals: [0, 3, 7],
    degrees: ['1', 'b3', '5'],
    formula: '1 - b3 - 5',
    characterNote: 'Tercera menor que aporta carácter melancólico o introspectivo.',
  },
  {
    id: 'dim',
    label: 'Disminuido',
    symbol: 'dim',
    fullNameSpanish: 'Tríada Disminuida',
    category: 'triadas',
    intervals: [0, 3, 6],
    degrees: ['1', 'b3', 'b5'],
    formula: '1 - b3 - b5',
    characterNote: 'Tensión inestable con tritono; suele resolver por semitono.',
  },
  {
    id: 'aug',
    label: 'Aumentado',
    symbol: 'aug',
    fullNameSpanish: 'Tríada Aumentada',
    category: 'triadas',
    intervals: [0, 4, 8],
    degrees: ['1', '3', '#5'],
    formula: '1 - 3 - #5',
    characterNote: 'Simétrica en terceras mayores; genera impulso ascendente.',
  },

  // Séptimas
  {
    id: 'maj7',
    label: 'Maj7',
    symbol: 'Maj7',
    fullNameSpanish: 'Séptima Mayor',
    category: 'septimas',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    formula: '1 - 3 - 5 - 7',
    characterNote: 'Sonoridad cálida y sofisticada; base del jazz y neo-soul.',
  },
  {
    id: 'm7',
    label: 'm7',
    symbol: 'm7',
    fullNameSpanish: 'Menor con Séptima Menor',
    category: 'septimas',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    formula: '1 - b3 - 5 - b7',
    characterNote: 'Suave y versátil; protagonista en grados II, III y VI.',
  },
  {
    id: '7',
    label: '7',
    symbol: '7',
    fullNameSpanish: 'Dominante con Séptima',
    category: 'septimas',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    formula: '1 - 3 - 5 - b7',
    characterNote: 'Contiene el tritono entre 3ª y b7ª que impulsa a resolver.',
  },
  {
    id: 'm7b5',
    label: 'm7b5',
    symbol: 'm7b5',
    fullNameSpanish: 'Semidisminuido',
    category: 'septimas',
    intervals: [0, 3, 6, 10],
    degrees: ['1', 'b3', 'b5', 'b7'],
    formula: '1 - b3 - b5 - b7',
    characterNote: 'Grado II característico en progresiones menores (IIø - V7 - Im).',
  },
  {
    id: 'dim7',
    label: 'dim7',
    symbol: 'dim7',
    fullNameSpanish: 'Disminuido con Séptima',
    category: 'septimas',
    intervals: [0, 3, 6, 9],
    degrees: ['1', 'b3', 'b5', 'bb7'],
    formula: '1 - b3 - b5 - bb7',
    characterNote: 'División simétrica de la octava; excelente acorde de paso.',
  },

  // Tensiones
  {
    id: '9',
    label: '9',
    symbol: '9',
    fullNameSpanish: 'Dominante con Novena',
    category: 'tensiones',
    intervals: [0, 4, 7, 10, 14],
    degrees: ['1', '3', '5', 'b7', '9'],
    formula: '1 - 3 - 5 - b7 - 9',
    characterNote: 'Añade brillo funk y blues sobre la tensión dominante.',
  },
  {
    id: 'm9',
    label: 'm9',
    symbol: 'm9',
    fullNameSpanish: 'Menor con Novena',
    category: 'tensiones',
    intervals: [0, 3, 7, 10, 14],
    degrees: ['1', 'b3', '5', 'b7', '9'],
    formula: '1 - b3 - 5 - b7 - 9',
    characterNote: 'Textura envolvente imprescindible en funk, R&B y jazz.',
  },
  {
    id: 'maj9',
    label: 'Maj9',
    symbol: 'Maj9',
    fullNameSpanish: 'Mayor con Novena Mayor',
    category: 'tensiones',
    intervals: [0, 4, 7, 11, 14],
    degrees: ['1', '3', '5', '7', '9'],
    formula: '1 - 3 - 5 - 7 - 9',
    characterNote: 'Color abierto y brillante para reposos tónicos expresivos.',
  },
  {
    id: '11',
    label: '11',
    symbol: '11',
    fullNameSpanish: 'Dominante con Oncena',
    category: 'tensiones',
    intervals: [0, 7, 10, 14, 17],
    degrees: ['1', '5', 'b7', '9', '11'],
    formula: '1 - 5 - b7 - 9 - 11',
    characterNote: 'Sonoridad suspendida y amplia (3ª omitida para mayor claridad).',
  },
  {
    id: 'm11',
    label: 'm11',
    symbol: 'm11',
    fullNameSpanish: 'Menor con Oncena',
    category: 'tensiones',
    intervals: [0, 3, 7, 10, 14, 17],
    degrees: ['1', 'b3', '5', 'b7', '9', '11'],
    formula: '1 - b3 - 5 - b7 - 9 - 11',
    characterNote: 'Sonoridad moderna y modal, habitual en jazz contemporáneo y góspel.',
  },
  {
    id: '13',
    label: '13',
    symbol: '13',
    fullNameSpanish: 'Dominante con Trecena',
    category: 'tensiones',
    intervals: [0, 4, 7, 10, 14, 21],
    degrees: ['1', '3', '5', 'b7', '9', '13'],
    formula: '1 - 3 - 5 - b7 - 9 - 13',
    characterNote: 'Rico y percusivo; la 13ª aporta elegancia en funk y jazz.',
  },
  {
    id: '7#9',
    label: '7#9',
    symbol: '7#9',
    fullNameSpanish: 'Dominante con Novena Aumentada',
    category: 'tensiones',
    intervals: [0, 4, 7, 10, 15],
    degrees: ['1', '3', '5', 'b7', '#9'],
    formula: '1 - 3 - 5 - b7 - #9',
    characterNote: 'Fuerte tensión alterada; combina la 3ª mayor con la novena aumentada.',
  },
  {
    id: 'sus4',
    label: 'sus4',
    symbol: 'sus4',
    fullNameSpanish: 'Acorde Suspendido en Cuarta',
    category: 'tensiones',
    intervals: [0, 5, 7],
    degrees: ['1', '4', '5'],
    formula: '1 - 4 - 5',
    characterNote: 'Reemplaza la 3ª por la 4ª justa creando expectativa abierta.',
  },
  {
    id: 'add9',
    label: 'add9',
    symbol: 'add9',
    fullNameSpanish: 'Tríada Mayor con Novena Agregada',
    category: 'tensiones',
    intervals: [0, 4, 7, 14],
    degrees: ['1', '3', '5', '9'],
    formula: '1 - 3 - 5 - 9',
    characterNote: 'Brillante y limpia sin séptima; muy usada en pop moderno y adoración.',
  },
];

export const INVERSIONS = [
  { value: 0, label: 'Estado Fundamental', shortLabel: 'Fundamental' },
  { value: 1, label: '1ª Inversión', shortLabel: '1ª Inv.' },
  { value: 2, label: '2ª Inversión', shortLabel: '2ª Inv.' },
  { value: 3, label: '3ª Inversión', shortLabel: '3ª Inv.' },
] as const;

export interface VoicedNote {
  midi: number;
  toneName: string; // e.g., "Eb4", "C#3" for Tone.js
  displayName: string; // e.g., "Eb", "C#", "G"
  spanishName: string; // e.g., "Mib", "Do#", "Sol"
  baseLetter: BaseLetter;
  isAccidental: boolean;
  accidentalSymbol: '#' | 'b' | '';
  octave: number;
  degree: string;
  isBlueNote?: boolean;
}

export interface ComputedChord {
  symbol: string;
  baseSymbol: string;
  fullNameSpanish: string;
  inversionLabel: string;
  formula: string;
  characterNote: string;
  notes: VoicedNote[];
  maxInversion: number;
}

const SHARP_SPELLING: { name: string; spanish: string; base: BaseLetter; acc: '#' | '' }[] = [
  { name: 'C', spanish: 'Do', base: 'C', acc: '' },
  { name: 'C#', spanish: 'Do#', base: 'C', acc: '#' },
  { name: 'D', spanish: 'Re', base: 'D', acc: '' },
  { name: 'D#', spanish: 'Re#', base: 'D', acc: '#' },
  { name: 'E', spanish: 'Mi', base: 'E', acc: '' },
  { name: 'F', spanish: 'Fa', base: 'F', acc: '' },
  { name: 'F#', spanish: 'Fa#', base: 'F', acc: '#' },
  { name: 'G', spanish: 'Sol', base: 'G', acc: '' },
  { name: 'G#', spanish: 'Sol#', base: 'G', acc: '#' },
  { name: 'A', spanish: 'La', base: 'A', acc: '' },
  { name: 'A#', spanish: 'La#', base: 'A', acc: '#' },
  { name: 'B', spanish: 'Si', base: 'B', acc: '' },
];

const FLAT_SPELLING: { name: string; spanish: string; base: BaseLetter; acc: 'b' | '' }[] = [
  { name: 'C', spanish: 'Do', base: 'C', acc: '' },
  { name: 'Db', spanish: 'Reb', base: 'D', acc: 'b' },
  { name: 'D', spanish: 'Re', base: 'D', acc: '' },
  { name: 'Eb', spanish: 'Mib', base: 'E', acc: 'b' },
  { name: 'E', spanish: 'Mi', base: 'E', acc: '' },
  { name: 'F', spanish: 'Fa', base: 'F', acc: '' },
  { name: 'Gb', spanish: 'Solb', base: 'G', acc: 'b' },
  { name: 'G', spanish: 'Sol', base: 'G', acc: '' },
  { name: 'Ab', spanish: 'Lab', base: 'A', acc: 'b' },
  { name: 'A', spanish: 'La', base: 'A', acc: '' },
  { name: 'Bb', spanish: 'Sib', base: 'B', acc: 'b' },
  { name: 'B', spanish: 'Si', base: 'B', acc: '' },
];

export const KEYBOARD_START_MIDI = 48; // C3
export const KEYBOARD_END_MIDI = 83; // B5 (exact 3 octaves: C3 to B5)

export function midiToToneName(midi: number): string {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return `${SHARP_SPELLING[pc].name}${octave}`;
}

export function buildVoicedNote(
  midi: number,
  degree: string,
  preferFlats: boolean,
  forcedDisplayName?: string
): VoicedNote {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;

  if (forcedDisplayName) {
    const baseLetter = forcedDisplayName[0] as BaseLetter;
    const acc = forcedDisplayName.includes('#') ? '#' : forcedDisplayName.includes('b') ? 'b' : '';
    const spanishBase = NOTE_COLORS[baseLetter].spanishName;
    return {
      midi,
      toneName: midiToToneName(midi),
      displayName: forcedDisplayName,
      spanishName: `${spanishBase}${acc}`,
      baseLetter,
      isAccidental: acc !== '',
      accidentalSymbol: acc,
      octave,
      degree,
    };
  }

  let useFlat = preferFlats;
  if (degree.includes('#')) {
    useFlat = false;
  } else if (degree.includes('b') && degree !== 'bb7') {
    useFlat = true;
  }

  const entry = useFlat ? FLAT_SPELLING[pc] : SHARP_SPELLING[pc];
  return {
    midi,
    toneName: midiToToneName(midi),
    displayName: entry.name,
    spanishName: entry.spanish,
    baseLetter: entry.base,
    isAccidental: entry.acc !== '',
    accidentalSymbol: entry.acc,
    octave,
    degree,
  };
}

export function computeChord(
  rootId: string,
  chordTypeId: string,
  requestedInversion: number
): ComputedChord {
  const root = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];
  const chord = CHORD_TYPES.find((c) => c.id === chordTypeId) ?? CHORD_TYPES[0];

  const maxInversion = Math.min(3, chord.intervals.length - 1);
  const inversion = Math.max(0, Math.min(requestedInversion, maxInversion));

  const baseMidi = KEYBOARD_START_MIDI + root.pitchClass; // C3..B3

  // Build root position notes
  const rawNotes = chord.intervals.map((semitones, index) => {
    const midi = baseMidi + semitones;
    const degree = chord.degrees[index];
    const forced = index === 0 ? root.label : undefined;
    return buildVoicedNote(midi, degree, root.preferFlats, forced);
  });

  // Apply dynamic inversion: move lowest notes up by octaves so the chosen inversion tone becomes the bass
  // and all notes ascend cleanly
  const invertedNotes = rawNotes.map((n) => ({ ...n }));
  for (let step = 0; step < inversion; step++) {
    const lowest = invertedNotes.shift()!;
    let nextMidi = lowest.midi + 12;
    const currentMin = invertedNotes[0].midi;
    while (nextMidi <= currentMin) {
      nextMidi += 12;
    }
    const updatedOctave = Math.floor(nextMidi / 12) - 1;
    invertedNotes.push({
      ...lowest,
      midi: nextMidi,
      octave: updatedOctave,
      toneName: midiToToneName(nextMidi),
    });
    invertedNotes.sort((a, b) => a.midi - b.midi);
  }

  // Keep every note inside the 3-octave keyboard [C3..B5] while preserving inversion order
  const maxMidi = Math.max(...invertedNotes.map((n) => n.midi));
  const minMidi = Math.min(...invertedNotes.map((n) => n.midi));
  if (maxMidi > KEYBOARD_END_MIDI && minMidi - 12 >= KEYBOARD_START_MIDI) {
    for (let i = 0; i < invertedNotes.length; i++) {
      const shifted = invertedNotes[i].midi - 12;
      invertedNotes[i] = {
        ...invertedNotes[i],
        midi: shifted,
        octave: Math.floor(shifted / 12) - 1,
        toneName: midiToToneName(shifted),
      };
    }
  }

  const baseSymbol = `${root.label}${chord.symbol}`;
  const bassNote = invertedNotes[0];
  const symbol = inversion > 0 ? `${baseSymbol} / ${bassNote.displayName}` : baseSymbol;
  const inversionLabel = INVERSIONS[inversion].label;

  return {
    symbol,
    baseSymbol,
    fullNameSpanish: `${root.spanish} ${chord.fullNameSpanish}`,
    inversionLabel,
    formula: chord.formula,
    characterNote: chord.characterNote,
    notes: invertedNotes,
    maxInversion,
  };
}

export interface PianoKeyDescriptor {
  midi: number;
  pitchClass: number;
  octave: number;
  isBlack: boolean;
  toneName: string;
  defaultLabel: string;
  defaultBaseLetter: BaseLetter;
}

export function getThreeOctaveKeys(): PianoKeyDescriptor[] {
  const keys: PianoKeyDescriptor[] = [];
  for (let midi = KEYBOARD_START_MIDI; midi <= KEYBOARD_END_MIDI; midi++) {
    const pc = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    const sharp = SHARP_SPELLING[pc];
    const isBlack = [1, 3, 6, 8, 10].includes(pc);
    keys.push({
      midi,
      pitchClass: pc,
      octave,
      isBlack,
      toneName: `${sharp.name}${octave}`,
      defaultLabel: sharp.name,
      defaultBaseLetter: sharp.base,
    });
  }
  return keys;
}
