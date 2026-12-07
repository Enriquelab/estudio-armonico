import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  ROOT_OPTIONS,
  RootNoteOption,
  VoicedNote,
} from './theory';

export interface MirrorNoteInfo {
  pitchClass: number;
  displayName: string;
  spanishName: string;
  baseLetter: BaseLetter;
  isAccidental: boolean;
  voiced: VoicedNote;
}

export interface MirrorPair {
  id: string;
  positiveDegree: string;
  negativeDegree: string;
  positive: MirrorNoteInfo;
  negative: MirrorNoteInfo;
}

export interface NegativeChordVoicing {
  symbol: string;
  secondarySymbol?: string;
  roman: string;
  roleLabel: string;
  formula: string;
  rootLetter: BaseLetter;
  isRootAccidental: boolean;
  notes: VoicedNote[];
}

export interface ChordConversionPair {
  id: string;
  functionTitle: string;
  pedagogicalNote: string;
  positive: NegativeChordVoicing;
  negative: NegativeChordVoicing;
}

export interface ComparisonProgression {
  id: 'ii-v-i' | 'pop-jazz';
  title: string;
  subtitle: string;
  positiveRomanLabel: string;
  negativeRomanLabel: string;
  defaultBpm: number;
  positiveChords: NegativeChordVoicing[];
  negativeChords: NegativeChordVoicing[];
}

export interface NegativeHarmonyKeyData {
  root: RootNoteOption;
  axisUpper: MirrorNoteInfo; // 3rd major (e.g. E in C)
  axisLower: MirrorNoteInfo; // b3rd minor (e.g. Eb in C)
  tonicMajorSymbol: string;
  dominantSymbol: string;
  ivm6Symbol: string;
  mirrorPairs: MirrorPair[];
  conversions: ChordConversionPair[];
  progressions: ComparisonProgression[];
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const FLAT_KEY_ROOTS = new Set(['F', 'Bb', 'Eb', 'Ab']);
const MAJOR_FLAT_ROOTS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);
const MINOR_FLAT_ROOTS = new Set(['D', 'G', 'C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb']);

function chordPrefersFlats(rootName: string, isMinor: boolean): boolean {
  return isMinor ? MINOR_FLAT_ROOTS.has(rootName) : MAJOR_FLAT_ROOTS.has(rootName);
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function getPreferredNoteName(pc: number, useFlats: boolean): string {
  return useFlats ? FLAT_NAMES[mod12(pc)] : SHARP_NAMES[mod12(pc)];
}

/**
 * Computes clean, musician-friendly note spelling for a pitch class in a given key.
 * - Positive diatonic notes follow the major key signature.
 * - Negative / flat-side chromatic degrees (b3, b6, b7) prefer flats unless a sharp spelling is cleaner.
 */
function spellDegreeInKey(
  tonicPc: number,
  semitoneOffset: number,
  keyPreferFlats: boolean,
  isFlatSideDegree: boolean
): string {
  const pc = mod12(tonicPc + semitoneOffset);
  if (isFlatSideDegree) {
    // In C, F, Bb, Eb, Ab, G, D, A -> flats are standard (Eb, Ab, Bb, Db, Gb)
    // In C# or F# -> sharps avoid awkward double-flatted concepts, except natural notes stay natural
    const useFlats = tonicPc !== 1 && tonicPc !== 6;
    return getPreferredNoteName(pc, useFlats);
  }
  return getPreferredNoteName(pc, keyPreferFlats);
}

function fitMidiToKeyboard(midis: number[]): number[] {
  const result = [...midis];
  while (Math.max(...result) > KEYBOARD_END_MIDI && Math.min(...result) - 12 >= KEYBOARD_START_MIDI) {
    for (let i = 0; i < result.length; i++) {
      result[i] -= 12;
    }
  }
  while (Math.min(...result) < KEYBOARD_START_MIDI && Math.max(...result) + 12 <= KEYBOARD_END_MIDI) {
    for (let i = 0; i < result.length; i++) {
      result[i] += 12;
    }
  }
  return result;
}

function buildMirrorNoteInfo(
  pc: number,
  displayName: string,
  degreeLabel: string,
  octaveBase = 60
): MirrorNoteInfo {
  const midi = octaveBase + mod12(pc);
  const preferFlats = displayName.includes('b');
  const voiced = buildVoicedNote(midi, degreeLabel, preferFlats, displayName);
  return {
    pitchClass: mod12(pc),
    displayName: voiced.displayName,
    spanishName: voiced.spanishName,
    baseLetter: voiced.baseLetter,
    isAccidental: voiced.isAccidental,
    voiced,
  };
}

function buildChordVoicing(params: {
  rootPc: number;
  rootName: string;
  symbolSuffix: string;
  secondarySymbol?: string;
  roman: string;
  roleLabel: string;
  formula: string;
  intervals: number[];
  degrees: string[];
  preferFlats: boolean;
  baseOctaveStart?: number;
}): NegativeChordVoicing {
  const startBase = params.baseOctaveStart ?? 48; // C3..B3 range
  // Keep bass comfortably centered between C3 (48) and Bb3 (58)
  const rawRootMidi = startBase + mod12(params.rootPc);
  const rootMidi = rawRootMidi > 59 ? rawRootMidi - 12 : rawRootMidi;
  const rawMidis = params.intervals.map((semis) => rootMidi + semis);
  const fittedMidis = fitMidiToKeyboard(rawMidis);

  const notes: VoicedNote[] = fittedMidis.map((midi, idx) => {
    const degree = params.degrees[idx];
    if (idx === 0) {
      return buildVoicedNote(midi, degree, params.preferFlats, params.rootName);
    }
    const useFlat = params.rootName.includes('#')
      ? false
      : degree.includes('b')
        ? true
        : degree.includes('#')
          ? false
          : params.preferFlats;
    const noteName = getPreferredNoteName(midi, useFlat);
    return buildVoicedNote(midi, degree, useFlat, noteName);
  });

  const rootNote = notes[0];
  return {
    symbol: `${params.rootName}${params.symbolSuffix}`,
    secondarySymbol: params.secondarySymbol,
    roman: params.roman,
    roleLabel: params.roleLabel,
    formula: params.formula,
    rootLetter: rootNote.baseLetter,
    isRootAccidental: rootNote.isAccidental,
    notes,
  };
}

export function getNegativeHarmonyForKey(rootId: string): NegativeHarmonyKeyData {
  const root = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];
  const T = root.pitchClass;
  const keyPrefFlats = FLAT_KEY_ROOTS.has(root.id);

  // Axis notes: major 3rd (T+4) and minor 3rd (T+3)
  const maj3Name = spellDegreeInKey(T, 4, keyPrefFlats, false);
  const min3Name = spellDegreeInKey(T, 3, keyPrefFlats, true);

  const axisUpper = buildMirrorNoteInfo(T + 4, maj3Name, '3', 60);
  const axisLower = buildMirrorNoteInfo(T + 3, min3Name, 'b3', 60);

  // The 6 mirror pairs around f_T(x) = (2T + 7 - x) mod 12
  // In C major: C↔G, D↔F, E↔Eb, A↔Bb, B↔Ab, C#↔F#
  const pairSpecs: {
    id: string;
    posOffset: number;
    negOffset: number;
    posDeg: string;
    negDeg: string;
    posFlatSide: boolean;
    negFlatSide: boolean;
  }[] = [
    { id: '1-5', posOffset: 0, negOffset: 7, posDeg: '1', negDeg: '5', posFlatSide: false, negFlatSide: false },
    { id: '2-4', posOffset: 2, negOffset: 5, posDeg: '2', negDeg: '4', posFlatSide: false, negFlatSide: false },
    { id: '3-b3', posOffset: 4, negOffset: 3, posDeg: '3', negDeg: 'b3', posFlatSide: false, negFlatSide: true },
    { id: '6-b7', posOffset: 9, negOffset: 10, posDeg: '6', negDeg: 'b7', posFlatSide: false, negFlatSide: true },
    { id: '7-b6', posOffset: 11, negOffset: 8, posDeg: '7', negDeg: 'b6', posFlatSide: false, negFlatSide: true },
    { id: 'b2-b5', posOffset: 1, negOffset: 6, posDeg: '#1', negDeg: '#4', posFlatSide: false, negFlatSide: false },
  ];

  const mirrorPairs: MirrorPair[] = pairSpecs.map((spec) => {
    const posName =
      spec.posOffset === 0
        ? root.label
        : spellDegreeInKey(T, spec.posOffset, keyPrefFlats, spec.posFlatSide);
    const negName = spellDegreeInKey(T, spec.negOffset, keyPrefFlats, spec.negFlatSide);

    // For pair 6 (#1 ↔ #4, e.g. C# ↔ F# in C), keep sharp spelling on sharp/natural keys, flat on flat keys
    const finalPosName =
      spec.id === 'b2-b5' ? getPreferredNoteName(T + spec.posOffset, keyPrefFlats) : posName;
    const finalNegName =
      spec.id === 'b2-b5' ? getPreferredNoteName(T + spec.negOffset, keyPrefFlats) : negName;

    return {
      id: spec.id,
      positiveDegree: spec.posDeg,
      negativeDegree: spec.negDeg,
      positive: buildMirrorNoteInfo(T + spec.posOffset, finalPosName, spec.posDeg, 60),
      negative: buildMirrorNoteInfo(T + spec.negOffset, finalNegName, spec.negDeg, 60),
    };
  });

  // Root names for positive and negative chords
  const root1 = root.label;
  const root2 = spellDegreeInKey(T, 2, keyPrefFlats, false);
  const root4 = spellDegreeInKey(T, 5, keyPrefFlats, false);
  const root5 = spellDegreeInKey(T, 7, keyPrefFlats, false);
  const root6 = spellDegreeInKey(T, 9, keyPrefFlats, false);

  const rootb3 = spellDegreeInKey(T, 3, keyPrefFlats, true);
  const rootb6 = spellDegreeInKey(T, 8, keyPrefFlats, true);
  const rootb7 = spellDegreeInKey(T, 10, keyPrefFlats, true);

  // Positive chords
  const chordIMaj7 = buildChordVoicing({
    rootPc: T,
    rootName: root1,
    symbolSuffix: 'maj7',
    roman: 'IMaj7',
    roleLabel: 'Tónica luminosa (casa)',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(root1, false),
  });

  const chordV7 = buildChordVoicing({
    rootPc: T + 7,
    rootName: root5,
    symbolSuffix: '7',
    roman: 'V7',
    roleLabel: 'Dominante ascendente',
    formula: '1 - 3 - 5 - b7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root5, false),
  });

  const chordIim7 = buildChordVoicing({
    rootPc: T + 2,
    rootName: root2,
    symbolSuffix: 'm7',
    roman: 'iim7',
    roleLabel: 'Subdominante diatónico',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root2, true),
  });

  const chordIVMaj7 = buildChordVoicing({
    rootPc: T + 5,
    rootName: root4,
    symbolSuffix: 'maj7',
    roman: 'IVMaj7',
    roleLabel: 'Subdominante mayor',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(root4, false),
  });

  const chordVim7 = buildChordVoicing({
    rootPc: T + 9,
    rootName: root6,
    symbolSuffix: 'm7',
    roman: 'vim7',
    roleLabel: 'Relativo menor',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root6, true),
  });

  // Negative mirror chords
  const chordIvm6 = buildChordVoicing({
    rootPc: T + 5,
    rootName: root4,
    symbolSuffix: 'm6',
    roman: 'ivm6',
    roleLabel: 'Dominante negativo (cadencia plagal menor)',
    formula: '1 - b3 - 5 - 6',
    intervals: [0, 3, 7, 9],
    degrees: ['1', 'b3', '5', '6'],
    preferFlats: chordPrefersFlats(root4, true),
  });

  const chordVm7 = buildChordVoicing({
    rootPc: T + 7,
    rootName: root5,
    symbolSuffix: 'm7',
    secondarySymbol: `${rootb7}6`,
    roman: 'vm7 / bVII6',
    roleLabel: 'Subdominante negativo cálido',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root5, true),
  });

  const chordVm7ForConverter: NegativeChordVoicing = {
    ...chordVm7,
    symbol: `${rootb7}6 / ${root5}m7`,
    roman: 'bVII6 / vm7',
  };

  const chordBIIIMaj7 = buildChordVoicing({
    rootPc: T + 3,
    rootName: rootb3,
    symbolSuffix: 'maj7',
    roman: 'bIIIMaj7',
    roleLabel: 'Reflejo épico del IV grado',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(rootb3, false),
  });

  const chordIm7 = buildChordVoicing({
    rootPc: T,
    rootName: root1,
    symbolSuffix: 'm7',
    roman: 'im7',
    roleLabel: 'Tónica oscurecida (reflejo de vi)',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root1, true),
  });

  const chordBVIMaj7 = buildChordVoicing({
    rootPc: T + 8,
    rootName: rootb6,
    symbolSuffix: 'maj7',
    roman: 'bVIMaj7',
    roleLabel: 'Reflejo cinematográfico de la tónica',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(rootb6, false),
  });

  const conversions: ChordConversionPair[] = [
    {
      id: 'v7-ivm6',
      functionTitle: 'Resolución Dominante → Cadencia Plagal Menor',
      pedagogicalNote:
        'La sustitución estrella de la armonía negativa: conserva exactamente las mismas notas de tensión invertidas hacia abajo.',
      positive: chordV7,
      negative: chordIvm6,
    },
    {
      id: 'iim7-vm7',
      functionTitle: 'Preparación del ii grado',
      pedagogicalNote:
        'Comparte las mismas 4 notas en distinta inversión (bVII6 y vm7), suavizando el camino hacia el ivm6.',
      positive: chordIim7,
      negative: chordVm7ForConverter,
    },
    {
      id: 'ivmaj7-biiimaj7',
      functionTitle: 'Subdominante Mayor → Color Cinematográfico',
      pedagogicalNote:
        'Convierte el brillo abierto del IV grado en una sonoridad profunda y envolvente de banda sonora.',
      positive: chordIVMaj7,
      negative: chordBIIIMaj7,
    },
    {
      id: 'vim7-im7',
      functionTitle: 'Relativo menor → Tónica menor',
      pedagogicalNote:
        'Reflejar el sexto grado menor nos lleva directamente a la versión menor de nuestra propia tonalidad.',
      positive: chordVim7,
      negative: chordIm7,
    },
    {
      id: 'imaj7-bvimaj7',
      functionTitle: 'Tónica Mayor → Reflejo bVI',
      pedagogicalNote:
        'Cambia la estabilidad clásica del I grado por un reposo dramático muy usado en finales de jazz y cine.',
      positive: chordIMaj7,
      negative: chordBVIMaj7,
    },
  ];

  const progressions: ComparisonProgression[] = [
    {
      id: 'ii-v-i',
      title: 'Cadencia ii – V – I',
      subtitle: 'La cadencia más importante del jazz y el pop, comparada frente a su reflejo negativo.',
      positiveRomanLabel: 'iim7 – V7 – IMaj7',
      negativeRomanLabel: 'vm7 – ivm6 – IMaj7',
      defaultBpm: 82,
      positiveChords: [chordIim7, chordV7, chordIMaj7],
      negativeChords: [
        { ...chordVm7, roman: 'vm7', roleLabel: 'Reflejo de iim7' },
        chordIvm6,
        chordIMaj7,
      ],
    },
    {
      id: 'pop-jazz',
      title: 'Círculo Pop / Jazz (I – vi – ii – V – I)',
      subtitle: 'Un giro clásico conocido por todos transformado en un viaje cálido y cinematográfico.',
      positiveRomanLabel: 'IMaj7 – vim7 – iim7 – V7 – IMaj7',
      negativeRomanLabel: 'IMaj7 – im7 – vm7 – ivm6 – IMaj7',
      defaultBpm: 86,
      positiveChords: [chordIMaj7, chordVim7, chordIim7, chordV7, chordIMaj7],
      negativeChords: [
        chordIMaj7,
        chordIm7,
        { ...chordVm7, roman: 'vm7', roleLabel: 'Reflejo de iim7' },
        chordIvm6,
        chordIMaj7,
      ],
    },
  ];

  return {
    root,
    axisUpper,
    axisLower,
    tonicMajorSymbol: root.label,
    dominantSymbol: chordV7.symbol,
    ivm6Symbol: chordIvm6.symbol,
    mirrorPairs,
    conversions,
    progressions,
  };
}
