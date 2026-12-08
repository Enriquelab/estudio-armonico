import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  ROOT_OPTIONS,
  RootNoteOption,
  VoicedNote,
} from './theory';
import { TonalFunctionId } from './tonalLab';

const LETTERS: BaseLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_NATURAL_PC: Record<BaseLetter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function getKeyRoot(keyId: string): RootNoteOption {
  return ROOT_OPTIONS.find((r) => r.id === keyId) ?? ROOT_OPTIONS[0];
}

function spellForLetter(
  targetLetter: BaseLetter,
  targetPc: number,
  fallbackPreferFlats: boolean
): string {
  const naturalPc = LETTER_NATURAL_PC[targetLetter];
  const delta = ((mod12(targetPc) - naturalPc + 18) % 12) - 6;
  if (delta === 0) return targetLetter;
  if (delta === 1) return `${targetLetter}#`;
  if (delta === -1) return `${targetLetter}b`;
  return fallbackPreferFlats ? FLAT_NAMES[mod12(targetPc)] : SHARP_NAMES[mod12(targetPc)];
}

function spellStrictMajorScale(keyRoot: RootNoteOption): {
  name: string;
  letter: BaseLetter;
  pc: number;
}[] {
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  return MAJOR_SCALE_OFFSETS.map((offset, idx) => {
    const letter = LETTERS[(rootLetterIdx + idx) % 7];
    const pc = mod12(keyRoot.pitchClass + offset);
    const name = spellForLetter(letter, pc, keyRoot.preferFlats);
    return { name, letter, pc };
  });
}

function preferFlatsForRoot(pc: number, biasFlats: boolean): boolean {
  const norm = mod12(pc);
  if (norm === 1 || norm === 3 || norm === 5 || norm === 8 || norm === 10) return true;
  if (norm === 6) return biasFlats;
  return false;
}

function spellChordFromRoot(
  rootName: string,
  baseMidi: number,
  specs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[],
  preferFlats: boolean
): VoicedNote[] {
  const baseChar = rootName[0] as BaseLetter;
  const rootLetterIdx = LETTERS.indexOf(baseChar);

  return specs.map((spec, idx) => {
    let midi = baseMidi + spec.semitones;
    while (midi > KEYBOARD_END_MIDI) midi -= 12;
    while (midi < KEYBOARD_START_MIDI) midi += 12;

    if (idx === 0) {
      return buildVoicedNote(midi, spec.degree, preferFlats, rootName);
    }
    const targetLetter = LETTERS[(rootLetterIdx + spec.letterSteps) % 7];
    const fallbackFlat =
      spec.preferFlatHint !== undefined
        ? spec.preferFlatHint
        : spec.degree.includes('b')
          ? true
          : spec.degree.includes('#')
            ? false
            : preferFlats;
    const displayName = spellForLetter(targetLetter, mod12(midi), fallbackFlat);
    return buildVoicedNote(midi, spec.degree, fallbackFlat, displayName);
  });
}

function buildCompactChord(
  rootName: string,
  rootPc: number,
  quality: 'maj7' | 'maj6' | 'm7' | 'm7b5' | 'dom7' | 'dom9' | 'dom7sus4' | 'maj9' | 'm11' | 'maj13',
  preferFlats: boolean,
  anchorMidi?: number
): { symbol: string; notes: VoicedNote[] } {
  const baseMidi = anchorMidi ?? KEYBOARD_START_MIDI + mod12(rootPc);

  const map: Record<
    typeof quality,
    {
      suffix: string;
      specs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[];
    }
  > = {
    maj7: {
      suffix: 'maj7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
      ],
    },
    maj6: {
      suffix: '6',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6' },
      ],
    },
    m7: {
      suffix: 'm7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    m7b5: {
      suffix: 'm7b5',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlatHint: true },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    dom7: {
      suffix: '7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    dom9: {
      suffix: '9',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 14, letterSteps: 1, degree: '9' },
      ],
    },
    dom7sus4: {
      suffix: '7sus4',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    maj9: {
      suffix: 'maj9',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
        { semitones: 14, letterSteps: 1, degree: '9' },
      ],
    },
    m11: {
      suffix: 'm11',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 14, letterSteps: 1, degree: '9' },
        { semitones: 17, letterSteps: 3, degree: '11' },
      ],
    },
    maj13: {
      suffix: 'maj13',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
        { semitones: 14, letterSteps: 1, degree: '9' },
        { semitones: 21, letterSteps: 5, degree: '13' },
      ],
    },
  };

  const entry = map[quality];
  return {
    symbol: `${rootName}${entry.suffix}`,
    notes: spellChordFromRoot(rootName, baseMidi, entry.specs, preferFlats),
  };
}

// ============================================================================
// 1. ÁREAS TONALES Y FUNCIONES (Principal, Relativo, Auxiliar y Super-Acorde)
// ============================================================================

export type AreaChordRole = 'principal' | 'relativo' | 'auxiliar' | 'super-acorde';

export interface TonalAreaChordMember {
  role: AreaChordRole;
  roleLabel: string;
  roman: string;
  symbol: string;
  explanation: string;
  notes: VoicedNote[];
}

export interface TonalAreaBlueprint {
  id: TonalFunctionId;
  title: string;
  stabilityTag: 'Estabilidad' | 'Inestabilidad Moderada' | 'Máxima Tensión / Resolución';
  stabilityDescription: string;
  members: TonalAreaChordMember[];
}

export function computeTonalAreasDetail(keyId: string): TonalAreaBlueprint[] {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;

  const I_maj7 = buildCompactChord(scale[0].name, scale[0].pc, 'maj7', pf);
  const vi_m7 = buildCompactChord(scale[5].name, scale[5].pc, 'm7', pf);
  const iii_m7 = buildCompactChord(scale[2].name, scale[2].pc, 'm7', pf);
  const I_super = buildCompactChord(scale[0].name, scale[0].pc, 'maj13', pf);

  const IV_maj7 = buildCompactChord(scale[3].name, scale[3].pc, 'maj7', pf);
  const ii_m7 = buildCompactChord(scale[1].name, scale[1].pc, 'm7', pf);
  const IV_6 = buildCompactChord(scale[3].name, scale[3].pc, 'maj6', pf);
  const ii_super = buildCompactChord(scale[1].name, scale[1].pc, 'm11', pf);

  const V_7 = buildCompactChord(scale[4].name, scale[4].pc, 'dom7', pf);
  const vii_m7b5 = buildCompactChord(scale[6].name, scale[6].pc, 'm7b5', pf);
  const V_sus4 = buildCompactChord(scale[4].name, scale[4].pc, 'dom7sus4', pf);
  const V_super = buildCompactChord(scale[4].name, scale[4].pc, 'dom9', pf);

  return [
    {
      id: 'tonica',
      title: 'Área de Tónica (T)',
      stabilityTag: 'Estabilidad',
      stabilityDescription:
        'Centro de gravedad y reposo. No contiene el 4° grado (evita inestabilidad) y permite descansar o prolongar la llegada sin tensión urgente.',
      members: [
        {
          role: 'principal',
          roleLabel: 'Principal',
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          explanation: 'Eje estable de la tonalidad: punto de partida y llegada definitiva.',
          notes: I_maj7.notes,
        },
        {
          role: 'relativo',
          roleLabel: 'Relativo de Área',
          roman: 'vi7',
          symbol: vi_m7.symbol,
          explanation: `Comparte la tríada superior con ${I_maj7.symbol}: aporta reposo íntimo y cadencia rota.`,
          notes: vi_m7.notes,
        },
        {
          role: 'auxiliar',
          roleLabel: 'Auxiliar',
          roman: 'iii7',
          symbol: iii_m7.symbol,
          explanation: `Prolonga el reposo desde la 3ª de ${scale[0].name}, enlazando suavemente hacia IV o vi.`,
          notes: iii_m7.notes,
        },
        {
          role: 'super-acorde',
          roleLabel: 'Super-Acorde',
          roman: 'Imaj13 (I + iii + vi)',
          symbol: I_super.symbol,
          explanation: `Integra en una sola sonoridad las notas de ${I_maj7.symbol}, ${iii_m7.symbol} y ${vi_m7.symbol} (sin 4ª justa).`,
          notes: I_super.notes,
        },
      ],
    },
    {
      id: 'subdominante',
      title: 'Área de Subdominante (SD)',
      stabilityTag: 'Inestabilidad Moderada',
      stabilityDescription:
        'Contiene el 4° grado sin el tritono completo: aleja el discurso de la tónica, abre el espacio y prepara el terreno hacia el Dominante o regresa en cadencia plagal.',
      members: [
        {
          role: 'principal',
          roleLabel: 'Principal',
          roman: 'IVmaj7',
          symbol: IV_maj7.symbol,
          explanation: 'Despegue luminoso y expansivo; contiene el 4° grado sin tensión agresiva.',
          notes: IV_maj7.notes,
        },
        {
          role: 'relativo',
          roleLabel: 'Relativo de Área',
          roman: 'ii7',
          symbol: ii_m7.symbol,
          explanation: `Reemplaza a ${IV_maj7.symbol} con color menor elegante y crea el motor ii7 → V7.`,
          notes: ii_m7.notes,
        },
        {
          role: 'auxiliar',
          roleLabel: 'Auxiliar',
          roman: 'IV6',
          symbol: IV_6.symbol,
          explanation: `Comparte exactamente las 4 notas de ${ii_m7.symbol} con bajo en el 4° grado (${scale[3].name}).`,
          notes: IV_6.notes,
        },
        {
          role: 'super-acorde',
          roleLabel: 'Super-Acorde',
          roman: 'ii11 (ii7 + IVmaj7)',
          symbol: ii_super.symbol,
          explanation: `Fusiona ${ii_m7.symbol} en la base con ${IV_maj7.symbol} en la parte superior (sonoridad modal abierta).`,
          notes: ii_super.notes,
        },
      ],
    },
    {
      id: 'dominante',
      title: 'Área de Dominante (D)',
      stabilityTag: 'Máxima Tensión / Resolución',
      stabilityDescription:
        'Reúne ambos puntos críticos (4° y 7° grado = tritono). Genera la máxima atracción magnética exigiendo resolver hacia el Área de Tónica.',
      members: [
        {
          role: 'principal',
          roleLabel: 'Principal',
          roman: 'V7',
          symbol: V_7.symbol,
          explanation: `Encierra el tritono (${scale[6].name} + ${scale[3].name}) y resuelve por quinta justa hacia ${scale[0].name}.`,
          notes: V_7.notes,
        },
        {
          role: 'relativo',
          roleLabel: 'Relativo de Área',
          roman: 'viiø7',
          symbol: vii_m7b5.symbol,
          explanation: `Es literalmente la parte superior de ${V_super.symbol} sin fundamental; hereda todo su tritono.`,
          notes: vii_m7b5.notes,
        },
        {
          role: 'auxiliar',
          roleLabel: 'Auxiliar',
          roman: 'V7sus4',
          symbol: V_sus4.symbol,
          explanation: `Suspende la sensible en el 4° grado (${scale[0].name}), suavizando la tensión antes de resolver.`,
          notes: V_sus4.notes,
        },
        {
          role: 'super-acorde',
          roleLabel: 'Super-Acorde',
          roman: 'V9 (V7 + viiø7)',
          symbol: V_super.symbol,
          explanation: `Combina la raíz de ${V_7.symbol} con las 4 notas de ${vii_m7b5.symbol} en un solo bloque dominante.`,
          notes: V_super.notes,
        },
      ],
    },
  ];
}

// ============================================================================
// 2. INTERCAMBIO MODAL (ACORDES PRESTADOS DE MODOS PARALELOS)
// ============================================================================

export type ModalInterchangeId =
  | 'iv-m7'
  | 'bvi-maj7'
  | 'bvii-7'
  | 'bii-maj7'
  | 'biii-maj7'
  | 'ii-m7b5';

export interface ModalInterchangeChord {
  id: ModalInterchangeId;
  roman: string;
  symbol: string;
  sourceMode: string;
  borrowedDegrees: string;
  borrowedNoteNames: string[];
  emotionalEffect: string;
  progressionLabel: string;
  chordNotes: VoicedNote[];
  progressionSteps: { roman: string; symbol: string; notes: VoicedNote[] }[];
}

export function computeModalInterchange(keyId: string): ModalInterchangeChord[] {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  const tonicPc = keyRoot.pitchClass;
  const pf = keyRoot.preferFlats;

  const I_maj7 = buildCompactChord(scale[0].name, scale[0].pc, 'maj7', pf);
  const IV_maj7 = buildCompactChord(scale[3].name, scale[3].pc, 'maj7', pf);
  const V_7 = buildCompactChord(scale[4].name, scale[4].pc, 'dom7', pf);

  const spellBorrowedRoot = (letterOffset: number, semitoneOffset: number): { name: string; pc: number; useFlats: boolean } => {
    const pc = mod12(tonicPc + semitoneOffset);
    const letter = LETTERS[(rootLetterIdx + letterOffset) % 7];
    const name = spellForLetter(letter, pc, true);
    const useFlats = name.includes('b') || preferFlatsForRoot(pc, true);
    return { name, pc, useFlats };
  };

  // 1) IV-7 (iv7) from Aeolian / Dorian-minor parallel
  const ivRoot = { name: scale[3].name, pc: scale[3].pc };
  const iv_m7 = buildCompactChord(ivRoot.name, ivRoot.pc, 'm7', true);

  // 2) bVImaj7 from Aeolian
  const bVI = spellBorrowedRoot(5, 8);
  const bVI_maj7 = buildCompactChord(bVI.name, bVI.pc, 'maj7', bVI.useFlats);

  // 3) bVII7 from Mixolydian / Aeolian (Backdoor Dominant)
  const bVII = spellBorrowedRoot(6, 10);
  const bVII_7 = buildCompactChord(bVII.name, bVII.pc, 'dom7', true);

  // 4) bIImaj7 from Phrygian (Neapolitan color)
  const bII = spellBorrowedRoot(1, 1);
  const bII_maj7 = buildCompactChord(bII.name, bII.pc, 'maj7', true);

  // 5) bIIImaj7 from Aeolian
  const bIII = spellBorrowedRoot(2, 3);
  const bIII_maj7 = buildCompactChord(bIII.name, bIII.pc, 'maj7', bIII.useFlats);

  // 6) iiø7 (iim7b5) from Aeolian / Harmonic Major
  const ii_m7b5 = buildCompactChord(scale[1].name, scale[1].pc, 'm7b5', true);

  // Identify borrowed pitch classes not in home major scale
  const majorPcSet = new Set(scale.map((s) => s.pc));
  const extractBorrowed = (notes: VoicedNote[]) =>
    notes.filter((n) => !majorPcSet.has(mod12(n.midi))).map((n) => `${n.displayName} (${n.spanishName})`);

  return [
    {
      id: 'iv-m7',
      roman: 'IV-7 (iv7)',
      symbol: iv_m7.symbol,
      sourceMode: `${keyRoot.label} Eólico (Menor Natural)`,
      borrowedDegrees: 'b6 y b3 de la tonalidad',
      borrowedNoteNames: extractBorrowed(iv_m7.notes),
      emotionalEffect:
        'Nostalgia instantánea, ternura agridulce y cadencia plagal menor: el giro clásico de baladas, Beatles, cine y boleros.',
      progressionLabel: `${IV_maj7.symbol} → ${iv_m7.symbol} → ${I_maj7.symbol}`,
      chordNotes: iv_m7.notes,
      progressionSteps: [
        { roman: 'IVmaj7', symbol: IV_maj7.symbol, notes: IV_maj7.notes },
        { roman: 'IV-7', symbol: iv_m7.symbol, notes: iv_m7.notes },
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
      ],
    },
    {
      id: 'bvi-maj7',
      roman: 'bVImaj7',
      symbol: bVI_maj7.symbol,
      sourceMode: `${keyRoot.label} Eólico (Menor Natural)`,
      borrowedDegrees: 'b6 y b3 de la tonalidad',
      borrowedNoteNames: extractBorrowed(bVI_maj7.notes),
      emotionalEffect:
        'Amplitud épica, heroica y cinematográfica; genera un contraste dramático muy poderoso antes de subir hacia bVII y I.',
      progressionLabel: `${bVI_maj7.symbol} → ${bVII_7.symbol} → ${I_maj7.symbol}`,
      chordNotes: bVI_maj7.notes,
      progressionSteps: [
        { roman: 'bVImaj7', symbol: bVI_maj7.symbol, notes: bVI_maj7.notes },
        { roman: 'bVII7', symbol: bVII_7.symbol, notes: bVII_7.notes },
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
      ],
    },
    {
      id: 'bvii-7',
      roman: 'bVII7',
      symbol: bVII_7.symbol,
      sourceMode: `${keyRoot.label} Mixolidio / Eólico`,
      borrowedDegrees: 'b7 y b6 (resolución "Backdoor")',
      borrowedNoteNames: extractBorrowed(bVII_7.notes),
      emotionalEffect:
        'Giro cálido, soul y jazzero ("Backdoor Dominant"): resuelve subiendo un tono completo hacia la tónica con suavidad inesperada.',
      progressionLabel: `${iv_m7.symbol} → ${bVII_7.symbol} → ${I_maj7.symbol}`,
      chordNotes: bVII_7.notes,
      progressionSteps: [
        { roman: 'IV-7', symbol: iv_m7.symbol, notes: iv_m7.notes },
        { roman: 'bVII7', symbol: bVII_7.symbol, notes: bVII_7.notes },
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
      ],
    },
    {
      id: 'bii-maj7',
      roman: 'bIImaj7',
      symbol: bII_maj7.symbol,
      sourceMode: `${keyRoot.label} Frigio`,
      borrowedDegrees: 'b2 y b6 (Color Napolitano / Frigio)',
      borrowedNoteNames: extractBorrowed(bII_maj7.notes),
      emotionalEffect:
        'Tinte oscuro, elegante, flamenco/español o misterioso; cae por semitono hacia la tónica con una resolución sumamente emotiva.',
      progressionLabel: `${I_maj7.symbol} → ${bII_maj7.symbol} → ${I_maj7.symbol}`,
      chordNotes: bII_maj7.notes,
      progressionSteps: [
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
        { roman: 'bIImaj7', symbol: bII_maj7.symbol, notes: bII_maj7.notes },
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
      ],
    },
    {
      id: 'biii-maj7',
      roman: 'bIIImaj7',
      symbol: bIII_maj7.symbol,
      sourceMode: `${keyRoot.label} Eólico / Dórico`,
      borrowedDegrees: 'b3 y b7 de la tonalidad',
      borrowedNoteNames: extractBorrowed(bIII_maj7.notes),
      emotionalEffect:
        'Brillo súbito y aventurero: despega con energía épica típica del rock sinfónico, anime y bandas sonoras modernas.',
      progressionLabel: `${I_maj7.symbol} → ${bIII_maj7.symbol} → ${IV_maj7.symbol}`,
      chordNotes: bIII_maj7.notes,
      progressionSteps: [
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
        { roman: 'bIIImaj7', symbol: bIII_maj7.symbol, notes: bIII_maj7.notes },
        { roman: 'IVmaj7', symbol: IV_maj7.symbol, notes: IV_maj7.notes },
      ],
    },
    {
      id: 'ii-m7b5',
      roman: 'II-7(b5)',
      symbol: ii_m7b5.symbol,
      sourceMode: `${keyRoot.label} Eólico / Mayor Armónica`,
      borrowedDegrees: 'b6 de la tonalidad (como b5 de ii)',
      borrowedNoteNames: extractBorrowed(ii_m7b5.notes),
      emotionalEffect:
        'Subdominante menor cargado de dramatismo y sensibilidad: añade profundidad inmediata a cualquier cadencia ii → V → I.',
      progressionLabel: `${ii_m7b5.symbol} → ${V_7.symbol} → ${I_maj7.symbol}`,
      chordNotes: ii_m7b5.notes,
      progressionSteps: [
        { roman: 'II-7(b5)', symbol: ii_m7b5.symbol, notes: ii_m7b5.notes },
        { roman: 'V7', symbol: V_7.symbol, notes: V_7.notes },
        { roman: 'Imaj7', symbol: I_maj7.symbol, notes: I_maj7.notes },
      ],
    },
  ];
}

// ============================================================================
// 3. DOMINANTES SECUNDARIOS, MÓDULOS II-7 -> V7 Y SUSTITUTOS (SubV7)
// ============================================================================

export type SecondaryDomTargetId = 'II' | 'III' | 'IV' | 'V' | 'VI';

export interface SecondaryDominantItem {
  id: SecondaryDomTargetId;
  romanV7: string;
  romanSubV7: string;
  romanRelII: string;
  targetRoman: string;
  targetSymbol: string;
  v7Symbol: string;
  relIISymbol: string;
  subV7Symbol: string;
  sharedTritoneLabel: string;
  explanation: string;
  targetNotes: VoicedNote[];
  v7Notes: VoicedNote[];
  relIINotes: VoicedNote[];
  subV7Notes: VoicedNote[];
}

export interface SecondaryDomChain {
  id: 'circle-fifths' | 'chromatic-subv7';
  title: string;
  subtitle: string;
  romanSummary: string;
  steps: { roman: string; symbol: string; notes: VoicedNote[] }[];
}

export interface SecondaryDominantsAnalysis {
  keyRoot: RootNoteOption;
  items: SecondaryDominantItem[];
  chains: SecondaryDomChain[];
}

export function computeSecondaryDominants(keyId: string): SecondaryDominantsAnalysis {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;

  const domPrefersFlats = (pc: number) => {
    const n = mod12(pc);
    return n === 0 || n === 1 || n === 3 || n === 5 || n === 6 || n === 8 || n === 10;
  };

  const spellSecondaryRoot = (pc: number, biasFlats: boolean): { name: string; useFlats: boolean } => {
    const norm = mod12(pc);
    const useFlats = biasFlats ? norm === 1 || norm === 3 || norm === 6 || norm === 8 || norm === 10 || domPrefersFlats(norm) : domPrefersFlats(norm);
    const name = useFlats ? FLAT_NAMES[norm] : SHARP_NAMES[norm];
    return { name, useFlats };
  };

  const configs: {
    id: SecondaryDomTargetId;
    targetDegIdx: number; // 0-based index in major scale
    targetRoman: string;
    targetQuality: 'm7' | 'maj7' | 'dom7';
    relIIQuality: 'm7' | 'm7b5';
    explanation: string;
  }[] = [
    {
      id: 'II',
      targetDegIdx: 1,
      targetRoman: 'ii7',
      targetQuality: 'm7',
      relIIQuality: 'm7b5',
      explanation: 'Toniciza brevemente al segundo grado, abriendo con fuerza el camino clásico hacia ii7 – V7 – Imaj7.',
    },
    {
      id: 'III',
      targetDegIdx: 2,
      targetRoman: 'iii7',
      targetQuality: 'm7',
      relIIQuality: 'm7b5',
      explanation: 'Introduce dos alteraciones que iluminan el salto hacia el iii7, muy usado en bolero, jazz y pop sofisticado.',
    },
    {
      id: 'IV',
      targetDegIdx: 3,
      targetRoman: 'IVmaj7',
      targetQuality: 'maj7',
      relIIQuality: 'm7',
      explanation: 'Convierte la tónica en dominante (I7) añadiendo la b7 para empujar con calidez hacia el IV grado.',
    },
    {
      id: 'V',
      targetDegIdx: 4,
      targetRoman: 'V7',
      targetQuality: 'dom7',
      relIIQuality: 'm7',
      explanation: 'Es el "Dominante del Dominante" (II7): multiplica el impulso de tensión antes de caer al V7 principal.',
    },
    {
      id: 'VI',
      targetDegIdx: 5,
      targetRoman: 'vi7',
      targetQuality: 'm7',
      relIIQuality: 'm7b5',
      explanation: 'Uno de los giros más emotivos de la música popular: prepara la llegada al relativo menor (vi7).',
    },
  ];

  const items: SecondaryDominantItem[] = configs.map((cfg) => {
    const targetDeg = scale[cfg.targetDegIdx];
    const targetChord = buildCompactChord(targetDeg.name, targetDeg.pc, cfg.targetQuality, pf);

    // V7/X is 7 semitones above target (fifth above target)
    const v7Pc = mod12(targetDeg.pc + 7);
    // Keep diatonic root name if v7Pc matches a diatonic scale degree (e.g. A7 = V7/II in C, E7 = V7/VI in C)
    const matchingScaleDeg = scale.find((s) => s.pc === v7Pc);
    const v7RootName = matchingScaleDeg
      ? matchingScaleDeg.name
      : spellSecondaryRoot(v7Pc, pf).name;
    const v7UseFlats = domPrefersFlats(v7Pc);
    const v7Chord = buildCompactChord(v7RootName, v7Pc, 'dom7', v7UseFlats);

    // Related II-7 of V7/X is 2 semitones above target (fifth above V7/X)
    const relIIPc = mod12(targetDeg.pc + 2);
    const matchingRelDeg = scale.find((s) => s.pc === relIIPc);
    const relIIRootName = matchingRelDeg
      ? matchingRelDeg.name
      : spellSecondaryRoot(relIIPc, true).name;
    const relIIUseFlats = relIIRootName.includes('b') || preferFlatsForRoot(relIIPc, true);
    const relIIChord = buildCompactChord(relIIRootName, relIIPc, cfg.relIIQuality, relIIUseFlats);

    // SubV7/X is 1 semitone above target (tritone away from V7/X -> resolves half-step down!)
    const subV7Pc = mod12(targetDeg.pc + 1);
    const subV7RootName = FLAT_NAMES[subV7Pc];
    const subV7UseFlats = domPrefersFlats(subV7Pc) || subV7RootName.includes('b');
    const subV7Chord = buildCompactChord(subV7RootName, subV7Pc, 'dom7', subV7UseFlats);

    const v7Third = v7Chord.notes[1];
    const v7Seventh = v7Chord.notes[3];

    return {
      id: cfg.id,
      romanV7: `V7 / ${cfg.id}`,
      romanSubV7: `SubV7 / ${cfg.id}`,
      romanRelII: cfg.relIIQuality === 'm7b5' ? `II-7(b5) / ${cfg.id}` : `II-7 / ${cfg.id}`,
      targetRoman: cfg.targetRoman,
      targetSymbol: targetChord.symbol,
      v7Symbol: v7Chord.symbol,
      relIISymbol: relIIChord.symbol,
      subV7Symbol: subV7Chord.symbol,
      sharedTritoneLabel: `${v7Third.displayName} + ${v7Seventh.displayName}`,
      explanation: cfg.explanation,
      targetNotes: targetChord.notes,
      v7Notes: v7Chord.notes,
      relIINotes: relIIChord.notes,
      subV7Notes: subV7Chord.notes,
    };
  });

  const itemVI = items.find((i) => i.id === 'VI')!;
  const itemII = items.find((i) => i.id === 'II')!;
  const itemV = items.find((i) => i.id === 'V')!;
  const V7_main = buildCompactChord(scale[4].name, scale[4].pc, 'dom7', pf);
  const bII7_mainPc = mod12(scale[0].pc + 1);
  const SubV7_I = buildCompactChord(
    FLAT_NAMES[bII7_mainPc],
    bII7_mainPc,
    'dom7',
    domPrefersFlats(bII7_mainPc) || FLAT_NAMES[bII7_mainPc].includes('b')
  );
  const Imaj7_main = buildCompactChord(scale[0].name, scale[0].pc, 'maj7', pf);

  const chains: SecondaryDomChain[] = [
    {
      id: 'circle-fifths',
      title: 'Cadena de Dominantes por Quintas',
      subtitle: 'Efecto dominó de dominantes secundarios cayendo por quintas hasta la tónica',
      romanSummary: 'V7/VI → V7/II → V7/V → V7 → Imaj7',
      steps: [
        { roman: 'V7/VI', symbol: itemVI.v7Symbol, notes: itemVI.v7Notes },
        { roman: 'V7/II', symbol: itemII.v7Symbol, notes: itemII.v7Notes },
        { roman: 'V7/V', symbol: itemV.v7Symbol, notes: itemV.v7Notes },
        { roman: 'V7', symbol: V7_main.symbol, notes: V7_main.notes },
        { roman: 'Imaj7', symbol: Imaj7_main.symbol, notes: Imaj7_main.notes },
      ],
    },
    {
      id: 'chromatic-subv7',
      title: 'Cadena Cromática Alternando SubV7',
      subtitle: 'Sustituyendo dominantes alternos por su SubV7 el bajo desciende por semitonos',
      romanSummary: 'V7/VI → SubV7/II → V7/V → SubV7/I → Imaj7',
      steps: [
        { roman: 'V7/VI', symbol: itemVI.v7Symbol, notes: itemVI.v7Notes },
        { roman: 'SubV7/II', symbol: itemII.subV7Symbol, notes: itemII.subV7Notes },
        { roman: 'V7/V', symbol: itemV.v7Symbol, notes: itemV.v7Notes },
        { roman: 'SubV7/I', symbol: SubV7_I.symbol, notes: SubV7_I.notes },
        { roman: 'Imaj7', symbol: Imaj7_main.symbol, notes: Imaj7_main.notes },
      ],
    },
  ];

  return {
    keyRoot,
    items,
    chains,
  };
}
