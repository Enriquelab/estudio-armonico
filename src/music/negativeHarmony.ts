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
  /** Exact symmetric distance in semitones from the axis midpoint (0.5, 1.5, 2.5, 3.5, 4.5, 5.5) */
  semitonesFromAxis: number;
  distanceLabel: string;
  /** Note sitting below the axis at -semitonesFromAxis (descending chromatic side) */
  leftOfAxis: MirrorNoteInfo;
  leftDegree: string;
  /** Note sitting above the axis at +semitonesFromAxis (ascending chromatic side) */
  rightOfAxis: MirrorNoteInfo;
  rightDegree: string;
  roleSummary: string;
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

export interface NoteGravityTransformation {
  id: string;
  semitonesFromAxis: number;
  distanceLabel: string;
  positiveNote: MirrorNoteInfo;
  positiveChordRole: string;
  positiveResolution: string;
  negativeNote: MirrorNoteInfo;
  negativeChordRole: string;
  negativeResolution: string;
  explanation: string;
}

export interface GravityComparisonData {
  dominantChord: NegativeChordVoicing;
  negativeDominantChord: NegativeChordVoicing;
  iiHalfDimChord: NegativeChordVoicing;
  tonicChord: NegativeChordVoicing;
  tritonePositiveLabel: string;
  tritoneNegativeLabel: string;
  leadingToneSummary: string;
  noteByNote: NoteGravityTransformation[];
}

export type SongMirrorMode = 'original' | 'hybrid' | 'negative';
export type SongMirrorExampleId = 'cadencia-estandar' | 'rueda-pop' | 'cadena-dominantes';

export interface SongMirrorVersion {
  mode: SongMirrorMode;
  label: string;
  shortLabel: string;
  romanFormula: string;
  explanation: string;
  chords: NegativeChordVoicing[];
  /** Flags whether each chord position was passed through the negative mirror */
  isMirroredStep: boolean[];
}

export interface SongMirrorExample {
  id: SongMirrorExampleId;
  title: string;
  shortTitle: string;
  subtitle: string;
  defaultBpm: number;
  pedagogicalTip: string;
  versions: Record<SongMirrorMode, SongMirrorVersion>;
}

export interface Reto1PolarityItem {
  id: string;
  polarity: 'original' | 'negative';
  title: string;
  romanFormula: string;
  symbolFormula: string;
  chords: NegativeChordVoicing[];
  highlightPairIds: string[];
  revealExplanation: string;
  contrastTip: string;
}

export interface Reto2PhraseItem {
  id: string;
  exampleId: SongMirrorExampleId;
  exampleTitle: string;
  answerMode: SongMirrorMode;
  romanFormula: string;
  symbolFormula: string;
  chords: NegativeChordVoicing[];
  originalReferenceChords: NegativeChordVoicing[];
  isMirroredStep: boolean[];
  revealExplanation: string;
  contrastTip: string;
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
  fifthNote: MirrorNoteInfo;
  tonicNote: MirrorNoteInfo;
  axisUpper: MirrorNoteInfo; // 3rd major (e.g. E in C) -> +0.5 st from axis
  axisLower: MirrorNoteInfo; // b3rd minor (e.g. Eb in C) -> -0.5 st from axis
  axisDescription: string;
  tonicMajorSymbol: string;
  dominantSymbol: string;
  ivm6Symbol: string;
  iiHalfDimSymbol: string;
  /** 6 mirror pairs ordered by harmonic convention */
  mirrorPairs: MirrorPair[];
  /** Same 6 mirror pairs ordered strictly by distance from the axis (±0.5 st → ±5.5 st) */
  axisDistancePairs: MirrorPair[];
  conversions: ChordConversionPair[];
  gravityComparison: GravityComparisonData;
  songExamples: SongMirrorExample[];
  reto1Pool: Reto1PolarityItem[];
  reto2Pool: Reto2PhraseItem[];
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

  // Degree note names in active key
  const root1 = root.label;
  const root2 = spellDegreeInKey(T, 2, keyPrefFlats, false);
  const root3 = spellDegreeInKey(T, 4, keyPrefFlats, false);
  const root4 = spellDegreeInKey(T, 5, keyPrefFlats, false);
  const root5 = spellDegreeInKey(T, 7, keyPrefFlats, false);
  const root6 = spellDegreeInKey(T, 9, keyPrefFlats, false);
  const root7 = spellDegreeInKey(T, 11, keyPrefFlats, false);

  const rootb3 = spellDegreeInKey(T, 3, keyPrefFlats, true);
  const rootb6 = spellDegreeInKey(T, 8, keyPrefFlats, true);
  const rootb7 = spellDegreeInKey(T, 10, keyPrefFlats, true);

  const chrom1 = getPreferredNoteName(T + 1, keyPrefFlats);
  const chrom4 = getPreferredNoteName(T + 6, keyPrefFlats);

  // Key structural reference notes
  const tonicNote = buildMirrorNoteInfo(T, root1, '1', 60);
  const fifthNote = buildMirrorNoteInfo(T + 7, root5, '5', 60);
  const axisUpper = buildMirrorNoteInfo(T + 4, root3, '3', 60);
  const axisLower = buildMirrorNoteInfo(T + 3, rootb3, 'b3', 60);

  // The 6 mirror pairs around f_T(x) = (2T + 7 - x) mod 12
  // Axis midpoint sits at T + 3.5 (between b3 at -0.5 st and 3 at +0.5 st).
  // Chromatic descent left of axis (-0.5..-5.5): b3(T+3), 2(T+2), #1/b2(T+1), 1(T+0), 7(T+11), b7(T+10)
  // Chromatic ascent right of axis (+0.5..+5.5): 3(T+4), 4(T+5), #4/b5(T+6), 5(T+7), b6(T+8), 6(T+9)
  const pairSpecs: {
    id: string;
    semitonesFromAxis: number;
    posOffset: number;
    negOffset: number;
    posName: string;
    negName: string;
    posDeg: string;
    negDeg: string;
    leftOffset: number;
    leftName: string;
    leftDeg: string;
    rightOffset: number;
    rightName: string;
    rightDeg: string;
    roleSummary: string;
  }[] = [
    {
      id: '1-5',
      semitonesFromAxis: 3.5,
      posOffset: 0,
      negOffset: 7,
      posName: root1,
      negName: root5,
      posDeg: '1',
      negDeg: '5',
      leftOffset: 0,
      leftName: root1,
      leftDeg: '1',
      rightOffset: 7,
      rightName: root5,
      rightDeg: '5',
      roleSummary: 'Marco estructural: la Tónica y la Quinta Justa definen el centro del espejo.',
    },
    {
      id: '3-b3',
      semitonesFromAxis: 0.5,
      posOffset: 4,
      negOffset: 3,
      posName: root3,
      negName: rootb3,
      posDeg: '3',
      negDeg: 'b3',
      leftOffset: 3,
      leftName: rootb3,
      leftDeg: 'b3',
      rightOffset: 4,
      rightName: root3,
      rightDeg: '3',
      roleSummary: 'Pareja central del eje: convierte el modo mayor (3) en menor (b3) y viceversa.',
    },
    {
      id: '2-4',
      semitonesFromAxis: 1.5,
      posOffset: 2,
      negOffset: 5,
      posName: root2,
      negName: root4,
      posDeg: '2',
      negDeg: '4',
      leftOffset: 2,
      leftName: root2,
      leftDeg: '2',
      rightOffset: 5,
      rightName: root4,
      rightDeg: '4',
      roleSummary: 'Intercambio subdominante: une la 2ª mayor con la 4ª justa (7ª del V7).',
    },
    {
      id: '7-b6',
      semitonesFromAxis: 4.5,
      posOffset: 11,
      negOffset: 8,
      posName: root7,
      negName: rootb6,
      posDeg: '7',
      negDeg: 'b6',
      leftOffset: 11,
      leftName: root7,
      leftDeg: '7',
      rightOffset: 8,
      rightName: rootb6,
      rightDeg: 'b6',
      roleSummary: 'Motor de gravedad: la sensible ascendente (7 → 1) se transforma en b6 descendente (b6 → 5).',
    },
    {
      id: '6-b7',
      semitonesFromAxis: 5.5,
      posOffset: 9,
      negOffset: 10,
      posName: root6,
      negName: rootb7,
      posDeg: '6',
      negDeg: 'b7',
      leftOffset: 10,
      leftName: rootb7,
      leftDeg: 'b7',
      rightOffset: 9,
      rightName: root6,
      rightDeg: '6',
      roleSummary: 'Color modal externo: conecta la 6ª mayor luminosa con la b7 cálida del modo mixolidio/menor.',
    },
    {
      id: 'b2-b5',
      semitonesFromAxis: 2.5,
      posOffset: 1,
      negOffset: 6,
      posName: chrom1,
      negName: chrom4,
      posDeg: keyPrefFlats ? 'b2' : '#1',
      negDeg: keyPrefFlats ? 'b5' : '#4',
      leftOffset: 1,
      leftName: chrom1,
      leftDeg: keyPrefFlats ? 'b2' : '#1',
      rightOffset: 6,
      rightName: chrom4,
      rightDeg: keyPrefFlats ? 'b5' : '#4',
      roleSummary: 'Eje cromático: enlaza las alteraciones de tensión b2/#1 con el tritono #4/b5.',
    },
  ];

  const mirrorPairs: MirrorPair[] = pairSpecs.map((spec) => ({
    id: spec.id,
    positiveDegree: spec.posDeg,
    negativeDegree: spec.negDeg,
    semitonesFromAxis: spec.semitonesFromAxis,
    distanceLabel: `±${spec.semitonesFromAxis} st`,
    leftOfAxis: buildMirrorNoteInfo(T + spec.leftOffset, spec.leftName, spec.leftDeg, 60),
    leftDegree: spec.leftDeg,
    rightOfAxis: buildMirrorNoteInfo(T + spec.rightOffset, spec.rightName, spec.rightDeg, 60),
    rightDegree: spec.rightDeg,
    roleSummary: spec.roleSummary,
    positive: buildMirrorNoteInfo(T + spec.posOffset, spec.posName, spec.posDeg, 60),
    negative: buildMirrorNoteInfo(T + spec.negOffset, spec.negName, spec.negDeg, 60),
  }));

  const axisDistancePairs = [...mirrorPairs].sort(
    (a, b) => a.semitonesFromAxis - b.semitonesFromAxis
  );

  // Positive chords
  const chordIMaj7 = buildChordVoicing({
    rootPc: T,
    rootName: root1,
    symbolSuffix: 'maj7',
    roman: 'Imaj7',
    roleLabel: 'Tónica luminosa (hogar tonal)',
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
    roleLabel: 'Dominante ascendente (gravedad clásica)',
    formula: '1 - 3 - 5 - b7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root5, false),
  });

  const chordIim7 = buildChordVoicing({
    rootPc: T + 2,
    rootName: root2,
    symbolSuffix: 'm7',
    roman: 'ii-7',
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
    roman: 'IVmaj7',
    roleLabel: 'Subdominante mayor abierto',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(root4, false),
  });

  const chordVim7 = buildChordVoicing({
    rootPc: T + 9,
    rootName: root6,
    symbolSuffix: 'm7',
    roman: 'vi-7',
    roleLabel: 'Relativo menor diatónico',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root6, true),
  });

  // Secondary dominant chain chords (VI7 -> II7 -> V7 -> Imaj7)
  const chordVI7 = buildChordVoicing({
    rootPc: T + 9,
    rootName: root6,
    symbolSuffix: '7',
    roman: 'VI7',
    roleLabel: 'Dominante secundario de ii (V7/ii)',
    formula: '1 - 3 - 5 - b7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root6, false),
  });

  const chordII7 = buildChordVoicing({
    rootPc: T + 2,
    rootName: root2,
    symbolSuffix: '7',
    roman: 'II7',
    roleLabel: 'Dominante secundario de V (V7/V)',
    formula: '1 - 3 - 5 - b7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root2, false),
  });

  // Negative mirror chords (100% mathematically reflected around T + 3.5)
  const chordIIHalfDim = buildChordVoicing({
    rootPc: T + 2,
    rootName: root2,
    symbolSuffix: 'm7b5',
    secondarySymbol: `${root4}m6`,
    roman: 'iiø7',
    roleLabel: 'Semidisminuido espejo (mismas 4 notas que ivm6)',
    formula: '1 - b3 - b5 - b7',
    intervals: [0, 3, 6, 10],
    degrees: ['1', 'b3', 'b5', 'b7'],
    preferFlats: chordPrefersFlats(root2, true),
  });

  const chordIvm6 = buildChordVoicing({
    rootPc: T + 5,
    rootName: root4,
    symbolSuffix: 'm6',
    secondarySymbol: `${root2}m7b5/${root4}`,
    roman: 'ivm6',
    roleLabel: 'Dominante negativo (cadencia plagal menor · = iiø7/4)',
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
    roman: 'vm7',
    roleLabel: 'Subdominante negativo cálido (reflejo exacto de ii-7)',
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
    roman: 'bIIImaj7',
    roleLabel: 'Reflejo cinematográfico exacto de IVmaj7',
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
    roleLabel: 'Tónica oscurecida (reflejo exacto de vi-7)',
    formula: '1 - b3 - 5 - b7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    preferFlats: chordPrefersFlats(root1, true),
  });

  const chordBVIMaj7 = buildChordVoicing({
    rootPc: T + 8,
    rootName: rootb6,
    symbolSuffix: 'maj7',
    roman: 'bVImaj7',
    roleLabel: 'Reflejo épico exacto de Imaj7',
    formula: '1 - 3 - 5 - 7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    preferFlats: chordPrefersFlats(rootb6, false),
  });

  // Reflected plagal chain chords:
  // VI7 {T+9, T+1, T+4, T+7} reflects to {T+10, T+6, T+3, T+0} = biiim6 (e.g. Ebm6 in C)
  const chordBiiim6 = buildChordVoicing({
    rootPc: T + 3,
    rootName: rootb3,
    symbolSuffix: 'm6',
    secondarySymbol: `${root1}m7b5/${rootb3}`,
    roman: 'biiim6',
    roleLabel: 'Plagal menor reflejado de VI7 (= iø7 en 1ª inversión)',
    formula: '1 - b3 - 5 - 6',
    intervals: [0, 3, 7, 9],
    degrees: ['1', 'b3', '5', '6'],
    preferFlats: chordPrefersFlats(rootb3, true),
  });

  // II7 {T+2, T+6, T+9, T+0} reflects to {T+5, T+1, T+10, T+7} = bviim6 (e.g. Bbm6 in C)
  const chordBviim6 = buildChordVoicing({
    rootPc: T + 10,
    rootName: rootb7,
    symbolSuffix: 'm6',
    secondarySymbol: `${root5}m7b5/${rootb7}`,
    roman: 'bviim6',
    roleLabel: 'Plagal menor reflejado de II7 (= vø7 en 1ª inversión)',
    formula: '1 - b3 - 5 - 6',
    intervals: [0, 3, 7, 9],
    degrees: ['1', 'b3', '5', '6'],
    preferFlats: chordPrefersFlats(rootb7, true),
  });

  // Gravity transformation breakdown (V7 -> Imaj7 vs. ivm6 / iiø7 -> Imaj7)
  const noteG = buildMirrorNoteInfo(T + 7, root5, '5', 60);
  const noteC = buildMirrorNoteInfo(T, root1, '1', 60);
  const noteB = buildMirrorNoteInfo(T + 11, root7, '7', 60);
  const noteAb = buildMirrorNoteInfo(T + 8, rootb6, 'b6', 60);
  const noteD = buildMirrorNoteInfo(T + 2, root2, '2', 60);
  const noteF = buildMirrorNoteInfo(T + 5, root4, '4', 60);

  const gravityComparison: GravityComparisonData = {
    dominantChord: chordV7,
    negativeDominantChord: chordIvm6,
    iiHalfDimChord: chordIIHalfDim,
    tonicChord: chordIMaj7,
    tritonePositiveLabel: `${noteB.displayName} – ${noteF.displayName} (${noteB.spanishName} – ${noteF.spanishName})`,
    tritoneNegativeLabel: `${noteAb.displayName} – ${noteD.displayName} (${noteAb.spanishName} – ${noteD.spanishName})`,
    leadingToneSummary: `En ${root.spanish} Mayor, la sensible ${noteB.displayName} (${noteB.spanishName}) empuja un semitono hacia arriba hasta ${noteC.displayName}. Al cruzar el eje espejo (${axisLower.displayName} | ${axisUpper.displayName}), se convierte en ${noteAb.displayName} (${noteAb.spanishName}), que cae un semitono hacia abajo hasta la quinta ${noteG.displayName}. El tritono no desaparece: cambia de dirección de empuje.`,
    noteByNote: [
      {
        id: 'grav-root',
        semitonesFromAxis: 3.5,
        distanceLabel: '±3.5 st',
        positiveNote: noteG,
        positiveChordRole: `Fundamental de ${chordV7.symbol} (grado 5)`,
        positiveResolution: `Salta por quinta justa hacia ${noteC.displayName} o queda común en ${chordIMaj7.symbol}`,
        negativeNote: noteC,
        negativeChordRole: `5ª de ${chordIvm6.symbol} / 7ª de ${chordIIHalfDim.symbol} (grado 1)`,
        negativeResolution: `Actúa como pedal estable y nota común directo hacia ${chordIMaj7.symbol}`,
        explanation: `La fundamental del dominante (${noteG.displayName}) refleja exactamente en la tónica (${noteC.displayName}), anclando el acorde negativo desde adentro.`,
      },
      {
        id: 'grav-leading',
        semitonesFromAxis: 4.5,
        distanceLabel: '±4.5 st',
        positiveNote: noteB,
        positiveChordRole: `3ª de ${chordV7.symbol} (sensible · grado 7)`,
        positiveResolution: `Sube ½ tono hacia ${noteC.displayName} (tensión brillante ascendente)`,
        negativeNote: noteAb,
        negativeChordRole: `b3 de ${chordIvm6.symbol} / b5 de ${chordIIHalfDim.symbol} (grado b6)`,
        negativeResolution: `Cae ½ tono hacia ${noteG.displayName} (gravedad cálida descendente)`,
        explanation: `Aquí ocurre la magia de Ernst Levy y Jacob Collier: el semitono ascendente ${noteB.displayName} → ${noteC.displayName} se invierte en el semitono descendente ${noteAb.displayName} → ${noteG.displayName}.`,
      },
      {
        id: 'grav-fifth',
        semitonesFromAxis: 1.5,
        distanceLabel: '±1.5 st',
        positiveNote: noteD,
        positiveChordRole: `5ª de ${chordV7.symbol} (grado 2)`,
        positiveResolution: `Desciende por tono hacia ${noteC.displayName} o sube a ${axisUpper.displayName}`,
        negativeNote: noteF,
        negativeChordRole: `Fundamental de ${chordIvm6.symbol} / b3 de ${chordIIHalfDim.symbol} (grado 4)`,
        negativeResolution: `Cae ½ tono suave hacia la 3ª mayor ${axisUpper.displayName} de ${chordIMaj7.symbol}`,
        explanation: `La quinta neutra del V7 (${noteD.displayName}) se convierte en el bajo plagal ${noteF.displayName}, que resuelve por semitono hacia la tercera de la tónica.`,
      },
      {
        id: 'grav-seventh',
        semitonesFromAxis: 1.5,
        distanceLabel: '±1.5 st',
        positiveNote: noteF,
        positiveChordRole: `b7 de ${chordV7.symbol} (tritono · grado 4)`,
        positiveResolution: `Cae ½ tono hacia la 3ª mayor ${axisUpper.displayName} de ${chordIMaj7.symbol}`,
        negativeNote: noteD,
        negativeChordRole: `6ª de ${chordIvm6.symbol} / fundamental de ${chordIIHalfDim.symbol} (grado 2)`,
        negativeResolution: `Cae por tono hacia ${noteC.displayName} o sube hacia ${axisUpper.displayName}`,
        explanation: `Junto con ${noteAb.displayName}, forma el tritono espejo (${noteAb.displayName}–${noteD.displayName}) que le da a ${chordIvm6.symbol} (= ${chordIIHalfDim.symbol}) su fuerza real de resolución plagal.`,
      },
    ],
  };

  // Classic quick chord conversions
  const conversions: ChordConversionPair[] = [
    {
      id: 'v7-ivm6',
      functionTitle: 'Resolución Dominante → Cadencia Plagal Menor',
      pedagogicalNote: `La sustitución estrella de la armonía negativa: ${chordV7.symbol} se refleja exactamente en ${chordIvm6.symbol} (que contiene las mismas 4 notas que ${chordIIHalfDim.symbol}).`,
      positive: chordV7,
      negative: chordIvm6,
    },
    {
      id: 'iim7-vm7',
      functionTitle: 'Preparación del ii grado',
      pedagogicalNote: `Comparte las mismas 4 notas en distinta inversión (${rootb7}6 y ${root5}m7), preparando suavemente el paso hacia ${chordIvm6.symbol}.`,
      positive: chordIim7,
      negative: chordVm7ForConverter,
    },
    {
      id: 'ivmaj7-biiimaj7',
      functionTitle: 'Subdominante Mayor → Color Cinematográfico',
      pedagogicalNote: `Convierte el brillo abierto de ${chordIVMaj7.symbol} en la sonoridad épica y profunda de ${chordBIIIMaj7.symbol}.`,
      positive: chordIVMaj7,
      negative: chordBIIIMaj7,
    },
    {
      id: 'vim7-im7',
      functionTitle: 'Relativo menor → Tónica menor',
      pedagogicalNote: `Reflejar ${chordVim7.symbol} nos lleva directamente a la versión menor de nuestra propia tonalidad (${chordIm7.symbol}).`,
      positive: chordVim7,
      negative: chordIm7,
    },
    {
      id: 'imaj7-bvimaj7',
      functionTitle: 'Tónica Mayor → Reflejo bVImaj7',
      pedagogicalNote: `Cambia la estabilidad clásica de ${chordIMaj7.symbol} por el reposo dramático de ${chordBVIMaj7.symbol}, muy usado en finales de jazz y cine.`,
      positive: chordIMaj7,
      negative: chordBVIMaj7,
    },
  ];

  // 3 Complete-Song / Progression Examples (Original, Híbrida, 100% Negativa)
  const songExamples: SongMirrorExample[] = [
    {
      id: 'cadencia-estandar',
      title: '1. Cadencia Estándar (ii-7 → V7 → Imaj7)',
      shortTitle: 'Cadencia ii-7 → V7 → Imaj7',
      subtitle:
        'La columna vertebral del jazz y el pop comparada en versión original, mezcla híbrida y espejo completo.',
      defaultBpm: 80,
      pedagogicalTip: `En la mezcla híbrida mantienes ${chordIim7.symbol} y el hogar ${chordIMaj7.symbol}, espejando únicamente ${chordV7.symbol} hacia ${chordIvm6.symbol} (= ${chordIIHalfDim.symbol}). En 100% negativa incluso la tónica se refleja hacia ${chordBVIMaj7.symbol}.`,
      versions: {
        original: {
          mode: 'original',
          label: 'Original (Positiva)',
          shortLabel: 'Original',
          romanFormula: 'ii-7 → V7 → Imaj7',
          explanation: `Gravedad tradicional ascendente: ${chordIim7.symbol} prepara el impulso del dominante ${chordV7.symbol}, cuya sensible ${noteB.displayName} sube hacia ${chordIMaj7.symbol}.`,
          chords: [chordIim7, chordV7, chordIMaj7],
          isMirroredStep: [false, false, false],
        },
        hybrid: {
          mode: 'hybrid',
          label: 'Mezcla Híbrida (Jacob Collier)',
          shortLabel: 'Mezcla Híbrida',
          romanFormula: 'ii-7 → ivm6 → Imaj7',
          explanation: `Re-armonización parcial ideal para canciones reales: conservas ${chordIim7.symbol} y el reposo en ${chordIMaj7.symbol}, pero sustituyes solo ${chordV7.symbol} por su reflejo ${chordIvm6.symbol} para cerrar con calidez plagal.`,
          chords: [chordIim7, chordIvm6, chordIMaj7],
          isMirroredStep: [false, true, false],
        },
        negative: {
          mode: 'negative',
          label: '100% Negativa (Espejo Total)',
          shortLabel: '100% Negativa',
          romanFormula: 'vm7 → ivm6 → bVImaj7',
          explanation: `Los tres acordes cruzan el espejo matemático completo: ii-7 → ${chordVm7.symbol}, V7 → ${chordIvm6.symbol} e Imaj7 → ${chordBVIMaj7.symbol}. Produce un cierre de banda sonora completamente invertido.`,
          chords: [
            { ...chordVm7, roleLabel: `Reflejo exacto de ${chordIim7.symbol}` },
            chordIvm6,
            chordBVIMaj7,
          ],
          isMirroredStep: [true, true, true],
        },
      },
    },
    {
      id: 'rueda-pop',
      title: '2. Rueda Pop / Canción Completa (Imaj7 → vi-7 → IVmaj7 → V7)',
      shortTitle: 'Rueda Pop (I – vi – IV – V)',
      subtitle:
        'Cómo re-armonizar una vuelta completa de canción sin perder la melodía ni el centro tonal.',
      defaultBpm: 88,
      pedagogicalTip: `Reflejar solo la segunda mitad (${chordIVMaj7.symbol} → ${chordV7.symbol} convertido en ${chordBIIIMaj7.symbol} → ${chordIvm6.symbol}) es uno de los recursos favoritos del neo-soul, R&B moderno y Jacob Collier para sorprender al oyente antes de volver al coro.`,
      versions: {
        original: {
          mode: 'original',
          label: 'Original (Positiva)',
          shortLabel: 'Original',
          romanFormula: 'Imaj7 → vi-7 → IVmaj7 → V7',
          explanation: `La rueda clásica más reconocible de la música popular: apertura luminosa (${chordIMaj7.symbol} → ${chordVim7.symbol}) y empuje diatónico hacia el dominante (${chordIVMaj7.symbol} → ${chordV7.symbol}).`,
          chords: [chordIMaj7, chordVim7, chordIVMaj7, chordV7],
          isMirroredStep: [false, false, false, false],
        },
        hybrid: {
          mode: 'hybrid',
          label: 'Mezcla Híbrida (Segunda Mitad Espejada)',
          shortLabel: 'Mezcla Híbrida',
          romanFormula: 'Imaj7 → vi-7 → bIIImaj7 → ivm6',
          explanation: `Los compases 1 y 2 permanecen intactos (${chordIMaj7.symbol} → ${chordVim7.symbol}) para fijar la tonalidad, mientras la segunda mitad cruza el espejo (${chordBIIIMaj7.symbol} → ${chordIvm6.symbol}) creando un giro emotivo irresistible.`,
          chords: [chordIMaj7, chordVim7, chordBIIIMaj7, chordIvm6],
          isMirroredStep: [false, false, true, true],
        },
        negative: {
          mode: 'negative',
          label: '100% Negativa (Espejo Total)',
          shortLabel: '100% Negativa',
          romanFormula: 'bVImaj7 → im7 → bIIImaj7 → ivm6',
          explanation: `Los 4 compases pasan por el espejo (${chordBVIMaj7.symbol} → ${chordIm7.symbol} → ${chordBIIIMaj7.symbol} → ${chordIvm6.symbol}), convirtiendo una progresión pop alegre en un paisaje nocturno, denso y cinematográfico.`,
          chords: [chordBVIMaj7, chordIm7, chordBIIIMaj7, chordIvm6],
          isMirroredStep: [true, true, true, true],
        },
      },
    },
    {
      id: 'cadena-dominantes',
      title: '3. Cadena de Dominantes (VI7 → II7 → V7 → Imaj7)',
      shortTitle: 'Cadena de Dominantes (VI7 – II7 – V7 – I)',
      subtitle:
        'El ciclo descendente de quintas dominantes transformado en una cascada ascendente de acordes plagales menores.',
      defaultBpm: 92,
      pedagogicalTip: `Observa las fundamentales: en la original caen por quintas (${chordVI7.symbol} → ${chordII7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}); al pasar por el espejo suben exactamente por quintas (${chordBiiim6.symbol} → ${chordBviim6.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}).`,
      versions: {
        original: {
          mode: 'original',
          label: 'Original (Positiva)',
          shortLabel: 'Original',
          romanFormula: 'VI7 → II7 → V7 → Imaj7',
          explanation: `Cadena clásica de dominantes secundarios: cada acorde contiene un tritono que empuja en caída de quintas hasta resolver con brillo en ${chordIMaj7.symbol}.`,
          chords: [chordVI7, chordII7, chordV7, chordIMaj7],
          isMirroredStep: [false, false, false, false],
        },
        hybrid: {
          mode: 'hybrid',
          label: 'Mezcla Híbrida (Final Espejado)',
          shortLabel: 'Mezcla Híbrida',
          romanFormula: 'VI7 → II7 → ivm6 → Imaj7',
          explanation: `Arranca con la tensión extrovertida de ${chordVI7.symbol} y ${chordII7.symbol}, pero en el compás 3 gira inesperadamente hacia el dominante negativo ${chordIvm6.symbol} para aterrizar con terciopelo en ${chordIMaj7.symbol}.`,
          chords: [chordVI7, chordII7, chordIvm6, chordIMaj7],
          isMirroredStep: [false, false, true, false],
        },
        negative: {
          mode: 'negative',
          label: '100% Negativa (Cadena Plagal Menor)',
          shortLabel: '100% Negativa',
          romanFormula: 'biiim6 → bviim6 → ivm6 → Imaj7',
          explanation: `Cada dominante de la cadena se refleja en su acorde menor con sexta (${chordBiiim6.symbol} → ${chordBviim6.symbol} → ${chordIvm6.symbol}): en lugar de la gravedad dominante que cae por quintas, la cadena asciende por quintas en resolución plagal menor hasta aterrizar suavemente en la tónica ${chordIMaj7.symbol}.`,
          chords: [chordBiiim6, chordBviim6, chordIvm6, chordIMaj7],
          isMirroredStep: [true, true, true, false],
        },
      },
    },
  ];

  // Reto 1 Pool: Identify Original (dominant gravity) vs. Negative Harmony (minor plagal mirror)
  const reto1Pool: Reto1PolarityItem[] = [
    {
      id: 'r1-v7-i',
      polarity: 'original',
      title: 'Cadencia Dominante Directa (Original)',
      romanFormula: 'V7 → Imaj7',
      symbolFormula: `${chordV7.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordV7, chordIMaj7],
      highlightPairIds: ['1-5', '7-b6', '2-4'],
      revealExplanation: `Escuchaste el enlace original ${chordV7.symbol} → ${chordIMaj7.symbol}: la sensible ${noteB.displayName} empuja hacia arriba por semitono hacia la tónica ${noteC.displayName} con claridad brillante y directa.`,
      contrastTip: `Su reflejo negativo habría sido ${chordIvm6.symbol} → ${chordIMaj7.symbol}, con la nota ${noteAb.displayName} cayendo suavemente hacia ${noteG.displayName}.`,
    },
    {
      id: 'r1-ivm6-i',
      polarity: 'negative',
      title: 'Cadencia Plagal Menor Espejo (Armonía Negativa)',
      romanFormula: 'ivm6 → Imaj7',
      symbolFormula: `${chordIvm6.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordIvm6, chordIMaj7],
      highlightPairIds: ['1-5', '7-b6', '2-4'],
      revealExplanation: `Escuchaste el reflejo negativo ${chordIvm6.symbol} (= ${chordIIHalfDim.symbol}) → ${chordIMaj7.symbol}: en lugar de la sensible ascendente, la nota espejo ${noteAb.displayName} (b6) cae medio tono hacia la quinta ${noteG.displayName}.`,
      contrastTip: `La versión original habría sido ${chordV7.symbol} → ${chordIMaj7.symbol}, con la tensión clásica y luminosa del dominante.`,
    },
    {
      id: 'r1-iivi-orig',
      polarity: 'original',
      title: 'Cadencia ii-7 → V7 → Imaj7 (Original)',
      romanFormula: 'ii-7 → V7 → Imaj7',
      symbolFormula: `${chordIim7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordIim7, chordV7, chordIMaj7],
      highlightPairIds: ['2-4', '7-b6', '6-b7'],
      revealExplanation: `Escuchaste la cadencia positiva completa ${chordIim7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}. Percibe cómo el dominante ${chordV7.symbol} empuja con brillo hacia arriba antes de resolver en ${chordIMaj7.symbol}.`,
      contrastTip: `En armonía negativa, los mismos grados reflejados suenan como ${chordVm7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}, mucho más cálidos y oscuros.`,
    },
    {
      id: 'r1-iivi-neg',
      polarity: 'negative',
      title: 'Cadencia Espejo vm7 → ivm6 → Imaj7 (Armonía Negativa)',
      romanFormula: 'vm7 → ivm6 → Imaj7',
      symbolFormula: `${chordVm7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordVm7, chordIvm6, chordIMaj7],
      highlightPairIds: ['2-4', '7-b6', '6-b7'],
      revealExplanation: `Escuchaste la cadencia negativa ${chordVm7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}: tanto el subdominante (ii-7 ↔ vm7) como el dominante (V7 ↔ ivm6) pasaron por el espejo alrededor de ${axisLower.displayName} | ${axisUpper.displayName}.`,
      contrastTip: `La versión positiva original (${chordIim7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}) carece del color menor plagal y de las notas reflejadas ${noteAb.displayName} y ${rootb7}.`,
    },
    {
      id: 'r1-iv-v-i-orig',
      polarity: 'original',
      title: 'Enlace Subdominante-Dominante IVmaj7 → V7 → Imaj7 (Original)',
      romanFormula: 'IVmaj7 → V7 → Imaj7',
      symbolFormula: `${chordIVMaj7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordIVMaj7, chordV7, chordIMaj7],
      highlightPairIds: ['3-b3', '7-b6', '1-5'],
      revealExplanation: `Escuchaste la resolución diatónica clásica ${chordIVMaj7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}, totalmente luminosa y dentro del campo armónico mayor sin préstamos del espejo.`,
      contrastTip: `Al espejar este enlace aparece la sonoridad cinematográfica ${chordBIIIMaj7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}.`,
    },
    {
      id: 'r1-biii-ivm6-i-neg',
      polarity: 'negative',
      title: 'Enlace Cinematográfico bIIImaj7 → ivm6 → Imaj7 (Armonía Negativa)',
      romanFormula: 'bIIImaj7 → ivm6 → Imaj7',
      symbolFormula: `${chordBIIIMaj7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}`,
      chords: [chordBIIIMaj7, chordIvm6, chordIMaj7],
      highlightPairIds: ['3-b3', '7-b6', '1-5'],
      revealExplanation: `Escuchaste el reflejo negativo de IVmaj7 → V7 resolviendo a tónica: ${chordBIIIMaj7.symbol} → ${chordIvm6.symbol} → ${chordIMaj7.symbol}. El color b3 (${axisLower.displayName}) y b6 (${noteAb.displayName}) delatan la gravedad invertida.`,
      contrastTip: `En la versión positiva (${chordIVMaj7.symbol} → ${chordV7.symbol} → ${chordIMaj7.symbol}) el movimiento es completamente diatónico y ascendente.`,
    },
  ];

  // Reto 2 Pool: 4-bar phrases in Original, Híbrida, or 100% Negativa
  const popExample = songExamples[1];
  const chainExample = songExamples[2];

  // Also include a 4-bar expanded standard cadence (Imaj7 -> ii-7 -> V7 -> Imaj7) so Reto 2 has 9 rich 4-bar items
  const std4Original = [chordIMaj7, chordIim7, chordV7, chordIMaj7];
  const std4Hybrid = [chordIMaj7, chordIim7, chordIvm6, chordIMaj7];
  const std4Negative = [
    chordBVIMaj7,
    { ...chordVm7, roleLabel: `Reflejo exacto de ${chordIim7.symbol}` },
    chordIvm6,
    chordBVIMaj7,
  ];

  const reto2Pool: Reto2PhraseItem[] = [
    // Rueda Pop (3 variants)
    {
      id: 'r2-pop-original',
      exampleId: 'rueda-pop',
      exampleTitle: 'Rueda Pop (I – vi – IV – V)',
      answerMode: 'original',
      romanFormula: popExample.versions.original.romanFormula,
      symbolFormula: popExample.versions.original.chords.map((c) => c.symbol).join(' → '),
      chords: popExample.versions.original.chords,
      originalReferenceChords: popExample.versions.original.chords,
      isMirroredStep: [false, false, false, false],
      revealExplanation: `Los 4 compases suenan 100% diatónicos en ${root.spanish} Mayor (${popExample.versions.original.chords.map((c) => c.symbol).join(' → ')}), terminando con el dominante brillante ${chordV7.symbol}.`,
      contrastTip: 'Si fuera híbrida habrías oído el giro oscuro en los compases 3 y 4; si fuera 100% negativa, desde el primer compás habría entrado bVImaj7.',
    },
    {
      id: 'r2-pop-hybrid',
      exampleId: 'rueda-pop',
      exampleTitle: 'Rueda Pop (I – vi – IV – V)',
      answerMode: 'hybrid',
      romanFormula: popExample.versions.hybrid.romanFormula,
      symbolFormula: popExample.versions.hybrid.chords.map((c) => c.symbol).join(' → '),
      chords: popExample.versions.hybrid.chords,
      originalReferenceChords: popExample.versions.original.chords,
      isMirroredStep: [false, false, true, true],
      revealExplanation: `Es una Mezcla Híbrida: arranca luminosa y reconocible (${chordIMaj7.symbol} → ${chordVim7.symbol}), pero en el compás 3 gira hacia el espejo (${chordBIIIMaj7.symbol} → ${chordIvm6.symbol}).`,
      contrastTip: 'Ese contraste entre una primera mitad diatónica y una segunda mitad cálida/oscura es la firma exacta de la re-armonización híbrida.',
    },
    {
      id: 'r2-pop-negative',
      exampleId: 'rueda-pop',
      exampleTitle: 'Rueda Pop (I – vi – IV – V)',
      answerMode: 'negative',
      romanFormula: popExample.versions.negative.romanFormula,
      symbolFormula: popExample.versions.negative.chords.map((c) => c.symbol).join(' → '),
      chords: popExample.versions.negative.chords,
      originalReferenceChords: popExample.versions.original.chords,
      isMirroredStep: [true, true, true, true],
      revealExplanation: `Los 4 compases cruzaron el espejo completo (${chordBVIMaj7.symbol} → ${chordIm7.symbol} → ${chordBIIIMaj7.symbol} → ${chordIvm6.symbol}). Desde el primer acorde se percibe el color reflejado bVImaj7 y la tónica menor im7.`,
      contrastTip: 'A diferencia de la híbrida, aquí ni siquiera los compases 1 y 2 se quedan en la tonalidad mayor original.',
    },
    // Cadencia Estándar en 4 compases (3 variants)
    {
      id: 'r2-cad-original',
      exampleId: 'cadencia-estandar',
      exampleTitle: 'Frase Cadencial (I – ii – V – I)',
      answerMode: 'original',
      romanFormula: 'Imaj7 → ii-7 → V7 → Imaj7',
      symbolFormula: std4Original.map((c) => c.symbol).join(' → '),
      chords: std4Original,
      originalReferenceChords: std4Original,
      isMirroredStep: [false, false, false, false],
      revealExplanation: `Frase completamente original en ${root.spanish} Mayor: ${std4Original.map((c) => c.symbol).join(' → ')}. El compás 3 usa el dominante tradicional ${chordV7.symbol} con resolución ascendente.`,
      contrastTip: 'Sin ningún acorde reflejado, toda la progresión mantiene gravedad positiva clásica.',
    },
    {
      id: 'r2-cad-hybrid',
      exampleId: 'cadencia-estandar',
      exampleTitle: 'Frase Cadencial (I – ii – V – I)',
      answerMode: 'hybrid',
      romanFormula: 'Imaj7 → ii-7 → ivm6 → Imaj7',
      symbolFormula: std4Hybrid.map((c) => c.symbol).join(' → '),
      chords: std4Hybrid,
      originalReferenceChords: std4Original,
      isMirroredStep: [false, false, true, false],
      revealExplanation: `Mezcla Híbrida clásica: mantiene ${chordIMaj7.symbol} y ${chordIim7.symbol} en armonía positiva, refleja solo el dominante del compás 3 (${chordIvm6.symbol}) y regresa suavemente a ${chordIMaj7.symbol}.`,
      contrastTip: 'Escucha cómo los compases 1, 2 y 4 son diatónicos y únicamente el compás 3 introduce el color cálido plagal menor.',
    },
    {
      id: 'r2-cad-negative',
      exampleId: 'cadencia-estandar',
      exampleTitle: 'Frase Cadencial (I – ii – V – I)',
      answerMode: 'negative',
      romanFormula: 'bVImaj7 → vm7 → ivm6 → bVImaj7',
      symbolFormula: std4Negative.map((c) => c.symbol).join(' → '),
      chords: std4Negative,
      originalReferenceChords: std4Original,
      isMirroredStep: [true, true, true, true],
      revealExplanation: `100% Negativa: todos los acordes fueron reflejados (${std4Negative.map((c) => c.symbol).join(' → ')}), transformando incluso el inicio y el reposo final en ${chordBVIMaj7.symbol}.`,
      contrastTip: 'No aparece ningún acorde diatónico mayor del lado positivo; toda la frase vive dentro del universo espejo.',
    },
    // Cadena de Dominantes (3 variants)
    {
      id: 'r2-chain-original',
      exampleId: 'cadena-dominantes',
      exampleTitle: 'Cadena de Dominantes (VI7 – II7 – V7 – I)',
      answerMode: 'original',
      romanFormula: chainExample.versions.original.romanFormula,
      symbolFormula: chainExample.versions.original.chords.map((c) => c.symbol).join(' → '),
      chords: chainExample.versions.original.chords,
      originalReferenceChords: chainExample.versions.original.chords,
      isMirroredStep: [false, false, false, false],
      revealExplanation: `Escuchaste la cadena original de tres dominantes consecutivos (${chordVI7.symbol} → ${chordII7.symbol} → ${chordV7.symbol}) cayendo por quintas hacia ${chordIMaj7.symbol}.`,
      contrastTip: 'Los tres primeros compases tienen el brillo tenso e inconfundible de acordes dominantes con 7ª menor.',
    },
    {
      id: 'r2-chain-hybrid',
      exampleId: 'cadena-dominantes',
      exampleTitle: 'Cadena de Dominantes (VI7 – II7 – V7 – I)',
      answerMode: 'hybrid',
      romanFormula: chainExample.versions.hybrid.romanFormula,
      symbolFormula: chainExample.versions.hybrid.chords.map((c) => c.symbol).join(' → '),
      chords: chainExample.versions.hybrid.chords,
      originalReferenceChords: chainExample.versions.original.chords,
      isMirroredStep: [false, false, true, false],
      revealExplanation: `Mezcla Híbrida: los dos primeros compases conservan el empuje dominante (${chordVI7.symbol} → ${chordII7.symbol}), pero en el compás 3 el V7 se transforma en el espejo plagal ${chordIvm6.symbol} antes de aterrizar en ${chordIMaj7.symbol}.`,
      contrastTip: 'Si fuera 100% negativa, desde el compás 1 habrías oído acordes menores con sexta (m6) en lugar de dominantes.',
    },
    {
      id: 'r2-chain-negative',
      exampleId: 'cadena-dominantes',
      exampleTitle: 'Cadena de Dominantes (VI7 – II7 – V7 – I)',
      answerMode: 'negative',
      romanFormula: chainExample.versions.negative.romanFormula,
      symbolFormula: chainExample.versions.negative.chords.map((c) => c.symbol).join(' → '),
      chords: chainExample.versions.negative.chords,
      originalReferenceChords: chainExample.versions.original.chords,
      isMirroredStep: [true, true, true, false],
      revealExplanation: `Cadena 100% Negativa: los tres dominantes se reflejaron en una cascada de acordes plagales menores (${chordBiiim6.symbol} → ${chordBviim6.symbol} → ${chordIvm6.symbol}) subiendo por quintas hasta resolver en ${chordIMaj7.symbol}.`,
      contrastTip: 'El color oscuro m6 está presente desde el primer compás, sustituyendo por completo el timbre de acordes dominantes.',
    },
  ];

  // Legacy progressions kept intact for backward compatibility
  const progressions: ComparisonProgression[] = [
    {
      id: 'ii-v-i',
      title: 'Cadencia ii – V – I',
      subtitle: 'La cadencia más importante del jazz y el pop, comparada frente a su reflejo negativo.',
      positiveRomanLabel: 'ii-7 – V7 – Imaj7',
      negativeRomanLabel: 'vm7 – ivm6 – Imaj7',
      defaultBpm: 82,
      positiveChords: [chordIim7, chordV7, chordIMaj7],
      negativeChords: [
        { ...chordVm7, roman: 'vm7', roleLabel: 'Reflejo de ii-7' },
        chordIvm6,
        chordIMaj7,
      ],
    },
    {
      id: 'pop-jazz',
      title: 'Círculo Pop / Jazz (I – vi – ii – V – I)',
      subtitle: 'Un giro clásico conocido por todos transformado en un viaje cálido y cinematográfico.',
      positiveRomanLabel: 'Imaj7 – vi-7 – ii-7 – V7 – Imaj7',
      negativeRomanLabel: 'Imaj7 – im7 – vm7 – ivm6 – Imaj7',
      defaultBpm: 86,
      positiveChords: [chordIMaj7, chordVim7, chordIim7, chordV7, chordIMaj7],
      negativeChords: [
        chordIMaj7,
        chordIm7,
        { ...chordVm7, roman: 'vm7', roleLabel: 'Reflejo de ii-7' },
        chordIvm6,
        chordIMaj7,
      ],
    },
  ];

  return {
    root,
    fifthNote,
    tonicNote,
    axisUpper,
    axisLower,
    axisDescription: `En ${root.spanish} Mayor (${root.label}), la distancia entre la tónica ${tonicNote.displayName} (${tonicNote.spanishName}) y su quinta justa ${fifthNote.displayName} (${fifthNote.spanishName}) es de 7 semitonos. Su punto medio exacto cae a 3.5 semitonos de ambas: justo entre ${axisLower.displayName} (${axisLower.spanishName}) y ${axisUpper.displayName} (${axisUpper.spanishName}).`,
    tonicMajorSymbol: root.label,
    dominantSymbol: chordV7.symbol,
    ivm6Symbol: chordIvm6.symbol,
    iiHalfDimSymbol: chordIIHalfDim.symbol,
    mirrorPairs,
    axisDistancePairs,
    conversions,
    gravityComparison,
    songExamples,
    reto1Pool,
    reto2Pool,
    progressions,
  };
}
