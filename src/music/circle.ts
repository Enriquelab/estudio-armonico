import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  midiToToneName,
  VoicedNote,
} from './theory';
import { computeScale, SCALES } from './scales';

export interface CirclePosition {
  index: number; // 0..11 clockwise starting at C (12 o'clock)
  majorLabel: string; // e.g., 'C', 'B / Cb', 'F# / Gb'
  majorRootSymbol: string; // Primary practical cipher e.g., 'C', 'B', 'F#', 'Db'
  majorSpanish: string;
  majorPitchClass: number;
  majorBaseLetter: BaseLetter;
  majorIsAccidental: boolean;
  preferFlats: boolean;

  minorLabel: string; // e.g., 'Am', 'G#m / Abm'
  minorRootSymbol: string; // e.g., 'A', 'G#', 'Eb'
  minorSpanish: string;
  minorPitchClass: number;
  minorBaseLetter: BaseLetter;
  minorIsAccidental: boolean;

  accidentalShort: string; // e.g., '0', '1♯', '2♯', '3♭'
  accidentalFull: string; // e.g., 'Sin alteraciones', '3♯: F#, C#, G#'
  accidentalNotes: string[];
}

export const CIRCLE_POSITIONS: CirclePosition[] = [
  {
    index: 0,
    majorLabel: 'C',
    majorRootSymbol: 'C',
    majorSpanish: 'Do Mayor',
    majorPitchClass: 0,
    majorBaseLetter: 'C',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'Am',
    minorRootSymbol: 'A',
    minorSpanish: 'La Menor',
    minorPitchClass: 9,
    minorBaseLetter: 'A',
    minorIsAccidental: false,
    accidentalShort: '0',
    accidentalFull: '0 alteraciones (todas naturales)',
    accidentalNotes: [],
  },
  {
    index: 1,
    majorLabel: 'G',
    majorRootSymbol: 'G',
    majorSpanish: 'Sol Mayor',
    majorPitchClass: 7,
    majorBaseLetter: 'G',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'Em',
    minorRootSymbol: 'E',
    minorSpanish: 'Mi Menor',
    minorPitchClass: 4,
    minorBaseLetter: 'E',
    minorIsAccidental: false,
    accidentalShort: '1♯',
    accidentalFull: '1♯: F#',
    accidentalNotes: ['F#'],
  },
  {
    index: 2,
    majorLabel: 'D',
    majorRootSymbol: 'D',
    majorSpanish: 'Re Mayor',
    majorPitchClass: 2,
    majorBaseLetter: 'D',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'Bm',
    minorRootSymbol: 'B',
    minorSpanish: 'Si Menor',
    minorPitchClass: 11,
    minorBaseLetter: 'B',
    minorIsAccidental: false,
    accidentalShort: '2♯',
    accidentalFull: '2♯: F#, C#',
    accidentalNotes: ['F#', 'C#'],
  },
  {
    index: 3,
    majorLabel: 'A',
    majorRootSymbol: 'A',
    majorSpanish: 'La Mayor',
    majorPitchClass: 9,
    majorBaseLetter: 'A',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'F#m',
    minorRootSymbol: 'F#',
    minorSpanish: 'Fa# Menor',
    minorPitchClass: 6,
    minorBaseLetter: 'F',
    minorIsAccidental: true,
    accidentalShort: '3♯',
    accidentalFull: '3♯: F#, C#, G#',
    accidentalNotes: ['F#', 'C#', 'G#'],
  },
  {
    index: 4,
    majorLabel: 'E',
    majorRootSymbol: 'E',
    majorSpanish: 'Mi Mayor',
    majorPitchClass: 4,
    majorBaseLetter: 'E',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'C#m',
    minorRootSymbol: 'C#',
    minorSpanish: 'Do# Menor',
    minorPitchClass: 1,
    minorBaseLetter: 'C',
    minorIsAccidental: true,
    accidentalShort: '4♯',
    accidentalFull: '4♯: F#, C#, G#, D#',
    accidentalNotes: ['F#', 'C#', 'G#', 'D#'],
  },
  {
    index: 5,
    majorLabel: 'B/Cb',
    majorRootSymbol: 'B',
    majorSpanish: 'Si Mayor (Dob)',
    majorPitchClass: 11,
    majorBaseLetter: 'B',
    majorIsAccidental: false,
    preferFlats: false,
    minorLabel: 'G#m/Abm',
    minorRootSymbol: 'G#',
    minorSpanish: 'Sol# Menor (Labm)',
    minorPitchClass: 8,
    minorBaseLetter: 'G',
    minorIsAccidental: true,
    accidentalShort: '5♯/7♭',
    accidentalFull: '5♯: F#, C#, G#, D#, A#',
    accidentalNotes: ['F#', 'C#', 'G#', 'D#', 'A#'],
  },
  {
    index: 6,
    majorLabel: 'F#/Gb',
    majorRootSymbol: 'F#',
    majorSpanish: 'Fa# Mayor (Solb)',
    majorPitchClass: 6,
    majorBaseLetter: 'F',
    majorIsAccidental: true,
    preferFlats: false,
    minorLabel: 'D#m/Ebm',
    minorRootSymbol: 'Eb',
    minorSpanish: 'Re# Menor (Mibm)',
    minorPitchClass: 3,
    minorBaseLetter: 'E',
    minorIsAccidental: true,
    accidentalShort: '6♯/6♭',
    accidentalFull: '6♯: F#, C#, G#, D#, A#, E# (o 6♭)',
    accidentalNotes: ['F#', 'C#', 'G#', 'D#', 'A#', 'E#'],
  },
  {
    index: 7,
    majorLabel: 'Db',
    majorRootSymbol: 'Db',
    majorSpanish: 'Reb Mayor',
    majorPitchClass: 1,
    majorBaseLetter: 'D',
    majorIsAccidental: true,
    preferFlats: true,
    minorLabel: 'Bbm',
    minorRootSymbol: 'Bb',
    minorSpanish: 'Sib Menor',
    minorPitchClass: 10,
    minorBaseLetter: 'B',
    minorIsAccidental: true,
    accidentalShort: '5♭',
    accidentalFull: '5♭: Bb, Eb, Ab, Db, Gb',
    accidentalNotes: ['Bb', 'Eb', 'Ab', 'Db', 'Gb'],
  },
  {
    index: 8,
    majorLabel: 'Ab',
    majorRootSymbol: 'Ab',
    majorSpanish: 'Lab Mayor',
    majorPitchClass: 8,
    majorBaseLetter: 'A',
    majorIsAccidental: true,
    preferFlats: true,
    minorLabel: 'Fm',
    minorRootSymbol: 'F',
    minorSpanish: 'Fa Menor',
    minorPitchClass: 5,
    minorBaseLetter: 'F',
    minorIsAccidental: false,
    accidentalShort: '4♭',
    accidentalFull: '4♭: Bb, Eb, Ab, Db',
    accidentalNotes: ['Bb', 'Eb', 'Ab', 'Db'],
  },
  {
    index: 9,
    majorLabel: 'Eb',
    majorRootSymbol: 'Eb',
    majorSpanish: 'Mib Mayor',
    majorPitchClass: 3,
    majorBaseLetter: 'E',
    majorIsAccidental: true,
    preferFlats: true,
    minorLabel: 'Cm',
    minorRootSymbol: 'C',
    minorSpanish: 'Do Menor',
    minorPitchClass: 0,
    minorBaseLetter: 'C',
    minorIsAccidental: false,
    accidentalShort: '3♭',
    accidentalFull: '3♭: Bb, Eb, Ab',
    accidentalNotes: ['Bb', 'Eb', 'Ab'],
  },
  {
    index: 10,
    majorLabel: 'Bb',
    majorRootSymbol: 'Bb',
    majorSpanish: 'Sib Mayor',
    majorPitchClass: 10,
    majorBaseLetter: 'B',
    majorIsAccidental: true,
    preferFlats: true,
    minorLabel: 'Gm',
    minorRootSymbol: 'G',
    minorSpanish: 'Sol Menor',
    minorPitchClass: 7,
    minorBaseLetter: 'G',
    minorIsAccidental: false,
    accidentalShort: '2♭',
    accidentalFull: '2♭: Bb, Eb',
    accidentalNotes: ['Bb', 'Eb'],
  },
  {
    index: 11,
    majorLabel: 'F',
    majorRootSymbol: 'F',
    majorSpanish: 'Fa Mayor',
    majorPitchClass: 5,
    majorBaseLetter: 'F',
    majorIsAccidental: false,
    preferFlats: true,
    minorLabel: 'Dm',
    minorRootSymbol: 'D',
    minorSpanish: 'Re Menor',
    minorPitchClass: 2,
    minorBaseLetter: 'D',
    minorIsAccidental: false,
    accidentalShort: '1♭',
    accidentalFull: '1♭: Bb',
    accidentalNotes: ['Bb'],
  },
];

export type CircleQuality = 'mayor' | 'menor';
export type CadenceComplexity = 'triadas' | 'septimas';

export interface CircleChordItem {
  id: string;
  circleIndex: number;
  ring: 'major' | 'minor';
  roman: string;
  symbol: string;
  roleSpanish: string;
  formula: string;
  notes: VoicedNote[];
}

function fitToPiano(notes: VoicedNote[]): VoicedNote[] {
  let shift = 0;
  let maxMidi = Math.max(...notes.map((n) => n.midi));
  let minMidi = Math.min(...notes.map((n) => n.midi));
  while (maxMidi > KEYBOARD_END_MIDI && minMidi - 12 >= KEYBOARD_START_MIDI) {
    shift -= 12;
    maxMidi -= 12;
    minMidi -= 12;
  }
  if (shift === 0) return notes;
  return notes.map((n) => {
    const midi = n.midi + shift;
    return {
      ...n,
      midi,
      octave: Math.floor(midi / 12) - 1,
      toneName: midiToToneName(midi),
    };
  });
}

function buildChordNotes(
  pitchClass: number,
  rootSymbol: string,
  intervals: number[],
  degrees: string[],
  preferFlats: boolean
): VoicedNote[] {
  const baseMidi = KEYBOARD_START_MIDI + pitchClass;
  const raw = intervals.map((semi, i) =>
    buildVoicedNote(baseMidi + semi, degrees[i], preferFlats, i === 0 ? rootSymbol : undefined)
  );
  return fitToPiano(raw);
}

export function getDiatonicFamily(
  centerIndex: number,
  quality: CircleQuality,
  complexity: CadenceComplexity
): {
  neighborIndices: number[];
  chords: CircleChordItem[];
  cadence: CircleChordItem[];
  cadenceLabel: string;
} {
  const prevIdx = (centerIndex + 11) % 12;
  const nextIdx = (centerIndex + 1) % 12;

  const posPrev = CIRCLE_POSITIONS[prevIdx];
  const posCenter = CIRCLE_POSITIONS[centerIndex];
  const posNext = CIRCLE_POSITIONS[nextIdx];

  const isSeventh = complexity === 'septimas';

  const makeMajorChord = (
    pos: CirclePosition,
    roman: string,
    roleSpanish: string,
    isDominant: boolean
  ): CircleChordItem => {
    const intervals = isSeventh
      ? isDominant
        ? [0, 4, 7, 10]
        : [0, 4, 7, 11]
      : [0, 4, 7];
    const degrees = isSeventh
      ? isDominant
        ? ['1', '3', '5', 'b7']
        : ['1', '3', '5', '7']
      : ['1', '3', '5'];
    const suffix = isSeventh ? (isDominant ? '7' : 'Maj7') : '';
    return {
      id: `${roman}-${pos.index}-maj`,
      circleIndex: pos.index,
      ring: 'major',
      roman,
      symbol: `${pos.majorRootSymbol}${suffix}`,
      roleSpanish,
      formula: degrees.join(' - '),
      notes: buildChordNotes(
        pos.majorPitchClass,
        pos.majorRootSymbol,
        intervals,
        degrees,
        pos.preferFlats
      ),
    };
  };

  const makeMinorChord = (
    pos: CirclePosition,
    roman: string,
    roleSpanish: string
  ): CircleChordItem => {
    const intervals = isSeventh ? [0, 3, 7, 10] : [0, 3, 7];
    const degrees = isSeventh ? ['1', 'b3', '5', 'b7'] : ['1', 'b3', '5'];
    const suffix = isSeventh ? 'm7' : 'm';
    return {
      id: `${roman}-${pos.index}-min`,
      circleIndex: pos.index,
      ring: 'minor',
      roman,
      symbol: `${pos.minorRootSymbol}${suffix}`,
      roleSpanish,
      formula: degrees.join(' - '),
      notes: buildChordNotes(
        pos.minorPitchClass,
        pos.minorRootSymbol,
        intervals,
        degrees,
        pos.preferFlats
      ),
    };
  };

  const makeDom7ForV = (pos: CirclePosition, useMinorRoot: boolean): CircleChordItem => {
    const pc = useMinorRoot ? pos.minorPitchClass : pos.majorPitchClass;
    const rootSym = useMinorRoot ? pos.minorRootSymbol : pos.majorRootSymbol;
    const intervals = [0, 4, 7, 10];
    const degrees = ['1', '3', '5', 'b7'];
    return {
      id: `V7-${pos.index}`,
      circleIndex: pos.index,
      ring: useMinorRoot ? 'minor' : 'major',
      roman: 'V7',
      symbol: `${rootSym}7`,
      roleSpanish: 'Dominante con 7ª (tensión)',
      formula: '1 - 3 - 5 - b7',
      notes: buildChordNotes(pc, rootSym, intervals, degrees, pos.preferFlats),
    };
  };

  if (quality === 'mayor') {
    const chordI = makeMajorChord(posCenter, 'I', 'Tónica (reposo)', false);
    const chordii = makeMinorChord(posPrev, 'ii', 'Subdominante menor');
    const chordiii = makeMinorChord(posNext, 'iii', 'Tónica relativa');
    const chordIV = makeMajorChord(posPrev, 'IV', 'Subdominante', false);
    const chordV = makeMajorChord(posNext, 'V', 'Dominante', true);
    const chordvi = makeMinorChord(posCenter, 'vi', 'Relativo menor');
    const cadenceV7 = makeDom7ForV(posNext, false);

    return {
      neighborIndices: [prevIdx, centerIndex, nextIdx],
      chords: [chordI, chordii, chordiii, chordIV, chordV, chordvi],
      cadence: [chordI, chordIV, cadenceV7, chordI],
      cadenceLabel: 'I – IV – V7 – I',
    };
  }

  // Modo menor (centrado en el anillo relativo menor de posCenter)
  const chordi = makeMinorChord(posCenter, 'i', 'Tónica menor (reposo)');
  const chordIII = makeMajorChord(posCenter, 'III', 'Relativo mayor', false);
  const chordiv = makeMinorChord(posPrev, 'iv', 'Subdominante menor');
  const chordv = makeMinorChord(posNext, 'v', 'Dominante menor natural');
  const chordVI = makeMajorChord(posPrev, 'VI', 'Sexto grado cálido', false);
  const chordVII = makeMajorChord(posNext, 'VII', 'Séptimo grado', true);
  // Cadencia menor clásica con dominante V7 (armónica)
  const cadenceMinorV7 = makeDom7ForV(posNext, true);

  return {
    neighborIndices: [prevIdx, centerIndex, nextIdx],
    chords: [chordi, chordIII, chordiv, chordv, chordVI, chordVII],
    cadence: [chordi, chordiv, cadenceMinorV7, chordi],
    cadenceLabel: 'i – iv – V7 – i',
  };
}

export type HarmonicFieldScaleType = 'mayor' | 'menor_natural' | 'menor_armonica';

export interface FullHarmonicDegreeChord {
  id: string;
  degreeIndex: number; // 0..6
  roman: string;
  symbol: string;
  rootSymbol: string;
  rootBaseLetter: BaseLetter;
  rootIsAccidental: boolean;
  qualityLabel: string;
  isUnstableOutsideCircle: boolean;
  formula: string;
  notes: VoicedNote[];
}

export interface CompleteHarmonicFieldResult {
  tonicSymbol: string;
  tonicSpanish: string;
  scaleType: HarmonicFieldScaleType;
  scaleLabel: string;
  complexity: CadenceComplexity;
  chords: FullHarmonicDegreeChord[];
}

const LETTERS_CYCLE: BaseLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC_BY_LETTER: Record<BaseLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const SHARP_NAMES_LOCAL = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES_LOCAL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

function spellDiatonicRoot(
  targetPc: number,
  expectedLetter: BaseLetter,
  preferFlats: boolean
): { rootSymbol: string; baseLetter: BaseLetter; isAccidental: boolean } {
  const natPc = NATURAL_PC_BY_LETTER[expectedLetter];
  const diff = (targetPc - natPc + 12) % 12;

  if (diff === 0) {
    return { rootSymbol: expectedLetter, baseLetter: expectedLetter, isAccidental: false };
  }
  if (diff === 1) {
    // Avoid awkward E# / B# when natural F / C is clearer for students unless strictly needed
    if (expectedLetter === 'E' || expectedLetter === 'B') {
      const naturalFallback = SHARP_NAMES_LOCAL[targetPc];
      return {
        rootSymbol: naturalFallback,
        baseLetter: naturalFallback[0] as BaseLetter,
        isAccidental: false,
      };
    }
    return { rootSymbol: `${expectedLetter}#`, baseLetter: expectedLetter, isAccidental: true };
  }
  if (diff === 11) {
    if (expectedLetter === 'F' || expectedLetter === 'C') {
      const naturalFallback = FLAT_NAMES_LOCAL[targetPc];
      return {
        rootSymbol: naturalFallback,
        baseLetter: naturalFallback[0] as BaseLetter,
        isAccidental: false,
      };
    }
    return { rootSymbol: `${expectedLetter}b`, baseLetter: expectedLetter, isAccidental: true };
  }

  // Fallback for rare double-accidental keys (e.g. F## in G# harmonic minor -> G)
  const fallback = preferFlats ? FLAT_NAMES_LOCAL[targetPc] : SHARP_NAMES_LOCAL[targetPc];
  return {
    rootSymbol: fallback,
    baseLetter: fallback[0] as BaseLetter,
    isAccidental: fallback.includes('#') || fallback.includes('b'),
  };
}

interface DegreeRecipe {
  scaleOffset: number;
  romanTriad: string;
  romanSeventh: string;
  suffixTriad: string;
  suffixSeventh: string;
  intervalsTriad: number[];
  intervalsSeventh: number[];
  degreesTriad: string[];
  degreesSeventh: string[];
  qualityTriad: string;
  qualitySeventh: string;
  isUnstableOutsideCircle: boolean;
}

const HARMONIC_FIELD_RECIPES: Record<
  HarmonicFieldScaleType,
  { label: string; degrees: DegreeRecipe[] }
> = {
  mayor: {
    label: 'Mayor',
    degrees: [
      {
        scaleOffset: 0,
        romanTriad: 'I',
        romanSeventh: 'IMaj7',
        suffixTriad: '',
        suffixSeventh: 'Maj7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 11],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', '7'],
        qualityTriad: 'Tónica Mayor',
        qualitySeventh: 'Mayor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 2,
        romanTriad: 'ii',
        romanSeventh: 'iim7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Subdominante menor',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 4,
        romanTriad: 'iii',
        romanSeventh: 'iiim7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Mediante menor',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 5,
        romanTriad: 'IV',
        romanSeventh: 'IVMaj7',
        suffixTriad: '',
        suffixSeventh: 'Maj7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 11],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', '7'],
        qualityTriad: 'Subdominante',
        qualitySeventh: 'Mayor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 7,
        romanTriad: 'V',
        romanSeventh: 'V7',
        suffixTriad: '',
        suffixSeventh: '7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 10],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', 'b7'],
        qualityTriad: 'Dominante',
        qualitySeventh: 'Dominante 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 9,
        romanTriad: 'vi',
        romanSeventh: 'vim7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Relativo menor',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 11,
        romanTriad: 'vii°',
        romanSeventh: 'viim7b5',
        suffixTriad: '°',
        suffixSeventh: 'm7b5',
        intervalsTriad: [0, 3, 6],
        intervalsSeventh: [0, 3, 6, 10],
        degreesTriad: ['1', 'b3', 'b5'],
        degreesSeventh: ['1', 'b3', 'b5', 'b7'],
        qualityTriad: 'Disminuido',
        qualitySeventh: 'Semidisminuido',
        isUnstableOutsideCircle: true,
      },
    ],
  },
  menor_natural: {
    label: 'Menor Natural',
    degrees: [
      {
        scaleOffset: 0,
        romanTriad: 'i',
        romanSeventh: 'im7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Tónica menor',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 2,
        romanTriad: 'ii°',
        romanSeventh: 'iim7b5',
        suffixTriad: '°',
        suffixSeventh: 'm7b5',
        intervalsTriad: [0, 3, 6],
        intervalsSeventh: [0, 3, 6, 10],
        degreesTriad: ['1', 'b3', 'b5'],
        degreesSeventh: ['1', 'b3', 'b5', 'b7'],
        qualityTriad: 'Disminuido',
        qualitySeventh: 'Semidisminuido',
        isUnstableOutsideCircle: true,
      },
      {
        scaleOffset: 3,
        romanTriad: 'III',
        romanSeventh: 'IIIMaj7',
        suffixTriad: '',
        suffixSeventh: 'Maj7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 11],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', '7'],
        qualityTriad: 'Relativo Mayor',
        qualitySeventh: 'Mayor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 5,
        romanTriad: 'iv',
        romanSeventh: 'ivm7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Subdominante',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 7,
        romanTriad: 'v',
        romanSeventh: 'vm7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Dominante menor',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 8,
        romanTriad: 'VI',
        romanSeventh: 'VIMaj7',
        suffixTriad: '',
        suffixSeventh: 'Maj7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 11],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', '7'],
        qualityTriad: 'Submediante',
        qualitySeventh: 'Mayor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 10,
        romanTriad: 'VII',
        romanSeventh: 'VII7',
        suffixTriad: '',
        suffixSeventh: '7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 10],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', 'b7'],
        qualityTriad: 'Subtónica',
        qualitySeventh: 'Dominante 7',
        isUnstableOutsideCircle: false,
      },
    ],
  },
  menor_armonica: {
    label: 'Menor Armónica',
    degrees: [
      {
        scaleOffset: 0,
        romanTriad: 'i',
        romanSeventh: 'imMaj7',
        suffixTriad: 'm',
        suffixSeventh: 'mMaj7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 11],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', '7'],
        qualityTriad: 'Tónica menor',
        qualitySeventh: 'Menor Maj7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 2,
        romanTriad: 'ii°',
        romanSeventh: 'iim7b5',
        suffixTriad: '°',
        suffixSeventh: 'm7b5',
        intervalsTriad: [0, 3, 6],
        intervalsSeventh: [0, 3, 6, 10],
        degreesTriad: ['1', 'b3', 'b5'],
        degreesSeventh: ['1', 'b3', 'b5', 'b7'],
        qualityTriad: 'Disminuido',
        qualitySeventh: 'Semidisminuido',
        isUnstableOutsideCircle: true,
      },
      {
        scaleOffset: 3,
        romanTriad: 'III+',
        romanSeventh: 'IIIMaj7#5',
        suffixTriad: '+',
        suffixSeventh: 'Maj7#5',
        intervalsTriad: [0, 4, 8],
        intervalsSeventh: [0, 4, 8, 11],
        degreesTriad: ['1', '3', '#5'],
        degreesSeventh: ['1', '3', '#5', '7'],
        qualityTriad: 'Aumentado',
        qualitySeventh: 'Mayor 7 (#5)',
        isUnstableOutsideCircle: true,
      },
      {
        scaleOffset: 5,
        romanTriad: 'iv',
        romanSeventh: 'ivm7',
        suffixTriad: 'm',
        suffixSeventh: 'm7',
        intervalsTriad: [0, 3, 7],
        intervalsSeventh: [0, 3, 7, 10],
        degreesTriad: ['1', 'b3', '5'],
        degreesSeventh: ['1', 'b3', '5', 'b7'],
        qualityTriad: 'Subdominante',
        qualitySeventh: 'Menor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 7,
        romanTriad: 'V',
        romanSeventh: 'V7',
        suffixTriad: '',
        suffixSeventh: '7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 10],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', 'b7'],
        qualityTriad: 'Dominante Mayor',
        qualitySeventh: 'Dominante 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 8,
        romanTriad: 'VI',
        romanSeventh: 'VIMaj7',
        suffixTriad: '',
        suffixSeventh: 'Maj7',
        intervalsTriad: [0, 4, 7],
        intervalsSeventh: [0, 4, 7, 11],
        degreesTriad: ['1', '3', '5'],
        degreesSeventh: ['1', '3', '5', '7'],
        qualityTriad: 'Submediante',
        qualitySeventh: 'Mayor 7',
        isUnstableOutsideCircle: false,
      },
      {
        scaleOffset: 11,
        romanTriad: 'vii°',
        romanSeventh: 'viidim7',
        suffixTriad: '°',
        suffixSeventh: 'dim7',
        intervalsTriad: [0, 3, 6],
        intervalsSeventh: [0, 3, 6, 9],
        degreesTriad: ['1', 'b3', 'b5'],
        degreesSeventh: ['1', 'b3', 'b5', 'bb7'],
        qualityTriad: 'Disminuido',
        qualitySeventh: 'Disminuido 7',
        isUnstableOutsideCircle: true,
      },
    ],
  },
};

export function getCompleteHarmonicField(
  circleIndex: number,
  scaleType: HarmonicFieldScaleType,
  complexity: CadenceComplexity
): CompleteHarmonicFieldResult {
  const pos = CIRCLE_POSITIONS[circleIndex];
  const isMajor = scaleType === 'mayor';
  const tonicPc = isMajor ? pos.majorPitchClass : pos.minorPitchClass;
  const tonicRootSymbol = isMajor ? pos.majorRootSymbol : pos.minorRootSymbol;
  const tonicBaseLetter = isMajor ? pos.majorBaseLetter : pos.minorBaseLetter;
  const tonicSpanishBase = isMajor
    ? pos.majorSpanish.replace(' Mayor', '')
    : pos.minorSpanish.replace(' Menor', '');

  const recipe = HARMONIC_FIELD_RECIPES[scaleType];
  const isSeventh = complexity === 'septimas';
  const startLetterIdx = LETTERS_CYCLE.indexOf(tonicBaseLetter);

  const chords: FullHarmonicDegreeChord[] = recipe.degrees.map((deg, idx) => {
    const degreePc = (tonicPc + deg.scaleOffset) % 12;
    const expectedLetter = LETTERS_CYCLE[(startLetterIdx + idx) % 7];
    const spelled =
      idx === 0
        ? {
            rootSymbol: tonicRootSymbol,
            baseLetter: tonicBaseLetter,
            isAccidental: tonicRootSymbol.includes('#') || tonicRootSymbol.includes('b'),
          }
        : spellDiatonicRoot(degreePc, expectedLetter, pos.preferFlats);

    const intervals = isSeventh ? deg.intervalsSeventh : deg.intervalsTriad;
    const degrees = isSeventh ? deg.degreesSeventh : deg.degreesTriad;
    const suffix = isSeventh ? deg.suffixSeventh : deg.suffixTriad;
    const roman = isSeventh ? deg.romanSeventh : deg.romanTriad;
    const qualityLabel = isSeventh ? deg.qualitySeventh : deg.qualityTriad;

    return {
      id: `hf-${circleIndex}-${scaleType}-${complexity}-${idx}`,
      degreeIndex: idx,
      roman,
      symbol: `${spelled.rootSymbol}${suffix}`,
      rootSymbol: spelled.rootSymbol,
      rootBaseLetter: spelled.baseLetter,
      rootIsAccidental: spelled.isAccidental,
      qualityLabel,
      isUnstableOutsideCircle: deg.isUnstableOutsideCircle,
      formula: degrees.join(' - '),
      notes: buildChordNotes(degreePc, spelled.rootSymbol, intervals, degrees, pos.preferFlats),
    };
  });

  return {
    tonicSymbol: isMajor ? pos.majorLabel : pos.minorLabel,
    tonicSpanish: `${tonicSpanishBase} ${recipe.label}`,
    scaleType,
    scaleLabel: recipe.label,
    complexity,
    chords,
  };
}

export interface ModeBrightnessStep {
  scaleId: string;
  name: string;
  shortName: string;
  brightnessRank: number; // 0 (más brillante: Lidio) .. 6 (más oscuro: Locrio)
  brightnessLabel: string;
  alterationFromPrev: string; // Qué nota baja medio tono respecto al modo anterior
  characteristicInterval: string;
  signatureSummary: string;
}

export const MODE_BRIGHTNESS_ORDER: ModeBrightnessStep[] = [
  {
    scaleId: 'lidio',
    name: 'Modo Lidio',
    shortName: 'Lidio',
    brightnessRank: 0,
    brightnessLabel: 'Máximo brillo (+1♯)',
    alterationFromPrev: 'Punto de partida más luminoso (#4)',
    characteristicInterval: '#4',
    signatureSummary: 'Flotante, mágico y cinematográfico: tiene una cuarta aumentada luminosa.',
  },
  {
    scaleId: 'jonico',
    name: 'Modo Jónico',
    shortName: 'Jónico',
    brightnessRank: 1,
    brightnessLabel: 'Brillante natural (0)',
    alterationFromPrev: 'Baja la #4 → 4 justa',
    characteristicInterval: '4 y 7',
    signatureSummary: 'La escala mayor clásica: estable, clara y perfectamente equilibrada.',
  },
  {
    scaleId: 'mixolidio',
    name: 'Modo Mixolidio',
    shortName: 'Mixolidio',
    brightnessRank: 2,
    brightnessLabel: 'Cálido y relajado (1♭)',
    alterationFromPrev: 'Baja la 7 → b7',
    characteristicInterval: 'b7',
    signatureSummary: 'Alegre con sabor a blues y rock clásico al bajar la séptima medio tono.',
  },
  {
    scaleId: 'dorico',
    name: 'Modo Dórico',
    shortName: 'Dórico',
    brightnessRank: 3,
    brightnessLabel: 'Centro equilibrado (2♭)',
    alterationFromPrev: 'Baja la 3 → b3',
    characteristicInterval: 'b3 y 6',
    signatureSummary: 'El modo menor más brillante: misterioso pero con energía funk y latina.',
  },
  {
    scaleId: 'eolico',
    name: 'Modo Eólico',
    shortName: 'Eólico',
    brightnessRank: 4,
    brightnessLabel: 'Melancólico (3♭)',
    alterationFromPrev: 'Baja la 6 → b6',
    characteristicInterval: 'b6',
    signatureSummary: 'La escala menor natural: emotiva, profunda y nostálgica.',
  },
  {
    scaleId: 'frigio',
    name: 'Modo Frigio',
    shortName: 'Frigio',
    brightnessRank: 5,
    brightnessLabel: 'Oscuro y exótico (4♭)',
    alterationFromPrev: 'Baja la 2 → b2',
    characteristicInterval: 'b2',
    signatureSummary: 'Tensión flamenca y española creada por el semitono inmediato b2.',
  },
  {
    scaleId: 'locrio',
    name: 'Modo Locrio',
    shortName: 'Locrio',
    brightnessRank: 6,
    brightnessLabel: 'Máxima oscuridad (5♭)',
    alterationFromPrev: 'Baja la 5 → b5',
    characteristicInterval: 'b2 y b5',
    signatureSummary: 'Inestable y enigmático: sin quinta justa, puro suspenso cinematográfico.',
  },
];

export function getModeCompassDetail(rootId: string, scaleId: string) {
  const computed = computeScale(rootId, scaleId);
  const stepInfo =
    MODE_BRIGHTNESS_ORDER.find((m) => m.scaleId === scaleId) ?? MODE_BRIGHTNESS_ORDER[0];
  const scaleDef = SCALES.find((s) => s.id === scaleId) ?? SCALES[0];

  // Build representative triad/7th chord of this mode (1 - 3 - 5 - 7)
  const chordNotes = [computed.notes[0], computed.notes[2], computed.notes[4], computed.notes[6]];

  // Identify which exact note lowered compared to the previous brighter mode
  let loweredNoteDetail: string | null = null;
  if (stepInfo.brightnessRank > 0) {
    const prevMode = MODE_BRIGHTNESS_ORDER[stepInfo.brightnessRank - 1];
    const prevScale = computeScale(rootId, prevMode.scaleId);
    for (let i = 0; i < 7; i++) {
      if (computed.notes[i].midi !== prevScale.notes[i].midi) {
        loweredNoteDetail = `${prevScale.notes[i].displayName} (${prevScale.notes[i].spanishName}) baja a ${computed.notes[i].displayName} (${computed.notes[i].spanishName})`;
        break;
      }
    }
  }

  return {
    computed,
    stepInfo,
    scaleDef,
    chordNotes,
    loweredNoteDetail,
  };
}

export interface HarmonicPathData {
  targetPosition: CirclePosition;
  iiIndex: number;
  vIndex: number;
  tritoneIndex: number;
  iiVI: CircleChordItem[];
  tritoneProgression: CircleChordItem[];
  dominantOriginal: CircleChordItem;
  dominantSubstitute: CircleChordItem;
  sharedTritoneNotes: [VoicedNote, VoicedNote];
}

export function getHarmonicPaths(targetMajorIndex: number): HarmonicPathData {
  const posI = CIRCLE_POSITIONS[targetMajorIndex];
  const vIndex = (targetMajorIndex + 1) % 12;
  const iiIndex = (targetMajorIndex + 2) % 12; // In Circle of Fifths, II root is 2 steps clockwise from I; moving counter-clockwise jumps II -> V -> I by fourths!
  const tritoneIndex = (vIndex + 6) % 12; // Exact 180° opposite of V7!

  const posV = CIRCLE_POSITIONS[vIndex];
  const posII = CIRCLE_POSITIONS[iiIndex];
  const posSub = CIRCLE_POSITIONS[tritoneIndex];

  // Note: ii chord root is posII.majorRootSymbol (e.g., for C=0: vIndex=1 (G), iiIndex=2 (D) -> Dm7 -> G7 -> CMaj7!)
  const chordII: CircleChordItem = {
    id: `path-ii-${iiIndex}`,
    circleIndex: iiIndex,
    ring: 'major',
    roman: 'iim7',
    symbol: `${posII.majorRootSymbol}m7`,
    roleSpanish: 'Grado II (preparación)',
    formula: '1 - b3 - 5 - b7',
    notes: buildChordNotes(
      posII.majorPitchClass,
      posII.majorRootSymbol,
      [0, 3, 7, 10],
      ['1', 'b3', '5', 'b7'],
      posI.preferFlats
    ),
  };

  const dominantOriginal: CircleChordItem = {
    id: `path-v-${vIndex}`,
    circleIndex: vIndex,
    ring: 'major',
    roman: 'V7',
    symbol: `${posV.majorRootSymbol}7`,
    roleSpanish: 'Dominante original',
    formula: '1 - 3 - 5 - b7',
    notes: buildChordNotes(
      posV.majorPitchClass,
      posV.majorRootSymbol,
      [0, 4, 7, 10],
      ['1', '3', '5', 'b7'],
      posV.preferFlats
    ),
  };

  const dominantSubstitute: CircleChordItem = {
    id: `path-sub-${tritoneIndex}`,
    circleIndex: tritoneIndex,
    ring: 'major',
    roman: 'bII7',
    symbol: `${posSub.majorRootSymbol}7`,
    roleSpanish: 'Sustituto tritonal (180°)',
    formula: '1 - 3 - 5 - b7',
    notes: buildChordNotes(
      posSub.majorPitchClass,
      posSub.majorRootSymbol,
      [0, 4, 7, 10],
      ['1', '3', '5', 'b7'],
      true
    ),
  };

  const chordI: CircleChordItem = {
    id: `path-i-${targetMajorIndex}`,
    circleIndex: targetMajorIndex,
    ring: 'major',
    roman: 'IMaj7',
    symbol: `${posI.majorRootSymbol}Maj7`,
    roleSpanish: 'Resolución tónica',
    formula: '1 - 3 - 5 - 7',
    notes: buildChordNotes(
      posI.majorPitchClass,
      posI.majorRootSymbol,
      [0, 4, 7, 11],
      ['1', '3', '5', '7'],
      posI.preferFlats
    ),
  };

  // Shared tritone is the 3rd and b7th of V7 (which become b7th and 3rd of bII7!)
  const sharedTritoneNotes: [VoicedNote, VoicedNote] = [
    dominantOriginal.notes[1], // 3rd of V7
    dominantOriginal.notes[3], // b7th of V7
  ];

  return {
    targetPosition: posI,
    iiIndex,
    vIndex,
    tritoneIndex,
    iiVI: [chordII, dominantOriginal, chordI],
    tritoneProgression: [chordII, dominantSubstitute, chordI],
    dominantOriginal,
    dominantSubstitute,
    sharedTritoneNotes,
  };
}
