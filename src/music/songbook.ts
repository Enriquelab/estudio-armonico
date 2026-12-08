import { StylePreset } from './styles';
import {
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  VoicedNote,
} from './theory';

export type SongGenreId =
  | 'funk'
  | 'jazz'
  | 'gospel'
  | 'worship'
  | 'blues'
  | 'salsa'
  | 'cumbia'
  | 'corrido'
  | 'pentecostal'
  | 'bolero'
  | 'prog-metal'
  | 'gospel-moderno'
  | 'anime-epico'
  | 'anime-fantasia'
  | 'cine-aventura'
  | 'rock-industrial'
  | 'balada-dramatica'
  | 'cancion-mexicana'
  | 'infantil-narrativa'
  | 'regueton-urbano'
  | 'kpop-electronico'
  | 'electronica-edm'
  | 'ambient-videojuegos';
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
  { id: 'prog-metal', label: 'Metal Progresivo / Sinfónico' },
  { id: 'gospel-moderno', label: 'Gospel Moderno' },
  { id: 'anime-epico', label: 'Anime Épico / Acción' },
  { id: 'anime-fantasia', label: 'Anime Fantasía / Orquestal' },
  { id: 'cine-aventura', label: 'Cine / Soundtrack de Aventura' },
  { id: 'rock-industrial', label: 'Rock Industrial' },
  { id: 'balada-dramatica', label: 'Balada Dramática (Power Ballad)' },
  { id: 'cancion-mexicana', label: 'Canción Mexicana / Balada Romántica' },
  { id: 'infantil-narrativa', label: 'Música Infantil Narrativa / Foxtrot' },
  { id: 'regueton-urbano', label: 'Reguetón / Urbano' },
  { id: 'kpop-electronico', label: 'K-Pop / Pop Electrónico' },
  { id: 'electronica-edm', label: 'Electrónica Melódica / EDM' },
  { id: 'ambient-videojuegos', label: 'Ambient / Música de Videojuegos' },
];

export const SONG_GENRE_GROOVE_MAP: Record<SongGenreId, StylePreset['groovePattern']> = {
  funk: 'funk',
  jazz: 'jazz',
  gospel: 'gospel',
  worship: 'worship',
  blues: 'blues',
  salsa: 'salsa',
  cumbia: 'cumbia',
  corrido: 'corrido',
  pentecostal: 'pentecostal',
  bolero: 'bolero',
  'prog-metal': 'anime-epic',
  'gospel-moderno': 'gospel',
  'anime-epico': 'anime-epic',
  'anime-fantasia': 'anime-fantasy',
  'cine-aventura': 'cinema-adventure',
  'rock-industrial': 'industrial-rock',
  'balada-dramatica': 'power-ballad',
  'cancion-mexicana': 'mexican-ballad',
  'infantil-narrativa': 'foxtrot',
  'regueton-urbano': 'reggaeton',
  'kpop-electronico': 'kpop',
  'electronica-edm': 'edm',
  'ambient-videojuegos': 'ambient',
};

export type SongChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | '6'
  | '7'
  | 'm7'
  | 'm6'
  | 'maj7'
  | 'maj7sharp11'
  | 'maj9'
  | 'm7b5'
  | 'dim7'
  | '9'
  | 'm9'
  | '13'
  | '7b9'
  | '7#9'
  | '7alt'
  | 'sus2'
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
  dim: {
    suffix: '°',
    intervals: [0, 3, 6],
    degrees: ['1', 'b3', 'b5'],
    formula: '1 - b3 - b5',
  },
  '6': {
    suffix: '6',
    intervals: [0, 4, 7, 9],
    degrees: ['1', '3', '5', '6'],
    formula: '1 - 3 - 5 - 6',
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
  m6: {
    suffix: 'm6',
    intervals: [0, 3, 7, 9],
    degrees: ['1', 'b3', '5', '6'],
    formula: '1 - b3 - 5 - 6',
  },
  maj7: {
    suffix: 'Maj7',
    intervals: [0, 4, 7, 11],
    degrees: ['1', '3', '5', '7'],
    formula: '1 - 3 - 5 - 7',
  },
  maj7sharp11: {
    suffix: 'Maj7#11',
    intervals: [0, 4, 7, 11, 18],
    degrees: ['1', '3', '5', '7', '#11'],
    formula: '1 - 3 - 5 - 7 - #11',
  },
  maj9: {
    suffix: 'Maj9',
    intervals: [0, 4, 7, 11, 14],
    degrees: ['1', '3', '5', '7', '9'],
    formula: '1 - 3 - 5 - 7 - 9',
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
  sus2: {
    suffix: 'sus2',
    intervals: [0, 2, 7],
    degrees: ['1', '2', '5'],
    formula: '1 - 2 - 5',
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

  // ======================== METAL PROGRESIVO / SINFÓNICO (3) ========================
  {
    id: 'pull-me-under',
    title: 'Pull Me Under',
    artist: 'Dream Theater',
    genre: 'prog-metal',
    genreLabel: 'Metal Progresivo / Sinfónico',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 102,
    progressionTag: 'i - bVIMaj7 - bVIIsus2 - V7sus4',
    teachingNote:
      'Enseña cómo los acordes suspendidos (bVIIsus2 y V7sus4) amplían la atmósfera progresiva antes de resolver a la tónica menor.',
    harmonicSecret:
      'Combina el peso del metal progresivo con arpegios cristalinos: parte de la tónica menor (Em), abre el horizonte con bVIMaj7 (CMaj7) y suspende la tensión mediante Dsus2 y B7sus4 para prolongar el suspenso dramático.',
    searchKeywords: [
      'dream theater',
      'metal progresivo',
      'sinfonico',
      'suspendidos',
      'em',
      'cmaj7',
      'dsus2',
      'b7sus4',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 10, quality: 'sus2', roman: 'bVIIsus2' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
  {
    id: 'sea-of-lies',
    title: 'Sea of Lies',
    artist: 'Symphony X',
    genre: 'prog-metal',
    genreLabel: 'Metal Progresivo / Sinfónico',
    tonicPc: 5, // Fm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 132,
    progressionTag: 'i - bVIMaj7 - bII/1 - V7b9',
    teachingNote:
      'Enseña la fusión neoclásica entre el modo Frigio sobre pedal de tónica (bII/1) y el dominante alterado V7b9 de la Escala Menor Armónica.',
    harmonicSecret:
      'Refleja el sello neoclásico de Symphony X: mantiene la nota pedal de tónica bajo el acorde frigio bII/1 (Gb/F) y descarga toda la tensión hacia el dominante C7b9, evocando la fuerza dramática del barroco orquestal.',
    searchKeywords: [
      'symphony x',
      'metal progresivo',
      'neoclasico',
      'frigio',
      'pedal',
      'fm',
      'gb/f',
      'c7b9',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 1, quality: 'maj', bassOffset: 0, roman: 'bII/1', preferSpelling: 'flat' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'nemo',
    title: 'Nemo',
    artist: 'Nightwish',
    genre: 'prog-metal',
    genreLabel: 'Metal Progresivo / Sinfónico',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 120,
    progressionTag: 'i - bVI - bVIIsus4 - V7',
    teachingNote:
      'Enseña cómo la cadencia épica menor (i – bVI – bVIIsus4) gana impulso teatral al rematar con el dominante mayor V7.',
    harmonicSecret:
      'Une la grandeza coral del metal sinfónico (Dm → Bb → Csus4) con el giro incisivo del dominante mayor A7 (V7), contrastando el color oscuro del modo eólico con la atracción magnética de la sensible Do#.',
    searchKeywords: [
      'nightwish',
      'metal sinfonico',
      'cadencia epica',
      'dm',
      'bb',
      'csus4',
      'a7',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 10, quality: 'sus4', roman: 'bVIIsus4' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },

  // ======================== GOSPEL MODERNO (3) ========================
  {
    id: 'i-smile',
    title: 'I Smile',
    artist: 'Kirk Franklin',
    genre: 'gospel-moderno',
    genreLabel: 'Gospel Moderno',
    tonicPc: 8, // Ab
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 86,
    progressionTag: 'IMaj7 - V7#9/vi - vi9 - IVMaj9',
    teachingNote:
      'Enseña el acorde de paso dominante secundario alterado V7#9/vi para disparar la llegada expresiva al sexto grado menor con novena.',
    harmonicSecret:
      'Arranca con un radiante AbMaj7 e inyecta fuego góspel mediante el dominante secundario alterado C7#9 (V7#9/vi), creando una fricción soul irresistible que aterriza con suavidad sobre Fm9 y DbMaj9.',
    searchKeywords: [
      'kirk franklin',
      'gospel moderno',
      'dominante secundario',
      'acorde de paso',
      'abmaj7',
      'c7#9',
      'fm9',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 4, quality: '7#9', roman: 'V7#9/vi' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
      { rootOffset: 5, quality: 'maj9', roman: 'IVMaj9' },
    ],
  },
  {
    id: 'break-every-chain',
    title: 'Break Every Chain',
    artist: 'Tasha Cobbs',
    genre: 'gospel-moderno',
    genreLabel: 'Gospel Moderno',
    tonicPc: 9, // A
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 72,
    progressionTag: 'vi9 - IVMaj9 - I/3 - V7sus4',
    teachingNote:
      'Enseña cómo enriquecer el ciclo vi – IV – I – V con novenas, primera inversión ascendente (I/3) y suspensión dominante V7sus4.',
    harmonicSecret:
      'Transforma cuatro grados diatónicos en un clímax monumental: viste el vi y el IV con novenas (F#m9, DMaj9), enlaza el bajo por paso conjunto con I/3 (A/C#) y suspende la tercera en E7sus4 para sostener la intensidad coral.',
    searchKeywords: [
      'tasha cobbs',
      'gospel moderno',
      'inversion',
      'v7sus4',
      'f#m9',
      'dmaj9',
      'a/c#',
    ],
    chords: [
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
      { rootOffset: 5, quality: 'maj9', roman: 'IVMaj9' },
      { rootOffset: 0, quality: 'maj', bassOffset: 4, roman: 'I/3' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
  {
    id: 'friend-of-god',
    title: 'Friend of God',
    artist: 'Israel Houghton',
    genre: 'gospel-moderno',
    genreLabel: 'Gospel Moderno',
    tonicPc: 2, // D
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 118,
    progressionTag: 'IMaj7 - vi9 - IVMaj7 - iv6',
    teachingNote:
      'Enseña la cadencia plagal extendida con intercambio modal (IVMaj7 → iv6 → IMaj7) y su conducción cromática descendente interna.',
    harmonicSecret:
      'Cierra el ciclo con la firma armónica del góspel contemporáneo: convierte el cuarto grado mayor (GMaj7) en subdominante menor con sexta (Gm6), trazando una voz interior descendente (Si → Sib → La) cargada de calidez y júbilo.',
    searchKeywords: [
      'israel houghton',
      'gospel moderno',
      'cadencia plagal',
      'intercambio modal',
      'iv6',
      'gm6',
      'dmaj7',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
      { rootOffset: 5, quality: 'maj7', roman: 'IVMaj7' },
      { rootOffset: 5, quality: 'm6', roman: 'iv6', preferSpelling: 'flat' },
    ],
  },

  // ======================== ANIME ÉPICO / ACCIÓN (3) ========================
  {
    id: 'youseebiggirl',
    title: 'YouSeeBIGGIRL/T:T',
    artist: 'Hiroyuki Sawano (Attack on Titan)',
    genre: 'anime-epico',
    genreLabel: 'Anime Épico / Acción',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 128,
    progressionTag: 'i - bVIMaj7 - bVII - V7b9',
    teachingNote:
      'Enseña la cadencia épica menor (i – bVIMaj7 – bVII) potenciada con el dominante trágico V7b9 de la Escala Menor Armónica.',
    harmonicSecret:
      'Edifica la tensión apoteósica característica de Hiroyuki Sawano: eleva el relato desde Dm pasando por la amplitud de BbMaj7 y el empuje heroico de C, para desgarrar el clímax con A7b9 antes de reiniciar.',
    searchKeywords: [
      'hiroyuki sawano',
      'attack on titan',
      'shingeki no kyojin',
      'anime epico',
      'bvi-bvii-i',
      'dm',
      'a7b9',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'girei-pains-theme',
    title: 'Girei (Tema de Pain · Naruto Shippuden)',
    artist: 'Yasuharu Takanashi',
    genre: 'anime-epico',
    genreLabel: 'Anime Épico / Acción',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 112,
    progressionTag: 'bVIMaj7 - bVII - V7/3 - i',
    teachingNote:
      'Enseña el ascenso heroico-trágico con bajo cromático (bVI → bVII → V7/3 → i) sobre la sensible en el bajo.',
    harmonicSecret:
      'Arranca en suspenso sobre bVIMaj7 (CMaj7) y escala paso a paso por bVII (D) hasta la primera inversión del dominante V7/3 (B7/D#), trazando una línea de bajo ascendente (Do → Re → Re# → Mi) de enorme solemnidad coral.',
    searchKeywords: [
      'yasuharu takanashi',
      'naruto',
      'shippuden',
      'pain',
      'anime epico',
      'b7/d#',
      'em',
    ],
    chords: [
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 7, quality: '7', bassOffset: 11, roman: 'V7/3' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
    ],
  },
  {
    id: 'gurenge',
    title: 'Gurenge',
    artist: 'LiSA (Demon Slayer)',
    genre: 'anime-epico',
    genreLabel: 'Anime Épico / Acción',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 135,
    progressionTag: 'bVI - bVII - v7 - i (Camino Real)',
    teachingNote:
      'Enseña la célebre progresión japonesa "Camino Real" (Ōdō Shinkō) en tonalidad menor (bVI – bVII – v7 – i).',
    harmonicSecret:
      'Emplea la fórmula estrella del anime de acción: evita el dominante tradicional y enlaza bVI (C) y bVII (D) a través del quinto grado menor (Bm7) hacia Em, logrando velocidad, emoción épica y un coro inolvidable.',
    searchKeywords: [
      'lisa',
      'demon slayer',
      'kimetsu no yaiba',
      'anime epico',
      'camino real',
      'odo shinko',
      'em',
    ],
    chords: [
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 7, quality: 'm7', roman: 'v7' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
    ],
  },

  // ======================== ANIME FANTASÍA / ORQUESTAL (3) ========================
  {
    id: 'merry-go-round-of-life',
    title: 'Merry-Go-Round of Life',
    artist: 'Joe Hisaishi (El Castillo Ambulante)',
    genre: 'anime-fantasia',
    genreLabel: 'Anime Fantasía / Orquestal',
    tonicPc: 7, // Gm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 106,
    progressionTag: 'i - iv7 - bIIMaj7 (Napolitana) - V7b9',
    teachingNote:
      'Enseña el color cinematográfico de la sexta napolitana extendida (bIIMaj7) resolviendo hacia el dominante V7b9 en tonalidad menor.',
    harmonicSecret:
      'Ilustra la elegancia romántica de Joe Hisaishi: tras establecer Gm y Cm7, desliza la armonía hacia el acorde napolitano bIIMaj7 (AbMaj7) antes del giro clásico V7b9 (D7b9), creando un vals nostálgico y mágico.',
    searchKeywords: [
      'joe hisaishi',
      'studio ghibli',
      'howl',
      'castillo ambulante',
      'napolitana',
      'anime fantasia',
      'gm',
      'abmaj7',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 1, quality: 'maj7', roman: 'bIIMaj7', preferSpelling: 'flat' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'one-summers-day',
    title: "One Summer's Day",
    artist: 'Joe Hisaishi (El Viaje de Chihiro)',
    genre: 'anime-fantasia',
    genreLabel: 'Anime Fantasía / Orquestal',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 84,
    progressionTag: 'IVMaj9 - iv6 - iii7 - vi9',
    teachingNote:
      'Enseña extensiones líricas de novena (IVMaj9, vi9) enlazadas mediante intercambio modal menor (iv6) para crear nostalgia poética.',
    harmonicSecret:
      'Es la esencia sonora de Studio Ghibli: suspende la llegada a la tónica comenzando en FMaj9, conmueve con el préstamo menor Fm6 (bajada cromática La → Lab → Sol) y reposa con delicadeza entre Em7 y Am9.',
    searchKeywords: [
      'joe hisaishi',
      'spirited away',
      'chihiro',
      'studio ghibli',
      'intercambio modal',
      'fmaj9',
      'fm6',
    ],
    chords: [
      { rootOffset: 5, quality: 'maj9', roman: 'IVMaj9' },
      { rootOffset: 5, quality: 'm6', roman: 'iv6', preferSpelling: 'flat' },
      { rootOffset: 4, quality: 'm7', roman: 'iii7' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
    ],
  },
  {
    id: 'voices-yoko-kanno',
    title: 'Voices (Macross Plus)',
    artist: 'Yoko Kanno',
    genre: 'anime-fantasia',
    genreLabel: 'Anime Fantasía / Orquestal',
    tonicPc: 3, // Eb
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 92,
    progressionTag: 'IMaj9 - bVIIMaj7 - IVMaj9 - iv6',
    teachingNote:
      'Enseña la combinación de intercambio modal mixolidio (bVIIMaj7) y subdominante menor (iv6) con extensiones orquestales de novena.',
    harmonicSecret:
      'Muestra el genio orquestal de Yoko Kanno: abre con el brillo amplio de EbMaj9, flota hacia el préstamo mixolidio DbMaj7 (bVIIMaj7) y cierra con el contraste agridulce entre AbMaj9 y Abm6.',
    searchKeywords: [
      'yoko kanno',
      'macross plus',
      'anime fantasia',
      'orquestal',
      'intercambio modal',
      'ebmaj9',
      'dbmaj7',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj9', roman: 'IMaj9' },
      { rootOffset: 10, quality: 'maj7', roman: 'bVIIMaj7' },
      { rootOffset: 5, quality: 'maj9', roman: 'IVMaj9' },
      { rootOffset: 5, quality: 'm6', roman: 'iv6', preferSpelling: 'flat' },
    ],
  },

  // ======================== CINE / SOUNDTRACK DE AVENTURA (3) ========================
  {
    id: 'star-wars-main-theme',
    title: 'Star Wars (Main Theme)',
    artist: 'John Williams',
    genre: 'cine-aventura',
    genreLabel: 'Cine / Soundtrack de Aventura',
    tonicPc: 10, // Bb
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 108,
    progressionTag: 'I - bVII/1 - IV/1 - V7sus4',
    teachingNote:
      'Enseña la fanfarria heroica sobre nota pedal de tónica combinando intercambio modal mixolidio (bVII/1) y suspensión dominante.',
    harmonicSecret:
      'Sostiene un imponente pedal de bajo en Sib mientras los metales alternan la tónica (Bb), el acorde mixolidio bVII/1 (Ab/Bb) y el IV/1 (Eb/Bb), culminando en una suspensión brillante F7sus4 que proyecta aventura galáctica.',
    searchKeywords: [
      'john williams',
      'star wars',
      'cine',
      'soundtrack',
      'aventura',
      'mixolidio',
      'pedal',
      'bb',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 10, quality: 'maj', bassOffset: 0, roman: 'bVII/1' },
      { rootOffset: 5, quality: 'maj', bassOffset: 0, roman: 'IV/1' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
  {
    id: 'hes-a-pirate',
    title: "He's a Pirate",
    artist: 'Hans Zimmer y Klaus Badelt',
    genre: 'cine-aventura',
    genreLabel: 'Cine / Soundtrack de Aventura',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 132,
    progressionTag: 'i - bVI - bIII - V7',
    teachingNote:
      'Enseña la alternancia cinematográfica entre grados mayores del modo menor natural (bVI, bIII) y el regreso incisivo con dominante V7.',
    harmonicSecret:
      'Impulsa la sensación de persecución en alta mar saltando de Dm hacia las tríadas heroicas Bb (bVI) y F (bIII), para luego clavar la tensión en A7 (V7) y relanzar el tema con energía inagotable.',
    searchKeywords: [
      'hans zimmer',
      'klaus badelt',
      'piratas del caribe',
      'cine',
      'soundtrack',
      'aventura',
      'dm',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 3, quality: 'maj', roman: 'bIII' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'concerning-hobbits',
    title: 'Concerning Hobbits',
    artist: 'Howard Shore (El Señor de los Anillos)',
    genre: 'cine-aventura',
    genreLabel: 'Cine / Soundtrack de Aventura',
    tonicPc: 2, // D
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 104,
    progressionTag: 'I2 - IV/1 - V/3 - vi7',
    teachingNote:
      'Enseña el color pastoral cinematográfico mediante acordes abiertos (I2), pedal de tónica (IV/1) y línea de bajo descendente (V/3 → vi7).',
    harmonicSecret:
      'Evoca la calidez de La Comarca abriendo con la luminosidad celta de D2 y el pedal sereno G/D, antes de conducir el bajo por grados conjuntos (Re → Do# → Si) con A/C# hacia la ternura de Bm7.',
    searchKeywords: [
      'howard shore',
      'lord of the rings',
      'senor de los anillos',
      'hobbits',
      'cine',
      'soundtrack',
      'aventura',
    ],
    chords: [
      { rootOffset: 0, quality: 'add2', roman: 'I2' },
      { rootOffset: 5, quality: 'maj', bassOffset: 0, roman: 'IV/1' },
      { rootOffset: 7, quality: 'maj', bassOffset: 11, roman: 'V/3' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
    ],
  },

  // ======================== ROCK INDUSTRIAL (3) ========================
  {
    id: 'closer-nin',
    title: 'Closer',
    artist: 'Nine Inch Nails',
    genre: 'rock-industrial',
    genreLabel: 'Rock Industrial',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 90,
    progressionTag: 'i - bII/1 - bV°7 - V7b9',
    teachingNote:
      'Enseña la tensión mecánica del rock industrial usando choque frigio sobre pedal (bII/1), tritono disminuido (bV°7) y dominante b9.',
    harmonicSecret:
      'Sostiene una atmósfera hipnótica y opresiva al frotar el acorde frigio Bb sobre la nota pedal de La (Bb/A), cortar la armonía con el tritono simétrico Eb°7 y rematar con la aspereza de E7b9.',
    searchKeywords: [
      'nine inch nails',
      'trent reznor',
      'rock industrial',
      'frigio',
      'tritono',
      'cromatico',
      'am',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 1, quality: 'maj', bassOffset: 0, roman: 'bII/1', preferSpelling: 'flat' },
      { rootOffset: 6, quality: 'dim7', roman: 'bV°7', preferSpelling: 'flat' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'du-hast',
    title: 'Du Hast',
    artist: 'Rammstein',
    genre: 'rock-industrial',
    genreLabel: 'Rock Industrial',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 125,
    progressionTag: 'i - bII (Frigio) - bVI - V7b9',
    teachingNote:
      'Enseña el choque de semitono frigio (i → bII) combinado con bVI y V7b9 para lograr un pulso industrial contundente.',
    harmonicSecret:
      'Exprime la dureza del modo Mi Frigio al enfrentar directamente la tónica Em contra F Mayor (medio tono arriba), reforzando la marcha implacable con el bloque de bVI (C) y la tensión cortante de B7b9.',
    searchKeywords: [
      'rammstein',
      'rock industrial',
      'frigio',
      'semitono',
      'em',
      'f',
      'b7b9',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 1, quality: 'maj', roman: 'bII' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'the-beautiful-people',
    title: 'The Beautiful People',
    artist: 'Marilyn Manson',
    genre: 'rock-industrial',
    genreLabel: 'Rock Industrial',
    tonicPc: 2, // Dm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 144,
    progressionTag: 'i - bV° (Tritono) - bII (Frigio) - i',
    teachingNote:
      'Enseña el color disonante del modo Locrio/Frigio combinando el tritono disminuido bV° y la resolución cromática descendente bII → i.',
    harmonicSecret:
      'Su riff inconfundible renuncia a las cadencias tradicionales y construye máxima tensión alrededor del tritono disminuido Ab° (bV°) y el golpe frigio Eb (bII), que cae por semitono de regreso sobre Dm.',
    searchKeywords: [
      'marilyn manson',
      'rock industrial',
      'locrio',
      'frigio',
      'tritono',
      'dm',
      'eb',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 6, quality: 'dim', roman: 'bV°', preferSpelling: 'flat' },
      { rootOffset: 1, quality: 'maj', roman: 'bII', preferSpelling: 'flat' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
    ],
  },

  // ======================== BALADA DRAMÁTICA (POWER BALLAD) (3) ========================
  {
    id: 'love-of-my-life',
    title: 'Love of My Life',
    artist: 'Queen',
    genre: 'balada-dramatica',
    genreLabel: 'Balada Dramática (Power Ballad)',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 78,
    progressionTag: 'I - V7/vi - vi7 - iv7',
    teachingNote:
      'Enseña cómo el dominante secundario V7/vi y el intercambio modal menor iv7 crean un giro dramático inolvidable antes de volver a I.',
    harmonicSecret:
      'Refleja la teatralidad romántica de Freddie Mercury: dispara el dominante secundario E7 hacia Am7 y desgarra el corazón de la frase con el préstamo menor iv7 (Fm7), resolviendo por semitono descendente (Lab → Sol) hacia Do.',
    searchKeywords: [
      'queen',
      'freddie mercury',
      'bohemian rhapsody',
      'balada dramatica',
      'power ballad',
      'intercambio modal',
      'iv7',
      'fm7',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 4, quality: '7', roman: 'V7/vi' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7', preferSpelling: 'flat' },
    ],
  },
  {
    id: 'i-will-always-love-you',
    title: 'I Will Always Love You',
    artist: 'Whitney Houston',
    genre: 'balada-dramatica',
    genreLabel: 'Balada Dramática (Power Ballad)',
    tonicPc: 9, // A
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 68,
    progressionTag: 'I - vi7 - IV2 - V7sus4',
    teachingNote:
      'Enseña la arquitectura de clímax de la power ballad y permite practicar su célebre modulación directa subiendo +2 semitonos en el Transportador.',
    harmonicSecret:
      'Equilibra intimidad y grandeza vocal pasando de A a F#m7, abriendo el registro con D2 y reteniendo la resolución en E7sus4: prueba subir la tonalidad con el botón +1 dos veces durante el loop para revivir su modulación directa.',
    searchKeywords: [
      'whitney houston',
      'dolly parton',
      'balada dramatica',
      'power ballad',
      'modulacion directa',
      'climax',
      'e7sus4',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 5, quality: 'add2', roman: 'IV2' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
  {
    id: 'i-dont-want-to-miss-a-thing',
    title: "I Don't Want to Miss a Thing",
    artist: 'Aerosmith',
    genre: 'balada-dramatica',
    genreLabel: 'Balada Dramática (Power Ballad)',
    tonicPc: 2, // D
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 62,
    progressionTag: 'I - V/3 - vi7 - iv7',
    teachingNote:
      'Enseña la combinación clásica de bajo descendente escalonado (I → V/3 → vi7) con el golpe emocional del intercambio modal iv7.',
    harmonicSecret:
      'Conduce el bajo con suavidad cinematográfica (Re → Do# → Si usando A/C#) y corona la frase con el intercambio modal Gm7 (iv7): ese contraste entre luz mayor y melancolía menor prepara el estallido del estribillo.',
    searchKeywords: [
      'aerosmith',
      'diane warren',
      'balada dramatica',
      'power ballad',
      'intercambio modal',
      'iv7',
      'a/c#',
      'gm7',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'maj', bassOffset: 11, roman: 'V/3' },
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7', preferSpelling: 'flat' },
    ],
  },

  // ======================== CANCIÓN MEXICANA / BALADA ROMÁNTICA (3) ========================
  {
    id: 'querida',
    title: 'Querida',
    artist: 'Juan Gabriel',
    genre: 'cancion-mexicana',
    genreLabel: 'Canción Mexicana / Balada Romántica',
    tonicPc: 9, // A
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 94,
    progressionTag: 'I - #I°7 - ii7 - V7',
    teachingNote:
      'Enseña cómo el acorde disminuido de paso ascendente (#I°7) suaviza con elegancia cromática el enlace entre I y ii7 en la balada mexicana.',
    harmonicSecret:
      'Captura el lirismo inconfundible de Juan Gabriel: inserta A#°7 (#I°7) entre La Mayor y Si menor 7 para hacer caminar el bajo por semitono ascendente (La → La# → Si) antes de desahogar la frase sobre E7.',
    searchKeywords: [
      'juan gabriel',
      'cancion mexicana',
      'balada romantica',
      'disminuido de paso',
      '#i°7',
      'querida',
      'a#dim7',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 1, quality: 'dim7', roman: '#I°7', preferSpelling: 'sharp' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'el-triste',
    title: 'El Triste',
    artist: 'José José (Roberto Cantoral)',
    genre: 'cancion-mexicana',
    genreLabel: 'Canción Mexicana / Balada Romántica',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 72,
    progressionTag: 'i - V7/iv (1ª inv.) - iv7 - V7b9',
    teachingNote:
      'Enseña el uso dramático del dominante secundario invertido V7/iv (A7/C#) hacia el cuarto grado menor y el clímax con V7b9.',
    harmonicSecret:
      'Obra cumbre de Roberto Cantoral en la voz de José José: transforma la tónica Am en el dominante secundario invertido A7/C# para conducir el bajo hacia Dm7 (La → Do# → Re) y coronar el drama con E7b9.',
    searchKeywords: [
      'jose jose',
      'roberto cantoral',
      'el triste',
      'cancion mexicana',
      'balada romantica',
      'dominante secundario',
      'e7b9',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 0, quality: '7', bassOffset: 4, roman: 'V7/iv' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'la-incondicional',
    title: 'La Incondicional',
    artist: 'Luis Miguel (Juan Carlos Calderón)',
    genre: 'cancion-mexicana',
    genreLabel: 'Canción Mexicana / Balada Romántica',
    tonicPc: 3, // Eb
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 74,
    progressionTag: 'IMaj7 - V7/vi - vi9 - IVMaj7',
    teachingNote:
      'Enseña el giro romántico con dominante secundario V7/vi hacia el relativo menor con novena (vi9) y apertura sobre IVMaj7.',
    harmonicSecret:
      'Sello orquestal de Juan Carlos Calderón para Luis Miguel: rompe la calma de EbMaj7 con el dominante secundario G7 (V7/vi), cuya sensible Si natural empuja con pasión hacia Cm9 y la amplitud luminosa de AbMaj7.',
    searchKeywords: [
      'luis miguel',
      'juan carlos calderon',
      'la incondicional',
      'cancion mexicana',
      'balada romantica',
      'dominante secundario',
      'cm9',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 4, quality: '7', roman: 'V7/vi' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
      { rootOffset: 5, quality: 'maj7', roman: 'IVMaj7' },
    ],
  },

  // ======================== MÚSICA INFANTIL NARRATIVA / FOXTROT (3) ========================
  {
    id: 'el-raton-vaquero',
    title: 'El Ratón Vaquero',
    artist: 'Francisco Gabilondo Soler "Cri-Crí"',
    genre: 'infantil-narrativa',
    genreLabel: 'Música Infantil Narrativa / Foxtrot',
    tonicPc: 0, // C
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 124,
    progressionTag: 'I6 - V7/ii - V7/V - V7 (Foxtrot)',
    teachingNote:
      'Enseña la cadena juguetona de dominantes secundarios por ciclo de quintas (I6 → VI7 → II7 → V7) clásica del foxtrot y el ragtime.',
    harmonicSecret:
      'Refleja el ingenio teatral de Cri-Crí: parte de un alegre C6 y encadena tres dominantes en cascada (A7 → D7 → G7), impulsando el relato con picardía y un bajo caminante inconfundible.',
    searchKeywords: [
      'cri-cri',
      'cri cri',
      'francisco gabilondo soler',
      'raton vaquero',
      'foxtrot',
      'infantil',
      'dominantes secundarios',
    ],
    chords: [
      { rootOffset: 0, quality: '6', roman: 'I6' },
      { rootOffset: 9, quality: '7', roman: 'V7/ii' },
      { rootOffset: 2, quality: '7', roman: 'V7/V' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'la-patita',
    title: 'La Patita',
    artist: 'Francisco Gabilondo Soler "Cri-Crí"',
    genre: 'infantil-narrativa',
    genreLabel: 'Música Infantil Narrativa / Foxtrot',
    tonicPc: 5, // F
    keyMode: 'major',
    originalPreferFlats: true,
    defaultBpm: 112,
    progressionTag: 'I6 - #I°7 - ii7 - V7',
    teachingNote:
      'Enseña el cromatismo narrativo con acorde disminuido de paso (#I°7) enlazado al giro II–V del foxtrot tradicional.',
    harmonicSecret:
      'Imita los pasos apresurados de La Patita rumbo al mercado: el acorde disminuido cromático F#°7 (#I°7) desliza el bajo medio tono arriba desde F6 hacia el clásico II–V (Gm7 → C7) lleno de humor musical.',
    searchKeywords: [
      'cri-cri',
      'cri cri',
      'francisco gabilondo soler',
      'la patita',
      'foxtrot',
      'infantil',
      'cromatico',
      'disminuido',
    ],
    chords: [
      { rootOffset: 0, quality: '6', roman: 'I6' },
      { rootOffset: 1, quality: 'dim7', roman: '#I°7', preferSpelling: 'sharp' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7', roman: 'V7' },
    ],
  },
  {
    id: 'caminito-de-la-escuela',
    title: 'Caminito de la Escuela',
    artist: 'Francisco Gabilondo Soler "Cri-Crí"',
    genre: 'infantil-narrativa',
    genreLabel: 'Música Infantil Narrativa / Foxtrot',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 118,
    progressionTag: 'I - I/3 - IV - #IV°7',
    teachingNote:
      'Enseña el bajo caminante ascendente (I → I/3 → IV → #IV°7) que genera movimiento continuo y alegría narrativa.',
    harmonicSecret:
      'Dibuja el desfile de los animalitos con una línea de bajo ascendente impecable (Sol → Si → Do → Do#): la primera inversión G/B suaviza el arranque y el acorde disminuido C#°7 (#IV°7) empuja de vuelta hacia el dominante.',
    searchKeywords: [
      'cri-cri',
      'cri cri',
      'francisco gabilondo soler',
      'caminito de la escuela',
      'foxtrot',
      'infantil',
      'bajo caminante',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 0, quality: 'maj', bassOffset: 4, roman: 'I/3' },
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
      { rootOffset: 6, quality: 'dim7', roman: '#IV°7', preferSpelling: 'sharp' },
    ],
  },

  // ======================== REGUETÓN / URBANO (3) ========================
  {
    id: 'dakiti',
    title: 'Dákiti',
    artist: 'Bad Bunny y Jhayco',
    genre: 'regueton-urbano',
    genreLabel: 'Reguetón / Urbano',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 110,
    progressionTag: 'i7 - bVIMaj7 - iv7 - v7 (Eólico)',
    teachingNote:
      'Enseña el ciclo menor eólico con cuatríadas diatónicas sin dominante mayor, base del sonido atmosférico del reguetón contemporáneo.',
    harmonicSecret:
      'Marca la estética nocturna del urbano moderno: sustituye el dominante clásico por v7 (Bm7) y encadena Em7 → CMaj7 → Am7 → Bm7, logrando un ciclo hipnótico y envolvente sobre la síncopa del dembow.',
    searchKeywords: [
      'bad bunny',
      'jhayco',
      'dakiti',
      'regueton',
      'urbano',
      'eolico',
      'dembow',
      'em7',
    ],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 5, quality: 'm7', roman: 'iv7' },
      { rootOffset: 7, quality: 'm7', roman: 'v7' },
    ],
  },
  {
    id: 'gasolina',
    title: 'Gasolina',
    artist: 'Daddy Yankee',
    genre: 'regueton-urbano',
    genreLabel: 'Reguetón / Urbano',
    tonicPc: 5, // Fm
    keyMode: 'minor',
    originalPreferFlats: true,
    defaultBpm: 96,
    progressionTag: 'i - bII (Frigio) - i - V7b9',
    teachingNote:
      'Enseña la tensión rítmico-armónica del modo Frigio (i ↔ bII) rematada con el filo del dominante V7b9.',
    harmonicSecret:
      'Demuestra que la fuerza del reguetón clásico está en la fricción de semitono: alterna Fm con el grado frigio Gb (bII) y descarga tensión con C7b9 para encender el golpe percusivo del dembow.',
    searchKeywords: [
      'daddy yankee',
      'gasolina',
      'regueton',
      'urbano',
      'frigio',
      'dembow',
      'fm',
      'gb',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 1, quality: 'maj', roman: 'bII', preferSpelling: 'flat' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'mi-gente',
    title: 'Mi Gente',
    artist: 'J Balvin y Willy William',
    genre: 'regueton-urbano',
    genreLabel: 'Reguetón / Urbano',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 105,
    progressionTag: 'i - bII (Frigio) - bVII - i',
    teachingNote:
      'Enseña el cruce modal entre el grado frigio bII y el grado eólico bVII alrededor de la tónica menor.',
    harmonicSecret:
      'Enmarca la tónica Am entre sus dos vecinos más expresivos: el exótico semitono superior Bb (bII frigio) y el impulso bailable de G (bVII), creando un bucle magnético que funciona al instante en la pista.',
    searchKeywords: [
      'j balvin',
      'willy william',
      'mi gente',
      'regueton',
      'urbano',
      'frigio',
      'eolico',
      'am',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 1, quality: 'maj', roman: 'bII', preferSpelling: 'flat' },
      { rootOffset: 10, quality: 'maj', roman: 'bVII' },
      { rootOffset: 0, quality: 'min', roman: 'i' },
    ],
  },

  // ======================== K-POP / POP ELECTRÓNICO (3) ========================
  {
    id: 'dynamite-bts',
    title: 'Dynamite',
    artist: 'BTS',
    genre: 'kpop-electronico',
    genreLabel: 'K-Pop / Pop Electrónico',
    tonicPc: 4, // E
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 114,
    progressionTag: 'vi7 - ii7 - V7sus4 - IMaj7',
    teachingNote:
      'Enseña el ciclo disco-K-Pop por cuartas (vi7 → ii7 → V7sus4 → IMaj7) y su explosiva modulación de +1 semitono en el coro final.',
    harmonicSecret:
      'Despliega un brillo disco irresistible moviéndose por cuartas desde C#m7 hasta EMaj7 pasando por la suspensión B7sus4: pulsa +1 en el Transportador durante el loop para recrear el famoso salto de tonalidad del último estribillo.',
    searchKeywords: [
      'bts',
      'dynamite',
      'k-pop',
      'kpop',
      'pop electronico',
      'modulacion',
      'disco',
      'c#m7',
    ],
    chords: [
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 2, quality: 'm7', roman: 'ii7' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
    ],
  },
  {
    id: 'how-you-like-that',
    title: 'How You Like That',
    artist: 'BLACKPINK',
    genre: 'kpop-electronico',
    genreLabel: 'K-Pop / Pop Electrónico',
    tonicPc: 11, // Bm
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 130,
    progressionTag: 'i - bII (Frigio) - bVI - V7b9',
    teachingNote:
      'Enseña el contraste teatral del K-Pop moderno usando el acorde prestado frigio bII y el giro dramático bVI → V7b9.',
    harmonicSecret:
      'Combina actitud feroz y producción pop de precisión: abre con el golpe frigio de semitono (Bm → C) y dispara la caída hacia G y F#7b9 para maximizar el impacto del drop.',
    searchKeywords: [
      'blackpink',
      'how you like that',
      'k-pop',
      'kpop',
      'pop electronico',
      'frigio',
      'bm',
      'f#7b9',
    ],
    chords: [
      { rootOffset: 0, quality: 'min', roman: 'i' },
      { rootOffset: 1, quality: 'maj', roman: 'bII' },
      { rootOffset: 8, quality: 'maj', roman: 'bVI' },
      { rootOffset: 7, quality: '7b9', roman: 'V7b9' },
    ],
  },
  {
    id: 'ditto-newjeans',
    title: 'Ditto',
    artist: 'NewJeans',
    genre: 'kpop-electronico',
    genreLabel: 'K-Pop / Pop Electrónico',
    tonicPc: 9, // A
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 134,
    progressionTag: 'ii9 - V13 - IMaj9 - vi9',
    teachingNote:
      'Enseña cómo el K-Pop contemporáneo adopta extensiones jazz/R&B (ii9 → V13 → IMaj9 → vi9) para sonar nostálgico y sofisticado.',
    harmonicSecret:
      'Viste una cadencia II–V–I–vi con novenas y trecenas aterciopeladas (Bm9 → E13 → AMaj9 → F#m9): sus voces superiores apenas se mueven, creando el aura etérea y retrofuturista insignia de NewJeans.',
    searchKeywords: [
      'newjeans',
      'ditto',
      'k-pop',
      'kpop',
      'pop electronico',
      'ii-v-i',
      'r&b',
      'e13',
    ],
    chords: [
      { rootOffset: 2, quality: 'm9', roman: 'ii9' },
      { rootOffset: 7, quality: '13', roman: 'V13' },
      { rootOffset: 0, quality: 'maj9', roman: 'IMaj9' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
    ],
  },

  // ======================== ELECTRÓNICA MELÓDICA / EDM (3) ========================
  {
    id: 'faded-alan-walker',
    title: 'Faded',
    artist: 'Alan Walker',
    genre: 'electronica-edm',
    genreLabel: 'Electrónica Melódica / EDM',
    tonicPc: 6, // F#
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 90,
    progressionTag: 'vi - IV - I - V',
    teachingNote:
      'Enseña la rueda emotiva más famosa del EDM melódico (vi – IV – I – V) y cómo equilibra melancolía menor con apertura triunfal.',
    harmonicSecret:
      'Es la plantilla dorada de la electrónica melódica: arranca en el relativo menor (D#m) para atrapar la nostalgia, eleva la luz con B y F#, y deja la energía en suspensión sobre C# antes de reiniciar el ciclo.',
    searchKeywords: [
      'alan walker',
      'faded',
      'edm',
      'electronica melodica',
      'vi-iv-i-v',
      'd#m',
      'f#',
    ],
    chords: [
      { rootOffset: 9, quality: 'min', roman: 'vi' },
      { rootOffset: 5, quality: 'maj', roman: 'IV' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'maj', roman: 'V' },
    ],
  },
  {
    id: 'ignite-k391-alan-walker',
    title: 'Ignite',
    artist: 'K-391 y Alan Walker',
    genre: 'electronica-edm',
    genreLabel: 'Electrónica Melódica / EDM',
    tonicPc: 9, // Am
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 128,
    progressionTag: 'i7 - bVIMaj7 - bIII2 - bVIIsus4',
    teachingNote:
      'Enseña cómo enriquecer la rueda menor EDM con séptimas, novena añadida (bIII2) y suspensión (bVIIsus4) para drops con conducción fluida.',
    harmonicSecret:
      'Conecta los cuatro compases del drop mediante notas comunes en el registro agudo: Am7, FMaj7, C2 y Gsus4 mantienen un brillo continuo en los sintetizadores mientras el bajo impulsa la euforia melódica.',
    searchKeywords: [
      'k-391',
      'alan walker',
      'ignite',
      'edm',
      'electronica melodica',
      'drop',
      'am7',
      'gsus4',
    ],
    chords: [
      { rootOffset: 0, quality: 'm7', roman: 'i7' },
      { rootOffset: 8, quality: 'maj7', roman: 'bVIMaj7' },
      { rootOffset: 3, quality: 'add2', roman: 'bIII2' },
      { rootOffset: 10, quality: 'sus4', roman: 'bVIIsus4' },
    ],
  },
  {
    id: 'wake-me-up-avicii',
    title: 'Wake Me Up',
    artist: 'Avicii',
    genre: 'electronica-edm',
    genreLabel: 'Electrónica Melódica / EDM',
    tonicPc: 2, // D
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 124,
    progressionTag: 'vi7 - IV2 - I - V/3',
    teachingNote:
      'Enseña la rueda vi – IV – I – V modernizada con IV2 y la inversión V/3 (A/C#) para enlazar el regreso al relativo menor por grado conjunto.',
    harmonicSecret:
      'Fusiona la calidez del folk acústico con la energía del progressive house: la inversión A/C# (V/3) en el cuarto compás crea una bajada melódica irresistible en el bajo (Do# → Si) que relanza el himno.',
    searchKeywords: [
      'avicii',
      'wake me up',
      'edm',
      'electronica melodica',
      'vi-iv-i-v',
      'bm7',
      'a/c#',
    ],
    chords: [
      { rootOffset: 9, quality: 'm7', roman: 'vi7' },
      { rootOffset: 5, quality: 'add2', roman: 'IV2' },
      { rootOffset: 0, quality: 'maj', roman: 'I' },
      { rootOffset: 7, quality: 'maj', bassOffset: 11, roman: 'V/3' },
    ],
  },

  // ======================== AMBIENT / MÚSICA DE VIDEOJUEGOS (3) ========================
  {
    id: 'sweden-minecraft',
    title: 'Sweden (Minecraft)',
    artist: 'C418',
    genre: 'ambient-videojuegos',
    genreLabel: 'Ambient / Música de Videojuegos',
    tonicPc: 9, // A
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 66,
    progressionTag: 'IMaj7 - vi9 - IVMaj7#11 - V7sus4',
    teachingNote:
      'Enseña la armonía contemplativa de videojuegos mediante voicings abiertos, color lidio en el cuarto grado (IVMaj7#11) y suspensión sin prisa.',
    harmonicSecret:
      'Evoca la paz melancólica de Minecraft dejando respirar cada resonancia: el acorde lidio DMaj7#11 ilumina suavemente el centro de la frase y E7sus4 evita la urgencia del dominante clásico para mantener la calma.',
    searchKeywords: [
      'c418',
      'minecraft',
      'sweden',
      'wet hands',
      'ambient',
      'videojuegos',
      'lidio',
      'dmaj7#11',
    ],
    chords: [
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
      { rootOffset: 9, quality: 'm9', roman: 'vi9' },
      { rootOffset: 5, quality: 'maj7sharp11', roman: 'IVMaj7#11' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
  {
    id: 'zeldas-lullaby',
    title: "Zelda's Lullaby",
    artist: 'Koji Kondo (The Legend of Zelda)',
    genre: 'ambient-videojuegos',
    genreLabel: 'Ambient / Música de Videojuegos',
    tonicPc: 7, // G
    keyMode: 'major',
    originalPreferFlats: false,
    defaultBpm: 88,
    progressionTag: 'IVMaj7#11 - iii7 - ii9 - IMaj7',
    teachingNote:
      'Enseña la apertura en sonoridad lidia (IVMaj7#11) seguida de un descenso diatónico escalonado (iii7 → ii9 → IMaj7) de carácter mágico.',
    harmonicSecret:
      'Pinta el encanto atemporal de Hyrule comenzando en el brillo flotante de CMaj7#11 (con el Fa# suspendido en la parte superior) para descender suavemente por grados conjuntos hasta reposar en GMaj7.',
    searchKeywords: [
      'koji kondo',
      'zelda',
      'zeldas lullaby',
      'ambient',
      'videojuegos',
      'lidio',
      'cmaj7#11',
    ],
    chords: [
      { rootOffset: 5, quality: 'maj7sharp11', roman: 'IVMaj7#11' },
      { rootOffset: 4, quality: 'm7', roman: 'iii7' },
      { rootOffset: 2, quality: 'm9', roman: 'ii9' },
      { rootOffset: 0, quality: 'maj7', roman: 'IMaj7' },
    ],
  },
  {
    id: 'to-zanarkand',
    title: 'To Zanarkand',
    artist: 'Nobuo Uematsu (Final Fantasy X)',
    genre: 'ambient-videojuegos',
    genreLabel: 'Ambient / Música de Videojuegos',
    tonicPc: 4, // Em
    keyMode: 'minor',
    originalPreferFlats: false,
    defaultBpm: 76,
    progressionTag: 'i9 - bVIMaj7#11 - iv9 - V7sus4',
    teachingNote:
      'Enseña el lirismo contemplativo en modo menor combinando novenas abiertas (i9, iv9), color lidio sobre bVI (bVIMaj7#11) y suspensión V7sus4.',
    harmonicSecret:
      'Obra maestra del piano en videojuegos: envuelve Mi menor en novenas translúcidas (Em9, Am9), suspende el tiempo con el destello lidio de CMaj7#11 y deja la frase flotando en B7sus4 con emoción serena.',
    searchKeywords: [
      'nobuo uematsu',
      'final fantasy',
      'to zanarkand',
      'ambient',
      'videojuegos',
      'lidio',
      'em9',
      'cmaj7#11',
    ],
    chords: [
      { rootOffset: 0, quality: 'm9', roman: 'i9' },
      { rootOffset: 8, quality: 'maj7sharp11', roman: 'bVIMaj7#11' },
      { rootOffset: 5, quality: 'm9', roman: 'iv9' },
      { rootOffset: 7, quality: '7sus4', roman: 'V7sus4' },
    ],
  },
];
