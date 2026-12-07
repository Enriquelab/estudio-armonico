import { StylePreset } from './styles';
import {
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  VoicedNote,
} from './theory';

export type SongGenreId = Exclude<StylePreset['groovePattern'], 'simple'>;
export type SongGenreFilter = 'todos' | SongGenreId;

export interface SongGenreOption {
  id: SongGenreFilter;
  label: string;
}

export const SONG_GENRE_FILTERS: SongGenreOption[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'funk', label: 'Funk' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'gospel', label: 'Gospel' },
  { id: 'worship', label: 'Worship' },
  { id: 'blues', label: 'Blues' },
  { id: 'salsa', label: 'Salsa/Latin' },
  { id: 'cumbia', label: 'Cumbia' },
  { id: 'corrido', label: 'Corrido Tumbado' },
  { id: 'pentecostal', label: 'Pentecostal' },
  { id: 'bolero', label: 'Bolero' },
];

export type SongChordQuality =
  | 'maj'
  | 'min'
  | '7'
  | 'm7'
  | 'maj7'
  | 'm7b5'
  | 'dim7'
  | '9'
  | 'm9'
  | '13'
  | '7b9'
  | '7#9'
  | '7alt'
  | 'sus4'
  | '7sus4'
  | 'add2';

interface QualitySpec {
  suffix: string;
  intervals: number[];
  degrees: string[];
  formula: string;
}

const QUALITY_SPECS: Record<SongChordQuality, QualitySpec> = {
  maj: {
    suffix: '',
    intervals: [0, 4, 7],
    degrees: ['1', '3', '5'],
    formula: '1 - 3 - 5',
  },
  min: {
    suffix: 'm',
    intervals: [0, 3, 7],
    degrees: ['1', 'b3', '5'],
    formula: '1 - b3 - 5',
  },
  '7': {
    suffix: '7',
    intervals: [0, 4, 7, 10],
    degrees: ['1', '3', '5', 'b7'],
    formula: '1 - 3 - 5 - b7',
  },
  m7: {
    suffix: 'm7',
    intervals: [0, 3, 7, 10],
    degrees: ['1', 'b3', '5', 'b7'],
    formula: '1 - b3 - 5 - b7',
  },
  maj7: {
    suffix: 'Maj7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    formula: '1 - 3 - 5 - 7',
  },
  m7b5: {
    suffix: 'm7b5',
    intervals: [0, 3, 6, 10],
    degrees: ['1', 'b3', 'b5', 'b7'],
    formula: '1 - b3 - b5 - b7',
  },
  dim7: {
    suffix: '°7',
    intervals: [0, 3, 6, 9],
    degrees: ['1', 'b3', 'b5', 'bb7'],
    formula: '1 - b3 - b5 - bb7',
  },
  '9': {
    suffix: '9',
    intervals: [0, 4, 7, 10, 14],
    degrees: ['1', '3', '5', 'b7', '9'],
    formula: '1 - 3 - 5 - b7 - 9',
  },
  m9: {
    suffix: 'm9',
    intervals: [0, 3, 7, 10, 14],
    degrees: ['1', 'b3', '5', 'b7', '9'],
    formula: '1 - b3 - 5 - b7 - 9',
  },
  '13': {
    suffix: '13',
    intervals: [0, 4, 10, 14, 21],
    degrees: ['1', '3', 'b7', '9', '13'],
    formula: '1 - 3 - b7 - 9 - 13',
  },
  '7b9': {
    suffix: '7b9',
    intervals: [0, 4, 7, 10, 13],
    degrees: ['1', '3', '5', 'b7', 'b9'],
    formula: '1 - 3 - 5 - b7 - b9',
  },
  '7#9': {
    suffix: '7#9',
    intervals: [0, 4, 7, 10, 15],
    degrees: ['1', '3', '5', 'b7', '#9'],
    formula: '1 - 3 - 5 - b7 - #9',
  },
  '7alt': {
    suffix: '7alt',
    intervals: [0, 4, 8, 10, 15],
    degrees: ['1', '3', '#5', 'b7', '#9'],
    formula: '1 - 3 - #5 - b7 - #9',
  },
  sus4: {
    suffix: 'sus4',
    intervals: [0, 5, 7],
    degrees: ['1', '4', '5'],
    formula: '1 - 4 - 5',
  },
  '7sus4': {
    suffix: '7sus4',
    intervals: [0, 5, 7, 10],
    degrees: ['1', '4', '5', 'b7'],
    formula: '1 - 4 - 5 - b7',
  },
  add2: {
    suffix: '2',
    intervals: [0, 2, 4, 7],
    degrees: ['1', '2', '3', '5'],
    formula: '1 - 2 - 3 - 5',
  },
};

export interface SongChordStep {
  rootOffset: number; // semitones from song's tonic (0..11)
  quality: SongChordQuality;
  bassOffset?: number; // optional slash-chord bass semitones from song's tonic
  roman: string; // Roman numeral analysis (e.g. "i9", "V7#9", "IV/3")
  preferSpelling?: 'sharp' | 'flat'; // optional override for chromatic passing chords (e.g. C#°7, G#9, Bbm7)
}

export interface SongEntry {
  id: string;
  title: string;
  artist: string;
  genre: SongGenreId;
  genreLabel: string;
  tonicPc: number; // 0=C .. 11=B
  keyMode: 'major' | 'minor';
  originalPreferFlats: boolean;
  defaultBpm: number;
  harmonicSecret: string;
  teachingNote?: string;
  progressionTag: string; // concise Roman summary for search & quick preview
  searchKeywords: string[];
  chords: SongChordStep[];
}

export interface TransposedSongMeasure {
  bar: number;
  symbol: string;
  roman: string;
  formula: string;
  rootDisplay: string;
  notes: VoicedNote[];
}

export interface TransposedSongView {
  keySymbol: string;
  keySpanish: string;
  originalKeySymbol: string;
  originalKeySpanish: string;
  semitoneShift: number;
  targetTonicPc: number;
  measures: TransposedSongMeasure[];
}

export interface TransposerKeyOption {
  pc: number;
  majorLabel: string;
  minorLabel: string;
  spanishName: string;
}

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const SHARP_SPANISH = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];
const FLAT_SPANISH = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si'];

// Major keys that naturally prefer flats: F(5), Bb(10), Eb(3), Ab(8), Db(1), Gb(6)
const FLAT_MAJOR_PCS = new Set([1, 3, 5, 6, 8, 10]);
// Minor keys that naturally prefer flats: Dm(2), Gm(7), Cm(0), Fm(5), Bbm(10), Ebm(3)
const FLAT_MINOR_PCS = new Set([0, 2, 3, 5, 7, 10]);

export function getTransposerKeyOptions(keyMode: 'major' | 'minor'): TransposerKeyOption[] {
  const flatSet = keyMode === 'major' ? FLAT_MAJOR_PCS : FLAT_MINOR_PCS;
  return Array.from({ length: 12 }, (_, pc) => {
    const useFlats = flatSet.has(pc);
    const note = useFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
    const spanish = useFlats ? FLAT_SPANISH[pc] : SHARP_SPANISH[pc];
    return {
      pc,
      majorLabel: note,
      minorLabel: `${note}m`,
      spanishName: keyMode === 'major' ? `${spanish} Mayor` : `${spanish} Menor`,
    };
  });
}

function formatKeyLabel(
  pc: number,
  keyMode: 'major' | 'minor',
  preferFlats: boolean
): { symbol: string; spanish: string } {
  const norm = ((pc % 12) + 12) % 12;
  const note = preferFlats ? FLAT_NAMES[norm] : SHARP_NAMES[norm];
  const sp = preferFlats ? FLAT_SPANISH[norm] : SHARP_SPANISH[norm];
  return {
    symbol: keyMode === 'major' ? note : `${note}m`,
    spanish: keyMode === 'major' ? `${sp} Mayor` : `${sp} Menor`,
  };
}

function fitNotesToKeyboard(midis: number[]): number[] {
  let shifted = [...midis];
  while (Math.max(...shifted) > KEYBOARD_END_MIDI && Math.min(...shifted) - 12 >= KEYBOARD_START_MIDI) {
    shifted = shifted.map((m) => m - 12);
  }
  while (Math.min(...shifted) < KEYBOARD_START_MIDI && Math.max(...shifted) + 12 <= KEYBOARD_END_MIDI) {
    shifted = shifted.map((m) => m + 12);
  }
  return shifted;
}

function buildTransposedMeasure(
  step: SongChordStep,
  targetTonicPc: number,
  keyPreferFlats: boolean,
  barNumber: number
): TransposedSongMeasure {
  const spec = QUALITY_SPECS[step.quality];
  const chordRootPc = (((targetTonicPc + step.rootOffset) % 12) + 12) % 12;
  const useFlats =
    step.preferSpelling === 'flat'
      ? true
      : step.preferSpelling === 'sharp'
        ? false
        : keyPreferFlats;

  const rootName = useFlats ? FLAT_NAMES[chordRootPc] : SHARP_NAMES[chordRootPc];

  // Anchor chord voicing cleanly in middle register (C3..B3 or C4..E4)
  const baseMidi = chordRootPc <= 4 ? 60 + chordRootPc : 48 + chordRootPc;
  const chordMidis = spec.intervals.map((semi) => baseMidi + semi);

  let rawMidis: number[];
  let degrees: string[];
  let forcedNames: (string | undefined)[];
  let symbol = `${rootName}${spec.suffix}`;

  if (step.bassOffset !== undefined) {
    const bassPc = (((targetTonicPc + step.bassOffset) % 12) + 12) % 12;
    const bassName = useFlats ? FLAT_NAMES[bassPc] : SHARP_NAMES[bassPc];
    symbol = `${rootName}${spec.suffix}/${bassName}`;

    // Place slash bass cleanly below the chord body
    let bassMidi = KEYBOARD_START_MIDI + bassPc;
    const upperMidis = chordMidis.map((m) => (m <= bassMidi ? m + 12 : m));
    // Avoid duplicating pitch class right next to bass if the bass is already in the chord and close
    if (bassMidi + 12 < upperMidis[0] - 4 && bassMidi + 12 < upperMidis[0]) {
      bassMidi += 12;
    }

    const filteredUpper: number[] = [];
    const filteredDegrees: string[] = [];
    const filteredForced: (string | undefined)[] = [];
    upperMidis.forEach((m, idx) => {
      if (m === bassMidi) return;
      filteredUpper.push(m);
      filteredDegrees.push(spec.degrees[idx]);
      filteredForced.push(idx === 0 ? rootName : undefined);
    });

    rawMidis = [bassMidi, ...filteredUpper];
    degrees = ['Bajo', ...filteredDegrees];
    forcedNames = [bassName, ...filteredForced];
  } else {
    rawMidis = chordMidis;
    degrees = spec.degrees;
    forcedNames = spec.intervals.map((_, idx) => (idx === 0 ? rootName : undefined));
  }

  const fittedMidis = fitNotesToKeyboard(rawMidis);
  const notes = fittedMidis.map((midi, idx) =>
    buildVoicedNote(midi, degrees[idx], useFlats, forcedNames[idx])
  );

  // Sort ascending for clear visual display
  notes.sort((a, b) => a.midi - b.midi);

  return {
    bar: barNumber,
    symbol,
    roman: step.roman,
    formula: spec.formula,
    rootDisplay: rootName,
    notes,
  };
}

export function computeTransposedSong(
  song: SongEntry,
  semitoneShift: number
): TransposedSongView {
  const normalizedShift = ((semitoneShift % 12) + 12) % 12;
  const targetTonicPc = (song.tonicPc + normalizedShift) % 12;

  const isOriginal = normalizedShift === 0;
  const targetPreferFlats = isOriginal
    ? song.originalPreferFlats
    : (song.keyMode === 'major' ? FLAT_MAJOR_PCS : FLAT_MINOR_PCS).has(targetTonicPc);

  const currentKey = formatKeyLabel(targetTonicPc, song.keyMode, targetPreferFlats);
  const originalKey = formatKeyLabel(song.tonicPc, song.keyMode, song.originalPreferFlats);

  const measures = song.chords.map((step, idx) =>
    buildTransposedMeasure(step, targetTonicPc, targetPreferFlats, idx + 1)
  );

  return {
    keySymbol: currentKey.symbol,
    keySpanish: currentKey.spanish,
    originalKeySymbol: originalKey.symbol,
    originalKeySpanish: originalKey.spanish,
    semitoneShift,
    targetTonicPc,
    measures,
  };
}

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export const SONGBOOK_SONGS: SongEntry[] = [
  // ======================== FUNK (3) ========================
  {
    id: 'get-lucky',
    title: 'Get Lucky',
    artist: 'Daft Punk',
    genre: 'funk',
    genreLabel: 'Funk',
    tonicPc: 11, // Bm
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 116,
    progressionTag: 'i7 - bIII - v7 - IV',
    harmonicSecret:
      'Gira sobre el modo Si Dórico: el acorde IV Mayor (E) introduce la sexta mayor (Sol#) que ilumina la progresión menor y evita que suene triste, creando un ciclo hipnótico y bailable sin fin.',
    searchKeywords: ['daft punk', 'nile rodgers', 'dorico', 'disco', 'bm7', 'f#m7'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 3, quality: 'maj', roman: 'bIII' },
      { rootOffset: 7, quality: 'm7', roman: 'v7' },
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
    ],
  },
  {
    id: 'superstition',
    title: 'Superstition',
    artist: 'Stevie Wonder',
    genre: 'funk',
    genreLabel: 'Funk',
    tonicPc: 3, // Ebm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 100,
    progressionTag: 'i7 - i7 - V7 - bV7 - IV7',
    harmonicSecret:
      'Sostiene un vamp hipnótico sobre Ebm7 y rompe la estática con un descenso cromático de dominantes (Bb7 → A7 → Ab7), usando un sustituto tritonal de paso que añade máxima tensión funk antes de regresar.',
    searchKeywords: ['stevie wonder', 'vamp', 'cromatico', 'ebm7', 'tritono', 'clavinet'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 6, quality: '7', roman: 'bV7', preferSpelling: 'flat' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'uptown-funk',
    title: 'Uptown Funk',
    artist: 'Mark Ronson y Bruno Mars',
    genre: 'funk',
    genreLabel: 'Funk',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 115,
    progressionTag: 'i7 - IV7 (Vamp Dórico)',
    harmonicSecret:
      'Solo necesita dos acordes (Dm7 y G7) para hacer bailar al mundo: esa relación i7–IV7 es la firma pura del modo Dórico en el funk, dejando espacio total para el groove sincopado y los metales.',
    searchKeywords: ['bruno mars', 'mark ronson', 'dorico', 'vamp', 'dm7', 'g7', 'ii-v'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
    ],
  },

  // ======================== JAZZ (3) ========================
  {
    id: 'autumn-leaves',
    title: 'Autumn Leaves',
    artist: 'Estándar de Jazz',
    genre: 'jazz',
    genreLabel: 'Jazz',
    tonicPc: 7, // Gm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 112,
    progressionTag: 'II-V-I Mayor → II-V-i Menor',
    harmonicSecret:
      'Es la clase maestra del Círculo de Cuartas: enlaza un II–V–I hacia el relativo mayor (BbMaj7) y baja de inmediato por cuartas con un IIø–V7b9–i hacia Sol Menor, logrando una conducción de voces impecable.',
    searchKeywords: ['estandar', 'ii-v-i', 'cuartas', 'hojas muertas', 'cm7', 'am7b5', 'd7b9'],
    chords: [
      { rootOffset: 5, quality: 'm7', roman: 'iv7 (ii7)' },
      { rootOffset: 10, quality: '7', roman: 'bVII7 (V7)' },
      { rootOffset: 3, quality: 'maj7', roman: 'bIIIMaj7 (I)' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7 (IV)' },
      { rootOffset: 2, quality: 'm7b5', roman: 'iiø7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
    ],
  },
  {
    id: 'fly-me-to-the-moon',
    title: 'Fly Me to the Moon',
    artist: 'Frank Sinatra',
    genre: 'jazz',
    genreLabel: 'Jazz',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 118,
    progressionTag: 'vi7 - ii7 - V7 - IMaj7 - IVMaj7 - viiø7 - V7/vi',
    harmonicSecret:
      'Recorre casi toda la escala mayor en cadena descendente por quintas (Am7 → Dm7 → G7 → CMaj7 → FMaj7 → Bm7b5 → E7), pasando de la luz de Do Mayor al suspiro menor con un dominante secundario infalible.',
    searchKeywords: ['frank sinatra', 'ii-v-i', 'quintas', 'cuartas', 'estandar', 'swing', 'am7'],
    chords: [
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 5, quality: 'maj7', roman: 'IVMaj7' },
      { rootOffset: 11, quality: 'm7b5', roman: 'viiø7' },
      { rootOffset: 4, quality: '7', roman: 'V7/vi' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
    ],
  },
  {
    id: 'blue-bossa',
    title: 'Blue Bossa',
    artist: 'Kenny Dorham',
    genre: 'jazz',
    genreLabel: 'Jazz',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 120,
    progressionTag: 'i7 - iv7 - iiø7 - V7b9 (II-V-i Menor)',
    harmonicSecret:
      'Combina la suavidad del bossa nova con el lenguaje bebop: usa la tensión sombría del semidisminuido (Dm7b5) y la novena bemol en el dominante (G7b9) para resolver con elegancia sobre el Cm7 inicial.',
    searchKeywords: ['kenny dorham', 'bossa nova', 'ii-v-i', 'menor', 'dm7b5', 'g7b9', 'cm7'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 2, quality: 'm7b5', roman: 'iiø7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },

  // ======================== GOSPEL (3) ========================
  {
    id: 'total-praise',
    title: 'Total Praise',
    artist: 'Richard Smallwood',
    genre: 'gospel',
    genreLabel: 'Gospel',
    tonicPc: 1, // Db
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 72,
    progressionTag: 'IMaj7 - IV/3 - V7sus4 - IMaj7',
    harmonicSecret:
      'Su majestuosidad nace de mover el bajo por grados suaves (Db → Bb → Ab) usando una inversión IV/3 (Gb/Bb) y un dominante suspendido (Ab7sus4) que retrasa la tercera para crear un clímax coral emotivo.',
    searchKeywords: ['richard smallwood', 'suspensiones', 'inversion', 'dbmaj7', 'gb/bb', 'ab7sus4'],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 5, quality: 'maj', bassOffset: 9, roman: 'IV/3' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
    ],
  },
  {
    id: 'oh-happy-day',
    title: 'Oh Happy Day',
    artist: 'Clásico Gospel',
    genre: 'gospel',
    genreLabel: 'Gospel',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 88,
    progressionTag: 'I - IV - I - V7/ii - ii7 - V7',
    harmonicSecret:
      'El giro que emociona a todo el coro es el dominante secundario E7 (V7/ii): introduce una nota fuera de la tonalidad (Sol#) que empuja con fuerza hacia el clásico II–V (Am7 → D7) de regreso a casa.',
    searchKeywords: ['clasico gospel', 'coro', 'dominante secundario', 'ii-v-i', 'e7', 'am7', 'd7'],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 9, quality: '7', roman: 'V7/ii' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'way-maker-gospel',
    title: 'Way Maker (Versión Gospel)',
    artist: 'Rearmonización Gospel',
    genre: 'gospel',
    genreLabel: 'Gospel',
    tonicPc: 10, // Bb
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 74,
    progressionTag: 'IVMaj7 - I - Vsus4 - V7#9/vi - vi7',
    harmonicSecret:
      'Toma la famosa vuelta IV–I–V–vi y le inyecta ADN gospel: viste el IV con séptima mayor (EbMaj7), suspende el V (Fsus4) e inserta el acorde de paso alterado D7#9 antes de caer al vi7 (Gm7).',
    searchKeywords: ['way maker', 'rearmonizacion', 'acorde de paso', 'd7#9', 'ebmaj7', 'fsus4'],
    chords: [
      { rootOffset: 5, quality: 'maj7', roman: 'IVMaj7' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'sus4', roman: 'Vsus4' },
      { rootOffset: 4, quality: '7#9', roman: 'V7#9/vi', preferSpelling: 'sharp' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
    ],
  },

  // ======================== WORSHIP (3) ========================
  {
    id: 'oceans',
    title: 'Oceans (Where Feet May Fail)',
    artist: 'Hillsong United',
    genre: 'worship',
    genreLabel: 'Worship',
    tonicPc: 2, // D
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 68,
    progressionTag: 'vi7 - V/3 - I - V - IV',
    harmonicSecret:
      'El acorde con bajo invertido A/C# (V/3) actúa como un puente ascendente en el bajo (Si → Do# → Re) que eleva la melodía con una sensación cinematográfica, íntima y atmosférica.',
    searchKeywords: ['hillsong', 'adoracion', 'bajo invertido', 'a/c#', 'bm7', 'worship'],
    chords: [
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 7, quality: 'maj', bassOffset: 11, roman: 'V/3' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'maj', roman: 'V' },
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
    ],
  },
  {
    id: 'reckless-love',
    title: 'Reckless Love',
    artist: 'Cory Asbury',
    genre: 'worship',
    genreLabel: 'Worship',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 76,
    progressionTag: 'vi7 - V - IV2 - I',
    harmonicSecret:
      'Usa una caída emotiva desde el relativo menor (Em7 → D → C2 → G), donde el acorde C2 (añadiendo la novena Re como nota pedal común) mantiene un brillo cristalino que une toda la vuelta.',
    searchKeywords: ['cory asbury', 'adoracion', 'c2', 'add9', 'pedal', 'em7'],
    chords: [
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 7, quality: 'maj', roman: 'V' },
      { rootOffset: 5, quality: 'add2', roman: 'IV2' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
    ],
  },
  {
    id: 'way-maker-worship',
    title: 'Way Maker',
    artist: 'Sinach',
    genre: 'worship',
    genreLabel: 'Worship',
    tonicPc: 11, // B
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 68,
    progressionTag: 'IV - I - V - vi7',
    harmonicSecret:
      'Arranca directamente en el cuarto grado (IV = E) en vez de la tónica, creando un suspenso esperanzador y abierto que permite repetir el mismo ciclo de 4 acordes durante toda la canción sin perder fuerza.',
    searchKeywords: ['sinach', 'adoracion', 'iv-i-v-vi', 'milagroso', 'g#m7'],
    chords: [
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'maj', roman: 'V' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
    ],
  },

  // ======================== BLUES (3) ========================
  {
    id: 'the-thrill-is-gone',
    title: 'The Thrill Is Gone',
    artist: 'B.B. King',
    genre: 'blues',
    genreLabel: 'Blues',
    tonicPc: 11, // Bm
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 86,
    progressionTag: 'i7 - iv7 - i7 - bVIMaj7 - V7#9 - i7',
    harmonicSecret:
      'Un blues menor inolvidable: su giro dramático ocurre al final con el descenso de semitono desde bVIMaj7 (GMaj7) hacia el dominante rasposo V7#9 (F#7#9), el lamento más famoso de la guitarra blues.',
    searchKeywords: ['bb king', 'blues menor', 'bm7', 'gmaj7', 'f#7#9', 'slow blues'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 7, quality: '7#9', roman: 'V7#9' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
    ],
  },
  {
    id: 'stormy-monday',
    title: 'Stormy Monday',
    artist: 'T-Bone Walker',
    genre: 'blues',
    genreLabel: 'Blues',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 66,
    progressionTag: 'Blues Jazz 12 compases (G9 - C9 - C#°7 - Am7 - Bm7 - Bbm7 - D7#9)',
    harmonicSecret:
      'Es la joya armónica del blues sofisticado: usa dominantes con novena, el paso disminuido #IV°7 (C#°7) hacia el quinto compás y una bajada cromática jazzística (Bm7 → Bbm7 → Am7 → D7#9) en el cierre.',
    searchKeywords: ['t-bone walker', '12 compases', 'blues jazz', 'c#dim7', 'g9', 'c9', 'd7#9'],
    chords: [
      { rootOffset: 0, quality: '9', roman: 'I9' },
      { rootOffset: 5, quality: '9', roman: 'IV9' },
      { rootOffset: 0, quality: '9', roman: 'I9' },
      { rootOffset: 1, quality: '9', roman: '#I9', preferSpelling: 'sharp' },
      { rootOffset: 5, quality: '9', roman: 'IV9' },
      { rootOffset: 6, quality: 'dim7', roman: '#IV°7', preferSpelling: 'sharp' },
      { rootOffset: 0, quality: '9', roman: 'I9' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 4, quality: 'm7', roman: 'iii7' },
      { rootOffset: 3, quality: 'm7', roman: 'biii7', preferSpelling: 'flat' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7#9', roman: 'V7#9' },
    ],
  },
  {
    id: 'pride-and-joy',
    title: 'Pride and Joy',
    artist: 'Stevie Ray Vaughan',
    genre: 'blues',
    genreLabel: 'Blues',
    tonicPc: 4, // E
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 122,
    progressionTag: 'Blues 12 compases (I7 - IV7 - V7)',
    harmonicSecret:
      'La columna vertebral del blues tejano en 12 compases: convierte los tres grados mayores (I, IV y V) en acordes dominantes 7 para generar fricción cruda y empuje rítmico shuffle de principio a fin.',
    searchKeywords: ['stevie ray vaughan', 'srv', '12 compases', 'shuffle', 'e7', 'a7', 'b7'],
    chords: [
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 5, quality: '7', roman: 'IV7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },

  // ======================== SALSA / LATIN (3) ========================
  {
    id: 'lloraras',
    title: 'Llorarás',
    artist: "Oscar D'León",
    genre: 'salsa',
    genreLabel: 'Salsa/Latin',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 96,
    progressionTag: 'i - bVII - bVI - V7 (Cadencia Andaluza)',
    harmonicSecret:
      'Emplea la legendaria cadencia andaluza (Cm → Bb → Ab → G7): el bajo desciende paso a paso hasta el dominante G7 con la sensible Si natural, encendiendo el montuno salsero con sabor inconfundible.',
    searchKeywords: ['oscar d leon', 'montuno', 'cadencia andaluza', 'salsa', 'cm', 'g7'],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'idilio',
    title: 'Idilio',
    artist: 'Willie Colón',
    genre: 'salsa',
    genreLabel: 'Salsa/Latin',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 94,
    progressionTag: 'iv7 - bVII7 - bIIIMaj7 - bVIMaj7 - iiø7 - V7b9 - i9',
    harmonicSecret:
      'Aplica exactamente el mismo ciclo de cuartas del jazz (II–V–I mayor hacia CMaj7 y IIø–V7b9–i9 hacia Am9), vestido con tumbado caribeño para crear una de las salsas románticas más elegantes jamás escritas.',
    searchKeywords: ['willie colon', 'salsa romantica', 'ii-v-i', 'cuartas', 'dm7', 'bm7b5', 'e7b9'],
    chords: [
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 10, quality: '7', roman: 'bVII7' },
      { rootOffset: 3, quality: 'maj7', roman: 'bIIIMaj7' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 2, quality: 'm7b5', roman: 'iiø7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
      { rootOffset: 0, quality: 'm9', roman: 'i9' },
      { rootOffset: 0, quality: 'm9', roman: 'i9' },
    ],
  },
  {
    id: 'vivir-mi-vida',
    title: 'Vivir Mi Vida',
    artist: 'Marc Anthony',
    genre: 'salsa',
    genreLabel: 'Salsa/Latin',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 105,
    progressionTag: 'i - bVI - bIII - bVII',
    harmonicSecret:
      'Es la progresión himno del pop moderno llevada a clave de salsa: al evitar el dominante tradicional G7 y usar bVII (Bb), consigue un aire épico, festivo y luminoso incluso estando en tonalidad menor.',
    searchKeywords: ['marc anthony', 'salsa', 'himno', 'cm', 'ab', 'eb', 'bb'],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 3, quality: 'maj', roman: 'bIII' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
    ],
  },

  // ======================== CUMBIA COLOMBIANA (3) ========================
  {
    id: 'la-pollera-colora',
    title: 'La Pollera Colorá',
    artist: 'Clásico Colombiano',
    genre: 'cumbia',
    genreLabel: 'Cumbia',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 98,
    progressionTag: 'i - V7 - V7 - i (Tumbado Clásico)',
    harmonicSecret:
      'Demuestra el poder absoluto de dos acordes (Tónica menor y Dominante 7): toda la riqueza está en el vaivén hipnótico entre reposo y tensión apoyado por el bajo cumbiero y el contratiempo del piano.',
    searchKeywords: ['cumbia colombiana', 'clasico', 'tumbado', 'cm', 'g7', 'contratiempo'],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
    ],
  },
  {
    id: 'como-te-voy-a-olvidar',
    title: 'Cómo Te Voy a Olvidar',
    artist: 'Los Ángeles Azules',
    genre: 'cumbia',
    genreLabel: 'Cumbia',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 92,
    progressionTag: 'i - bVII - bVI - V7',
    harmonicSecret:
      'Fusiona la nostalgia de la cadencia andaluza descendente (Cm → Bb → Ab → G7) con el ritmo sabroso de cumbia sonidera, logrando que melancolía y baile convivan en perfecto equilibrio.',
    searchKeywords: ['los angeles azules', 'cumbia', 'cadencia andaluza', 'cm', 'bb', 'ab', 'g7'],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'nunca-es-suficiente',
    title: 'Nunca Es Suficiente',
    artist: 'Los Ángeles Azules',
    genre: 'cumbia',
    genreLabel: 'Cumbia',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 94,
    progressionTag: 'i - bVI - bIII - bVII',
    harmonicSecret:
      'Usa cuatro tríadas diatónicas puras de La Menor Natural (Am → F → C → G): su claridad armónica hace que la melodía vocal y el acordeón brillen de inmediato en la pista.',
    searchKeywords: ['los angeles azules', 'natalia lafourcade', 'cumbia', 'am', 'f', 'c', 'g'],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 3, quality: 'maj', roman: 'bIII' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
    ],
  },

  // ======================== CORRIDO TUMBADO (3) ========================
  {
    id: 'ella-baila-sola',
    title: 'Ella Baila Sola',
    artist: 'Eslabón Armado y Peso Pluma',
    genre: 'corrido',
    genreLabel: 'Corrido Tumbado',
    tonicPc: 11, // Bm
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 112,
    progressionTag: 'i7 - iv7 - bVII7 - bIIIMaj7',
    harmonicSecret:
      'Trae la armonía de jazz al regional mexicano: en lugar de tríadas secas, encadena séptimas en movimiento por cuartas (Bm7 → Em7 → A7 → DMaj7), logrando ese aire melancólico y sofisticado con tololoche.',
    searchKeywords: ['peso pluma', 'eslabon armado', 'corrido tumbado', 'cuartas', 'ii-v-i', 'bm7', 'dmaj7'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 10, quality: '7', roman: 'bVII7' },
      { rootOffset: 3, quality: 'maj7', roman: 'bIIIMaj7' },
    ],
  },
  {
    id: 'prc',
    title: 'PRC',
    artist: 'Peso Pluma y Natanael Cano',
    genre: 'corrido',
    genreLabel: 'Corrido Tumbado',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 118,
    progressionTag: 'i7 - bVIMaj7 - V7alt - i7',
    harmonicSecret:
      'Construye una atmósfera oscura y cinematográfica combinando la amplitud del bVIMaj7 (AbMaj7) con un dominante alterado (G7alt) lleno de tensiones que muerde con fuerza al volver a Cm7.',
    searchKeywords: ['peso pluma', 'natanael cano', 'corrido tumbado', 'g7alt', 'cm7', 'abmaj7'],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 7, quality: '7alt', roman: 'V7alt' },
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
    ],
  },
  {
    id: 'lady-gaga',
    title: 'Lady Gaga',
    artist: 'Peso Pluma',
    genre: 'corrido',
    genreLabel: 'Corrido Tumbado',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 114,
    progressionTag: 'i9 - bVIMaj7 - iv9 - V7#9',
    harmonicSecret:
      'Eleva el sonido tumbado con novenas menores (Am9 y Dm9) y remata con un dominante alterado E7#9 proveniente de la Escala Menor Armónica, sumando dramatismo callejero y elegancia armónica.',
    searchKeywords: ['peso pluma', 'gabito ballesteros', 'junior h', 'am9', 'dm9', 'e7#9'],
    chords: [
      { rootOffset: 0, quality: 'm9', roman: 'i9' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 5, quality: 'm9', roman: 'iv9' },
      { rootOffset: 7, quality: '7#9', roman: 'V7#9' },
    ],
  },

  // ======================== PENTECOSTAL MEXICANO (3) ========================
  {
    id: 'los-que-esperan-en-jehova',
    title: 'Los que esperan en Jehová',
    artist: 'Corito Clásico Pentecostal',
    genre: 'pentecostal',
    genreLabel: 'Pentecostal',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 126,
    progressionTag: 'i9 - V7b9/iv - iv9 - V7#9',
    harmonicSecret:
      'Toma la base tradicional de corito de fuego (i – iv – V7) y la rearmoniza con sabor moderno: mete A7b9 como puente dominante hacia Dm9 y cierra con un E7#9 explosivo sobre montuno pentecostal.',
    searchKeywords: ['corito', 'fuego', 'pentecostal', 'menor armonica', 'am9', 'a7b9', 'dm9', 'e7#9'],
    chords: [
      { rootOffset: 0, quality: 'm9', roman: 'i9' },
      { rootOffset: 0, quality: '7b9', roman: 'V7b9/iv' },
      { rootOffset: 5, quality: 'm9', roman: 'iv9' },
      { rootOffset: 7, quality: '7#9', roman: 'V7#9' },
    ],
  },
  {
    id: 'hay-poder',
    title: 'Hay Poder (Rearmonizado)',
    artist: 'Corito Pentecostal Moderno',
    genre: 'pentecostal',
    genreLabel: 'Pentecostal',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 120,
    progressionTag: 'I - IV/5 - I - V7#9/ii - ii9 - V13',
    harmonicSecret:
      'Mantiene el pedal de bajo en Sol al pasar a C/G (sabor clásico de iglesia) y luego enciende la rearmonización con un E7#9 hacia el giro gospel Am9 → D13 lleno de brillo y empuje rítmico.',
    searchKeywords: ['corito', 'pentecostal', 'hay poder', 'c/g', 'e7#9', 'am9', 'd13', 'ii-v-i'],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 5, quality: 'maj', bassOffset: 0, roman: 'IV/5' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 9, quality: '7#9', roman: 'V7#9/ii' },
      { rootOffset: 2, quality: 'm9', roman: 'ii9' },
      { rootOffset: 7, quality: '13', roman: 'V13' },
    ],
  },
  {
    id: 'alabare',
    title: 'Alabaré (Pasos Disminuidos)',
    artist: 'Corito Pentecostal con Pasos',
    genre: 'pentecostal',
    genreLabel: 'Pentecostal',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 122,
    progressionTag: 'I - #i°7 - ii7 - V7b9 - I',
    harmonicSecret:
      'Ilustra el truco favorito de los pianistas pentecostales: inserta el acorde disminuido cromático C#°7 (#i°7) entre Do y Re menor para subir el bajo por semitono y remata con un II–V7b9–I lleno de energía.',
    searchKeywords: ['corito', 'alabare', 'disminuido', 'acorde de paso', 'c#dim7', 'ii-v-i', 'g7b9'],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 1, quality: 'dim7', roman: '#i°7', preferSpelling: 'sharp' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
    ],
  },

  // ======================== CLÁSICOS DEL BOLERO (5) ========================
  {
    id: 'besame-mucho',
    title: 'Bésame Mucho',
    artist: 'Consuelo Velázquez',
    genre: 'bolero',
    genreLabel: 'Bolero',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 80,
    progressionTag: 'im - ivm - im - V7 - ivm - im - II7 - V7',
    teachingNote:
      'Enseña el drama del bolero en tonalidad menor y el uso del dominante secundario II7 (V7/V) para preparar con máxima tensión la llegada al V7.',
    harmonicSecret:
      'Alterna el reposo melancólico entre tónica (im) y subdominante menor (ivm) hasta introducir el giro clave II7 (E7 en Re menor): un dominante secundario que empuja con fuerza hacia el V7 (A7) y multiplica la carga emotiva del estribillo.',
    searchKeywords: [
      'bolero',
      'consuelo velazquez',
      'clasicos del bolero',
      'dominante secundario',
      'ii7',
      'menor',
      'dm',
      'gm',
      'a7',
      'e7',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'im' },
      { rootOffset: 5, quality: 'min', roman: 'ivm' },
      { rootOffset: 0, quality: 'min', roman: 'im' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 5, quality: 'min', roman: 'ivm' },
      { rootOffset: 0, quality: 'min', roman: 'im' },
      { rootOffset: 2, quality: '7', roman: 'II7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'sabor-a-mi',
    title: 'Sabor a Mí',
    artist: 'Álvaro Carrillo',
    genre: 'bolero',
    genreLabel: 'Bolero',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 76,
    progressionTag: 'IMaj7 - #I°7 - iim7 - V7 - iiim7 - VI7 - iim7 - V7',
    teachingNote:
      'Enseña cómo enlazar IMaj7 y iim7 mediante el acorde disminuido de paso #I°7 y prolongar la cadencia con el giro iiim7 – VI7 – iim7 – V7.',
    harmonicSecret:
      'El acorde disminuido cromático #I°7 (C#°7 en Do Mayor) crea un puente ascendente irresistible en el bajo (Do → Do# → Re), y luego sustituye el regreso a la tónica por el ciclo elegante iiim7 – VI7 – iim7 – V7.',
    searchKeywords: [
      'bolero',
      'alvaro carrillo',
      'clasicos del bolero',
      'disminuido de paso',
      '#i°7',
      'c#dim7',
      'ii-v-i',
      'los panchos',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 1, quality: 'dim7', roman: '#I°7', preferSpelling: 'sharp' },
      { rootOffset: 2, quality: 'm7', roman: 'iim7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
      { rootOffset: 4, quality: 'm7', roman: 'iiim7' },
      { rootOffset: 9, quality: '7', roman: 'VI7' },
      { rootOffset: 2, quality: 'm7', roman: 'iim7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'historia-de-un-amor',
    title: 'Historia de un Amor',
    artist: 'Carlos Eleta Almarán',
    genre: 'bolero',
    genreLabel: 'Bolero',
    tonicPc: 0, // Cm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 84,
    progressionTag: 'im - bVII - bVI - V7',
    teachingNote:
      'Enseña la cadencia andaluza en bolero: bajo descendente paso a paso desde la tónica menor hasta la tensión del dominante V7 con sensible.',
    harmonicSecret:
      'Con solo cuatro acordes construye un dramatismo inmortal: el bajo camina en línea descendente (Do → Sib → Lab → Sol) combinando la nostalgia de la escala Menor Natural en bVII–bVI con el filo de la Menor Armónica en el V7.',
    searchKeywords: [
      'bolero',
      'carlos eleta almaran',
      'clasicos del bolero',
      'cadencia andaluza',
      'cm',
      'bb',
      'ab',
      'g7',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'im' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'reloj',
    title: 'Reloj',
    artist: 'Roberto Cantoral',
    genre: 'bolero',
    genreLabel: 'Bolero',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 74,
    progressionTag: 'IMaj7 - vim7 - iim7 - V7',
    teachingNote:
      'Enseña el círculo armónico clásico del bolero (I – vi – ii – V) con cuatríadas para dominar la conducción suave de 3ª y 7ª en el piano.',
    harmonicSecret:
      'Es la puerta de entrada ideal al bolero con cuatríadas: cada acorde comparte dos notas con el anterior (CMaj7 → Am7 → Dm7 → G7), permitiendo acompañar con movimientos mínimos de dedos y una calidez continua.',
    searchKeywords: [
      'bolero',
      'roberto cantoral',
      'clasicos del bolero',
      'circulo',
      'i-vi-ii-v',
      'cuatriadas',
      'ii-v-i',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 9, quality: 'm7', roman: 'vim7' },
      { rootOffset: 2, quality: 'm7', roman: 'iim7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'contigo-aprendi',
    title: 'Contigo Aprendí',
    artist: 'Armando Manzanero',
    genre: 'bolero',
    genreLabel: 'Bolero',
    tonicPc: 5, // F
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 72,
    progressionTag: 'IMaj7 - III7 - vim7 - vm7 - I7 - IVMaj7 - ivm7 - iiim7 - VI7 - iim7 - V7',
    teachingNote:
      'Enseña dominantes secundarios (III7, VI7), II–V secundario hacia el IV (vm7 – I7 → IVMaj7) e intercambio modal emotivo con el ivm7.',
    harmonicSecret:
      'Una clase magistral de bolero sofisticado: usa III7 para visitar el relativo menor (vim7), arma un II–V secundario (vm7 – I7) para brillar en IVMaj7, conmueve con el préstamo menor ivm7 y regresa en cadena elegante por iiim7 – VI7 – iim7 – V7.',
    searchKeywords: [
      'bolero',
      'armando manzanero',
      'clasicos del bolero',
      'intercambio modal',
      'ivm7',
      'dominantes secundarios',
      'ii-v-i',
      'filin',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 4, quality: '7', roman: 'III7' },
      { rootOffset: 9, quality: 'm7', roman: 'vim7' },
      { rootOffset: 7, quality: 'm7', roman: 'vm7' },
      { rootOffset: 0, quality: '7', roman: 'I7' },
      { rootOffset: 5, quality: 'maj7', roman: 'IVMaj7' },
      { rootOffset: 5, quality: 'm7', roman: 'ivm7' },
      { rootOffset: 4, quality: 'm7', roman: 'iiim7' },
      { rootOffset: 9, quality: '7', roman: 'VI7' },
      { rootOffset: 2, quality: 'm7', roman: 'iim7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
];
