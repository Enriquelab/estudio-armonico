import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  NOTE_COLORS,
  ROOT_OPTIONS,
  RootNoteOption,
  VoicedNote,
} from './theory';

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

/**
 * Spells a pitch class with a specific target diatonic letter (C..B) when it requires
 * at most one sharp or flat. Falls back cleanly to practical key-consistent spelling
 * if a theoretical double accidental (## / bb) would occur.
 */
function spellForLetter(
  targetLetter: BaseLetter,
  targetPc: number,
  fallbackPreferFlats: boolean
): { displayName: string; theoreticalName: string; usedFallback: boolean } {
  const naturalPc = LETTER_NATURAL_PC[targetLetter];
  const delta = ((mod12(targetPc) - naturalPc + 18) % 12) - 6; // -6..+5

  if (delta === 0) {
    return { displayName: targetLetter, theoreticalName: targetLetter, usedFallback: false };
  }
  if (delta === 1) {
    return { displayName: `${targetLetter}#`, theoreticalName: `${targetLetter}#`, usedFallback: false };
  }
  if (delta === -1) {
    return { displayName: `${targetLetter}b`, theoreticalName: `${targetLetter}b`, usedFallback: false };
  }

  const theoreticalName =
    delta === 2
      ? `${targetLetter}##`
      : delta === -2
        ? `${targetLetter}bb`
        : fallbackPreferFlats
          ? FLAT_NAMES[mod12(targetPc)]
          : SHARP_NAMES[mod12(targetPc)];

  const practical = fallbackPreferFlats
    ? FLAT_NAMES[mod12(targetPc)]
    : SHARP_NAMES[mod12(targetPc)];

  return { displayName: practical, theoreticalName, usedFallback: true };
}

function spellStrictMajorScale(keyRoot: RootNoteOption): string[] {
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  return MAJOR_SCALE_OFFSETS.map((offset, degIdx) => {
    const letter = LETTERS[(rootLetterIdx + degIdx) % 7];
    const targetPc = mod12(keyRoot.pitchClass + offset);
    return spellForLetter(letter, targetPc, keyRoot.preferFlats).displayName;
  });
}

function getAltEnharmonicName(displayName: string, pc: number): string | null {
  const normPc = mod12(pc);
  // Black keys always have an exact sharp/flat twin
  const blackPairs: Record<number, [string, string]> = {
    1: ['C#', 'Db'],
    3: ['D#', 'Eb'],
    6: ['F#', 'Gb'],
    8: ['G#', 'Ab'],
    10: ['A#', 'Bb'],
  };
  if (blackPairs[normPc]) {
    const [a, b] = blackPairs[normPc];
    return displayName === a ? b : a;
  }

  // White-key enharmonic equivalents (critical in C# / F# / B / Cb / Fb contexts)
  if (displayName === 'E#') return 'F';
  if (displayName === 'B#') return 'C';
  if (displayName === 'Cb') return 'B';
  if (displayName === 'Fb') return 'E';
  if (normPc === 5 && displayName === 'F') return 'E#';
  if (normPc === 0 && displayName === 'C') return 'B#';
  if (normPc === 11 && displayName === 'B') return 'Cb';
  if (normPc === 4 && displayName === 'E') return 'Fb';
  return null;
}

function makeNote(midi: number, degree: string, displayName: string, preferFlats: boolean): VoicedNote {
  return buildVoicedNote(midi, degree, preferFlats, displayName);
}

// ============================================================================
// SUB-PESTAÑA 1A: ESCALA CROMÁTICA Y ENARMONÍA
// ============================================================================

export interface ChromaticSemitoneItem {
  semitone: number; // 0..11
  midi: number;
  isDiatonic: boolean;
  diatonicDegree: number | null; // 1..7
  primaryName: string;
  altName: string | null;
  primaryNote: VoicedNote;
  altNote: VoicedNote | null;
}

export interface EnharmonicPairDemo {
  id: string;
  midi: number;
  primaryNote: VoicedNote;
  altNote: VoicedNote;
  contextNote: string;
  isWhiteKeyEnharmonic: boolean;
}

export interface ChromaticEnharmonyAnalysis {
  keyRoot: RootNoteOption;
  majorScaleSpellings: string[];
  accidentalSignatureLabel: string;
  spellingRuleNote: string;
  semitones: ChromaticSemitoneItem[];
  majorScaleNotes: VoicedNote[]; // 8 notes (1..7 + 8va)
  chromaticScaleNotes: VoicedNote[]; // 13 notes (0..12)
  enharmonicPairs: EnharmonicPairDemo[];
}

export function computeChromaticEnharmony(keyId: string): ChromaticEnharmonyAnalysis {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59 (C3..B3)
  const majorSpellings = spellStrictMajorScale(keyRoot);

  const sharpCount = majorSpellings.filter((n) => n.includes('#')).length;
  const flatCount = majorSpellings.filter((n) => n.includes('b')).length;

  const accidentalSignatureLabel =
    sharpCount === 0 && flatCount === 0
      ? '0 alteraciones (solo teclas blancas)'
      : sharpCount > 0
        ? `${sharpCount} ${sharpCount === 1 ? 'sostenido' : 'sostenidos'} (#)`
        : `${flatCount} ${flatCount === 1 ? 'bemol' : 'bemoles'} (b)`;

  let spellingRuleNote =
    `En ${keyRoot.label} Mayor cada grado usa una letra distinta (de ${keyRoot.baseLetter} hasta completar las 7 letras) sin mezclar sostenidos ni bemoles.`;
  if (keyRoot.id === 'C#') {
    spellingRuleNote =
      'C# Mayor usa 7 sostenidos: las notas E# (tecla de F) y B# (tecla de C) existen para no repetir las letras F ni C. Su gemela enarmónica práctica es Db Mayor (5 bemoles).';
  } else if (keyRoot.id === 'F#') {
    spellingRuleNote =
      'F# Mayor usa 6 sostenidos: el 7º grado se escribe E# (misma tecla física que F) para no repetir la letra F ni mezclar alteraciones.';
  } else if (keyRoot.preferFlats && flatCount > 0) {
    spellingRuleNote =
      `${keyRoot.label} Mayor pertenece a la familia de bemoles (${flatCount}b): ningún grado repite letra ni mezcla sostenidos.`;
  }

  const diatonicOffsetToDeg = new Map<number, number>();
  MAJOR_SCALE_OFFSETS.forEach((off, idx) => diatonicOffsetToDeg.set(off, idx + 1));

  const semitones: ChromaticSemitoneItem[] = Array.from({ length: 12 }, (_, st) => {
    const midi = baseMidi + st;
    const pc = mod12(midi);
    const deg = diatonicOffsetToDeg.get(st) ?? null;
    const primaryName =
      deg !== null
        ? majorSpellings[deg - 1]
        : keyRoot.preferFlats
          ? FLAT_NAMES[pc]
          : SHARP_NAMES[pc];
    const altName = getAltEnharmonicName(primaryName, pc);
    const degreeTag = deg !== null ? `${deg}°` : 'Crom.';

    const primaryNote = makeNote(midi, degreeTag, primaryName, keyRoot.preferFlats);
    const altNote = altName ? makeNote(midi, 'Enarm.', altName, !keyRoot.preferFlats) : null;

    return {
      semitone: st,
      midi,
      isDiatonic: deg !== null,
      diatonicDegree: deg,
      primaryName,
      altName,
      primaryNote,
      altNote,
    };
  });

  const majorScaleNotes: VoicedNote[] = [
    ...MAJOR_SCALE_OFFSETS.map((off, idx) =>
      makeNote(baseMidi + off, `${idx + 1}`, majorSpellings[idx], keyRoot.preferFlats)
    ),
    makeNote(baseMidi + 12, '8', keyRoot.label, keyRoot.preferFlats),
  ];

  const chromaticScaleNotes: VoicedNote[] = [
    ...semitones.map((s) => s.primaryNote),
    makeNote(baseMidi + 12, '8°', keyRoot.label, keyRoot.preferFlats),
  ];

  // Curate interactive enharmonic comparison pairs (black keys + active white-key enharmonics)
  const enharmonicPairs: EnharmonicPairDemo[] = [];
  for (const item of semitones) {
    if (!item.altNote || !item.altName) continue;
    const isBlack = [1, 3, 6, 8, 10].includes(mod12(item.midi));
    const isSpecialWhite =
      item.primaryName === 'E#' ||
      item.primaryName === 'B#' ||
      item.primaryName === 'Cb' ||
      item.primaryName === 'Fb';

    if (isBlack || isSpecialWhite) {
      const contextNote = isSpecialWhite
        ? `Misma tecla blanca física: en ${keyRoot.label} Mayor se escribe ${item.primaryName} (${item.primaryNote.spanishName}) para mantener las 7 letras sin repetir.`
        : item.isDiatonic
          ? `Nota diatónica (grado ${item.diatonicDegree}°) de ${keyRoot.label} Mayor: aquí se escribe ${item.primaryName}, no ${item.altName}, aunque suenan exactamente igual.`
          : `Misma tecla negra y misma frecuencia: se escribe ${item.primaryName} en contexto ascendente/sostenidos o ${item.altName} en contexto descendente/bemoles.`;

      enharmonicPairs.push({
        id: `${item.primaryName}-${item.altName}`,
        midi: item.midi,
        primaryNote: makeNote(item.midi, item.primaryName, item.primaryName, keyRoot.preferFlats),
        altNote: makeNote(item.midi, item.altName, item.altName, !keyRoot.preferFlats),
        contextNote,
        isWhiteKeyEnharmonic: isSpecialWhite,
      });
    }
  }

  // Always include at least one white-key enharmonic pedagogical pair (E# = F) if not already present
  if (!enharmonicPairs.some((p) => p.isWhiteKeyEnharmonic)) {
    const fMidi = baseMidi + mod12(5 - keyRoot.pitchClass);
    enharmonicPairs.push({
      id: 'E#-F',
      midi: fMidi,
      primaryNote: makeNote(fMidi, 'E#', 'E#', false),
      altNote: makeNote(fMidi, 'F', 'F', true),
      contextNote:
        'Enarmonía en tecla blanca: E# (Mi#) y F (Fa) comparten exactamente la misma tecla y frecuencia (como ocurre en F# y C# Mayor).',
      isWhiteKeyEnharmonic: true,
    });
  }

  return {
    keyRoot,
    majorScaleSpellings: majorSpellings,
    accidentalSignatureLabel,
    spellingRuleNote,
    semitones,
    majorScaleNotes,
    chromaticScaleNotes,
    enharmonicPairs,
  };
}

// ============================================================================
// SUB-PESTAÑA 1B: INTERVALOS Y CUALIDADES (2ªm hasta 8ªJ)
// ============================================================================

export type IntervalId =
  | '2m'
  | '2M'
  | '3m'
  | '3M'
  | '4J'
  | 'tritono'
  | '5J'
  | '6m'
  | '6M'
  | '7m'
  | '7M'
  | '8J';

export interface IntervalItem {
  id: IntervalId;
  shortLabel: string;
  nameSpanish: string;
  qualityTag: 'Menor' | 'Mayor' | 'Justo' | 'Aum / Dism';
  semitones: number;
  tonesLabel: string;
  rootNote: VoicedNote;
  targetNote: VoicedNote;
  altSpellingLabel?: string;
  character: string;
  alterDownText: string;
  alterUpText: string;
  isCriticalPoint: boolean;
  criticalPointLabel?: string;
  invertedNameSpanish: string;
  invertedSemitones: number;
  invertedRuleSummary: string;
  invertedPairNotes: [VoicedNote, VoicedNote];
}

interface IntervalBlueprint {
  id: IntervalId;
  shortLabel: string;
  nameSpanish: string;
  qualityTag: 'Menor' | 'Mayor' | 'Justo' | 'Aum / Dism';
  semitones: number;
  letterSteps: number;
  tonesLabel: string;
  degreeLabel: string;
  character: string;
  alterDownText: string;
  alterUpText: string;
  isCriticalPoint?: boolean;
  criticalPointLabel?: string;
  invertedNameSpanish: string;
  invertedRuleSummary: string;
}

const INTERVAL_BLUEPRINTS: IntervalBlueprint[] = [
  {
    id: '2m',
    shortLabel: '2m',
    nameSpanish: '2ª Menor',
    qualityTag: 'Menor',
    semitones: 1,
    letterSteps: 1,
    tonesLabel: '½ tono',
    degreeLabel: 'b2',
    character: 'Tensión muy cercana y cinematográfica (aire frigio o suspenso inmediato).',
    alterDownText: 'Bajar ½ tono devuelve al Unísono (misma nota, 0 semitonos).',
    alterUpText: 'Subir ½ tono la convierte en 2ª Mayor (1 tono completo, más abierta).',
    isCriticalPoint: true,
    criticalPointLabel: 'Semitono mínimo (máxima fricción / base de notas a evitar b9)',
    invertedNameSpanish: '7ª Mayor',
    invertedRuleSummary: '2 + 7 = 9 · Menor se invierte en Mayor (1 + 11 = 12 st)',
  },
  {
    id: '2M',
    shortLabel: '2M',
    nameSpanish: '2ª Mayor',
    qualityTag: 'Mayor',
    semitones: 2,
    letterSteps: 1,
    tonesLabel: '1 tono',
    degreeLabel: '2',
    character: 'Paso diatónico natural y brillante; base de las escalas mayores y la 9ª.',
    alterDownText: 'Bajar ½ tono la vuelve 2ª Menor (roce estrecho de semitono).',
    alterUpText: 'Subir ½ tono la convierte en 3ª Menor (o 2ª aumentada enarmónica).',
    invertedNameSpanish: '7ª Menor',
    invertedRuleSummary: '2 + 7 = 9 · Mayor se invierte en Menor (2 + 10 = 12 st)',
  },
  {
    id: '3m',
    shortLabel: '3m',
    nameSpanish: '3ª Menor',
    qualityTag: 'Menor',
    semitones: 3,
    letterSteps: 2,
    tonesLabel: '1½ tonos',
    degreeLabel: 'b3',
    character: 'Define el color menor: expresivo, nostálgico, introspectivo o bluesy.',
    alterDownText: 'Bajar ½ tono la convierte en 2ª Mayor (pierde identidad de 3ª).',
    alterUpText: 'Subir ½ tono la transforma en 3ª Mayor, iluminando todo el acorde.',
    isCriticalPoint: true,
    criticalPointLabel: 'Punto crítico modal: define el modo Menor (1 semitono define Mayor vs. Menor)',
    invertedNameSpanish: '6ª Mayor',
    invertedRuleSummary: '3 + 6 = 9 · Menor se invierte en Mayor (3 + 9 = 12 st)',
  },
  {
    id: '3M',
    shortLabel: '3M',
    nameSpanish: '3ª Mayor',
    qualityTag: 'Mayor',
    semitones: 4,
    letterSteps: 2,
    tonesLabel: '2 tonos',
    degreeLabel: '3',
    character: 'Define el color mayor: abierto, luminoso, cálido y alegre.',
    alterDownText: 'Bajar ½ tono la transforma en 3ª Menor (cambia el modo de mayor a menor).',
    alterUpText: 'Subir ½ tono la lleva a 4ª Justa (efecto suspendido sus4).',
    isCriticalPoint: true,
    criticalPointLabel: 'Punto crítico modal: define el modo Mayor y guía las tensiones',
    invertedNameSpanish: '6ª Menor',
    invertedRuleSummary: '3 + 6 = 9 · Mayor se invierte en Menor (4 + 8 = 12 st)',
  },
  {
    id: '4J',
    shortLabel: '4J',
    nameSpanish: '4ª Justa',
    qualityTag: 'Justo',
    semitones: 5,
    letterSteps: 3,
    tonesLabel: '2½ tonos',
    degreeLabel: '4',
    character: 'Sonido firme, abierto y ceremonial; protagonista del acorde sus4 y armonía cuartal.',
    alterDownText: 'Bajar ½ tono resuelve suavemente hacia la 3ª Mayor.',
    alterUpText: 'Subir ½ tono genera el Tritono (4ª aumentada / color Lidio #11).',
    invertedNameSpanish: '5ª Justa',
    invertedRuleSummary: '4 + 5 = 9 · Justo permanece Justo (5 + 7 = 12 st)',
  },
  {
    id: 'tritono',
    shortLabel: '#4 / b5',
    nameSpanish: 'Tritono (4ª Aum / 5ª Dism)',
    qualityTag: 'Aum / Dism',
    semitones: 6,
    letterSteps: 3,
    tonesLabel: '3 tonos',
    degreeLabel: '#4/b5',
    character: 'Divide la octava exactamente a la mitad; es el motor magnético del dominante y del suspenso.',
    alterDownText: 'Bajar ½ tono estabiliza el choque en una 4ª Justa.',
    alterUpText: 'Subir ½ tono resuelve la tensión en una 5ª Justa sólida.',
    isCriticalPoint: true,
    criticalPointLabel: 'Eje simétrico exacto (6 + 6 = 12 st): se invierte en sí mismo',
    invertedNameSpanish: 'Tritono (5ª Dism / 4ª Aum)',
    invertedRuleSummary: '4 + 5 = 9 · Aumentado ↔ Disminuido (6 + 6 = 12 st, simétrico)',
  },
  {
    id: '5J',
    shortLabel: '5J',
    nameSpanish: '5ª Justa',
    qualityTag: 'Justo',
    semitones: 7,
    letterSteps: 4,
    tonesLabel: '3½ tonos',
    degreeLabel: '5',
    character: 'Máxima estabilidad estructural después de la octava; base de los power chords.',
    alterDownText: 'Bajar ½ tono crea la 5ª Disminuida (tritono inestable).',
    alterUpText: 'Subir ½ tono crea la 5ª Aumentada (empuje ascendente / 6ª menor enarmónica).',
    invertedNameSpanish: '4ª Justa',
    invertedRuleSummary: '5 + 4 = 9 · Justo permanece Justo (7 + 5 = 12 st)',
  },
  {
    id: '6m',
    shortLabel: '6m',
    nameSpanish: '6ª Menor',
    qualityTag: 'Menor',
    semitones: 8,
    letterSteps: 5,
    tonesLabel: '4 tonos',
    degreeLabel: 'b6',
    character: 'Color romántico y dramático con atracción natural hacia la 5ª justa.',
    alterDownText: 'Bajar ½ tono resuelve con gravedad directa sobre la 5ª Justa.',
    alterUpText: 'Subir ½ tono abre el brillo hacia la 6ª Mayor (color dórico o mayor dulce).',
    invertedNameSpanish: '3ª Mayor',
    invertedRuleSummary: '6 + 3 = 9 · Menor se invierte en Mayor (8 + 4 = 12 st)',
  },
  {
    id: '6M',
    shortLabel: '6M',
    nameSpanish: '6ª Mayor',
    qualityTag: 'Mayor',
    semitones: 9,
    letterSteps: 5,
    tonesLabel: '4½ tonos',
    degreeLabel: '6',
    character: 'Dulce, cálida y melódica; da identidad a los acordes 6, m6 y a la 13ª.',
    alterDownText: 'Bajar ½ tono la convierte en 6ª Menor (giro más melancólico).',
    alterUpText: 'Subir ½ tono entra en la zona de la 7ª Menor.',
    invertedNameSpanish: '3ª Menor',
    invertedRuleSummary: '6 + 3 = 9 · Mayor se invierte en Menor (9 + 3 = 12 st)',
  },
  {
    id: '7m',
    shortLabel: '7m',
    nameSpanish: '7ª Menor',
    qualityTag: 'Menor',
    semitones: 10,
    letterSteps: 6,
    tonesLabel: '5 tonos',
    degreeLabel: 'b7',
    character: 'Aporta carácter blues, soul y empuje dominante sin la dulzura estática de la 7ª mayor.',
    alterDownText: 'Bajar ½ tono la suaviza hacia la 6ª Mayor.',
    alterUpText: 'Subir ½ tono la transforma en 7ª Mayor (sensible a medio tono de la octava).',
    invertedNameSpanish: '2ª Mayor',
    invertedRuleSummary: '7 + 2 = 9 · Menor se invierte en Mayor (10 + 2 = 12 st)',
  },
  {
    id: '7M',
    shortLabel: '7M',
    nameSpanish: '7ª Mayor',
    qualityTag: 'Mayor',
    semitones: 11,
    letterSteps: 6,
    tonesLabel: '5½ tonos',
    degreeLabel: '7',
    character: 'Brillante, soñadora y sensible: a solo un semitono de resolver a la octava.',
    alterDownText: 'Bajar ½ tono la convierte en 7ª Menor (color dominante o menor 7).',
    alterUpText: 'Subir ½ tono completa y cierra la Octava Justa.',
    isCriticalPoint: true,
    criticalPointLabel: 'Nota sensible: a 1 semitono de la tónica, su inversión es una 2ª menor',
    invertedNameSpanish: '2ª Menor',
    invertedRuleSummary: '7 + 2 = 9 · Mayor se invierte en Menor (11 + 1 = 12 st)',
  },
  {
    id: '8J',
    shortLabel: '8J',
    nameSpanish: '8ª Justa',
    qualityTag: 'Justo',
    semitones: 12,
    letterSteps: 0,
    tonesLabel: '6 tonos',
    degreeLabel: '8',
    character: 'Duplica exactamente la frecuencia de la raíz: máxima consonancia y amplitud.',
    alterDownText: 'Bajar ½ tono genera la sensible (7ª Mayor) con fuerte atracción de regreso.',
    alterUpText: 'Subir ½ tono inicia la siguiente octava con una 9ª menor (b9).',
    invertedNameSpanish: 'Unísono Justo (0 st)',
    invertedRuleSummary: '8 + 1 = 9 · Justo permanece Justo (12 + 0 = 12 st)',
  },
];

export function computeIntervalsFromRoot(keyId: string): IntervalItem[] {
  const keyRoot = getKeyRoot(keyId);
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59
  const rootNote = makeNote(baseMidi, '1', keyRoot.label, keyRoot.preferFlats);
  const rootOctaveMidi = baseMidi + 12; // 60..71 (always <= 83)

  return INTERVAL_BLUEPRINTS.map((bp) => {
    const targetMidi = baseMidi + bp.semitones;
    const targetPc = mod12(targetMidi);

    const buildInvertedPair = (tNote: VoicedNote): [VoicedNote, VoicedNote] => {
      if (bp.id === '8J') {
        const unisonNote = makeNote(rootOctaveMidi, 'Unís.', keyRoot.label, keyRoot.preferFlats);
        return [unisonNote, unisonNote];
      }
      const invBottom = makeNote(tNote.midi, 'Inv. Bajo', tNote.displayName, keyRoot.preferFlats);
      const invTop = makeNote(rootOctaveMidi, '1 (8va)', keyRoot.label, keyRoot.preferFlats);
      return [invBottom, invTop];
    };

    if (bp.id === 'tritono') {
      const aug4Letter = LETTERS[(rootLetterIdx + 3) % 7];
      const dim5Letter = LETTERS[(rootLetterIdx + 4) % 7];
      const aug4 = spellForLetter(aug4Letter, targetPc, false);
      const dim5 = spellForLetter(dim5Letter, targetPc, true);
      const primaryDisplay = keyRoot.preferFlats ? dim5.displayName : aug4.displayName;
      const targetNote = makeNote(targetMidi, bp.degreeLabel, primaryDisplay, keyRoot.preferFlats);

      return {
        id: bp.id,
        shortLabel: bp.shortLabel,
        nameSpanish: bp.nameSpanish,
        qualityTag: bp.qualityTag,
        semitones: bp.semitones,
        tonesLabel: bp.tonesLabel,
        rootNote,
        targetNote,
        altSpellingLabel: `4ª Aum: ${aug4.displayName} · 5ª Dism: ${dim5.displayName}`,
        character: bp.character,
        alterDownText: bp.alterDownText,
        alterUpText: bp.alterUpText,
        isCriticalPoint: Boolean(bp.isCriticalPoint),
        criticalPointLabel: bp.criticalPointLabel,
        invertedNameSpanish: bp.invertedNameSpanish,
        invertedSemitones: 12 - bp.semitones,
        invertedRuleSummary: bp.invertedRuleSummary,
        invertedPairNotes: buildInvertedPair(targetNote),
      };
    }

    const targetLetter = LETTERS[(rootLetterIdx + bp.letterSteps) % 7];
    const fallbackFlat = bp.degreeLabel.includes('b') ? true : keyRoot.preferFlats;
    const spelled =
      bp.id === '8J'
        ? { displayName: keyRoot.label, theoreticalName: keyRoot.label, usedFallback: false }
        : spellForLetter(targetLetter, targetPc, fallbackFlat);

    const targetNote = makeNote(targetMidi, bp.degreeLabel, spelled.displayName, fallbackFlat);

    return {
      id: bp.id,
      shortLabel: bp.shortLabel,
      nameSpanish: bp.nameSpanish,
      qualityTag: bp.qualityTag,
      semitones: bp.semitones,
      tonesLabel: bp.tonesLabel,
      rootNote,
      targetNote,
      character: bp.character,
      alterDownText: bp.alterDownText,
      alterUpText: bp.alterUpText,
      isCriticalPoint: Boolean(bp.isCriticalPoint),
      criticalPointLabel: bp.criticalPointLabel,
      invertedNameSpanish: bp.invertedNameSpanish,
      invertedSemitones: 12 - bp.semitones,
      invertedRuleSummary: bp.invertedRuleSummary,
      invertedPairNotes: buildInvertedPair(targetNote),
    };
  });
}

export interface MajorCriticalPointsAnalysis {
  keyRoot: RootNoteOption;
  semitone34: [VoicedNote, VoicedNote];
  semitone78: [VoicedNote, VoicedNote];
  tritonePair: [VoicedNote, VoicedNote];
  resolutionPair: [VoicedNote, VoicedNote];
  semitone34Label: string;
  semitone78Label: string;
  tritoneResolutionSummary: string;
}

/**
 * Calcula los dos puntos críticos de semitono de la escala mayor (grados 3-4 y 7-8)
 * y el tritono estructural que forman los grados 4 y 7 (motor de resolución hacia 3 y 8/1).
 */
export function computeMajorCriticalPoints(keyId: string): MajorCriticalPointsAnalysis {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59 -> +12 = 60..71 <= 83

  const deg3 = makeNote(baseMidi + 4, '3°', scale[2], keyRoot.preferFlats);
  const deg4 = makeNote(baseMidi + 5, '4°', scale[3], keyRoot.preferFlats);
  const deg7 = makeNote(baseMidi + 11, '7°', scale[6], keyRoot.preferFlats);
  const deg8 = makeNote(baseMidi + 12, '8° (1)', scale[0], keyRoot.preferFlats);

  return {
    keyRoot,
    semitone34: [deg3, deg4],
    semitone78: [deg7, deg8],
    tritonePair: [deg4, deg7],
    resolutionPair: [deg3, deg8],
    semitone34Label: `${deg3.displayName} (${deg3.spanishName}) → ${deg4.displayName} (${deg4.spanishName})`,
    semitone78Label: `${deg7.displayName} (${deg7.spanishName}) → ${deg8.displayName} (${deg8.spanishName})`,
    tritoneResolutionSummary: `Los grados 4° (${deg4.displayName}) y 7° (${deg7.displayName}) forman el tritono diatónico: ${deg4.displayName} tiende a bajar ½ tono hacia ${deg3.displayName} (3°) y ${deg7.displayName} tiende a subir ½ tono hacia ${deg8.displayName} (8°/1°).`,
  };
}

// ============================================================================
// SUB-PESTAÑA 1C: CONSTRUCCIÓN POR TERCERAS Y EXTENSIONES (9, 11/#11, 13)
// ============================================================================

export type BasicTriadId = 'major' | 'minor' | 'aug' | 'dim' | 'sus4';
export type BasicSeventhId = 'maj7' | 'dom7' | 'min7' | 'm7b5' | 'dim7';
export type ExtensionBaseFamilyId = 'maj7' | 'dom7' | 'min7';
export type UpperExtFlag = '9' | '11' | '#11' | '13';

export interface BuiltChordExample {
  id: string;
  label: string;
  symbol: string;
  thirdStackFormula: string;
  degreeFormula: string;
  explanation: string;
  notes: VoicedNote[];
}

export interface ExtensionStackResult {
  symbol: string;
  familyLabel: string;
  formula: string;
  notes: VoicedNote[];
  extensionNotesMeta: {
    degree: string;
    note: VoicedNote;
    lowerOctaveOrigin: string;
    soundTip: string;
  }[];
  clashWarning?: string;
}

function buildSpelledChordNotes(
  keyRoot: RootNoteOption,
  baseMidi: number,
  specs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[]
): VoicedNote[] {
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  return specs.map((spec, idx) => {
    const midi = baseMidi + spec.semitones;
    if (idx === 0) {
      return makeNote(midi, spec.degree, keyRoot.label, keyRoot.preferFlats);
    }
    const targetLetter = LETTERS[(rootLetterIdx + spec.letterSteps) % 7];
    const fallbackFlat =
      spec.preferFlatHint !== undefined
        ? spec.preferFlatHint
        : spec.degree.includes('b')
          ? true
          : spec.degree.includes('#')
            ? false
            : keyRoot.preferFlats;
    const spelled = spellForLetter(targetLetter, mod12(midi), fallbackFlat);
    return makeNote(midi, spec.degree, spelled.displayName, fallbackFlat);
  });
}

export function computeTriadsByThirds(keyId: string): BuiltChordExample[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const defs: {
    id: BasicTriadId;
    label: string;
    suffix: string;
    thirdStackFormula: string;
    degreeFormula: string;
    explanation: string;
    specs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[];
  }[] = [
    {
      id: 'major',
      label: 'Mayor',
      suffix: '',
      thirdStackFormula: '3ª Mayor + 3ª Menor',
      degreeFormula: '1 - 3 - 5',
      explanation: 'Base brillante y estable: 4 semitonos abajo y 3 semitonos arriba.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ],
    },
    {
      id: 'minor',
      label: 'Menor',
      suffix: 'm',
      thirdStackFormula: '3ª Menor + 3ª Mayor',
      degreeFormula: '1 - b3 - 5',
      explanation: 'Se invierte el orden de las terceras (3 + 4 semitonos), tiñendo el acorde de nostalgia.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ],
    },
    {
      id: 'aug',
      label: 'Aumentada',
      suffix: 'aug',
      thirdStackFormula: '3ª Mayor + 3ª Mayor',
      degreeFormula: '1 - 3 - #5',
      explanation: 'Dos terceras mayores apiladas (4 + 4 st): expansión simétrica y tensión flotante.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 8, letterSteps: 4, degree: '#5', preferFlatHint: false },
      ],
    },
    {
      id: 'dim',
      label: 'Disminuida',
      suffix: 'dim',
      thirdStackFormula: '3ª Menor + 3ª Menor',
      degreeFormula: '1 - b3 - b5',
      explanation: 'Dos terceras menores apiladas (3 + 3 st): genera un tritono interno que pide resolver.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlatHint: true },
      ],
    },
    {
      id: 'sus4',
      label: 'sus4',
      suffix: 'sus4',
      thirdStackFormula: '4ª Justa + 2ª Mayor (sin 3ª)',
      degreeFormula: '1 - 4 - 5',
      explanation: 'Rompe temporalmente el apilamiento por terceras sustituyendo la 3ª por la 4ª justa.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ],
    },
  ];

  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    symbol: `${keyRoot.label}${d.suffix}`,
    thirdStackFormula: d.thirdStackFormula,
    degreeFormula: d.degreeFormula,
    explanation: d.explanation,
    notes: buildSpelledChordNotes(keyRoot, baseMidi, d.specs),
  }));
}

export function computeSeventhsByThirds(keyId: string): BuiltChordExample[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const defs: {
    id: BasicSeventhId;
    label: string;
    suffix: string;
    thirdStackFormula: string;
    degreeFormula: string;
    explanation: string;
    specs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[];
  }[] = [
    {
      id: 'maj7',
      label: 'Maj7',
      suffix: 'maj7',
      thirdStackFormula: 'Tríada Mayor + 3ª Mayor',
      degreeFormula: '1 - 3 - 5 - 7',
      explanation: 'Añade una 3ª mayor sobre la 5ª: reposo luminoso, cálido y cinematográfico.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
      ],
    },
    {
      id: 'dom7',
      label: '7 (Dom)',
      suffix: '7',
      thirdStackFormula: 'Tríada Mayor + 3ª Menor',
      degreeFormula: '1 - 3 - 5 - b7',
      explanation: 'Al sumar una 3ª menor sobre la 5ª nace el tritono (entre 3ª y b7ª) con empuje de dominante.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    {
      id: 'min7',
      label: 'm7',
      suffix: 'm7',
      thirdStackFormula: 'Tríada Menor + 3ª Menor',
      degreeFormula: '1 - b3 - 5 - b7',
      explanation: 'Cuatríada menor suave y aterciopelada; pilar de los grados ii, iii y vi.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    {
      id: 'm7b5',
      label: 'm7b5',
      suffix: 'm7b5',
      thirdStackFormula: 'Tríada Dism + 3ª Mayor',
      degreeFormula: '1 - b3 - b5 - b7',
      explanation: 'Semidisminuido (grado vii° mayor o iiø en modo menor): tensión emotiva con dirección clara.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlatHint: true },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
    {
      id: 'dim7',
      label: 'dim7',
      suffix: 'dim7',
      thirdStackFormula: '3ªm + 3ªm + 3ªm (Simétrico)',
      degreeFormula: '1 - b3 - b5 - bb7',
      explanation: 'Cuatro notas separadas por terceras menores exactas (dos tritonos cruzados).',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlatHint: true },
        { semitones: 9, letterSteps: 5, degree: 'bb7', preferFlatHint: true },
      ],
    },
  ];

  return defs.map((d) => ({
    id: d.id,
    label: d.label,
    symbol: `${keyRoot.label}${d.suffix}`,
    thirdStackFormula: d.thirdStackFormula,
    degreeFormula: d.degreeFormula,
    explanation: d.explanation,
    notes: buildSpelledChordNotes(keyRoot, baseMidi, d.specs),
  }));
}

export function computeExtensionStack(
  keyId: string,
  family: ExtensionBaseFamilyId,
  activeExtensions: UpperExtFlag[]
): ExtensionStackResult {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59 -> +21 <= 80 (strictly inside 3 octaves)

  const has9 = activeExtensions.includes('9');
  const has11 = activeExtensions.includes('11');
  const hasSharp11 = activeExtensions.includes('#11');
  const has13 = activeExtensions.includes('13');

  const baseSpecs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[] =
    family === 'maj7'
      ? [
          { semitones: 0, letterSteps: 0, degree: '1' },
          { semitones: 4, letterSteps: 2, degree: '3' },
          { semitones: 7, letterSteps: 4, degree: '5' },
          { semitones: 11, letterSteps: 6, degree: '7' },
        ]
      : family === 'dom7'
        ? [
            { semitones: 0, letterSteps: 0, degree: '1' },
            { semitones: 4, letterSteps: 2, degree: '3' },
            { semitones: 7, letterSteps: 4, degree: '5' },
            { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
          ]
        : [
            { semitones: 0, letterSteps: 0, degree: '1' },
            { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
            { semitones: 7, letterSteps: 4, degree: '5' },
            { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
          ];

  const extSpecs: {
    semitones: number;
    letterSteps: number;
    degree: string;
    preferFlatHint?: boolean;
    lowerOctaveOrigin: string;
    soundTip: string;
  }[] = [];

  if (has9) {
    extSpecs.push({
      semitones: 14,
      letterSteps: 1,
      degree: '9',
      lowerOctaveOrigin: '2ª Mayor + 1 octava',
      soundTip: 'Abre el acorde con aire, brillo y elegancia moderna.',
    });
  }
  if (has11) {
    extSpecs.push({
      semitones: 17,
      letterSteps: 3,
      degree: '11',
      lowerOctaveOrigin: '4ª Justa + 1 octava',
      soundTip:
        family === 'min7'
          ? 'Encaja con total suavidad sobre la 3ª menor (sonido modal m11).'
          : 'Crea choque de 9ª menor con la 3ª mayor; en acordes mayores suele preferirse #11.',
    });
  }
  if (hasSharp11) {
    extSpecs.push({
      semitones: 18,
      letterSteps: 3,
      degree: '#11',
      preferFlatHint: false,
      lowerOctaveOrigin: '4ª Aumentada + 1 octava',
      soundTip: 'Evita el choque con la 3ª mayor y aporta brillo Lidio cinematográfico.',
    });
  }
  if (has13) {
    extSpecs.push({
      semitones: 21,
      letterSteps: 5,
      degree: '13',
      lowerOctaveOrigin: '6ª Mayor + 1 octava',
      soundTip: 'Despliega riqueza orquestal, calidez de jazz y máxima amplitud armónica.',
    });
  }

  const allNotes = buildSpelledChordNotes(keyRoot, baseMidi, [...baseSpecs, ...extSpecs]);
  const extensionNotesMeta = extSpecs.map((spec, idx) => ({
    degree: spec.degree,
    note: allNotes[baseSpecs.length + idx],
    lowerOctaveOrigin: spec.lowerOctaveOrigin,
    soundTip: spec.soundTip,
  }));

  // Build readable chord symbol
  const prefix = family === 'maj7' ? 'maj' : family === 'min7' ? 'm' : '';
  let coreNumber = '7';
  if (has13) coreNumber = '13';
  else if (has11 && !hasSharp11) coreNumber = '11';
  else if (has9) coreNumber = '9';

  let symbol = `${keyRoot.label}${prefix}${coreNumber}`;
  if (hasSharp11) {
    symbol = `${symbol}(#11)`;
  }

  const familyLabel =
    family === 'maj7'
      ? 'Base Mayor 7 (Maj7)'
      : family === 'dom7'
        ? 'Base Dominante 7 (7)'
        : 'Base Menor 7 (m7)';

  const clashWarning =
    has11 && (family === 'maj7' || family === 'dom7')
      ? 'Nota pedagógica: la 11ª justa choca a distancia de 9ª menor con la 3ª mayor. Prueba activar #11 para escuchar cómo desaparece el roce y surge el color Lidio.'
      : undefined;

  return {
    symbol,
    familyLabel,
    formula: allNotes.map((n) => n.degree).join(' - '),
    notes: allNotes,
    extensionNotesMeta,
    clashWarning,
  };
}

export interface ExtensionAvailabilityItem {
  flag: UpperExtFlag;
  originLabel: string;
  note: VoicedNote;
  status: 'available' | 'avoid';
  statusLabel: string;
  reason: string;
}

/**
 * Clasifica 9ª, 11ª, #11ª y 13ª como "Tensión disponible" o "Nota a evitar"
 * según el acorde base (Maj7, 7 o m7) en la tonalidad activa.
 */
export function computeExtensionAvailability(
  keyId: string,
  family: ExtensionBaseFamilyId
): ExtensionAvailabilityItem[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const chordThirdSpec =
    family === 'min7'
      ? { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true }
      : { semitones: 4, letterSteps: 2, degree: '3' };

  const [thirdNote, n9, n11, nSharp11, n13] = buildSpelledChordNotes(keyRoot, baseMidi, [
    chordThirdSpec,
    { semitones: 14, letterSteps: 1, degree: '9' },
    { semitones: 17, letterSteps: 3, degree: '11' },
    { semitones: 18, letterSteps: 3, degree: '#11', preferFlatHint: false },
    { semitones: 21, letterSteps: 5, degree: '13' },
  ]);

  return [
    {
      flag: '9',
      originLabel: '2ª + 8va',
      note: n9,
      status: 'available',
      statusLabel: 'Tensión disponible',
      reason: `A 1 tono completo de la raíz: aporta aire y claridad sobre ${keyRoot.label}${
        family === 'maj7' ? 'maj7' : family === 'min7' ? 'm7' : '7'
      } sin choque.`,
    },
    {
      flag: '11',
      originLabel: '4ª + 8va',
      note: n11,
      status: family === 'min7' ? 'available' : 'avoid',
      statusLabel: family === 'min7' ? 'Tensión disponible' : 'Nota a evitar',
      reason:
        family === 'min7'
          ? `Sobre la 3ª menor (${thirdNote.displayName}) queda a 1 tono de distancia: suena abierta y totalmente estable (color m11).`
          : `Choca a semitono / 9ª menor contra la 3ª mayor (${thirdNote.displayName}), enturbiando el acorde si se sostiene como reposo.`,
    },
    {
      flag: '#11',
      originLabel: '#4 + 8va',
      note: nSharp11,
      status: family === 'min7' ? 'avoid' : 'available',
      statusLabel: family === 'min7' ? 'Uso especial / evitar en m7 diatónico' : 'Tensión disponible',
      reason:
        family === 'min7'
          ? `Forma un tritono fuera del modo menor diatónico habitual; en m7 suele preferirse la 11ª natural.`
          : `Se separa 1 tono completo de la 3ª mayor (${thirdNote.displayName}): elimina el choque y añade brillo Lidio limpio.`,
    },
    {
      flag: '13',
      originLabel: '6ª + 8va',
      note: n13,
      status: 'available',
      statusLabel: 'Tensión disponible',
      reason:
        family === 'min7'
          ? `Aporta color dórico luminoso sin chocar con la 5ª justa.`
          : `Color cálido y orquestal (6ª en la octava superior) totalmente estable sobre el acorde.`,
    },
  ];
}

// ============================================================================
// SUB-PESTAÑA 2A: INVERSIONES Y CONDUCCIÓN SUAVE DE VOCES
// ============================================================================

export type InversionChordKind = 'triad' | 'seventh';

export interface InversionStateCard {
  inversionIndex: number; // 0..3
  label: string;
  shortLabel: string;
  symbol: string;
  bassDegree: string;
  bassNote: VoicedNote;
  voiceOrderLabel: string;
  notes: VoicedNote[];
  tip: string;
}

export function computeSingleChordInversions(
  keyId: string,
  kind: InversionChordKind
): InversionStateCard[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59

  const baseSpecs =
    kind === 'triad'
      ? [
          { semitones: 0, letterSteps: 0, degree: '1' },
          { semitones: 4, letterSteps: 2, degree: '3' },
          { semitones: 7, letterSteps: 4, degree: '5' },
        ]
      : [
          { semitones: 0, letterSteps: 0, degree: '1' },
          { semitones: 4, letterSteps: 2, degree: '3' },
          { semitones: 7, letterSteps: 4, degree: '5' },
          { semitones: 11, letterSteps: 6, degree: '7' },
        ];

  const rootNotes = buildSpelledChordNotes(keyRoot, baseMidi, baseSpecs);
  const baseSymbol = kind === 'triad' ? keyRoot.label : `${keyRoot.label}maj7`;

  const metaByInv = [
    {
      label: 'Estado Fundamental',
      shortLabel: 'Fundamental',
      tip: 'La raíz está en el bajo: máxima claridad tonal y peso estable.',
    },
    {
      label: '1ª Inversión',
      shortLabel: '1ª Inv.',
      tip: 'La 3ª sube al protagonismo del bajo: sonido más melódico y ligero para enlazar por grado conjunto.',
    },
    {
      label: '2ª Inversión',
      shortLabel: '2ª Inv.',
      tip: 'La 5ª queda en el bajo: excelente puente para mantener bajos pedales y cadencias suaves.',
    },
    {
      label: '3ª Inversión',
      shortLabel: '3ª Inv.',
      tip: 'La 7ª queda en el bajo: genera movimiento descendente sofisticado hacia el siguiente acorde.',
    },
  ];

  const count = kind === 'triad' ? 3 : 4;
  const results: InversionStateCard[] = [];

  for (let inv = 0; inv < count; inv++) {
    const working = rootNotes.map((n) => ({ ...n }));
    for (let step = 0; step < inv; step++) {
      const low = working.shift()!;
      let nextMidi = low.midi + 12;
      while (nextMidi <= working[0].midi) nextMidi += 12;
      working.push({
        ...low,
        midi: nextMidi,
        octave: Math.floor(nextMidi / 12) - 1,
        toneName: buildVoicedNote(nextMidi, low.degree, keyRoot.preferFlats, low.displayName).toneName,
      });
      working.sort((a, b) => a.midi - b.midi);
    }

    // Keep comfortably inside [C3..B5]
    const maxMidi = Math.max(...working.map((n) => n.midi));
    const minMidi = Math.min(...working.map((n) => n.midi));
    if (maxMidi > KEYBOARD_END_MIDI && minMidi - 12 >= KEYBOARD_START_MIDI) {
      for (let i = 0; i < working.length; i++) {
        const shifted = working[i].midi - 12;
        working[i] = buildVoicedNote(shifted, working[i].degree, keyRoot.preferFlats, working[i].displayName);
      }
    }

    const bassNote = working[0];
    const symbol = inv === 0 ? baseSymbol : `${baseSymbol}/${bassNote.displayName}`;
    results.push({
      inversionIndex: inv,
      label: metaByInv[inv].label,
      shortLabel: metaByInv[inv].shortLabel,
      symbol,
      bassDegree: bassNote.degree,
      bassNote,
      voiceOrderLabel: working.map((n) => `${n.displayName} (${n.degree})`).join(' → '),
      notes: working,
      tip: metaByInv[inv].tip,
    });
  }

  return results;
}

export type VoiceLeadingProgressionId = 'i-iv-v-i' | 'ii7-v7-imaj7';

export interface VoiceLeadingStep {
  roman: string;
  symbol: string;
  inversionTag: string;
  notes: VoicedNote[];
  commonTonesFromPrev: string[];
  semitonesMovedFromPrev: number;
}

export interface VoiceLeadingComparison {
  id: VoiceLeadingProgressionId;
  title: string;
  subtitle: string;
  romanSummary: string;
  rootPositionSteps: VoiceLeadingStep[];
  invertedSteps: VoiceLeadingStep[];
  totalRootMovement: number;
  totalInvertedMovement: number;
  summaryHighlight: string;
}

function measureTransition(prevNotes: VoicedNote[], currNotes: VoicedNote[]): {
  commonTones: string[];
  semitonesMoved: number;
} {
  const prevMidiSet = new Set(prevNotes.map((n) => n.midi));
  const commonTones = currNotes
    .filter((n) => prevMidiSet.has(n.midi))
    .map((n) => n.displayName);

  const prevSorted = [...prevNotes].sort((a, b) => a.midi - b.midi);
  const currSorted = [...currNotes].sort((a, b) => a.midi - b.midi);
  const len = Math.min(prevSorted.length, currSorted.length);
  let total = 0;
  for (let i = 0; i < len; i++) {
    total += Math.abs(currSorted[i].midi - prevSorted[i].midi);
  }
  return { commonTones, semitonesMoved: total };
}

function finalizeVoiceLeadingSteps(
  raw: { roman: string; symbol: string; inversionTag: string; notes: VoicedNote[] }[]
): { steps: VoiceLeadingStep[]; totalMovement: number } {
  let totalMovement = 0;
  const steps: VoiceLeadingStep[] = raw.map((item, idx) => {
    const sorted = [...item.notes].sort((a, b) => a.midi - b.midi);
    if (idx === 0) {
      return {
        ...item,
        notes: sorted,
        commonTonesFromPrev: [],
        semitonesMovedFromPrev: 0,
      };
    }
    const { commonTones, semitonesMoved } = measureTransition(raw[idx - 1].notes, sorted);
    totalMovement += semitonesMoved;
    return {
      ...item,
      notes: sorted,
      commonTonesFromPrev: commonTones,
      semitonesMovedFromPrev: semitonesMoved,
    };
  });
  return { steps, totalMovement };
}

export function computeVoiceLeadingComparisons(keyId: string): VoiceLeadingComparison[] {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  // Anchor keeps ALL notes of both Root-position and Inverted progressions strictly inside [48..83]
  const anchorMidi = keyRoot.pitchClass <= 6 ? 60 + keyRoot.pitchClass : 48 + keyRoot.pitchClass;

  const degName = (deg1Based: number) => scale[(deg1Based - 1) % 7];
  const makeScaleNote = (midi: number, degreeLabel: string, scaleDeg1Based: number) =>
    makeNote(midi, degreeLabel, degName(scaleDeg1Based), keyRoot.preferFlats);

  // --------------------------------------------------------------------------
  // 1) I - IV - V - I (Tríadas)
  // --------------------------------------------------------------------------
  const I_root = [
    makeScaleNote(anchorMidi + 0, '1', 1),
    makeScaleNote(anchorMidi + 4, '3', 3),
    makeScaleNote(anchorMidi + 7, '5', 5),
  ];
  const IV_root = [
    makeScaleNote(anchorMidi + 5, '1', 4),
    makeScaleNote(anchorMidi + 9, '3', 6),
    makeScaleNote(anchorMidi + 12, '5', 1),
  ];
  const V_root = [
    makeScaleNote(anchorMidi + 7, '1', 5),
    makeScaleNote(anchorMidi + 11, '3', 7),
    makeScaleNote(anchorMidi + 14, '5', 2),
  ];

  // Smooth inverted I - IV (2ª inv) - V (1ª inv) - I
  const IV_inv2 = [
    makeScaleNote(anchorMidi + 0, '5', 1), // Common tone!
    makeScaleNote(anchorMidi + 5, '1', 4),
    makeScaleNote(anchorMidi + 9, '3', 6),
  ];
  const V_inv1 = [
    makeScaleNote(anchorMidi - 1, '3', 7), // Leading tone just 1 semitone below tonic!
    makeScaleNote(anchorMidi + 2, '5', 2),
    makeScaleNote(anchorMidi + 7, '1', 5), // Common tone with I!
  ];

  const prog1Root = finalizeVoiceLeadingSteps([
    { roman: 'I', symbol: degName(1), inversionTag: 'Fundamental', notes: I_root },
    { roman: 'IV', symbol: degName(4), inversionTag: 'Fundamental', notes: IV_root },
    { roman: 'V', symbol: degName(5), inversionTag: 'Fundamental', notes: V_root },
    { roman: 'I', symbol: degName(1), inversionTag: 'Fundamental', notes: I_root },
  ]);

  const prog1Inv = finalizeVoiceLeadingSteps([
    { roman: 'I', symbol: degName(1), inversionTag: 'Fundamental', notes: I_root },
    {
      roman: 'IV (2ª Inv)',
      symbol: `${degName(4)}/${degName(1)}`,
      inversionTag: '2ª Inversión',
      notes: IV_inv2,
    },
    {
      roman: 'V (1ª Inv)',
      symbol: `${degName(5)}/${degName(7)}`,
      inversionTag: '1ª Inversión',
      notes: V_inv1,
    },
    { roman: 'I', symbol: degName(1), inversionTag: 'Fundamental', notes: I_root },
  ]);

  // --------------------------------------------------------------------------
  // 2) ii7 - V7 - Imaj7 (Cuatríadas)
  // --------------------------------------------------------------------------
  const ii7_root = [
    makeScaleNote(anchorMidi + 2, '1', 2),
    makeScaleNote(anchorMidi + 5, 'b3', 4),
    makeScaleNote(anchorMidi + 9, '5', 6),
    makeScaleNote(anchorMidi + 12, 'b7', 1),
  ];
  const V7_root = [
    makeScaleNote(anchorMidi + 7, '1', 5),
    makeScaleNote(anchorMidi + 11, '3', 7),
    makeScaleNote(anchorMidi + 14, '5', 2),
    makeScaleNote(anchorMidi + 17, 'b7', 4),
  ];
  const Imaj7_root = [
    makeScaleNote(anchorMidi + 0, '1', 1),
    makeScaleNote(anchorMidi + 4, '3', 3),
    makeScaleNote(anchorMidi + 7, '5', 5),
    makeScaleNote(anchorMidi + 11, '7', 7),
  ];

  // Smooth inverted V7 in 2nd inversion (5 - b7 - 1 - 3): shares 2 exact notes with ii7 AND 2 with Imaj7!
  const V7_inv2 = [
    makeScaleNote(anchorMidi + 2, '5', 2), // Stationary from ii7!
    makeScaleNote(anchorMidi + 5, 'b7', 4), // Stationary from ii7!
    makeScaleNote(anchorMidi + 7, '1', 5), // Stationary into Imaj7!
    makeScaleNote(anchorMidi + 11, '3', 7), // Stationary into Imaj7!
  ];

  const prog2Root = finalizeVoiceLeadingSteps([
    { roman: 'ii7', symbol: `${degName(2)}m7`, inversionTag: 'Fundamental', notes: ii7_root },
    { roman: 'V7', symbol: `${degName(5)}7`, inversionTag: 'Fundamental', notes: V7_root },
    { roman: 'Imaj7', symbol: `${degName(1)}maj7`, inversionTag: 'Fundamental', notes: Imaj7_root },
  ]);

  const prog2Inv = finalizeVoiceLeadingSteps([
    { roman: 'ii7', symbol: `${degName(2)}m7`, inversionTag: 'Fundamental', notes: ii7_root },
    {
      roman: 'V7 (2ª Inv)',
      symbol: `${degName(5)}7/${degName(2)}`,
      inversionTag: '2ª Inversión',
      notes: V7_inv2,
    },
    { roman: 'Imaj7', symbol: `${degName(1)}maj7`, inversionTag: 'Fundamental', notes: Imaj7_root },
  ]);

  return [
    {
      id: 'i-iv-v-i',
      title: 'Cadencia Clásica / Pop (Tríadas)',
      subtitle: 'Enlace suave manteniendo notas comunes y moviendo el resto por 1 o 2 semitonos',
      romanSummary: 'I – IV – V – I',
      rootPositionSteps: prog1Root.steps,
      invertedSteps: prog1Inv.steps,
      totalRootMovement: prog1Root.totalMovement,
      totalInvertedMovement: prog1Inv.totalMovement,
      summaryHighlight: `Con inversiones la mano recorre solo ${prog1Inv.totalMovement} semitonos en total frente a ${prog1Root.totalMovement} semitonos en estado fundamental: ${degName(1)} queda fija en I → IV y ${degName(5)} queda fija en V → I.`,
    },
    {
      id: 'ii7-v7-imaj7',
      title: 'Cadencia Jazz / Contemporánea (Cuatríadas)',
      subtitle: 'V7 en 2ª inversión conserva 2 notas fijas desde ii7 y 2 notas fijas hacia Imaj7',
      romanSummary: 'ii7 – V7 – Imaj7',
      rootPositionSteps: prog2Root.steps,
      invertedSteps: prog2Inv.steps,
      totalRootMovement: prog2Root.totalMovement,
      totalInvertedMovement: prog2Inv.totalMovement,
      summaryHighlight: `El desplazamiento total baja de ${prog2Root.totalMovement} semitonos a solo ${prog2Inv.totalMovement} semitonos: en cada cambio 2 notas permanecen inmóviles y las otras 2 descienden con suavidad.`,
    },
  ];
}

// ============================================================================
// SUB-PESTAÑA 2B: COLOR VS. SOPORTE (3ª y 7ª vs. Raíz y 5ª)
// ============================================================================

export type ColorSupportQualityId = 'maj7' | 'dom7' | 'min7' | 'm7b5';

export interface ColorSupportAnalysis {
  id: ColorSupportQualityId;
  label: string;
  symbol: string;
  summary: string;
  supportNoteText: string;
  colorNoteText: string;
  supportNotes: VoicedNote[];
  colorNotes: VoicedNote[];
  fullNotes: VoicedNote[];
}

export function computeColorSupportAnalysis(
  keyId: string,
  qualityId: ColorSupportQualityId
): ColorSupportAnalysis {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const configs: Record<
    ColorSupportQualityId,
    {
      label: string;
      suffix: string;
      summary: string;
      supportNoteText: string;
      colorNoteText: string;
      specs: {
        semitones: number;
        letterSteps: number;
        degree: string;
        role: 'support' | 'color';
        preferFlatHint?: boolean;
      }[];
    }
  > = {
    maj7: {
      label: 'Mayor 7 (Maj7)',
      suffix: 'maj7',
      summary: 'La raíz y la 5ª construyen el marco neutro; la 3ª mayor y la 7ª mayor crean el brillo cálido y soñador.',
      supportNoteText: 'Ancla tonal y estabilidad pura (1ª + 5ª justa). Sin la 3ª ni la 7ª, suena neutro y abierto.',
      colorNoteText: 'Notas guía (3ª Mayor + 7ª Mayor): bastan ellas dos solas para reconocer el color Maj7.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1·Sop', role: 'support' },
        { semitones: 4, letterSteps: 2, degree: '3·Col', role: 'color' },
        { semitones: 7, letterSteps: 4, degree: '5·Sop', role: 'support' },
        { semitones: 11, letterSteps: 6, degree: '7·Col', role: 'color' },
      ],
    },
    dom7: {
      label: 'Dominante 7 (7)',
      suffix: '7',
      summary: 'La 3ª mayor y la b7ª forman el tritono interno que da toda la fuerza magnética al dominante.',
      supportNoteText: 'Base sólida (1ª + 5ª justa) que sostiene el peso armónico sin revelar aún la tensión dominante.',
      colorNoteText: 'Tritono guía (3ª Mayor + b7ª): concentra el impulso eléctrico que exige resolver a la tónica.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1·Sop', role: 'support' },
        { semitones: 4, letterSteps: 2, degree: '3·Col', role: 'color' },
        { semitones: 7, letterSteps: 4, degree: '5·Sop', role: 'support' },
        { semitones: 10, letterSteps: 6, degree: 'b7·Col', role: 'color', preferFlatHint: true },
      ],
    },
    min7: {
      label: 'Menor 7 (m7)',
      suffix: 'm7',
      summary: 'La 3ª menor y la b7ª definen el carácter íntimo y aterciopelado, formando una 5ª justa dulce entre sí.',
      supportNoteText: 'Cimiento neutro (1ª + 5ª justa), idéntico al de Maj7 y 7: por eso el soporte no decide el modo.',
      colorNoteText: 'Notas de color (b3ª + b7ª): revelan de inmediato la identidad menor y la suavidad soul/jazz.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1·Sop', role: 'support' },
        { semitones: 3, letterSteps: 2, degree: 'b3·Col', role: 'color', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5·Sop', role: 'support' },
        { semitones: 10, letterSteps: 6, degree: 'b7·Col', role: 'color', preferFlatHint: true },
      ],
    },
    m7b5: {
      label: 'Semidisminuido (m7b5)',
      suffix: 'm7b5',
      summary: 'Aquí la 5ª disminuida (b5) desestabiliza el soporte tradicional, sumándose al color melancólico de b3ª y b7ª.',
      supportNoteText: 'Soporte alterado (1ª + b5ª): al rebajar la 5ª aparece un tritono en la propia estructura.',
      colorNoteText: 'Notas guía (b3ª + b7ª): conservan el carácter menor que enlaza con elegancia hacia un dominante.',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1·Sop', role: 'support' },
        { semitones: 3, letterSteps: 2, degree: 'b3·Col', role: 'color', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5·Sop', role: 'support', preferFlatHint: true },
        { semitones: 10, letterSteps: 6, degree: 'b7·Col', role: 'color', preferFlatHint: true },
      ],
    },
  };

  const cfg = configs[qualityId];
  const allNotes = buildSpelledChordNotes(keyRoot, baseMidi, cfg.specs);
  const supportNotes = allNotes.filter((_, i) => cfg.specs[i].role === 'support');
  const colorNotes = allNotes.filter((_, i) => cfg.specs[i].role === 'color');

  return {
    id: qualityId,
    label: cfg.label,
    symbol: `${keyRoot.label}${cfg.suffix}`,
    summary: cfg.summary,
    supportNoteText: cfg.supportNoteText,
    colorNoteText: cfg.colorNoteText,
    supportNotes,
    colorNotes,
    fullNotes: allNotes,
  };
}

// ============================================================================
// SUB-PESTAÑA 2C: ACORDES DE 6TA (6 / m6) Y SUSPENDIDOS (sus4)
// ============================================================================

export type SixthSusPresetId = 'sus2' | 'sus4' | 'major' | '6' | 'm6' | 'maj7';

export interface SixthSusChordCard {
  id: SixthSusPresetId;
  label: string;
  symbol: string;
  formula: string;
  badge: string;
  description: string;
  colorTip: string;
  notes: VoicedNote[];
}

export interface SixthsAndSusAnalysis {
  cards: SixthSusChordCard[];
  sus2ResolutionPair: {
    sus2Symbol: string;
    majorSymbol: string;
    secondNoteName: string;
    thirdNoteName: string;
    sus2Notes: VoicedNote[];
    majorNotes: VoicedNote[];
    explanation: string;
  };
  sus4ResolutionPair: {
    sus4Symbol: string;
    majorSymbol: string;
    fourthNoteName: string;
    thirdNoteName: string;
    sus4Notes: VoicedNote[];
    majorNotes: VoicedNote[];
    explanation: string;
  };
}

export function computeSixthsAndSus4(keyId: string): SixthsAndSusAnalysis {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const sus2Notes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 2, letterSteps: 1, degree: '2' },
    { semitones: 7, letterSteps: 4, degree: '5' },
  ]);

  const sus4Notes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 5, letterSteps: 3, degree: '4' },
    { semitones: 7, letterSteps: 4, degree: '5' },
  ]);

  const majorNotes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
  ]);

  const sixthNotes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 9, letterSteps: 5, degree: '6' },
  ]);

  const minorSixthNotes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 9, letterSteps: 5, degree: '6' },
  ]);

  const maj7Notes = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 11, letterSteps: 6, degree: '7' },
  ]);

  const cards: SixthSusChordCard[] = [
    {
      id: 'sus2',
      label: 'Suspendido 2 (sus2)',
      symbol: `${keyRoot.label}sus2`,
      formula: '1 - 2 - 5',
      badge: 'Sin 3ª · Aéreo y moderno',
      description:
        'Reemplaza la 3ª por la 2ª mayor: proyecta amplitud cristalina, frescura pop, worship y cine contemporáneo.',
      colorTip: `Puede quedarse flotando o resolver subiendo ${sus2Notes[1].displayName} (2ª) un tono hacia ${majorNotes[1].displayName} (3ª).`,
      notes: sus2Notes,
    },
    {
      id: 'sus4',
      label: 'Suspendido 4 (sus4)',
      symbol: `${keyRoot.label}sus4`,
      formula: '1 - 4 - 5',
      badge: 'Sin 3ª · Expectativa',
      description:
        'La 4ª justa ocupa el lugar de la 3ª y deja el acorde flotando en el aire, sin ser aún mayor ni menor.',
      colorTip: `Su tensión natural pide resolver bajando ${sus4Notes[1].displayName} (4ª) medio tono hacia ${majorNotes[1].displayName} (3ª).`,
      notes: sus4Notes,
    },
    {
      id: 'major',
      label: 'Tríada Mayor (Resolución)',
      symbol: keyRoot.label,
      formula: '1 - 3 - 5',
      badge: 'Referencia estable',
      description:
        'Al llegar a la 3ª mayor el oído siente descanso inmediato y claridad tonal completa.',
      colorTip: `Punto de llegada natural de ${keyRoot.label}sus2 y ${keyRoot.label}sus4, y base estructural de ${keyRoot.label}6.`,
      notes: majorNotes,
    },
    {
      id: '6',
      label: 'Acorde Mayor 6 (6)',
      symbol: `${keyRoot.label}6`,
      formula: '1 - 3 - 5 - 6',
      badge: 'Cálido y estable',
      description:
        'Añade la 6ª mayor a la tríada mayor: aporta dulzura clásica, jazz vintage y bossa nova sin el roce de la 7ª mayor.',
      colorTip: `Comparte exactamente las mismas 4 notas que su relativo menor 7 (${sixthNotes[3].displayName}m7) pero apoyado sobre ${keyRoot.label}.`,
      notes: sixthNotes,
    },
    {
      id: 'm6',
      label: 'Acorde Menor 6 (m6)',
      symbol: `${keyRoot.label}m6`,
      formula: '1 - b3 - 5 - 6',
      badge: 'Dórico · Cinematográfico',
      description:
        'Combina la tristeza de la 3ª menor con la luz de la 6ª mayor: color de cine noir, tango, bolero y jazz modal.',
      colorTip: `Entre ${minorSixthNotes[1].displayName} (b3ª) y ${minorSixthNotes[3].displayName} (6ª) se forma un tritono sutil que le da su magnetismo único.`,
      notes: minorSixthNotes,
    },
    {
      id: 'maj7',
      label: 'Referencia Maj7 (Comparar con 6)',
      symbol: `${keyRoot.label}maj7`,
      formula: '1 - 3 - 5 - 7',
      badge: 'Comparativa 6 vs. Maj7',
      description:
        'Úsalo para comparar al instante el brillo abierto y estable de la 6ª frente al aire soñador y nostálgico de la 7ª mayor.',
      colorTip: `Nota cómo ${sixthNotes[3].displayName} (6ª) reposa con calidez mientras ${maj7Notes[3].displayName} (7ª) roza a medio tono de la octava.`,
      notes: maj7Notes,
    },
  ];

  const second = sus2Notes[1];
  const fourth = sus4Notes[1];
  const third = majorNotes[1];

  return {
    cards,
    sus2ResolutionPair: {
      sus2Symbol: `${keyRoot.label}sus2`,
      majorSymbol: keyRoot.label,
      secondNoteName: `${second.displayName} (${second.spanishName})`,
      thirdNoteName: `${third.displayName} (${third.spanishName})`,
      sus2Notes,
      majorNotes,
      explanation: `${second.displayName} (${NOTE_COLORS[second.baseLetter].spanishName}${second.accidentalSymbol}) asciende un tono (2 semitonos) hacia ${third.displayName} (${NOTE_COLORS[third.baseLetter].spanishName}${third.accidentalSymbol}), cerrando la apertura etérea en tríada mayor.`,
    },
    sus4ResolutionPair: {
      sus4Symbol: `${keyRoot.label}sus4`,
      majorSymbol: keyRoot.label,
      fourthNoteName: `${fourth.displayName} (${fourth.spanishName})`,
      thirdNoteName: `${third.displayName} (${third.spanishName})`,
      sus4Notes,
      majorNotes,
      explanation: `${fourth.displayName} (${NOTE_COLORS[fourth.baseLetter].spanishName}${fourth.accidentalSymbol}) desciende exactamente 1 semitono hacia ${third.displayName} (${NOTE_COLORS[third.baseLetter].spanishName}${third.accidentalSymbol}), convirtiendo la suspensión abierta en reposo mayor.`,
    },
  };
}

// ============================================================================
// ESCALA MOMENTÁNEA (Para sección Escalas)
// ============================================================================

export type MomentaryScaleId =
  | 'imaj7-jonico'
  | 'ii7-dorico'
  | 'ivmaj7-lidio'
  | 'v7-mixolidio'
  | 'v7vi-frigio-dom';

export interface MomentaryScaleExample {
  id: MomentaryScaleId;
  roman: string;
  chordSymbol: string;
  momentaryScaleName: string;
  formulaLabel: string;
  contextRole: string;
  characteristicNote: string;
  avoidNoteInfo: string;
  chordNotes: VoicedNote[];
  scaleNotes: VoicedNote[];
}

export function computeMomentaryScaleExamples(keyId: string): MomentaryScaleExample[] {
  const keyRoot = getKeyRoot(keyId);
  const scale = spellStrictMajorScale(keyRoot);
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);

  const buildLocalContext = (
    degIndex0: number,
    chordSuffix: string,
    chordSpecs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[],
    scaleSpecs: { semitones: number; letterSteps: number; degree: string; preferFlatHint?: boolean }[]
  ) => {
    const localRootName = scale[degIndex0];
    const localLetter = LETTERS[(rootLetterIdx + degIndex0) % 7];
    const localPc = mod12(keyRoot.pitchClass + MAJOR_SCALE_OFFSETS[degIndex0]);
    const localPreferFlats = localRootName.includes('b') ? true : keyRoot.preferFlats;
    const localRootOpt: RootNoteOption = {
      id: localRootName,
      label: localRootName,
      spanish: `${NOTE_COLORS[localLetter].spanishName}${localRootName.slice(1)}`,
      pitchClass: localPc,
      baseLetter: localLetter,
      preferFlats: localPreferFlats,
      isAccidental: localRootName.length > 1,
    };
    const baseMidi = KEYBOARD_START_MIDI + localPc;
    const chordNotes = buildSpelledChordNotes(localRootOpt, baseMidi, chordSpecs);
    const scaleNotes = buildSpelledChordNotes(localRootOpt, baseMidi, scaleSpecs);
    return {
      chordSymbol: `${localRootName}${chordSuffix}`,
      chordNotes,
      scaleNotes,
    };
  };

  const imaj = buildLocalContext(
    0,
    'maj7',
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 11, letterSteps: 6, degree: '7' },
    ],
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 2, letterSteps: 1, degree: '2' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 5, letterSteps: 3, degree: '4 (evitar)' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 9, letterSteps: 5, degree: '6' },
      { semitones: 11, letterSteps: 6, degree: '7' },
      { semitones: 12, letterSteps: 0, degree: '8' },
    ]
  );

  const ii = buildLocalContext(
    1,
    'm7',
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    ],
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 2, letterSteps: 1, degree: '2' },
      { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
      { semitones: 5, letterSteps: 3, degree: '4' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 9, letterSteps: 5, degree: '6 (color)' },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      { semitones: 12, letterSteps: 0, degree: '8' },
    ]
  );

  const iv = buildLocalContext(
    3,
    'maj7',
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 11, letterSteps: 6, degree: '7' },
    ],
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 2, letterSteps: 1, degree: '2' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 6, letterSteps: 3, degree: '#4 (Lidio)', preferFlatHint: false },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 9, letterSteps: 5, degree: '6' },
      { semitones: 11, letterSteps: 6, degree: '7' },
      { semitones: 12, letterSteps: 0, degree: '8' },
    ]
  );

  const v7 = buildLocalContext(
    4,
    '7',
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    ],
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 2, letterSteps: 1, degree: '2' },
      { semitones: 4, letterSteps: 2, degree: '3' },
      { semitones: 5, letterSteps: 3, degree: '4 (evitar)' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 9, letterSteps: 5, degree: '6' },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      { semitones: 12, letterSteps: 0, degree: '8' },
    ]
  );

  // Secondary dominant V7/vi (built on III degree) -> momentary scale shifts outside home key!
  const v7vi = buildLocalContext(
    2,
    '7',
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 4, letterSteps: 2, degree: '3 (alt)', preferFlatHint: false },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    ],
    [
      { semitones: 0, letterSteps: 0, degree: '1' },
      { semitones: 1, letterSteps: 1, degree: 'b2', preferFlatHint: true },
      { semitones: 4, letterSteps: 2, degree: '3', preferFlatHint: false },
      { semitones: 5, letterSteps: 3, degree: '4' },
      { semitones: 7, letterSteps: 4, degree: '5' },
      { semitones: 8, letterSteps: 5, degree: 'b6', preferFlatHint: true },
      { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      { semitones: 12, letterSteps: 0, degree: '8' },
    ]
  );

  return [
    {
      id: 'imaj7-jonico',
      roman: 'Imaj7',
      chordSymbol: imaj.chordSymbol,
      momentaryScaleName: `${scale[0]} Jónico (Mayor)`,
      formulaLabel: '1 - 2 - 3 - (4) - 5 - 6 - 7',
      contextRole: 'Reposo en la tónica: las tensiones limpias disponibles son 9ª (2) y 13ª (6).',
      characteristicNote: '7ª mayor estable y 3ª mayor luminosa',
      avoidNoteInfo: `La 4ª justa (${imaj.scaleNotes[3].displayName}) se usa solo de paso porque choca a semitono con la 3ª (${imaj.scaleNotes[2].displayName}).`,
      chordNotes: imaj.chordNotes,
      scaleNotes: imaj.scaleNotes,
    },
    {
      id: 'ii7-dorico',
      roman: 'ii7',
      chordSymbol: ii.chordSymbol,
      momentaryScaleName: `${scale[1]} Dórico`,
      formulaLabel: '1 - 2 - b3 - 4 - 5 - 6 - b7',
      contextRole: 'Subdominante menor: permite improvisar con 9ª, 11ª y 6ª mayor sin notas a evitar.',
      characteristicNote: `6ª mayor (${ii.scaleNotes[5].displayName}) que aporta brillo sofisticado sobre el acorde menor`,
      avoidNoteInfo: 'Sin nota a evitar estricta (cuida únicamente no enfatizar el tritono si buscas reposo).',
      chordNotes: ii.chordNotes,
      scaleNotes: ii.scaleNotes,
    },
    {
      id: 'ivmaj7-lidio',
      roman: 'IVmaj7',
      chordSymbol: iv.chordSymbol,
      momentaryScaleName: `${scale[3]} Lidio`,
      formulaLabel: '1 - 2 - 3 - #4 - 5 - 6 - 7',
      contextRole: 'Subdominante mayor: su #4 natural elimina la nota a evitar y abre un color aéreo.',
      characteristicNote: `#4 (${iv.scaleNotes[3].displayName}) — brillo cinematográfico sin choque con la 3ª`,
      avoidNoteInfo: 'Ninguna nota a evitar: las 7 notas funcionan como color o tensión disponible.',
      chordNotes: iv.chordNotes,
      scaleNotes: iv.scaleNotes,
    },
    {
      id: 'v7-mixolidio',
      roman: 'V7',
      chordSymbol: v7.chordSymbol,
      momentaryScaleName: `${scale[4]} Mixolidio`,
      formulaLabel: '1 - 2 - 3 - (4) - 5 - 6 - b7',
      contextRole: 'Dominante principal: contiene el tritono natural que empuja de vuelta al Imaj7.',
      characteristicNote: `b7 (${v7.scaleNotes[6].displayName}) contra 3ª mayor (${v7.scaleNotes[2].displayName})`,
      avoidNoteInfo: `La 4ª justa (${v7.scaleNotes[3].displayName}) se evita como reposo sobre V7 (úsala de paso o en V7sus4).`,
      chordNotes: v7.chordNotes,
      scaleNotes: v7.scaleNotes,
    },
    {
      id: 'v7vi-frigio-dom',
      roman: 'V7 / vi',
      chordSymbol: v7vi.chordSymbol,
      momentaryScaleName: `${scale[2]} Frigio Dominante (Mixolidio b9 b13)`,
      formulaLabel: '1 - b2 - 3 - 4 - 5 - b6 - b7',
      contextRole: `Dominante secundario hacia el vi (${scale[5]}m): por un instante la escala cambia para incluir su 3ª alterada (${v7vi.chordNotes[1].displayName}).`,
      characteristicNote: `Tercera mayor momentánea (${v7vi.chordNotes[1].displayName}) que resuelve medio tono hacia ${scale[5]}m`,
      avoidNoteInfo: 'La 4ª justa se usa de paso; las tensiones expresivas clave son b9 (b2) y b13 (b6).',
      chordNotes: v7vi.chordNotes,
      scaleNotes: v7vi.scaleNotes,
    },
  ];
}

// ============================================================================
// CONSTRUCCIÓN POR CUARTAS (ACORDES CUARTALES - Para sección Fundamentos)
// ============================================================================

export type QuartalChordId = 'cuartal-3' | 'cuartal-4' | 'so-what' | 'cuartal-lidio';

export interface QuartalChordExample {
  id: QuartalChordId;
  label: string;
  symbol: string;
  intervalStack: string;
  degreeFormula: string;
  explanation: string;
  useCase: string;
  notes: VoicedNote[];
}

export function computeQuartalChords(keyId: string): QuartalChordExample[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59 (max +19 = 78 <= 83)

  return [
    {
      id: 'cuartal-3',
      label: 'Tríada Cuartal (3 notas)',
      symbol: `${keyRoot.label}7sus4 (sin 5ª)`,
      intervalStack: '4ª Justa + 4ª Justa',
      degreeFormula: '1 - 4 - b7',
      explanation:
        'En lugar de apilar terceras, apila dos cuartas justas (5 + 5 semitonos): sonoridad abierta, neutra y moderna.',
      useCase: 'Acompañamiento modal (McCoy Tyner, Chick Corea), neo-soul y ambient.',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ]),
    },
    {
      id: 'cuartal-4',
      label: 'Cuartal de 4 Voces',
      symbol: `${keyRoot.label}m11 (cuartal)`,
      intervalStack: '4ªJ + 4ªJ + 4ªJ',
      degreeFormula: '1 - 4 - b7 - b3',
      explanation:
        'Tres cuartas justas consecutivas (5 + 5 + 5 st): elimina el peso clásico de la tríada y flota sobre acordes menores.',
      useCase: 'Improvisación dórica, jazz contemporáneo y pads modernos de Rhodes.',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 15, letterSteps: 2, degree: 'b3', preferFlatHint: true },
      ]),
    },
    {
      id: 'so-what',
      label: 'Voicing "So What" (Bill Evans)',
      symbol: `${keyRoot.label}m11 (So What)`,
      intervalStack: '4ªJ + 4ªJ + 4ªJ + 3ªM',
      degreeFormula: '1 - 4 - b7 - b3 - 5',
      explanation:
        'Tres cuartas justas abajo coronadas por una 3ª mayor arriba: el acorde icónico de "So What" (Miles Davis / Bill Evans).',
      useCase: 'Jazz modal, comping en acordes m7/m11 y voicings de mano izquierda + derecha.',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 15, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 19, letterSteps: 4, degree: '5' },
      ]),
    },
    {
      id: 'cuartal-lidio',
      label: 'Cuartal Lidio (#4)',
      symbol: `${keyRoot.label}maj7(#11)`,
      intervalStack: '4ª Aum + 4ªJ + 4ªJ',
      degreeFormula: '1 - #4 - 7 - 3',
      explanation:
        'Parte de una 4ª aumentada (#4) seguida de cuartas justas: proyecta luz cinematográfica y espacio orquestal.',
      useCase: 'Finales luminosos, bandas sonoras fantásticas y acordes IVmaj7.',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 6, letterSteps: 3, degree: '#4', preferFlatHint: false },
        { semitones: 11, letterSteps: 6, degree: '7' },
        { semitones: 16, letterSteps: 2, degree: '3' },
      ]),
    },
  ];
}

// ============================================================================
// NOTAS A EVITAR ("AVOID NOTES" - Para sección Fundamentos)
// ============================================================================

export type AvoidNoteDemoId = 'maj7-4th' | 'dom7-4th' | 'min7-b6';

export interface AvoidNoteDemo {
  id: AvoidNoteDemoId;
  title: string;
  chordContext: string;
  avoidLabel: string;
  cleanLabel: string;
  whyClash: string;
  solutionTip: string;
  clashNotes: VoicedNote[];
  cleanNotes: VoicedNote[];
}

export function computeAvoidNoteDemos(keyId: string): AvoidNoteDemo[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass;

  const maj7Clash = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 11, letterSteps: 6, degree: '7' },
    { semitones: 17, letterSteps: 3, degree: '11 (Evitar)' },
  ]);

  const maj7Clean = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 11, letterSteps: 6, degree: '7' },
    { semitones: 18, letterSteps: 3, degree: '#11 (Limpia)', preferFlatHint: false },
  ]);

  const dom7Clash = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    { semitones: 17, letterSteps: 3, degree: '11 (Evitar)' },
  ]);

  const dom7Clean = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 5, letterSteps: 3, degree: '4 (sus4)' },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    { semitones: 14, letterSteps: 1, degree: '9' },
  ]);

  const min7Clash = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    { semitones: 20, letterSteps: 5, degree: 'b13 (Evitar)', preferFlatHint: true },
  ]);

  const min7Clean = buildSpelledChordNotes(keyRoot, baseMidi, [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
    { semitones: 7, letterSteps: 4, degree: '5' },
    { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
    { semitones: 21, letterSteps: 5, degree: '13 (Dórica)' },
  ]);

  return [
    {
      id: 'maj7-4th',
      title: `4ª Justa (11) sobre ${keyRoot.label}maj7`,
      chordContext: `${keyRoot.label}maj7`,
      avoidLabel: `${maj7Clash[4].displayName} (11ª justa)`,
      cleanLabel: `${maj7Clean[4].displayName} (#11ª Lidia)`,
      whyClash: `La 11ª justa (${maj7Clash[4].displayName}) forma una 9ª menor áspera contra la 3ª mayor (${maj7Clash[1].displayName}) y nubla el reposo del acorde.`,
      solutionTip: `Súbela medio tono a #11 (${maj7Clean[4].displayName}) para obtener un brillo Lidio totalmente limpio, o úsala solo como nota de paso rápida.`,
      clashNotes: maj7Clash,
      cleanNotes: maj7Clean,
    },
    {
      id: 'dom7-4th',
      title: `4ª Justa (11) contra la 3ª en ${keyRoot.label}7`,
      chordContext: `${keyRoot.label}7`,
      avoidLabel: `${dom7Clash[4].displayName} + ${dom7Clash[1].displayName} juntas`,
      cleanLabel: `${keyRoot.label}9sus4 (sin 3ª)`,
      whyClash: `Tocar a la vez la 3ª mayor (${dom7Clash[1].displayName}) y la 11ª natural (${dom7Clash[4].displayName}) crea un choque b9 que confunde la resolución.`,
      solutionTip: `Omite la 3ª para convertirlo en ${keyRoot.label}9sus4 limpio (o eleva la 11ª a #11 si mantienes la 3ª mayor).`,
      clashNotes: dom7Clash,
      cleanNotes: dom7Clean,
    },
    {
      id: 'min7-b6',
      title: `6ª Menor (b13) sobre ${keyRoot.label}m7`,
      chordContext: `${keyRoot.label}m7`,
      avoidLabel: `${min7Clash[4].displayName} (b13)`,
      cleanLabel: `${min7Clean[4].displayName} (13ª Mayor)`,
      whyClash: `En un acorde menor estable (ej. vi7), la b13 (${min7Clash[4].displayName}) forma una 9ª menor contra la 5ª justa (${min7Clash[2].displayName}), sonando como inversión de bVI.`,
      solutionTip: `Sustitúyela por la 13ª mayor dórica (${min7Clean[4].displayName}) o úsala melódicamente resolviendo hacia la 5ª.`,
      clashNotes: min7Clash,
      cleanNotes: min7Clean,
    },
  ];
}

// ============================================================================
// CLICHÉS ARMÓNICOS (LINE CLICHÉS - Para sección Fundamentos)
// ============================================================================

export type HarmonicClicheId =
  | 'major-maj7-6'
  | 'major-chromatic-desc'
  | 'minor-descending'
  | 'major-ascending'
  | 'sus-pedal';

export interface HarmonicClicheStep {
  symbol: string;
  movingVoiceLabel: string;
  notes: VoicedNote[];
}

export interface HarmonicClichePreset {
  id: HarmonicClicheId;
  title: string;
  movementType: 'Por grados' | 'Cromático';
  formulaSummary: string;
  movingLineSummary: string;
  musicalExamples: string;
  description: string;
  steps: HarmonicClicheStep[];
}

export function computeHarmonicCliches(keyId: string): HarmonicClichePreset[] {
  const keyRoot = getKeyRoot(keyId);
  const baseMidi = KEYBOARD_START_MIDI + keyRoot.pitchClass; // 48..59 -> +12 = 60..71 <= 83

  // 1) Major Diatonic Cliché: Imaj7 -> I6 -> Imaj7 -> I6 (7 -> 6 -> 7 -> 6)
  const majorMaj7To6Steps: HarmonicClicheStep[] = [
    {
      symbol: `${keyRoot.label}maj7`,
      movingVoiceLabel: '7ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}6`,
      movingVoiceLabel: '6ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}maj7`,
      movingVoiceLabel: '7ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}6`,
      movingVoiceLabel: '6ª Mayor (Reposo)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6 (Línea)' },
      ]),
    },
  ];

  // 2) Major Chromatic Descending Cliché: I -> Imaj7 -> I7 -> I6 (8 -> 7 -> b7 -> 6)
  const majorDescSteps: HarmonicClicheStep[] = [
    {
      symbol: keyRoot.label,
      movingVoiceLabel: '8ª (Raíz)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 12, letterSteps: 0, degree: '8 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}maj7`,
      movingVoiceLabel: '7ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}7`,
      movingVoiceLabel: 'b7ª (Empuja al IV)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7 (Línea)', preferFlatHint: true },
      ]),
    },
    {
      symbol: `${keyRoot.label}6`,
      movingVoiceLabel: '6ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6 (Línea)' },
      ]),
    },
  ];

  // 3) Minor Line Cliché: m -> m(Maj7) -> m7 -> m6 (top voice descends 8 -> 7 -> b7 -> 6)
  const minorSteps: HarmonicClicheStep[] = [
    {
      symbol: `${keyRoot.label}m`,
      movingVoiceLabel: '8ª (Raíz)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 12, letterSteps: 0, degree: '8 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}m(Maj7)`,
      movingVoiceLabel: '7ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}m7`,
      movingVoiceLabel: '7ª Menor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7 (Línea)', preferFlatHint: true },
      ]),
    },
    {
      symbol: `${keyRoot.label}m6`,
      movingVoiceLabel: '6ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6 (Línea)' },
      ]),
    },
  ];

  // 4) Major Ascending Line Cliché: I -> Iaug -> I6 -> I7 (5th ascends 5 -> #5 -> 6 -> b7)
  const majorSteps: HarmonicClicheStep[] = [
    {
      symbol: keyRoot.label,
      movingVoiceLabel: '5ª Justa',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}aug`,
      movingVoiceLabel: '#5ª',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 8, letterSteps: 4, degree: '#5 (Línea)', preferFlatHint: false },
      ]),
    },
    {
      symbol: `${keyRoot.label}6`,
      movingVoiceLabel: '6ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 9, letterSteps: 5, degree: '6 (Línea)' },
      ]),
    },
    {
      symbol: `${keyRoot.label}7`,
      movingVoiceLabel: 'b7ª (Prepara IV)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 10, letterSteps: 6, degree: 'b7 (Línea)', preferFlatHint: true },
      ]),
    },
  ];

  // 5) Suspended Pedal Cliché: sus4 -> Mayor -> sus2 -> Mayor (middle voice sings 4 -> 3 -> 2 -> 3)
  const pedalSteps: HarmonicClicheStep[] = [
    {
      symbol: `${keyRoot.label}sus4`,
      movingVoiceLabel: '4ª Justa',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 5, letterSteps: 3, degree: '4 (Línea)' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ]),
    },
    {
      symbol: keyRoot.label,
      movingVoiceLabel: '3ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3 (Línea)' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ]),
    },
    {
      symbol: `${keyRoot.label}sus2`,
      movingVoiceLabel: '2ª Mayor',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 2, letterSteps: 1, degree: '2 (Línea)' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ]),
    },
    {
      symbol: keyRoot.label,
      movingVoiceLabel: '3ª Mayor (Reposo)',
      notes: buildSpelledChordNotes(keyRoot, baseMidi, [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3 (Línea)' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ]),
    },
  ];

  return [
    {
      id: 'major-maj7-6',
      title: 'Cliché Mayor por Grados (Imaj7 – I6)',
      movementType: 'Por grados',
      formulaSummary: `${keyRoot.label}maj7 – ${keyRoot.label}6 – ${keyRoot.label}maj7 – ${keyRoot.label}6`,
      movingLineSummary: 'Voz móvil por grados: 7 → 6 → 7 → 6',
      musicalExamples: 'Bossa nova, baladas, jazz estándar y reposos largos en tónica.',
      description:
        'Alterna la 7ª mayor y la 6ª mayor sobre la misma tríada para darle respiración y movimiento elegante a una tónica prolongada sin estancarse.',
      steps: majorMaj7To6Steps,
    },
    {
      id: 'major-chromatic-desc',
      title: 'Cliché Mayor Cromático Descendente',
      movementType: 'Cromático',
      formulaSummary: `${keyRoot.label} – ${keyRoot.label}maj7 – ${keyRoot.label}7 – ${keyRoot.label}6`,
      movingLineSummary: 'Voz móvil cromática: 8 → 7 → b7 → 6',
      musicalExamples: 'Something (Beatles), baladas clásicas y enlaces suaves hacia el IV.',
      description:
        'Una voz superior desciende por semitonos sobre el acorde mayor fijo, transformando gradualmente el reposo en impulso hacia la subdominante.',
      steps: majorDescSteps,
    },
    {
      id: 'minor-descending',
      title: 'Cliché Menor Descendente',
      movementType: 'Cromático',
      formulaSummary: `${keyRoot.label}m – ${keyRoot.label}m(Maj7) – ${keyRoot.label}m7 – ${keyRoot.label}m6`,
      movingLineSummary: 'Voz móvil cromática: 8 → 7 → b7 → 6',
      musicalExamples: 'My Funny Valentine, Stairway to Heaven, James Bond y boleros clásicos.',
      description:
        'Manteniendo la tríada menor inmóvil, una sola voz desciende por semitonos generando emoción cinematográfica y narrativa.',
      steps: minorSteps,
    },
    {
      id: 'major-ascending',
      title: 'Cliché Mayor Ascendente',
      movementType: 'Cromático',
      formulaSummary: `${keyRoot.label} – ${keyRoot.label}aug – ${keyRoot.label}6 – ${keyRoot.label}7`,
      movingLineSummary: 'Voz móvil ascendente: 5 → #5 → 6 → b7',
      musicalExamples: 'Baladas pop, Beatles, soul clásico y puentes hacia el grado IV.',
      description:
        'La 5ª del acorde mayor sube cromáticamente paso a paso hasta convertirse en b7ª, creando impulso irresistible hacia el IV.',
      steps: majorSteps,
    },
    {
      id: 'sus-pedal',
      title: 'Cliché Suspendido por Grados (sus4 – I – sus2 – I)',
      movementType: 'Por grados',
      formulaSummary: `${keyRoot.label}sus4 – ${keyRoot.label} – ${keyRoot.label}sus2 – ${keyRoot.label}`,
      movingLineSummary: 'Voz interna por grados: 4 → 3 → 2 → 3',
      musicalExamples: 'Pop acústico, baladas de piano, worship y bandas sonoras luminosas.',
      description:
        'Con la raíz y la 5ª fijas como pedal, la voz central alterna entre sus4, 3ª mayor y sus2 para dar movimiento continuo sin cambiar de acorde.',
      steps: pedalSteps,
    },
  ];
}

