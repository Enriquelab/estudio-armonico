import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  midiToToneName,
  ROOT_OPTIONS,
  VoicedNote,
} from './theory';

export type MasterCategoryId =
  | 'fundamentales'
  | 'modos-griegos'
  | 'jazz-avanzado'
  | 'pentatonicas-simetricas';

export interface MasterCategoryMeta {
  id: MasterCategoryId;
  label: string;
  subtitle: string;
}

export const MASTER_CATEGORIES: MasterCategoryMeta[] = [
  {
    id: 'fundamentales',
    label: 'Fundamentales',
    subtitle: 'Las 4 escalas pilares de la armonía tonal',
  },
  {
    id: 'modos-griegos',
    label: 'Modos Griegos (7)',
    subtitle: 'Los 7 colores diatónicos derivados de la escala mayor',
  },
  {
    id: 'jazz-avanzado',
    label: 'Jazz Avanzado',
    subtitle: 'Modos principales de la Menor Melódica y la Menor Armónica',
  },
  {
    id: 'pentatonicas-simetricas',
    label: 'Pentatónicas, Blues y Simétricas',
    subtitle: '6 escalas clave de improvisación, blues y color simétrico',
  },
];

export interface MasterScaleDefinition {
  id: string;
  name: string;
  shortName: string;
  category: MasterCategoryId;
  parentOrigin?: string; // ej. "IV de Menor Melódica"
  intervals: number[]; // exact 7 pitch offsets in semitones [0..11]
  characteristicNote: string;
  practicalUse: string;
  characteristicChordsSummary: string;
  characteristicDegreeIndices: number[]; // 0-based indices highlighted in modal views
  isModalView: boolean;
}

export const MASTER_SCALES: MasterScaleDefinition[] = [
  // ==================== FUNDAMENTALES (4) ====================
  {
    id: 'mayor-jonica',
    name: 'Mayor (Jónica)',
    shortName: 'Mayor (Jónica)',
    category: 'fundamentales',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    characteristicNote: '4ª justa y 7ª mayor (sensible que resuelve a la tónica)',
    practicalUse: 'Pop, clásico, balada, worship, jazz estándar y música popular occidental.',
    characteristicChordsSummary: 'IMaj7, IVMaj7 y V7 (trípode tonal principal)',
    characteristicDegreeIndices: [0, 3, 4],
    isModalView: false,
  },
  {
    id: 'menor-natural-eolica',
    name: 'Menor Natural (Eólica)',
    shortName: 'Menor Natural (Eólica)',
    category: 'fundamentales',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    characteristicNote: 'b3, b6 y b7 (sin sensible alterada, carácter melancólico)',
    practicalUse: 'Rock, pop melancólico, cumbia, salsa moderna y bandas sonoras emotivas.',
    characteristicChordsSummary: 'im7, bVIMaj7 y bVII7 (cadencia eólica sin dominante mayor)',
    characteristicDegreeIndices: [0, 5, 6],
    isModalView: false,
  },
  {
    id: 'menor-armonica',
    name: 'Menor Armónica',
    shortName: 'Menor Armónica',
    category: 'fundamentales',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    characteristicNote: '7ª mayor natural (sensible) junto a la b6 — salto exótico de 2ª aumentada',
    practicalUse: 'Bolero, salsa clásica, tango, corito pentecostal, flamenco y jazz menor.',
    characteristicChordsSummary: 'imMaj7, ivm7#11, V7b9 y viidim7',
    characteristicDegreeIndices: [0, 3, 4, 6],
    isModalView: false,
  },
  {
    id: 'menor-melodica',
    name: 'Menor Melódica (Jazz Minor)',
    shortName: 'Menor Melódica',
    category: 'fundamentales',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    characteristicNote: '3ª menor (b3) combinada con 6ª mayor y 7ª mayor luminosas',
    practicalUse: 'Jazz moderno, fusión, neo-soul, cine contemporáneo y rearmonización.',
    characteristicChordsSummary: 'imMaj7, IV7#11 (Lidio Dominante) y VII7alt',
    characteristicDegreeIndices: [0, 3, 6],
    isModalView: false,
  },

  // ==================== MODOS GRIEGOS (7) ====================
  {
    id: 'modo-jonico',
    name: 'Modo Jónico',
    shortName: 'Jónico',
    category: 'modos-griegos',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    characteristicNote: '4ª justa natural (evita el brillo lidio y define la estabilidad mayor)',
    practicalUse: 'Pop luminoso, música coral, cine optimista y baladas clásicas.',
    characteristicChordsSummary: 'IMaj7 y IVMaj7 (más V7 para resolver)',
    characteristicDegreeIndices: [0, 3, 4],
    isModalView: true,
  },
  {
    id: 'modo-dorico',
    name: 'Modo Dórico',
    shortName: 'Dórico',
    category: 'modos-griegos',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    characteristicNote: '6ª mayor natural (ilumina el acorde menor sin perder groove)',
    practicalUse: 'Funk, latin jazz, rock psicodélico, neo-soul y fusión (ej. Santana, Daft Punk).',
    characteristicChordsSummary: 'im7 y IV7 (o iim7) — el famoso vaivén i7–IV7',
    characteristicDegreeIndices: [0, 1, 3],
    isModalView: true,
  },
  {
    id: 'modo-frigio',
    name: 'Modo Frigio',
    shortName: 'Frigio',
    category: 'modos-griegos',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    characteristicNote: '2ª menor (b2) inmediatamente a un semitono de la tónica',
    practicalUse: 'Flamenco, metal sinfónico, trap oscuro, cine de suspenso y música árabe.',
    characteristicChordsSummary: 'im7 y bIIMaj7 (más viim7 en cadencia frigia)',
    characteristicDegreeIndices: [0, 1, 6],
    isModalView: true,
  },
  {
    id: 'modo-lidio',
    name: 'Modo Lidio',
    shortName: 'Lidio',
    category: 'modos-griegos',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    characteristicNote: '4ª aumentada (#4 / #11) que elimina toda nota a evitar sobre el I',
    practicalUse: 'Cine fantástico y épico (John Williams), jazz modal, rock progresivo y ambient.',
    characteristicChordsSummary: 'IMaj7#11 y II7 (tríada mayor un tono arriba de la tónica)',
    characteristicDegreeIndices: [0, 1, 6],
    isModalView: true,
  },
  {
    id: 'modo-mixolidio',
    name: 'Modo Mixolidio',
    shortName: 'Mixolidio',
    category: 'modos-griegos',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    characteristicNote: '7ª menor (b7) sobre tríada mayor — sonoridad dominante relajada',
    practicalUse: 'Rock clásico, blues-rock, funk, folk celta y jam sessions modales.',
    characteristicChordsSummary: 'I7, bVIIMaj7 y vm7 (progresión I – bVII – IV)',
    characteristicDegreeIndices: [0, 4, 6],
    isModalView: true,
  },
  {
    id: 'modo-eolico',
    name: 'Modo Eólico',
    shortName: 'Eólico',
    category: 'modos-griegos',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    characteristicNote: '6ª menor (b6) melancólica que contrasta con el modo Dórico',
    practicalUse: 'Pop épico menor, baladas, rock alternativo, cine dramático y cumbia.',
    characteristicChordsSummary: 'im7, ivm7, bVIMaj7 y bVII7',
    characteristicDegreeIndices: [0, 3, 5],
    isModalView: true,
  },
  {
    id: 'modo-locrio',
    name: 'Modo Locrio',
    shortName: 'Locrio',
    category: 'modos-griegos',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    characteristicNote: '5ª disminuida (b5) junto a b2 — sin quinta justa, máxima inestabilidad',
    practicalUse: 'Suspenso cinematográfico, metal técnico y acordes semidisminuidos (iiø7) en jazz.',
    characteristicChordsSummary: 'im7b5, bIIMaj7 y bvm7',
    characteristicDegreeIndices: [0, 1, 4],
    isModalView: true,
  },

  // ==================== JAZZ AVANZADO (7) ====================
  {
    id: 'lidio-aumentado',
    name: 'Lidio Aumentado',
    shortName: 'Lidio Aumentado',
    category: 'jazz-avanzado',
    parentOrigin: 'III modo de Menor Melódica',
    intervals: [0, 2, 4, 6, 8, 9, 11],
    characteristicNote: '4ª aumentada (#4) + 5ª aumentada (#5) — color etéreo y onírico',
    practicalUse: 'Jazz contemporáneo, cine de ciencia ficción, impresionismo y rearmonización de IMaj7.',
    characteristicChordsSummary: 'IMaj7#5 (tónica aumentada) y II7#11',
    characteristicDegreeIndices: [0, 1],
    isModalView: true,
  },
  {
    id: 'lidio-dominante',
    name: 'Lidio Dominante (Lidio b7)',
    shortName: 'Lidio Dominante',
    category: 'jazz-avanzado',
    parentOrigin: 'IV modo de Menor Melódica',
    intervals: [0, 2, 4, 6, 7, 9, 10],
    characteristicNote: '4ª aumentada (#11) sobre dominante 7 — tensión brillante sin fricción',
    practicalUse: 'Sustitutos tritonales (bII7), jazz fusión, funk sofisticado y temas de cine/TV.',
    characteristicChordsSummary: 'I7#11 (I13#11) y II7',
    characteristicDegreeIndices: [0, 1, 4],
    isModalView: true,
  },
  {
    id: 'mixolidio-b6',
    name: 'Mixolidio b6 (Hindú)',
    shortName: 'Mixolidio b6',
    category: 'jazz-avanzado',
    parentOrigin: 'V modo de Menor Melódica',
    intervals: [0, 2, 4, 5, 7, 8, 10],
    characteristicNote: '6ª menor (b6 / b13) sobre un dominante mayor — nostalgia luminosa',
    practicalUse: 'Dominantes hacia tonalidad mayor o menor (V7b13), cine romántico y bolero jazz.',
    characteristicChordsSummary: 'I7b13, ivmMaj7 y bVIIMaj7#5',
    characteristicDegreeIndices: [0, 3, 5],
    isModalView: true,
  },
  {
    id: 'locrio-nat2',
    name: 'Locrio #2 (Locrio ♮2)',
    shortName: 'Locrio #2',
    category: 'jazz-avanzado',
    parentOrigin: 'VI modo de Menor Melódica',
    intervals: [0, 2, 3, 5, 6, 8, 10],
    characteristicNote: '9ª mayor natural (♮2) sobre acorde semidisminuido — elimina el choque de b9',
    practicalUse: 'Acorde iiø7 en cadencias II–V–i menores de jazz moderno y bossa nova.',
    characteristicChordsSummary: 'im9b5 (m7b5 con 9ª limpia) y bIIImMaj7',
    characteristicDegreeIndices: [0, 2],
    isModalView: true,
  },
  {
    id: 'alterado-superlocrio',
    name: 'Alterado / Superlocrio',
    shortName: 'Alterado (Superlocrio)',
    category: 'jazz-avanzado',
    parentOrigin: 'VII modo de Menor Melódica',
    intervals: [0, 1, 3, 4, 6, 8, 10],
    characteristicNote: 'Todas las tensiones alteradas a la vez: b9, #9, b5 (#11) y b13',
    practicalUse: 'Dominante V7alt en jazz bebop, góspel moderno y rearmonización de máxima tensión.',
    characteristicChordsSummary: 'I7alt (resuelve con magnetismo a tónica una cuarta arriba)',
    characteristicDegreeIndices: [0, 1],
    isModalView: true,
  },
  {
    id: 'frigio-dominante',
    name: 'Frigio Dominante (Mixolidio b9 b13)',
    shortName: 'Frigio Dominante',
    category: 'jazz-avanzado',
    parentOrigin: 'V modo de Menor Armónica',
    intervals: [0, 1, 4, 5, 7, 8, 10],
    characteristicNote: 'b2 (b9) + 3ª mayor natural + b6 (b13) — sonoridad flamenca y oriental',
    practicalUse: 'Flamenco, salsa, música klezmer/árabe, metal neoclásico y V7b9 en jazz menor.',
    characteristicChordsSummary: 'I7b9 (I7b9b13) y bIIMaj7',
    characteristicDegreeIndices: [0, 1, 6],
    isModalView: true,
  },
  {
    id: 'lidio-sharp2',
    name: 'Lidio #2',
    shortName: 'Lidio #2',
    category: 'jazz-avanzado',
    parentOrigin: 'VI modo de Menor Armónica',
    intervals: [0, 3, 4, 6, 7, 9, 11],
    characteristicNote: '2ª aumentada (#2 / #9) junto a #4 — brillo místico y exótico',
    practicalUse: 'Jazz modal moderno, bandas sonoras fantásticas y acordes bVIMaj7 en tonalidad menor.',
    characteristicChordsSummary: 'IMaj7#9#11 y viim7#11',
    characteristicDegreeIndices: [0, 1, 6],
    isModalView: true,
  },
];

export type MasterColumnKey = 'triada' | 'septima' | 'novena' | 'oncena' | 'trecena';

export interface MasterChordCell {
  id: string;
  column: MasterColumnKey;
  symbol: string; // e.g., "CMaj11"
  displayText: string; // e.g., "(CMaj11)" when hasAvoidNote
  hasAvoidNote: boolean;
  avoidReasons: string[]; // exact explanation(s) of which note clashes against which core tone
  formula: string;
  notes: VoicedNote[];
}

export interface MasterHarmonyRow {
  degreeIndex: number; // 0..6
  romanBase: string; // e.g. "I", "ii", "iv", "bII", "vii°"
  rootSymbol: string;
  rootBaseLetter: BaseLetter;
  rootIsAccidental: boolean;
  isCharacteristic: boolean;
  cells: Record<MasterColumnKey, MasterChordCell>;
  availableTensions: string; // e.g. "9, #11, 13" or "—"
}

const LETTERS_CYCLE: BaseLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PC: Record<BaseLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const SHARP_POOL = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_POOL = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];
const MAJOR_REF_INTERVALS = [0, 2, 4, 5, 7, 9, 11];

function spellScaleNote(
  targetPc: number,
  expectedLetter: BaseLetter,
  preferFlats: boolean
): { displayName: string; baseLetter: BaseLetter; isAccidental: boolean } {
  const nat = NATURAL_PC[expectedLetter];
  const diff = (targetPc - nat + 12) % 12;

  if (diff === 0) {
    return { displayName: expectedLetter, baseLetter: expectedLetter, isAccidental: false };
  }
  if (diff === 1 && expectedLetter !== 'E' && expectedLetter !== 'B') {
    return { displayName: `${expectedLetter}#`, baseLetter: expectedLetter, isAccidental: true };
  }
  if (diff === 11 && expectedLetter !== 'F' && expectedLetter !== 'C') {
    return { displayName: `${expectedLetter}b`, baseLetter: expectedLetter, isAccidental: true };
  }

  const fb = preferFlats ? FLAT_POOL[targetPc] : SHARP_POOL[targetPc];
  return {
    displayName: fb,
    baseLetter: fb[0] as BaseLetter,
    isAccidental: fb.includes('#') || fb.includes('b'),
  };
}

function fitVoicingToKeyboard(notes: VoicedNote[]): VoicedNote[] {
  let shifted = [...notes];
  while (
    Math.max(...shifted.map((n) => n.midi)) > KEYBOARD_END_MIDI &&
    Math.min(...shifted.map((n) => n.midi)) - 12 >= KEYBOARD_START_MIDI
  ) {
    shifted = shifted.map((n) => {
      const m = n.midi - 12;
      return {
        ...n,
        midi: m,
        octave: Math.floor(m / 12) - 1,
        toneName: midiToToneName(m),
      };
    });
  }
  // If an ultra-wide 7-note 13th chord in high keys (A/Bb/B) still pokes above B5, fold top-most extension cleanly down an octave if possible
  while (Math.max(...shifted.map((n) => n.midi)) > KEYBOARD_END_MIDI) {
    const idx = shifted.findIndex((n) => n.midi > KEYBOARD_END_MIDI);
    if (idx === -1) break;
    const m = shifted[idx].midi - 12;
    shifted[idx] = {
      ...shifted[idx],
      midi: m,
      octave: Math.floor(m / 12) - 1,
      toneName: midiToToneName(m),
    };
  }
  return shifted.sort((a, b) => a.midi - b.midi);
}

function degreeAccidentalPrefix(scaleSemitone: number, degreeIdx: number): string {
  const ref = MAJOR_REF_INTERVALS[degreeIdx];
  const delta = scaleSemitone - ref;
  if (delta === -1) return 'b';
  if (delta === 1) return '#';
  if (delta === -2) return 'bb';
  return '';
}

function describeExtensionLabel(semi: number, slot: '9' | '11' | '13'): string {
  if (slot === '9') {
    if (semi === 1) return 'b9';
    if (semi === 2) return '9';
    if (semi === 3) return '#9';
    return '9';
  }
  if (slot === '11') {
    if (semi === 4) return 'b11';
    if (semi === 5) return '11';
    if (semi === 6) return '#11';
    return '11';
  }
  if (semi === 8) return 'b13';
  if (semi === 9) return '13';
  if (semi === 10) return '#13';
  return '13';
}

interface ChordCoreAnalysis {
  isAlteredDom: boolean;
  isDominant: boolean;
  triadKind: 'maj' | 'min' | 'dim' | 'aug' | 'majb5' | 'sus';
  seventhKind: 'maj7' | '7' | 'dim7' | 'none';
  triadSuffix: string;
  seventhSuffix: string;
  coreSemis: number[]; // [0, i3, i5, i7]
  coreDegrees: string[]; // ['1', '3'/'b3', '5'/'b5'/'#5', '7'/'b7'/'bb7']
}

function analyzeCoreChord(i3: number, i5: number, i7: number, scalePcsFromRoot: Set<number>): ChordCoreAnalysis {
  // Detect Altered / Superlocrian dominant structure: has both 3 (#9) and 4 (Maj 3rd) + 6 (b5) + 10 (b7)
  if (i3 === 3 && i5 === 6 && i7 === 10 && scalePcsFromRoot.has(4)) {
    return {
      isAlteredDom: true,
      isDominant: true,
      triadKind: 'majb5',
      seventhKind: '7',
      triadSuffix: '(b5)',
      seventhSuffix: '7alt',
      coreSemis: [0, 4, 6, 10],
      coreDegrees: ['1', '3', 'b5', 'b7'],
    };
  }

  let triadKind: ChordCoreAnalysis['triadKind'] = 'maj';
  let deg3 = '3';
  let deg5 = '5';
  let triadSuffix = '';

  if (i3 === 4 && i5 === 7) {
    triadKind = 'maj';
    deg3 = '3';
    deg5 = '5';
    triadSuffix = '';
  } else if (i3 === 3 && i5 === 7) {
    triadKind = 'min';
    deg3 = 'b3';
    deg5 = '5';
    triadSuffix = 'm';
  } else if (i3 === 3 && i5 === 6) {
    triadKind = 'dim';
    deg3 = 'b3';
    deg5 = 'b5';
    triadSuffix = '°';
  } else if (i3 === 4 && i5 === 8) {
    triadKind = 'aug';
    deg3 = '3';
    deg5 = '#5';
    triadSuffix = '+';
  } else if (i3 === 4 && i5 === 6) {
    triadKind = 'majb5';
    deg3 = '3';
    deg5 = 'b5';
    triadSuffix = '(b5)';
  } else if (i3 === 3 && i5 === 8) {
    triadKind = 'min';
    deg3 = 'b3';
    deg5 = '#5';
    triadSuffix = 'm(#5)';
  } else {
    triadKind = 'sus';
    deg3 = i3 === 5 ? '4' : 'b3';
    deg5 = i5 === 6 ? 'b5' : i5 === 8 ? '#5' : '5';
    triadSuffix = i3 === 5 ? 'sus4' : '';
  }

  let seventhKind: ChordCoreAnalysis['seventhKind'] = '7';
  let deg7 = 'b7';
  let seventhSuffix = '7';
  let isDominant = false;

  if (triadKind === 'maj') {
    if (i7 === 11) {
      seventhKind = 'maj7';
      deg7 = '7';
      seventhSuffix = 'Maj7';
    } else {
      seventhKind = '7';
      deg7 = 'b7';
      seventhSuffix = '7';
      isDominant = true;
    }
  } else if (triadKind === 'min') {
    if (i7 === 11) {
      seventhKind = 'maj7';
      deg7 = '7';
      seventhSuffix = 'mMaj7';
    } else {
      seventhKind = '7';
      deg7 = 'b7';
      seventhSuffix = 'm7';
    }
  } else if (triadKind === 'dim') {
    if (i7 === 9) {
      seventhKind = 'dim7';
      deg7 = 'bb7';
      seventhSuffix = 'dim7';
    } else if (i7 === 11) {
      seventhKind = 'maj7';
      deg7 = '7';
      seventhSuffix = '°Maj7';
    } else {
      seventhKind = '7';
      deg7 = 'b7';
      seventhSuffix = 'm7b5';
    }
  } else if (triadKind === 'aug') {
    if (i7 === 11) {
      seventhKind = 'maj7';
      deg7 = '7';
      seventhSuffix = 'Maj7#5';
    } else {
      seventhKind = '7';
      deg7 = 'b7';
      seventhSuffix = '7#5';
      isDominant = true;
    }
  } else if (triadKind === 'majb5') {
    if (i7 === 11) {
      seventhKind = 'maj7';
      deg7 = '7';
      seventhSuffix = 'Maj7b5';
    } else {
      seventhKind = '7';
      deg7 = 'b7';
      seventhSuffix = '7b5';
      isDominant = true;
    }
  } else {
    deg7 = i7 === 11 ? '7' : 'b7';
    seventhSuffix = i7 === 11 ? 'Maj7' : '7';
  }

  return {
    isAlteredDom: false,
    isDominant,
    triadKind,
    seventhKind,
    triadSuffix,
    seventhSuffix,
    coreSemis: [0, i3, i5, i7],
    coreDegrees: ['1', deg3, deg5, deg7],
  };
}

function checkAvoidNote(
  extSemi: number,
  extLabel: string,
  extNoteName: string,
  core: ChordCoreAnalysis,
  coreNotes: VoicedNote[]
): string | null {
  // On Dominant chords (V7, 7#5, 7b5, 7alt), b9, #9, #11, and b13 are classic Jazz altered tensions — NOT avoid notes.
  // However, natural 11 (semi=5) against Major 3rd (semi=4) IS a classic avoid note on Dominants (e.g. G11)!
  if (core.isDominant) {
    if (extSemi === 5 && core.coreSemis[1] === 4) {
      const thirdNote = coreNotes[1];
      return `${extNoteName} (${extLabel}) choca por 9ª menor contra ${thirdNote.displayName} (3ª mayor)`;
    }
    return null;
  }

  // On Diminished 7th chords (dim7), tones a whole-step above chord tones are available tensions;
  // half-step above chord tones (e.g., b9 above root) clash strongly.
  for (let i = 0; i < core.coreSemis.length; i++) {
    const coreSemi = core.coreSemis[i];
    const diff = (extSemi - coreSemi + 12) % 12;
    if (diff === 1) {
      const targetNote = coreNotes[i];
      const coreRole =
        i === 0
          ? 'fundamental (1)'
          : i === 1
            ? core.coreDegrees[1] === 'b3'
              ? '3ª menor'
              : '3ª mayor'
            : i === 2
              ? core.coreDegrees[2] === '#5'
                ? '5ª aumentada'
                : core.coreDegrees[2] === 'b5'
                  ? '5ª disminuida'
                  : '5ª justa'
              : '7ª';
      return `${extNoteName} (${extLabel}) choca por 9ª menor contra ${targetNote.displayName} (${coreRole})`;
    }
  }

  // Natural 11 (5) against b3 (3) is available on minor chords; #9 (3) on Maj7 clashes with Major 3rd (4) by semitone below
  if (!core.isDominant && extSemi === 3 && core.coreSemis[1] === 4) {
    const thirdNote = coreNotes[1];
    return `${extNoteName} (${extLabel}) roza a medio tono bajo ${thirdNote.displayName} (3ª mayor)`;
  }

  return null;
}

function formatExtendedSymbol(
  root: string,
  core: ChordCoreAnalysis,
  level: 'novena' | 'oncena' | 'trecena',
  lbl9: string,
  lbl11: string,
  lbl13: string
): string {
  if (core.isAlteredDom) {
    if (level === 'novena') return `${root}7b9#9`;
    if (level === 'oncena') return `${root}7#11alt`;
    return `${root}7alt(b13)`;
  }

  const isMaj7 = core.triadKind === 'maj' && core.seventhKind === 'maj7';
  const isDom7 = core.triadKind === 'maj' && core.seventhKind === '7';
  const isMin7 = core.triadKind === 'min' && core.seventhKind === '7';
  const isMinMaj7 = core.triadKind === 'min' && core.seventhKind === 'maj7';
  const isHalfDim = core.triadKind === 'dim' && core.seventhKind === '7';
  const isDim7 = core.triadKind === 'dim' && core.seventhKind === 'dim7';
  const isAugMaj7 = core.triadKind === 'aug' && core.seventhKind === 'maj7';
  const isAug7 = core.triadKind === 'aug' && core.seventhKind === '7';

  if (level === 'novena') {
    if (isMaj7) return lbl9 === '9' ? `${root}Maj9` : `${root}Maj7${lbl9}`;
    if (isDom7) return lbl9 === '9' ? `${root}9` : `${root}7${lbl9}`;
    if (isMin7) return lbl9 === '9' ? `${root}m9` : `${root}m7${lbl9}`;
    if (isMinMaj7) return lbl9 === '9' ? `${root}mMaj9` : `${root}mMaj7${lbl9}`;
    if (isHalfDim) return lbl9 === '9' ? `${root}m9b5` : `${root}m7b5(${lbl9})`;
    if (isDim7) return `${root}dim7(${lbl9})`;
    if (isAugMaj7) return lbl9 === '9' ? `${root}Maj9#5` : `${root}Maj7#5(${lbl9})`;
    if (isAug7) return lbl9 === '9' ? `${root}9#5` : `${root}7#5(${lbl9})`;
    return `${root}${core.seventhSuffix}(${lbl9})`;
  }

  if (level === 'oncena') {
    if (isMaj7) {
      if (lbl11 === '#11') return `${root}Maj7#11`;
      return `${root}Maj11`;
    }
    if (isDom7) {
      if (lbl11 === '#11') return lbl9 === '9' ? `${root}9#11` : `${root}7${lbl9}#11`;
      return lbl9 === '9' ? `${root}11` : `${root}11${lbl9}`;
    }
    if (isMin7) {
      if (lbl11 === '#11') return `${root}m7#11`;
      return lbl9 === '9' ? `${root}m11` : `${root}m11`;
    }
    if (isMinMaj7) {
      if (lbl11 === '#11') return `${root}mMaj7#11`;
      return `${root}mMaj11`;
    }
    if (isHalfDim) return `${root}m11b5`;
    if (isDim7) return `${root}dim7(${lbl11})`;
    if (isAugMaj7) return lbl11 === '#11' ? `${root}Maj7#5#11` : `${root}Maj11#5`;
    if (isAug7) return lbl11 === '#11' ? `${root}7#5#11` : `${root}11#5`;
    return `${root}${core.seventhSuffix}(${lbl11})`;
  }

  // Trecena (13ª)
  if (isMaj7) {
    if (lbl13 === '13') {
      if (lbl11 === '#11') return `${root}Maj13#11`;
      return `${root}Maj13`;
    }
    return `${root}Maj7(${lbl13})`;
  }
  if (isDom7) {
    if (lbl13 === '13') {
      if (lbl11 === '#11') return `${root}13#11`;
      return lbl9 === '9' ? `${root}13` : `${root}13${lbl9}`;
    }
    return lbl9 === '9' ? `${root}9${lbl13}` : `${root}7${lbl9}${lbl13}`;
  }
  if (isMin7) {
    if (lbl13 === '13') {
      return lbl11 === '#11' ? `${root}m13#11` : `${root}m13`;
    }
    return `${root}m11${lbl13}`;
  }
  if (isMinMaj7) {
    return lbl13 === '13' ? `${root}mMaj13` : `${root}mMaj11${lbl13}`;
  }
  if (isHalfDim) return lbl13 === '13' ? `${root}m13b5` : `${root}m11b5(${lbl13})`;
  if (isDim7) return `${root}dim7(${lbl13})`;
  if (isAugMaj7) return `${root}Maj13#5`;
  if (isAug7) return `${root}7#5(${lbl13})`;
  return `${root}${core.seventhSuffix}(${lbl13})`;
}

export function computeMasterHarmonization(
  rootId: string,
  scaleId: string
): {
  scale: MasterScaleDefinition;
  rootLabel: string;
  rootSpanish: string;
  scaleNotes: VoicedNote[];
  rows: MasterHarmonyRow[];
} {
  const rootOpt = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];
  const scale = MASTER_SCALES.find((s) => s.id === scaleId) ?? MASTER_SCALES[0];

  const startLetterIdx = LETTERS_CYCLE.indexOf(rootOpt.baseLetter);
  const preferFlats = rootOpt.preferFlats || scale.intervals.includes(1) || scale.intervals.includes(8);

  // Build the 7 spelled pitch classes of the scale
  const spelledScale = scale.intervals.map((semi, idx) => {
    const pc = (rootOpt.pitchClass + semi) % 12;
    const expectedLetter = LETTERS_CYCLE[(startLetterIdx + idx) % 7];
    const spelled =
      idx === 0
        ? {
            displayName: rootOpt.label,
            baseLetter: rootOpt.baseLetter,
            isAccidental: rootOpt.isAccidental,
          }
        : spellScaleNote(pc, expectedLetter, preferFlats);

    return {
      pc,
      semiFromTonic: semi,
      ...spelled,
    };
  });

  const scaleNotes: VoicedNote[] = spelledScale.map((sn, idx) =>
    buildVoicedNote(
      KEYBOARD_START_MIDI + rootOpt.pitchClass + sn.semiFromTonic,
      `${idx + 1}`,
      preferFlats,
      sn.displayName
    )
  );

  const rows: MasterHarmonyRow[] = spelledScale.map((degRoot, degIdx) => {
    const getScaleStep = (offsetSteps: number) => spelledScale[(degIdx + offsetSteps) % 7];
    const semiDist = (otherPc: number) => (otherPc - degRoot.pc + 12) % 12;

    const n1 = degRoot;
    const n3 = getScaleStep(2);
    const n5 = getScaleStep(4);
    const n7 = getScaleStep(6);
    const n9 = getScaleStep(1);
    const n11 = getScaleStep(3);
    const n13 = getScaleStep(5);

    const i3 = semiDist(n3.pc);
    const i5 = semiDist(n5.pc);
    const i7 = semiDist(n7.pc);
    const i9 = semiDist(n9.pc);
    const i11 = semiDist(n11.pc);
    const i13 = semiDist(n13.pc);

    const scalePcsFromRoot = new Set(spelledScale.map((s) => semiDist(s.pc)));
    const core = analyzeCoreChord(i3, i5, i7, scalePcsFromRoot);

    const baseMidi = KEYBOARD_START_MIDI + degRoot.pc;

    // Build core 4 notes (handling Altered Dominant where step +3 is the real Major 3rd)
    let coreNoteEntries: { displayName: string; semi: number; degree: string }[];
    let ext9Entry: { displayName: string; semi: number; label: string };
    let ext11Entry: { displayName: string; semi: number; label: string };
    let ext13Entry: { displayName: string; semi: number; label: string };

    if (core.isAlteredDom) {
      // Scale steps from root: 0=1, 1=b9(1), 2=#9(3), 3=Maj3(4), 4=b5/#11(6), 5=b13(8), 6=b7(10)
      coreNoteEntries = [
        { displayName: n1.displayName, semi: 0, degree: '1' },
        { displayName: n11.displayName, semi: 4, degree: '3' },
        { displayName: n5.displayName, semi: 6, degree: 'b5' },
        { displayName: n7.displayName, semi: 10, degree: 'b7' },
      ];
      ext9Entry = { displayName: n9.displayName, semi: 1, label: 'b9' };
      ext11Entry = { displayName: n3.displayName, semi: 3, label: '#9' };
      ext13Entry = { displayName: n13.displayName, semi: 8, label: 'b13' };
    } else {
      coreNoteEntries = [
        { displayName: n1.displayName, semi: 0, degree: core.coreDegrees[0] },
        { displayName: n3.displayName, semi: i3, degree: core.coreDegrees[1] },
        { displayName: n5.displayName, semi: i5, degree: core.coreDegrees[2] },
        { displayName: n7.displayName, semi: i7, degree: core.coreDegrees[3] },
      ];
      ext9Entry = {
        displayName: n9.displayName,
        semi: i9,
        label: describeExtensionLabel(i9, '9'),
      };
      ext11Entry = {
        displayName: n11.displayName,
        semi: i11,
        label: describeExtensionLabel(i11, '11'),
      };
      ext13Entry = {
        displayName: n13.displayName,
        semi: i13,
        label: describeExtensionLabel(i13, '13'),
      };
    }

    const coreVoiced = coreNoteEntries.map((entry) =>
      buildVoicedNote(baseMidi + entry.semi, entry.degree, preferFlats, entry.displayName)
    );
    const v9 = buildVoicedNote(
      baseMidi + 12 + ext9Entry.semi,
      ext9Entry.label,
      preferFlats,
      ext9Entry.displayName
    );
    const v11 = buildVoicedNote(
      baseMidi + 12 + ext11Entry.semi,
      ext11Entry.label,
      preferFlats,
      ext11Entry.displayName
    );
    const v13 = buildVoicedNote(
      baseMidi + 12 + ext13Entry.semi,
      ext13Entry.label,
      preferFlats,
      ext13Entry.displayName
    );

    const avoid9 = checkAvoidNote(ext9Entry.semi, ext9Entry.label, ext9Entry.displayName, core, coreVoiced);
    const avoid11 = checkAvoidNote(
      ext11Entry.semi,
      ext11Entry.label,
      ext11Entry.displayName,
      core,
      coreVoiced
    );
    const avoid13 = checkAvoidNote(
      ext13Entry.semi,
      ext13Entry.label,
      ext13Entry.displayName,
      core,
      coreVoiced
    );

    const triadNotes = fitVoicingToKeyboard(coreVoiced.slice(0, 3));
    const seventhNotes = fitVoicingToKeyboard(coreVoiced);
    const ninthNotes = fitVoicingToKeyboard([...coreVoiced, v9]);
    // For 11th chords, include 9th only when 9th is clean (or when altered dominant), so clean Em11 doesn't pull in clashing b9
    const eleventhRaw =
      !avoid9 || core.isAlteredDom ? [...coreVoiced, v9, v11] : [...coreVoiced, v11];
    const eleventhNotes = fitVoicingToKeyboard(eleventhRaw);
    // For 13th chords, include clean 9th and clean 11th alongside 13th so pianist voicings ring cleanly
    const thirteenthRaw = [
      ...coreVoiced,
      ...(!avoid9 || core.isAlteredDom ? [v9] : []),
      ...(!avoid11 || core.isAlteredDom ? [v11] : []),
      v13,
    ];
    const thirteenthNotes = fitVoicingToKeyboard(thirteenthRaw);

    const symTriad = `${degRoot.displayName}${core.triadSuffix}`;
    const symSeventh = `${degRoot.displayName}${core.seventhSuffix}`;
    const symNinth = formatExtendedSymbol(
      degRoot.displayName,
      core,
      'novena',
      ext9Entry.label,
      ext11Entry.label,
      ext13Entry.label
    );
    const symEleventh = formatExtendedSymbol(
      degRoot.displayName,
      core,
      'oncena',
      ext9Entry.label,
      ext11Entry.label,
      ext13Entry.label
    );
    const symThirteenth = formatExtendedSymbol(
      degRoot.displayName,
      core,
      'trecena',
      ext9Entry.label,
      ext11Entry.label,
      ext13Entry.label
    );

    const ninthAvoidReasons = avoid9 ? [avoid9] : [];
    const eleventhAvoidReasons = [avoid11].filter((x): x is string => Boolean(x));
    const thirteenthAvoidReasons = [avoid13].filter((x): x is string => Boolean(x));

    const makeCell = (
      col: MasterColumnKey,
      symbol: string,
      avoidReasons: string[],
      notes: VoicedNote[]
    ): MasterChordCell => {
      const hasAvoidNote = avoidReasons.length > 0;
      return {
        id: `${scale.id}-${rootId}-deg${degIdx}-${col}`,
        column: col,
        symbol,
        displayText: hasAvoidNote ? `(${symbol})` : symbol,
        hasAvoidNote,
        avoidReasons,
        formula: notes.map((n) => n.degree).join(' - '),
        notes,
      };
    };

    const availableList: string[] = [];
    if (core.isAlteredDom) {
      availableList.push('b9', '#9', '#11', 'b13');
    } else {
      if (!avoid9) availableList.push(ext9Entry.label);
      if (!avoid11) availableList.push(ext11Entry.label);
      if (!avoid13) availableList.push(ext13Entry.label);
    }

    const prefix = degreeAccidentalPrefix(degRoot.semiFromTonic, degIdx);
    const isLowerRoman = core.triadKind === 'min' || core.triadKind === 'dim';
    const romanRoot = isLowerRoman ? ROMAN_LOWER[degIdx] : ROMAN_UPPER[degIdx];
    const romanQual =
      core.triadKind === 'dim'
        ? '°'
        : core.triadKind === 'aug'
          ? '+'
          : core.isAlteredDom
            ? 'alt'
            : '';

    return {
      degreeIndex: degIdx,
      romanBase: `${prefix}${romanRoot}${romanQual}`,
      rootSymbol: degRoot.displayName,
      rootBaseLetter: degRoot.baseLetter,
      rootIsAccidental: degRoot.isAccidental,
      isCharacteristic: scale.isModalView && scale.characteristicDegreeIndices.includes(degIdx),
      cells: {
        triada: makeCell('triada', symTriad, [], triadNotes),
        septima: makeCell('septima', symSeventh, [], seventhNotes),
        novena: makeCell('novena', symNinth, ninthAvoidReasons, ninthNotes),
        oncena: makeCell('oncena', symEleventh, eleventhAvoidReasons, eleventhNotes),
        trecena: makeCell('trecena', symThirteenth, thirteenthAvoidReasons, thirteenthNotes),
      },
      availableTensions: availableList.length > 0 ? availableList.join(', ') : 'Solo tonos del acorde',
    };
  });

  return {
    scale,
    rootLabel: rootOpt.label,
    rootSpanish: rootOpt.spanish,
    scaleNotes,
    rows,
  };
}

// ============================================================================
// CATEGORÍA 4: PENTATÓNICAS, BLUES Y SIMÉTRICAS (6 escalas transponibles)
// ============================================================================

export interface SpecialScaleChordTemplate {
  rootOffset: number; // semitones relative to scale root (0 for direct, 10 for Chick Corea superimposition)
  suffix: string;
  roleLabel: string;
  intervals: number[];
  degrees: string[];
  formula: string;
}

export interface SpecialScaleDefinition {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  formulaText: string;
  intervals: number[]; // pitch offsets in semitones [0..11], without octave
  degrees: string[]; // interval labels matching intervals
  letterOffsets: number[]; // diatonic letter steps from root for accurate enharmonic spelling
  blueNoteIndex?: number; // highlights the #4 blue note in Blues scale
  practicalApplication: string;
  keyInsightTitle: string;
  buildKeyInsight: (rootLabel: string, superRootLabel: string) => string;
  chordTemplates: SpecialScaleChordTemplate[];
}

export interface ComputedSpecialScaleChord {
  symbol: string;
  roleLabel: string;
  formula: string;
  notes: VoicedNote[];
}

export interface ComputedSpecialScale {
  scale: SpecialScaleDefinition;
  rootLabel: string;
  rootSpanish: string;
  notes: VoicedNote[]; // includes octave return for Rhodes playback & display
  uniqueNoteCount: number;
  keyInsightText: string;
  chordExamples: ComputedSpecialScaleChord[];
}

export const SPECIAL_SCALES: SpecialScaleDefinition[] = [
  {
    id: 'spec-pentatonica-mayor',
    name: 'Pentatónica Mayor',
    shortName: 'Pentatónica Mayor',
    subtitle: '5 notas sin semitonos · Melodías abiertas y cantables',
    formulaText: '1 - 2 - 3 - 5 - 6',
    intervals: [0, 2, 4, 7, 9],
    degrees: ['1', '2', '3', '5', '6'],
    letterOffsets: [0, 1, 2, 4, 5],
    practicalApplication:
      'Uso esencial en pop, country, góspel, melodías abiertas y solos limpios sobre acordes mayores (I, IV y V), sin riesgo de chocar con notas a evitar.',
    keyInsightTitle: 'Por qué siempre suena bien',
    buildKeyInsight: (rootLabel) =>
      `Al omitir la 4ª y la 7ª de ${rootLabel} Mayor desaparecen los semitonos tensos: todas sus notas funcionan como notas guía o tensiones limpias (9ª y 13ª) sobre ${rootLabel}Maj7.`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: 'Maj7',
        roleLabel: 'Acorde mayor base',
        intervals: [0, 4, 7, 11],
        degrees: ['1', '3', '5', '7'],
        formula: '1 - 3 - 5 - 7',
      },
      {
        rootOffset: 0,
        suffix: '6/9',
        roleLabel: 'Color abierto (usa las 5 notas)',
        intervals: [0, 4, 7, 9, 14],
        degrees: ['1', '3', '5', '6', '9'],
        formula: '1 - 3 - 5 - 6 - 9',
      },
    ],
  },
  {
    id: 'spec-pentatonica-menor',
    name: 'Pentatónica Menor',
    shortName: 'Pentatónica Menor',
    subtitle: '5 notas expresivas · Rock, blues y superposición jazz',
    formulaText: '1 - b3 - 4 - 5 - b7',
    intervals: [0, 3, 5, 7, 10],
    degrees: ['1', 'b3', '4', '5', 'b7'],
    letterOffsets: [0, 2, 3, 4, 6],
    practicalApplication:
      'Pilar del rock, blues, funk y jazz moderno. Además de usarse de forma directa sobre acordes menores, permite superposiciones sofisticadas estilo Chick Corea.',
    keyInsightTitle: 'Superposición estilo Chick Corea',
    buildKeyInsight: (rootLabel, superRootLabel) =>
      `Toca ${rootLabel} Pentatónica Menor sobre ${superRootLabel}m7 (un tono abajo): sus notas se convierten automáticamente en 9ª, 11ª, 5ª, 13ª y tónica, logrando un sonido jazz-fusión moderno al instante (ej. Dm pentatónica sobre Cm7).`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: 'm7',
        roleLabel: 'Uso directo (rock / blues)',
        intervals: [0, 3, 7, 10],
        degrees: ['1', 'b3', '5', 'b7'],
        formula: '1 - b3 - 5 - b7',
      },
      {
        rootOffset: 10,
        suffix: 'm13',
        roleLabel: 'Superposición Chick Corea (9ª, 11ª, 13ª)',
        intervals: [0, 3, 7, 10, 14, 17, 21],
        degrees: ['1', 'b3', '5', 'b7', '9', '11', '13'],
        formula: '1 - b3 - 5 - b7 - 9 - 11 - 13',
      },
    ],
  },
  {
    id: 'spec-escala-blues',
    name: 'Escala de Blues',
    shortName: 'Escala de Blues',
    subtitle: '6 notas con Blue Note (#4) · Expresión, garra y fraseo',
    formulaText: '1 - b3 - 4 - #4 - 5 - b7',
    intervals: [0, 3, 5, 6, 7, 10],
    degrees: ['1', 'b3', '4', '#4', '5', 'b7'],
    letterOffsets: [0, 2, 3, 3, 4, 6],
    blueNoteIndex: 3,
    practicalApplication:
      'Imprescindible en blues, jazz, rock y soul. Resalta la célebre "blue note" (#4) como nota de paso cromática entre la 4ª y la 5ª para darle carácter humano y expresivo a cada frase.',
    keyInsightTitle: 'El secreto de la Blue Note (#4)',
    buildKeyInsight: (rootLabel) =>
      `En ${rootLabel} Blues, la nota #4 crea un roce eléctrico al deslizarse hacia la 5ª o descender hacia la 4ª; funciona tanto sobre acordes dominantes (${rootLabel}7) como sobre blues menor (${rootLabel}m7).`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: '7',
        roleLabel: 'Blues clásico dominante',
        intervals: [0, 4, 7, 10],
        degrees: ['1', '3', '5', 'b7'],
        formula: '1 - 3 - 5 - b7',
      },
      {
        rootOffset: 0,
        suffix: 'm7',
        roleLabel: 'Blues menor expresivo',
        intervals: [0, 3, 7, 10],
        degrees: ['1', 'b3', '5', 'b7'],
        formula: '1 - b3 - 5 - b7',
      },
    ],
  },
  {
    id: 'spec-disminuida-ts',
    name: 'Disminuida Tono-Semitono',
    shortName: 'Disminuida T-S',
    subtitle: '8 notas simétricas (T–S) · Acordes disminuidos de paso (°7)',
    formulaText: '1 - 2 - b3 - 4 - b5 - b6 - 6 - 7',
    intervals: [0, 2, 3, 5, 6, 8, 9, 11],
    degrees: ['1', '2', 'b3', '4', 'b5', 'b6', '6', '7'],
    letterOffsets: [0, 1, 2, 3, 4, 5, 5, 6],
    practicalApplication:
      'Ideal para improvisar y crear líneas elegantes sobre acordes disminuidos de paso (°7), como el clásico #I°7 del bolero (Sabor a Mí), el góspel y los enlaces cromáticos del jazz.',
    keyInsightTitle: 'Simetría octatónica (Tono – Semitono)',
    buildKeyInsight: (rootLabel) =>
      `Alterna Tono y Semitono de forma exacta sobre el arpegio ${rootLabel}°7 (1–b3–b5–6), añadiendo cuatro tensiones disponibles un tono arriba de cada nota del acorde. ¡Solo existen 3 escalas disminuidas únicas en los 12 tonos!`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: '°7',
        roleLabel: 'Acorde disminuido de paso',
        intervals: [0, 3, 6, 9],
        degrees: ['1', 'b3', 'b5', '6'],
        formula: '1 - b3 - b5 - bb7',
      },
      {
        rootOffset: 0,
        suffix: '°(Maj7)',
        roleLabel: 'Disminuido con tensión 7ª mayor',
        intervals: [0, 3, 6, 9, 11],
        degrees: ['1', 'b3', 'b5', '6', '7'],
        formula: '1 - b3 - b5 - 6 - 7',
      },
    ],
  },
  {
    id: 'spec-disminuida-st',
    name: 'Disminuida Semitono-Tono',
    shortName: 'Disminuida S-T',
    subtitle: '8 notas simétricas (S–T) · Dominantes con tensión en jazz',
    formulaText: '1 - b2 - #2 - 3 - #4 - 5 - 6 - b7',
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    degrees: ['1', 'b2', '#2', '3', '#4', '5', '6', 'b7'],
    letterOffsets: [0, 1, 1, 2, 3, 4, 5, 6],
    practicalApplication:
      'Herramienta favorita del jazz avanzado sobre acordes dominantes con tensión (7b9, #9, #11 y 13), aportando brillo tenso y resoluciones magnéticas hacia el I grado.',
    keyInsightTitle: 'Cuatro tensiones sobre un solo dominante',
    buildKeyInsight: (rootLabel) =>
      `Contiene el núcleo completo de ${rootLabel}7 (1–3–5–b7) combinado con b9 (b2), #9 (#2), #11 (#4) y 13 (6), permitiendo encadenar patrones simétricos por terceras menores antes de resolver.`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: '13b9',
        roleLabel: 'Dominante jazz con 13ª y b9',
        intervals: [0, 4, 10, 13, 21],
        degrees: ['1', '3', 'b7', 'b9', '13'],
        formula: '1 - 3 - b7 - b9 - 13',
      },
      {
        rootOffset: 0,
        suffix: '7#9#11',
        roleLabel: 'Dominante tenso (#9 y #11)',
        intervals: [0, 4, 10, 15, 18],
        degrees: ['1', '3', 'b7', '#9', '#11'],
        formula: '1 - 3 - b7 - #9 - #11',
      },
    ],
  },
  {
    id: 'spec-tonos-enteros',
    name: 'Tonos Enteros',
    shortName: 'Tonos Enteros',
    subtitle: '6 notas simétricas (solo tonos) · Ensueño, misterio y 7#5',
    formulaText: '1 - 2 - 3 - #4 - #5 - b7',
    intervals: [0, 2, 4, 6, 8, 10],
    degrees: ['1', '2', '3', '#4', '#5', 'b7'],
    letterOffsets: [0, 1, 2, 3, 4, 6],
    practicalApplication:
      'Se utiliza sobre acordes dominantes aumentados (7#5 y 9#5) en jazz e impresionismo (Debussy, Thelonious Monk), y para crear atmósferas flotantes de ensueño, suspenso o misterio en música de cine.',
    keyInsightTitle: 'Sin gravedad tonal (solo 2 escalas en el piano)',
    buildKeyInsight: (rootLabel) =>
      `Al estar formada únicamente por saltos de tono entero (sin semitonos ni quinta justa), borra el centro gravitacional y hace que ${rootLabel}7#5 flote con un color cinematográfico inconfundible.`,
    chordTemplates: [
      {
        rootOffset: 0,
        suffix: '7#5',
        roleLabel: 'Dominante aumentado clásico',
        intervals: [0, 4, 8, 10],
        degrees: ['1', '3', '#5', 'b7'],
        formula: '1 - 3 - #5 - b7',
      },
      {
        rootOffset: 0,
        suffix: '9#5#11',
        roleLabel: 'Voicing impresionista completo',
        intervals: [0, 4, 8, 10, 14, 18],
        degrees: ['1', '3', '#5', 'b7', '9', '#11'],
        formula: '1 - 3 - #5 - b7 - 9 - #11',
      },
    ],
  },
];

export function computeSpecialScale(
  rootId: string,
  scaleId: string
): ComputedSpecialScale {
  const rootOpt = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];
  const scale = SPECIAL_SCALES.find((s) => s.id === scaleId) ?? SPECIAL_SCALES[0];

  const startLetterIdx = LETTERS_CYCLE.indexOf(rootOpt.baseLetter);
  const preferFlats =
    rootOpt.preferFlats ||
    scale.degrees.includes('b3') ||
    scale.degrees.includes('b7');

  const baseMidi = KEYBOARD_START_MIDI + rootOpt.pitchClass;

  const coreNotes: VoicedNote[] = scale.intervals.map((semi, idx) => {
    const pc = (rootOpt.pitchClass + semi) % 12;
    const deg = scale.degrees[idx];
    const expectedLetter = LETTERS_CYCLE[(startLetterIdx + scale.letterOffsets[idx]) % 7];

    // Respect explicit sharp/flat hint from the interval degree (e.g. #4, #2, #5 vs b2, b3, b5, b6, b7)
    const stepPreferFlats = deg.includes('#')
      ? false
      : deg.includes('b')
        ? true
        : preferFlats;

    const spelled =
      idx === 0
        ? {
            displayName: rootOpt.label,
            baseLetter: rootOpt.baseLetter,
            isAccidental: rootOpt.isAccidental,
          }
        : spellScaleNote(pc, expectedLetter, stepPreferFlats);

    return buildVoicedNote(baseMidi + semi, deg, stepPreferFlats, spelled.displayName);
  });

  // Append octave return for complete Rhodes playback & keyboard span
  const octaveNote = buildVoicedNote(baseMidi + 12, '8', preferFlats, rootOpt.label);
  const notes = [...coreNotes, octaveNote];

  // Superposition root (a whole tone below scale root, e.g., D minor pentatonic -> C minor 7)
  const superPc = (rootOpt.pitchClass + 10) % 12;
  const superRootLabel =
    superPc === 1 || superPc === 3 || superPc === 8 || superPc === 10
      ? FLAT_POOL[superPc]
      : SHARP_POOL[superPc];

  const chordExamples: ComputedSpecialScaleChord[] = scale.chordTemplates.map((tpl) => {
    const chordRootPc = (rootOpt.pitchClass + tpl.rootOffset) % 12;
    const chordPreferFlats =
      tpl.rootOffset === 0
        ? preferFlats
        : chordRootPc === 1 || chordRootPc === 3 || chordRootPc === 8 || chordRootPc === 10;
    const chordRootLabel =
      tpl.rootOffset === 0
        ? rootOpt.label
        : chordPreferFlats
          ? FLAT_POOL[chordRootPc]
          : SHARP_POOL[chordRootPc];

    const chordBaseMidi =
      chordRootPc <= 4 ? KEYBOARD_START_MIDI + 12 + chordRootPc : KEYBOARD_START_MIDI + chordRootPc;

    const rawNotes = tpl.intervals.map((semi, i) => {
      const deg = tpl.degrees[i];
      const degFlats = deg.includes('#') ? false : deg.includes('b') ? true : chordPreferFlats;
      return buildVoicedNote(
        chordBaseMidi + semi,
        deg,
        degFlats,
        i === 0 ? chordRootLabel : undefined
      );
    });

    return {
      symbol: `${chordRootLabel}${tpl.suffix}`,
      roleLabel: tpl.roleLabel,
      formula: tpl.formula,
      notes: fitVoicingToKeyboard(rawNotes),
    };
  });

  return {
    scale,
    rootLabel: rootOpt.label,
    rootSpanish: rootOpt.spanish,
    notes,
    uniqueNoteCount: scale.intervals.length,
    keyInsightText: scale.buildKeyInsight(rootOpt.label, superRootLabel),
    chordExamples,
  };
}
