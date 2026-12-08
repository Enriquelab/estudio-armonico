import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  ROOT_OPTIONS,
  VoicedNote,
} from './theory';
import { GroovePatternId } from '../audio/rhodesEngine';
import { computeScale } from './scales';

export interface ComposerChordStep {
  bar: number;
  symbol: string;
  roman: string;
  rootLetter: BaseLetter;
  functionNote: string;
  formula: string;
  notes: VoicedNote[];
}

export interface ComposerCharacteristicScale {
  id: string;
  label: string;
  rootId: string;
  scaleId: string;
  contextTip: string;
  customNotes?: VoicedNote[];
  customFormula?: string;
}

export interface ComposerAlternateProgression {
  label: string;
  progressionSummary: string;
  chords: ComposerChordStep[];
}

export interface ComposerProfile {
  id: string;
  name: string;
  shortName: string;
  styleLabel: string;
  keyLabel: string;
  originalKeyId?: string;
  defaultBpm: number;
  groovePattern: GroovePatternId;
  grooveLabel: string;
  emotionalIntent?: string;
  harmonicDna: string[];
  applicableTrick: string;
  progressionSummary: string;
  primaryProgressionLabel?: string;
  alternateProgression?: ComposerAlternateProgression;
  characteristicScales: ComposerCharacteristicScale[];
  chords: ComposerChordStep[];
}

interface RawNoteSpec {
  midi: number;
  degree: string;
  displayName: string;
}

function buildStep(
  bar: number,
  symbol: string,
  roman: string,
  rootLetter: BaseLetter,
  functionNote: string,
  formula: string,
  specs: RawNoteSpec[]
): ComposerChordStep {
  const preferFlats = specs.some((s) => s.displayName.includes('b'));
  return {
    bar,
    symbol,
    roman,
    rootLetter,
    functionNote,
    formula,
    notes: specs.map((s) => buildVoicedNote(s.midi, s.degree, preferFlats, s.displayName)),
  };
}

function buildGSharpDiminishedWHNotes(): VoicedNote[] {
  // Sol# Disminuida Tono-Semitono (G# - A# - B - C# - D - E - F - G - G#)
  const specs: RawNoteSpec[] = [
    { midi: 56, degree: '1', displayName: 'G#' },
    { midi: 58, degree: '2', displayName: 'A#' },
    { midi: 59, degree: 'b3', displayName: 'B' },
    { midi: 61, degree: '4', displayName: 'C#' },
    { midi: 62, degree: 'b5', displayName: 'D' },
    { midi: 64, degree: 'b6', displayName: 'E' },
    { midi: 65, degree: '6', displayName: 'F' },
    { midi: 67, degree: '7', displayName: 'G' },
    { midi: 68, degree: '8', displayName: 'G#' },
  ];
  return specs.map((s) => buildVoicedNote(s.midi, s.degree, false, s.displayName));
}

export function resolveCharacteristicScale(scale: ComposerCharacteristicScale): {
  notes: VoicedNote[];
  formula: string;
} {
  if (scale.customNotes) {
    return {
      notes: scale.customNotes,
      formula: scale.customFormula ?? scale.customNotes.map((n) => n.degree).join(' - '),
    };
  }
  const computed = computeScale(scale.rootId, scale.scaleId);
  return {
    notes: computed.notes,
    formula: computed.definition.degrees.slice(0, -1).join(' - '),
  };
}

const SPANISH_ROOT_TO_KEY_ID: Record<string, string> = {
  do: 'C',
  'do#': 'C#',
  reb: 'C#',
  re: 'D',
  're#': 'Eb',
  mib: 'Eb',
  mi: 'E',
  fa: 'F',
  'fa#': 'F#',
  solb: 'F#',
  sol: 'G',
  'sol#': 'Ab',
  lab: 'Ab',
  la: 'A',
  'la#': 'Bb',
  sib: 'Bb',
  si: 'B',
};

const NOTE_NAME_TO_PC: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  'E#': 5,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
  Cb: 11,
  'B#': 0,
};

const SHARP_ROOT_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_ROOT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export function getComposerOriginalKeyId(composer: ComposerProfile): string {
  if (composer.originalKeyId) {
    return composer.originalKeyId;
  }
  const match = composer.keyLabel.trim().match(/^(Do|Re|Mi|Fa|Sol|La|Si)([#b])?/i);
  if (match) {
    const normalized = `${match[1].toLowerCase()}${match[2] ?? ''}`;
    if (SPANISH_ROOT_TO_KEY_ID[normalized]) {
      return SPANISH_ROOT_TO_KEY_ID[normalized];
    }
  }
  return 'C';
}

function getShortestSemitoneDelta(fromKeyId: string, toKeyId: string): number {
  const fromOpt = ROOT_OPTIONS.find((r) => r.id === fromKeyId) ?? ROOT_OPTIONS[0];
  const toOpt = ROOT_OPTIONS.find((r) => r.id === toKeyId) ?? ROOT_OPTIONS[0];
  let delta = (toOpt.pitchClass - fromOpt.pitchClass + 12) % 12;
  if (delta > 6) {
    delta -= 12;
  }
  return delta;
}

function transposePitchName(noteToken: string, delta: number, preferFlats: boolean): string {
  const pc = NOTE_NAME_TO_PC[noteToken];
  if (pc === undefined) return noteToken;
  const nextPc = ((pc + delta) % 12 + 12) % 12;
  return preferFlats ? FLAT_ROOT_NAMES[nextPc] : SHARP_ROOT_NAMES[nextPc];
}

function transposeChordSymbol(symbol: string, delta: number, preferFlats: boolean): {
  symbol: string;
  rootLetter: BaseLetter;
} {
  const [mainPart, bassPart] = symbol.split('/');
  const mainMatch = mainPart.trim().match(/^([A-G][#b]?)(.*)$/);
  if (!mainMatch) {
    return { symbol, rootLetter: 'C' };
  }

  const nextRootName = transposePitchName(mainMatch[1], delta, preferFlats);
  const suffix = mainMatch[2] ?? '';
  let nextSymbol = `${nextRootName}${suffix}`;
  let displayLetter = nextRootName[0] as BaseLetter;

  if (bassPart) {
    const bassMatch = bassPart.trim().match(/^([A-G][#b]?)(.*)$/);
    if (bassMatch) {
      const nextBass = transposePitchName(bassMatch[1], delta, preferFlats);
      nextSymbol = `${nextSymbol}/${nextBass}${bassMatch[2] ?? ''}`;
      displayLetter = nextBass[0] as BaseLetter;
    }
  }

  return { symbol: nextSymbol, rootLetter: displayLetter };
}

function fitMidisToKeyboard(midis: number[]): number[] {
  let shifted = [...midis];
  const maxVal = Math.max(...shifted);
  const minVal = Math.min(...shifted);

  if (maxVal > KEYBOARD_END_MIDI && minVal - 12 >= KEYBOARD_START_MIDI) {
    shifted = shifted.map((m) => m - 12);
  } else if (minVal < KEYBOARD_START_MIDI && maxVal + 12 <= KEYBOARD_END_MIDI) {
    shifted = shifted.map((m) => m + 12);
  }

  return shifted.map((m) => {
    let clamped = m;
    while (clamped < KEYBOARD_START_MIDI) clamped += 12;
    while (clamped > KEYBOARD_END_MIDI) clamped -= 12;
    return clamped;
  });
}

export function transposeComposerChords(
  chords: ComposerChordStep[],
  fromKeyId: string,
  toKeyId: string
): ComposerChordStep[] {
  if (fromKeyId === toKeyId) {
    return chords;
  }

  const delta = getShortestSemitoneDelta(fromKeyId, toKeyId);
  const targetRoot = ROOT_OPTIONS.find((r) => r.id === toKeyId) ?? ROOT_OPTIONS[0];
  const isFlatKey = targetRoot.preferFlats;
  const isNeutralKey = targetRoot.id === 'C';

  return chords.map((step) => {
    const romanHasFlat = /^b[IViv]/.test(step.roman.trim());
    const origHasFlat = step.symbol.includes('b');
    const symbolPreferFlats = isFlatKey || (isNeutralKey && (romanHasFlat || origHasFlat || step.symbol.includes('7') || step.symbol.includes('m')));
    const transposedSymbol = transposeChordSymbol(step.symbol, delta, symbolPreferFlats);
    const rawMidis = step.notes.map((n) => n.midi + delta);
    const fittedMidis = fitMidisToKeyboard(rawMidis);

    const chordRootToken = transposedSymbol.symbol.split('/')[0].match(/^([A-G][#b]?)/)?.[1] ?? 'C';
    const chordUsesFlats = chordRootToken.includes('#')
      ? false
      : chordRootToken.includes('b')
        ? true
        : symbolPreferFlats;

    const transposedNotes = step.notes.map((note, idx) => {
      const midi = fittedMidis[idx];
      const pc = ((midi % 12) + 12) % 12;
      // Preserve explicit chromatic alterations (#9, #11, b9, b5, b13) when chord root is natural,
      // otherwise stay strictly coherent with sharp/flat chord root so D#m9/G#7 never mix # and b.
      let noteUseFlats = chordUsesFlats;
      if (!chordRootToken.includes('#') && !chordRootToken.includes('b')) {
        if (note.degree.includes('#')) {
          noteUseFlats = false;
        } else if (note.degree.includes('b') && note.degree !== 'bb7') {
          noteUseFlats = true;
        }
      }
      const forcedName = noteUseFlats ? FLAT_ROOT_NAMES[pc] : SHARP_ROOT_NAMES[pc];
      return buildVoicedNote(midi, note.degree, noteUseFlats, forcedName);
    });

    const hasSlash = step.symbol.includes('/');
    const nextRootLetter: BaseLetter = hasSlash
      ? transposedSymbol.rootLetter
      : ((transposedSymbol.symbol[0] as BaseLetter) ?? step.rootLetter);

    return {
      ...step,
      symbol: transposedSymbol.symbol,
      rootLetter: nextRootLetter,
      notes: transposedNotes,
    };
  });
}

export function resolveTransposedCharacteristicScale(
  scale: ComposerCharacteristicScale,
  fromKeyId: string,
  toKeyId: string
): {
  notes: VoicedNote[];
  formula: string;
  transposedRootLabel: string;
} {
  if (fromKeyId === toKeyId) {
    const resolved = resolveCharacteristicScale(scale);
    const origRoot = ROOT_OPTIONS.find((r) => r.id === scale.rootId);
    return {
      ...resolved,
      transposedRootLabel: origRoot ? `${origRoot.label} (${origRoot.spanish})` : scale.rootId,
    };
  }

  const delta = getShortestSemitoneDelta(fromKeyId, toKeyId);
  const targetRoot = ROOT_OPTIONS.find((r) => r.id === toKeyId) ?? ROOT_OPTIONS[0];

  if (scale.customNotes) {
    const fittedMidis = fitMidisToKeyboard(scale.customNotes.map((n) => n.midi + delta));
    const notes = scale.customNotes.map((n, idx) =>
      buildVoicedNote(fittedMidis[idx], n.degree, targetRoot.preferFlats)
    );
    const first = notes[0];
    return {
      notes,
      formula: scale.customFormula ?? notes.map((n) => n.degree).join(' - '),
      transposedRootLabel: first ? `${first.displayName} (${first.spanishName})` : targetRoot.label,
    };
  }

  const origScaleRoot = ROOT_OPTIONS.find((r) => r.id === scale.rootId) ?? ROOT_OPTIONS[0];
  const nextPc = ((origScaleRoot.pitchClass + delta) % 12 + 12) % 12;
  const nextScaleRoot = ROOT_OPTIONS.find((r) => r.pitchClass === nextPc) ?? ROOT_OPTIONS[0];
  const computed = computeScale(nextScaleRoot.id, scale.scaleId);

  return {
    notes: computed.notes,
    formula: computed.definition.degrees.slice(0, -1).join(' - '),
    transposedRootLabel: `${nextScaleRoot.label} (${nextScaleRoot.spanish})`,
  };
}

export const COMPOSER_PROFILES: ComposerProfile[] = [
  {
    id: 'chick-corea',
    name: 'Chick Corea',
    shortName: 'Chick Corea',
    styleLabel: 'Jazz Fusión',
    keyLabel: 'Do menor · Fusión Modal',
    defaultBpm: 108,
    groovePattern: 'jazz',
    grooveLabel: 'Comping Jazz',
    harmonicDna: [
      'Voicings cuartales abiertos (apilamiento por cuartas) que liberan al acorde de su peso clásico.',
      'Superposición de pentatónicas menores a distancia de un tono para extraer 9ª, 11ª y 13ª con claridad.',
      'Inflexiones del modo Frigio Dominante y dominantes alterados (7alt) con espíritu español y latino.',
    ],
    applicableTrick:
      'Sobre un acorde de Cm7 o Cm9, improvisa o construye acordes usando la pentatónica menor de Re (Re – Fa – Sol – La – Do): obtendrás automáticamente la 9ª (Re), 11ª (Fa) y 13ª (La) con sonoridad Chick Corea al instante.',
    progressionSummary: 'Cm9 – F13 – Dbmaj7#11 – G7alt',
    characteristicScales: [
      {
        id: 'chick-frigio-dom-g',
        label: 'Frigio Dominante (Sol)',
        rootId: 'G',
        scaleId: 'frigio-dominante',
        contextTip: 'Sabor español y tensión directa sobre el dominante G7alt hacia Do menor.',
      },
      {
        id: 'chick-penta-menor-d',
        label: 'Pentatónica Menor (Re)',
        rootId: 'D',
        scaleId: 'pentatonica-menor',
        contextTip: 'Superpuesta sobre Cm7/Cm9 revela al instante 9ª (Re), 11ª (Fa) y 13ª (La).',
      },
    ],
    chords: [
      buildStep(1, 'Cm9', 'im9', 'C', 'Voicing cuartal abierto', '1 - b3 - 5 - b7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 58, degree: 'b7', displayName: 'Bb' },
        { midi: 63, degree: 'b3', displayName: 'Eb' },
        { midi: 67, degree: '5', displayName: 'G' },
        { midi: 74, degree: '9', displayName: 'D' },
      ]),
      buildStep(2, 'F13', 'IV13', 'F', 'Color dórico cuartal', '1 - 3 - b7 - 9 - 13', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 63, degree: 'b7', displayName: 'Eb' },
        { midi: 69, degree: '3', displayName: 'A' },
        { midi: 74, degree: '13', displayName: 'D' },
        { midi: 79, degree: '9', displayName: 'G' },
      ]),
      buildStep(3, 'Dbmaj7#11', 'bIIMaj7#11', 'D', 'Brillo lidio / frigio', '1 - 3 - 5 - 7 - #11', [
        { midi: 49, degree: '1', displayName: 'Db' },
        { midi: 56, degree: '5', displayName: 'Ab' },
        { midi: 60, degree: '7', displayName: 'C' },
        { midi: 65, degree: '3', displayName: 'F' },
        { midi: 67, degree: '#11', displayName: 'G' },
      ]),
      buildStep(4, 'G7alt', 'V7alt', 'G', 'Tensión alterada (b9, b13)', '1 - 3 - b7 - b9 - b13', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 68, degree: 'b9', displayName: 'Ab' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 75, degree: 'b13', displayName: 'Eb' },
      ]),
    ],
  },
  {
    id: 'john-williams',
    name: 'John Williams',
    shortName: 'John Williams',
    styleLabel: 'Cine',
    keyLabel: 'Do Mayor · Lidio Épico',
    defaultBpm: 88,
    groovePattern: 'simple',
    grooveLabel: 'Bloque Orquestal',
    harmonicDna: [
      'Modo Lidio como firma de asombro y fantasía mediante la alternancia de I con la tríada mayor del II grado (D sobre centro de C).',
      'Mediantes cromáticas épicas: saltos por terceras entre acordes mayores no diatónicos (C → Eb → Ab) que amplían el horizonte sonoro.',
      'Disposición abierta con quintas claras en el registro grave para proyectar grandeza cinematográfica.',
    ],
    applicableTrick:
      'Para evocar aventura o fantasía de inmediato, alterna tu tónica mayor (Cmaj7) con la tríada mayor un tono arriba (D) y luego salta por tercera menor a Eb Mayor: ese contraste entre Lidio y mediante cromática es puro ADN de banda sonora.',
    progressionSummary: 'Cmaj7 – D – Cmaj7 – Eb – Ab – G',
    characteristicScales: [
      {
        id: 'williams-lidio-c',
        label: 'Modo Lidio (Do)',
        rootId: 'C',
        scaleId: 'lidio',
        contextTip: 'La #4 (Fa#) ilumina el acorde de Re Mayor sobre Do con su clásica magia de cine.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj7', 'IMaj7', 'C', 'Tónica luminosa', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(2, 'D', 'II (Lidio)', 'D', 'Color Lidio (#4 = Fa#)', '1 - 3 - 5', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 62, degree: '1', displayName: 'D' },
        { midi: 66, degree: '3', displayName: 'F#' },
        { midi: 69, degree: '5', displayName: 'A' },
      ]),
      buildStep(3, 'Cmaj7', 'IMaj7', 'C', 'Retorno al centro tonal', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(4, 'Eb', 'bIII', 'E', 'Mediante cromática épica', '1 - 3 - 5', [
        { midi: 51, degree: '1', displayName: 'Eb' },
        { midi: 58, degree: '5', displayName: 'Bb' },
        { midi: 63, degree: '1', displayName: 'Eb' },
        { midi: 67, degree: '3', displayName: 'G' },
        { midi: 70, degree: '5', displayName: 'Bb' },
      ]),
      buildStep(5, 'Ab', 'bVI', 'A', 'Expansión cinematográfica', '1 - 3 - 5', [
        { midi: 56, degree: '1', displayName: 'Ab' },
        { midi: 63, degree: '5', displayName: 'Eb' },
        { midi: 68, degree: '1', displayName: 'Ab' },
        { midi: 72, degree: '3', displayName: 'C' },
        { midi: 75, degree: '5', displayName: 'Eb' },
      ]),
      buildStep(6, 'G', 'V', 'G', 'Dominante de suspenso', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 74, degree: '5', displayName: 'D' },
      ]),
    ],
  },
  {
    id: 'armando-manzanero',
    name: 'Armando Manzanero',
    shortName: 'A. Manzanero',
    styleLabel: 'Bolero',
    keyLabel: 'Do Mayor · Bolero Romántico',
    defaultBpm: 74,
    groovePattern: 'bolero',
    grooveLabel: 'Acompañamiento Bolero',
    harmonicDna: [
      'Dominantes secundarias encadenadas y módulos ii–V transitorios (Gm7 – C7 hacia Fmaj7) que mantienen la narrativa melódica en movimiento.',
      'Intercambio modal romántico: transformar el IV grado mayor (Fmaj7) en menor (Fm7) para abrir una emoción nostálgica inmediata.',
      'Conducción íntima de notas guía (3ª y 7ª) pensada para sostener melodías cantables con delicadeza.',
    ],
    applicableTrick:
      'Cuando llegues al IV grado mayor (Fmaj7) en una balada o bolero, conviértelo de inmediato en menor (Fm7) antes de pasar al V7 (G7): ese descenso cromático de La a Lab entrega el suspiro romántico clásico de Manzanero.',
    progressionSummary: 'Cmaj7 – E7 – Am7 – Gm7 – C7 – Fmaj7 – Fm7 – G7',
    characteristicScales: [
      {
        id: 'manzanero-mayor-c',
        label: 'Escala Mayor (Do)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Base melódica luminosa para las frases cantables del bolero en tonalidad mayor.',
      },
      {
        id: 'manzanero-armonica-a',
        label: 'Menor Armónica (La)',
        rootId: 'A',
        scaleId: 'menor-armonica',
        contextTip: 'Aporta la sensible Sol# ideal sobre el dominante secundario E7 hacia Am7.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj7', 'IMaj7', 'C', 'Tónica cálida', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'E7', 'V7/vi', 'E', 'Dominante secundaria a Am', '1 - 3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 68, degree: '3', displayName: 'G#' },
      ]),
      buildStep(3, 'Am7', 'vim7', 'A', 'Relativo menor expresivo', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(4, 'Gm7', 'iim7/IV', 'G', 'Puente ii hacia Fmaj7', '1 - b3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 70, degree: 'b3', displayName: 'Bb' },
      ]),
      buildStep(5, 'C7', 'V7/IV', 'C', 'Dominante hacia IV', '1 - 3 - 5 - b7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 58, degree: 'b7', displayName: 'Bb' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(6, 'Fmaj7', 'IVMaj7', 'F', 'Llegada luminosa al IV', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(7, 'Fm7', 'ivm7', 'F', 'Intercambio modal nostálgico', '1 - b3 - 5 - b7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 63, degree: 'b7', displayName: 'Eb' },
        { midi: 68, degree: 'b3', displayName: 'Ab' },
      ]),
      buildStep(8, 'G7', 'V7', 'G', 'Cadencia a tónica', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
    ],
  },
  {
    id: 'bill-evans',
    name: 'Bill Evans',
    shortName: 'Bill Evans',
    styleLabel: 'Jazz Moderno',
    keyLabel: 'Do Mayor · Turnaround Lírico',
    defaultBpm: 92,
    groovePattern: 'jazz',
    grooveLabel: 'Comping Jazz',
    harmonicDna: [
      'Voicings cerrados y aterciopelados con 9ª y 13ª (inspirados en el impresionismo francés) sin duplicar notas innecesarias.',
      'Conducción de voces minimalista: entre Dm9 y G13 casi todas las notas permanecen quietas mientras la 7ª (Do) cae un semitono a la 3ª (Si).',
      'Retornos circulares elegantes usando V7b9 (A7b9) para resolver con dulzura nuevamente al iim9.',
    ],
    applicableTrick:
      'Enlaza Dm9 → G13 → Cmaj9 moviendo lo mínimo posible tu mano derecha: toca (Fa – La – Do – Mi) en Dm9 y para pasar a G13 baja únicamente Do a Si (Fa – La – Si – Mi). Conseguirás la elegancia fluida de Bill Evans.',
    progressionSummary: 'Dm9 – G13 – Cmaj9 – A7b9',
    characteristicScales: [
      {
        id: 'evans-dorico-d',
        label: 'Modo Dórico (Re)',
        rootId: 'D',
        scaleId: 'dorico',
        contextTip: 'Define el color modal lírico sobre Dm9 y conecta suavemente con G13 y Cmaj9.',
      },
    ],
    chords: [
      buildStep(1, 'Dm9', 'iim9', 'D', 'Subdominante con 9ª', '1 - b3 - 5 - b7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 53, degree: 'b3', displayName: 'F' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
      ]),
      buildStep(2, 'G13', 'V13', 'G', 'Conducción suave (Do → Si)', '1 - 3 - b7 - 9 - 13', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 76, degree: '13', displayName: 'E' },
      ]),
      buildStep(3, 'Cmaj9', 'IMaj9', 'C', 'Reposo lírico con 9ª', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 52, degree: '3', displayName: 'E' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
      ]),
      buildStep(4, 'A7b9', 'V7b9/ii', 'A', 'Retorno tenso hacia Dm9', '1 - 3 - 5 - b7 - b9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 70, degree: 'b9', displayName: 'Bb' },
        { midi: 73, degree: '3', displayName: 'C#' },
        { midi: 76, degree: '5', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'js-bach',
    name: 'J. S. Bach',
    shortName: 'J. S. Bach',
    styleLabel: 'Barroco',
    keyLabel: 'La menor · Secuencia de Quintas',
    defaultBpm: 96,
    groovePattern: 'simple',
    grooveLabel: 'Coral Barroco',
    harmonicDna: [
      'Secuencia diatónica completa por círculo de quintas (La → Re → Sol → Do → Fa → Si → Mi → La) con lógica tonal infalible.',
      'Bajo melódico y contrapunto vocal: cada 7ª se prepara con suavidad y resuelve obligatoriamente por grado conjunto descendente.',
      'Uso decisivo de la sensible alterada (Sol#) en el dominante E7 para sellar la cadencia menor.',
    ],
    applicableTrick:
      'Toca esta secuencia alternando acordes en estado fundamental y primera inversión para crear una línea de bajo descendente suave (La – Fa – Sol – Mi – Fa – Re – Mi – La): descubrirás el secreto contrapuntístico de Bach.',
    progressionSummary: 'Am – Dm – G7 – Cmaj7 – Fmaj7 – Bm7b5 – E7 – Am',
    characteristicScales: [
      {
        id: 'bach-armonica-a',
        label: 'Menor Armónica (La)',
        rootId: 'A',
        scaleId: 'menor-armonica',
        contextTip: 'Aporta la sensible Sol# esencial para la cadencia barroca E7 → Am.',
      },
      {
        id: 'bach-melodica-a',
        label: 'Menor Melódica (La)',
        rootId: 'A',
        scaleId: 'menor-melodica',
        contextTip: 'Eleva Fa# y Sol# en líneas ascendentes para evitar saltos ásperos en el contrapunto.',
      },
    ],
    chords: [
      buildStep(1, 'Am', 'i', 'A', 'Tónica menor barroca', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
      ]),
      buildStep(2, 'Dm', 'iv', 'D', 'Salto de 5ª descendente', '1 - b3 - 5', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 62, degree: '1', displayName: 'D' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(3, 'G7', 'VII7', 'G', 'Dominante hacia el relativo', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
      buildStep(4, 'Cmaj7', 'IIIMaj7', 'C', 'Relativo mayor con 7ª', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(5, 'Fmaj7', 'VIMaj7', 'F', 'Continuidad de quintas', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 57, degree: '3', displayName: 'A' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
      ]),
      buildStep(6, 'Bm7b5', 'iiø7', 'B', 'Semidisminuido cadencial', '1 - b3 - b5 - b7', [
        { midi: 59, degree: '1', displayName: 'B' },
        { midi: 62, degree: 'b3', displayName: 'D' },
        { midi: 65, degree: 'b5', displayName: 'F' },
        { midi: 69, degree: 'b7', displayName: 'A' },
      ]),
      buildStep(7, 'E7', 'V7', 'E', 'Dominante con sensible Sol#', '1 - 3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 68, degree: '3', displayName: 'G#' },
      ]),
      buildStep(8, 'Am', 'i', 'A', 'Resolución auténtica', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
      ]),
    ],
  },
  {
    id: 'yngwie-malmsteen',
    name: 'Yngwie Malmsteen',
    shortName: 'Y. Malmsteen',
    styleLabel: 'Metal Neoclásico',
    keyLabel: 'La menor armónica',
    defaultBpm: 120,
    groovePattern: 'simple',
    grooveLabel: 'Pulso Neoclásico',
    harmonicDna: [
      'Escala Menor Armónica como centro dramático, destacando el salto expresivo de segunda aumentada entre Fa y Sol#.',
      'Arpegios disminuidos de séptima (G#dim7) con simetría cada 3 semitonos para disparar tensión inmediata hacia la tónica.',
      'Modo Frigio Dominante (Mi – Fa – Sol# – La – Si – Do – Re) sobre el dominante E7 para clímax virtuosos.',
    ],
    applicableTrick:
      'Sobre G#dim7 o E7 en La menor, arpegia el acorde G#dim7 (Sol# – Si – Re – Fa) y repite el mismo patrón subiendo de 3 en 3 semitonos: como es un acorde simétrico, todas las inversiones resuelven con furia neoclásica hacia Am.',
    progressionSummary: 'Am – G#dim7 – Am – F – Dm – Bm7b5 – E7 – Am',
    characteristicScales: [
      {
        id: 'malmsteen-armonica-a',
        label: 'Menor Armónica (La)',
        rootId: 'A',
        scaleId: 'menor-armonica',
        contextTip: 'Escala firma del metal neoclásico: máxima tensión entre Fa y Sol#.',
      },
      {
        id: 'malmsteen-frigio-dom-e',
        label: 'Frigio Dominante (Mi)',
        rootId: 'E',
        scaleId: 'frigio-dominante',
        contextTip: 'Quinto modo de La menor armónica, explosivo sobre el acorde dominante E7.',
      },
    ],
    chords: [
      buildStep(1, 'Am', 'i', 'A', 'Centro menor neoclásico', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(2, 'G#dim7', 'vii°7', 'G', 'Arpegio disminuido de tensión', '1 - b3 - b5 - bb7', [
        { midi: 56, degree: '1', displayName: 'G#' },
        { midi: 59, degree: 'b3', displayName: 'B' },
        { midi: 62, degree: 'b5', displayName: 'D' },
        { midi: 65, degree: 'bb7', displayName: 'F' },
      ]),
      buildStep(3, 'Am', 'i', 'A', 'Resolución por semitono', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(4, 'F', 'VI', 'F', 'Acento dramático del VI', '1 - 3 - 5', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 65, degree: '1', displayName: 'F' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(5, 'Dm', 'iv', 'D', 'Subdominante menor', '1 - b3 - 5', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 62, degree: '1', displayName: 'D' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(6, 'Bm7b5', 'iiø7', 'B', 'Preparación cadencial', '1 - b3 - b5 - b7', [
        { midi: 59, degree: '1', displayName: 'B' },
        { midi: 62, degree: 'b3', displayName: 'D' },
        { midi: 65, degree: 'b5', displayName: 'F' },
        { midi: 69, degree: 'b7', displayName: 'A' },
      ]),
      buildStep(7, 'E7', 'V7', 'E', 'Frigio Dominante (Sol#)', '1 - 3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 68, degree: '3', displayName: 'G#' },
      ]),
      buildStep(8, 'Am', 'i', 'A', 'Cierre neoclásico', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
    ],
  },
  {
    id: 'tuomas-holopainen',
    name: 'Tuomas Holopainen / Nightwish',
    shortName: 'Nightwish',
    styleLabel: 'Metal Sinfónico',
    keyLabel: 'Re menor Eólico → Re Mayor',
    defaultBpm: 104,
    groovePattern: 'simple',
    grooveLabel: 'Bloque Sinfónico',
    harmonicDna: [
      'Progresiones épicas en modo Eólico (i – bVI – bIII – bVII) pensadas para coros monumentales y arreglos de cuerdas.',
      'Uso teatral de la cadencia rota (bVI) que desvía la espera antes de lanzar el dominante.',
      'Tercera de Picardia al final: cerrar una obra en Re menor sobre un acorde triunfal de Re Mayor (Fa#).',
    ],
    applicableTrick:
      'Después de construir toda una estrofa oscura en Re menor (Dm – Bb – Gm – A7), sorprende al oyente resolviendo el último compás en D Mayor (con Fa#): esa Tercera de Picardia ilumina la armonía como un clímax sinfónico.',
    progressionSummary: 'Dm – Bb – F – C – Gm – Bb – A7 – D',
    characteristicScales: [
      {
        id: 'nightwish-eolico-d',
        label: 'Modo Eólico (Re)',
        rootId: 'D',
        scaleId: 'eolico',
        contextTip: 'Sostiene toda la épica coral de Dm – Bb – F – C con su b6 (Sib) dramática.',
      },
    ],
    chords: [
      buildStep(1, 'Dm', 'i', 'D', 'Inicio épico en Re Eólico', '1 - b3 - 5', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 62, degree: '1', displayName: 'D' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(2, 'Bb', 'bVI', 'B', 'Apertura sinfónica', '1 - 3 - 5', [
        { midi: 58, degree: '1', displayName: 'Bb' },
        { midi: 65, degree: '5', displayName: 'F' },
        { midi: 70, degree: '1', displayName: 'Bb' },
        { midi: 74, degree: '3', displayName: 'D' },
      ]),
      buildStep(3, 'F', 'bIII', 'F', 'Relativo mayor luminoso', '1 - 3 - 5', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 65, degree: '1', displayName: 'F' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(4, 'C', 'bVII', 'C', 'Empuje modal eólico', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(5, 'Gm', 'iv', 'G', 'Peso dramático menor', '1 - b3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
        { midi: 70, degree: 'b3', displayName: 'Bb' },
      ]),
      buildStep(6, 'Bb', 'bVI', 'B', 'Cadencia rota / impulso', '1 - 3 - 5', [
        { midi: 58, degree: '1', displayName: 'Bb' },
        { midi: 65, degree: '5', displayName: 'F' },
        { midi: 70, degree: '1', displayName: 'Bb' },
        { midi: 74, degree: '3', displayName: 'D' },
      ]),
      buildStep(7, 'A7', 'V7', 'A', 'Dominante hacia el clímax', '1 - 3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 73, degree: '3', displayName: 'C#' },
      ]),
      buildStep(8, 'D', 'I (Picardia)', 'D', 'Tercera de Picardia (Fa#)', '1 - 3 - 5', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 62, degree: '1', displayName: 'D' },
        { midi: 66, degree: '3', displayName: 'F#' },
      ]),
    ],
  },
  {
    id: 'astor-piazzolla',
    name: 'Astor Piazzolla',
    shortName: 'A. Piazzolla',
    styleLabel: 'Nuevo Tango',
    keyLabel: 'La menor · Cliché Cromático',
    defaultBpm: 96,
    groovePattern: 'simple',
    grooveLabel: 'Pulso de Cámara',
    harmonicDna: [
      'Cliché cromático descendente en menor (La → Sol# → Sol → Fa# → Fa) que genera tensión melancólica ininterrumpida.',
      'Cadencias dramáticas con iiø7 – V7b9 donde la novena menor (Fa sobre E7) afila el carácter porteño.',
      'Fusión del tango tradicional con el contrapunto barroco y armonías tensas del siglo XX.',
    ],
    applicableTrick:
      'Mantén inmóvil la tríada de Am (La – Do – Mi) mientras desciendes una sola voz por semitonos (La → Sol# → Sol → Fa#) hasta aterrizar en Fmaj7 (nota Fa): esa línea interior crea al instante el dramatismo del nuevo tango.',
    progressionSummary: 'Am – Am(maj7) – Am7 – Am6 – Fmaj7 – Bm7b5 – E7b9 – Am',
    characteristicScales: [
      {
        id: 'piazzolla-armonica-a',
        label: 'Menor Armónica (La)',
        rootId: 'A',
        scaleId: 'menor-armonica',
        contextTip: 'Une la melancolía del bandoneón con el Sol# y la b9 (Fa) del acorde E7b9.',
      },
    ],
    chords: [
      buildStep(1, 'Am', 'i', 'A', 'Voz interior en La (8va)', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
      ]),
      buildStep(2, 'Am(maj7)', 'imMaj7', 'A', 'Línea cromática en Sol#', '1 - b3 - 5 - 7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 68, degree: '7', displayName: 'G#' },
      ]),
      buildStep(3, 'Am7', 'im7', 'A', 'Línea cromática en Sol', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
      ]),
      buildStep(4, 'Am6', 'im6', 'A', 'Línea cromática en Fa#', '1 - b3 - 5 - 6', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 66, degree: '6', displayName: 'F#' },
      ]),
      buildStep(5, 'Fmaj7', 'VIMaj7', 'F', 'Llegada de la línea a Fa', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 57, degree: '3', displayName: 'A' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
      ]),
      buildStep(6, 'Bm7b5', 'iiø7', 'B', 'Semidisminuido tanguero', '1 - b3 - b5 - b7', [
        { midi: 59, degree: '1', displayName: 'B' },
        { midi: 62, degree: 'b3', displayName: 'D' },
        { midi: 65, degree: 'b5', displayName: 'F' },
        { midi: 69, degree: 'b7', displayName: 'A' },
      ]),
      buildStep(7, 'E7b9', 'V7b9', 'E', 'Dominante dramático con b9', '1 - 3 - b7 - b9', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 56, degree: '3', displayName: 'G#' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 65, degree: 'b9', displayName: 'F' },
      ]),
      buildStep(8, 'Am', 'i', 'A', 'Resolución seca y firme', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 60, degree: 'b3', displayName: 'C' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
      ]),
    ],
  },
  {
    id: 'stevie-wonder',
    name: 'Stevie Wonder',
    shortName: 'Stevie Wonder',
    styleLabel: 'Soul / Pop Sofisticado',
    keyLabel: 'Do Mayor · Neo-Soul Clásico',
    defaultBpm: 94,
    groovePattern: 'gospel',
    grooveLabel: 'Groove Soul / Góspel',
    harmonicDna: [
      'Acordes de 9ª y 13ª integrados con total naturalidad dentro de canciones pop luminosas y cantables.',
      'Intercambio modal expresivo (Fmaj7 → Fm9) que aporta dulzura melancólica antes de regresar por Em7 – A7b9.',
      'Voicings percusivos y cálidos en teclado eléctrico que enlazan el soul, el góspel y el jazz moderno.',
    ],
    applicableTrick:
      'Toma un círculo pop tradicional (C – Am – Dm – G), vístelo con 9ª y 13ª (Cmaj9 – Am9 – Dm9 – G13) y añade el giro Fmaj7 → Fm9 → Em7 → A7b9: transformarás una progresión sencilla en soul sofisticado.',
    progressionSummary: 'Cmaj9 – Am9 – Dm9 – G13 – Fmaj7 – Fm9 – Em7 – A7b9',
    characteristicScales: [
      {
        id: 'stevie-blues-c',
        label: 'Escala de Blues (Do)',
        rootId: 'C',
        scaleId: 'blues',
        contextTip: 'Inyecta sabor soul y expresividad vocal sobre acordes mayores y dominantes.',
      },
      {
        id: 'stevie-penta-mayor-c',
        label: 'Pentatónica Mayor (Do)',
        rootId: 'C',
        scaleId: 'pentatonica-mayor',
        contextTip: 'Melodías abiertas y alegres que flotan sobre Cmaj9, Am9 y Dm9.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj9', 'IMaj9', 'C', 'Tónica cálida con 9ª', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'Am9', 'vim9', 'A', 'Relativo menor aterciopelado', '1 - b3 - 5 - b7 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
        { midi: 76, degree: '5', displayName: 'E' },
      ]),
      buildStep(3, 'Dm9', 'iim9', 'D', 'Subdominante con brillo soul', '1 - b3 - 5 - b7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 65, degree: 'b3', displayName: 'F' },
        { midi: 69, degree: '5', displayName: 'A' },
      ]),
      buildStep(4, 'G13', 'V13', 'G', 'Dominante con 13ª', '1 - 3 - b7 - 9 - 13', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 76, degree: '13', displayName: 'E' },
      ]),
      buildStep(5, 'Fmaj7', 'IVMaj7', 'F', 'Elevación al IV grado', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(6, 'Fm9', 'ivm9', 'F', 'Intercambio modal emotivo', '1 - b3 - 5 - b7 - 9', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 63, degree: 'b7', displayName: 'Eb' },
        { midi: 67, degree: '9', displayName: 'G' },
        { midi: 68, degree: 'b3', displayName: 'Ab' },
        { midi: 72, degree: '5', displayName: 'C' },
      ]),
      buildStep(7, 'Em7', 'iiim7', 'E', 'Sustituto suave de tónica', '1 - b3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(8, 'A7b9', 'V7b9/ii', 'A', 'Dominante de enlace', '1 - 3 - 5 - b7 - b9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 70, degree: 'b9', displayName: 'Bb' },
        { midi: 73, degree: '3', displayName: 'C#' },
        { midi: 76, degree: '5', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'claude-debussy',
    name: 'Claude Debussy',
    shortName: 'C. Debussy',
    styleLabel: 'Impresionismo',
    keyLabel: 'Do Mayor · Paralelismo y Tonos Enteros',
    defaultBpm: 72,
    groovePattern: 'worship',
    grooveLabel: 'Textura Atmosférica',
    harmonicDna: [
      'Paralelismo armónico (planing): desplazar una misma forma de acorde (Maj9) en bloque por tonos enteros para pintar colores puros.',
      'Escala de Tonos Enteros y dominantes aumentados (G7#5) que disuelven la gravedad tonal tradicional en una atmósfera flotante.',
      'Tratamiento de las disonancias (7ª y 9ª) como sonoridades estables que no exigen resolución inmediata.',
    ],
    applicableTrick:
      'Arma una posición cómoda de Cmaj9 y desliza exactamente el mismo molde un tono entero hacia arriba (Cmaj9 → Dmaj9 → Emaj9 → F#maj9), aterrizando luego en un dominante aumentado G7#5 antes de volver a Cmaj9.',
    progressionSummary: 'Cmaj9 – Dmaj9 – Emaj9 – F#maj9 – G7#5 – Cmaj9',
    characteristicScales: [
      {
        id: 'debussy-tonos-enteros-c',
        label: 'Escala de Tonos Enteros (Do)',
        rootId: 'C',
        scaleId: 'tonos-enteros',
        contextTip: 'Escala simétrica de 6 tonos enteros que crea atmósferas acuáticas y de ensueño.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj9', 'IMaj9', 'C', 'Molde inicial en Do', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'Dmaj9', 'IIMaj9', 'D', 'Paralelismo +1 tono entero', '1 - 3 - 5 - 7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 61, degree: '7', displayName: 'C#' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 66, degree: '3', displayName: 'F#' },
      ]),
      buildStep(3, 'Emaj9', 'IIIMaj9', 'E', 'Paralelismo +2 tonos enteros', '1 - 3 - 5 - 7 - 9', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 63, degree: '7', displayName: 'D#' },
        { midi: 66, degree: '9', displayName: 'F#' },
        { midi: 68, degree: '3', displayName: 'G#' },
      ]),
      buildStep(4, 'F#maj9', '#IVMaj9', 'F', 'Flotación en tritono', '1 - 3 - 5 - 7 - 9', [
        { midi: 54, degree: '1', displayName: 'F#' },
        { midi: 61, degree: '5', displayName: 'C#' },
        { midi: 65, degree: '7', displayName: 'F' },
        { midi: 68, degree: '9', displayName: 'G#' },
        { midi: 70, degree: '3', displayName: 'A#' },
      ]),
      buildStep(5, 'G7#5', 'V7#5', 'G', 'Dominante de Tonos Enteros', '1 - 3 - #5 - b7 - 9', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 63, degree: '#5', displayName: 'D#' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
      ]),
      buildStep(6, 'Cmaj9', 'IMaj9', 'C', 'Regreso luminoso', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'hans-zimmer',
    name: 'Hans Zimmer',
    shortName: 'Hans Zimmer',
    styleLabel: 'Cine Moderno',
    keyLabel: 'La menor · Eólico / Dórico Épico',
    defaultBpm: 84,
    groovePattern: 'worship',
    grooveLabel: 'Capas Cinematográficas',
    harmonicDna: [
      'Bajos pedal hipnóticos que anclan el pulso grave mientras la armonía evoluciona gradualmente por capas orquestales.',
      'Acordes abiertos (sus2 y add9) que priorizan el espacio, la resonancia y la emoción expansiva sobre la densidad.',
      'Progresiones minimalistas épicas en modo Eólico y Dórico (como el brillo del grado IV mayor D(add9)) que crecen en tensión dramática.',
    ],
    applicableTrick:
      'Mantén una nota grave fija en el bajo (por ejemplo, un pedal constante en La) mientras cambias tríadas y acordes add9 con la mano derecha (Am → Em → G → D → F): esa inmovilidad del bajo crea tensión cinematográfica al instante.',
    progressionSummary: 'Am(add9) – Em7 – G(add9) – D(add9) – Fmaj7 – C – G – Am(add9)',
    characteristicScales: [
      {
        id: 'zimmer-eolico-a',
        label: 'Modo Eólico (La)',
        rootId: 'A',
        scaleId: 'eolico',
        contextTip: 'Color solemne y expansivo sobre Am(add9), Em7, Fmaj7 y G.',
      },
      {
        id: 'zimmer-dorico-a',
        label: 'Modo Dórico (La)',
        rootId: 'A',
        scaleId: 'dorico',
        contextTip: 'Su 6ª mayor (Fa#) explica el giro heroico y luminoso al acorde D(add9).',
      },
    ],
    chords: [
      buildStep(1, 'Am(add9)', 'im(add9)', 'A', 'Apertura hipnótica abierta', '1 - b3 - 5 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
        { midi: 76, degree: '5', displayName: 'E' },
      ]),
      buildStep(2, 'Em7', 'vm7', 'E', 'Sombra eólica contenida', '1 - b3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: 'b3', displayName: 'G' },
        { midi: 71, degree: '5', displayName: 'B' },
      ]),
      buildStep(3, 'G(add9)', 'bVII(add9)', 'G', 'Expansión minimalista', '1 - 3 - 5 - 9', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 69, degree: '9', displayName: 'A' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 74, degree: '5', displayName: 'D' },
      ]),
      buildStep(4, 'D(add9)', 'IV(add9)', 'D', 'Giro Dórico luminoso (Fa#)', '1 - 3 - 5 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 66, degree: '3', displayName: 'F#' },
        { midi: 69, degree: '5', displayName: 'A' },
      ]),
      buildStep(5, 'Fmaj7', 'bVIMaj7', 'F', 'Clímax emotivo por capas', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
        { midi: 72, degree: '5', displayName: 'C' },
      ]),
      buildStep(6, 'C', 'bIII', 'C', 'Respiro heroico abierto', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(7, 'G', 'bVII', 'G', 'Impulso épico ascendente', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 74, degree: '5', displayName: 'D' },
      ]),
      buildStep(8, 'Am(add9)', 'im(add9)', 'A', 'Regreso al centro pedal', '1 - b3 - 5 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
        { midi: 76, degree: '5', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'jacob-collier',
    name: 'Jacob Collier',
    shortName: 'Jacob Collier',
    styleLabel: 'Armonía Contemporánea',
    keyLabel: 'Do Mayor · Lidio y Armonía Negativa',
    defaultBpm: 82,
    groovePattern: 'jazz',
    grooveLabel: 'Comping Contemporáneo',
    harmonicDna: [
      'Poliacordes cristalinos que apilan tríadas superiores para revelar tensiones luminosas (9ª, #11 y 13ª) con máxima claridad.',
      'Rearmonización expresiva con Armonía Negativa e intercambio modal descendente que transforma rutas previsibles en colores cinematográficos.',
      'Resoluciones plagales menores cálidas (Fm6 → Cmaj9) que aterrizan en casa con una gravedad suave y envolvente.',
    ],
    applicableTrick:
      'Apila una tríada mayor un tono arriba del bajo (por ejemplo, Re – Fa# – La en la mano derecha sobre Do – Sol – Si en la izquierda) para crear un sonido Lidio (Cmaj9#11) instantáneo, y cierra con el reflejo negativo Fm6 → Cmaj9.',
    progressionSummary: 'Cmaj9#11 – Bbmaj7#11 – Abmaj9 – Fm6 – Cmaj9',
    characteristicScales: [
      {
        id: 'collier-lidio-c',
        label: 'Modo Lidio (Do)',
        rootId: 'C',
        scaleId: 'lidio',
        contextTip: 'Alimenta el brillo de los poliacordes y las tensiones #11 en Cmaj9#11.',
      },
      {
        id: 'collier-melodica-f',
        label: 'Menor Melódica (Fa)',
        rootId: 'F',
        scaleId: 'menor-melodica',
        contextTip: 'Escala exacta sobre Fm6 (cadencia de armonía negativa) antes de volver a Cmaj9.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj9#11', 'IMaj9#11', 'C', 'Poliacorde Lidio (D sobre C)', '1 - 3 - 5 - 7 - 9 - #11', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 66, degree: '#11', displayName: 'F#' },
      ]),
      buildStep(2, 'Bbmaj7#11', 'bVIIMaj7#11', 'B', 'Descenso lidio flotante', '1 - 3 - 5 - 7 - #11', [
        { midi: 58, degree: '1', displayName: 'Bb' },
        { midi: 65, degree: '5', displayName: 'F' },
        { midi: 69, degree: '7', displayName: 'A' },
        { midi: 74, degree: '3', displayName: 'D' },
        { midi: 76, degree: '#11', displayName: 'E' },
      ]),
      buildStep(3, 'Abmaj9', 'bVIMaj9', 'A', 'Intercambio modal aterciopelado', '1 - 3 - 5 - 7 - 9', [
        { midi: 56, degree: '1', displayName: 'Ab' },
        { midi: 63, degree: '5', displayName: 'Eb' },
        { midi: 67, degree: '7', displayName: 'G' },
        { midi: 70, degree: '9', displayName: 'Bb' },
        { midi: 72, degree: '3', displayName: 'C' },
      ]),
      buildStep(4, 'Fm6', 'ivm6', 'F', 'Cadencia de Armonía Negativa', '1 - b3 - 5 - 6', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 62, degree: '6', displayName: 'D' },
        { midi: 68, degree: 'b3', displayName: 'Ab' },
      ]),
      buildStep(5, 'Cmaj9', 'IMaj9', 'C', 'Resolución plagal menor cálida', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'israel-houghton',
    name: 'Israel Houghton',
    shortName: 'I. Houghton',
    styleLabel: 'Gospel / Worship Moderno',
    keyLabel: 'Do Mayor · Gospel Contemporáneo',
    defaultBpm: 88,
    groovePattern: 'gospel',
    grooveLabel: 'Groove Gospel R&B',
    harmonicDna: [
      'Acordes de paso gospel (disminuidos cromáticos como F#dim7 y dominantes alterados 7#9) que impulsan cada cambio con energía.',
      'Voicings suspendidos de 11ª (F/G) que suavizan el dominante con amplitud vocal y sabor R&B.',
      'Sustituciones tritonales y cadenas ii–V transitorias (Gm7 – C9 hacia Fmaj9) típicas del gospel moderno.',
    ],
    applicableTrick:
      'Usa un acorde disminuido de paso medio tono abajo antes del vi grado (por ejemplo, G#dim7 → Am7, o F#dim7 hacia F/G): ese empuje cromático entrega el sello instantáneo del gospel moderno.',
    progressionSummary: 'Cmaj9 – E7#9 – Am9 – Gm7 – C9 – Fmaj9 – F#dim7 – F/G – Cmaj9',
    characteristicScales: [
      {
        id: 'houghton-blues-c',
        label: 'Escala de Blues (Do)',
        rootId: 'C',
        scaleId: 'blues',
        contextTip: 'Brinda los giros vocales y riffs gospel llenos de alma sobre toda la vuelta en Do.',
      },
      {
        id: 'houghton-dim-wh-gs',
        label: 'Disminuida Tono-Semitono (Sol#)',
        rootId: 'Ab',
        scaleId: 'disminuida-ts',
        customNotes: buildGSharpDiminishedWHNotes(),
        customFormula: '1 - 2 - b3 - 4 - b5 - b6 - 6 - 7',
        contextTip: 'Escala simétrica exacta para improvisar o enlazar sobre G#dim7 → Am9 y acordes de paso.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj9', 'IMaj9', 'C', 'Tónica cálida R&B', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'E7#9', 'V7#9/vi', 'E', 'Dominante gospel alterado', '1 - 3 - b7 - #9', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 56, degree: '3', displayName: 'G#' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: '#9', displayName: 'G' },
      ]),
      buildStep(3, 'Am9', 'vim9', 'A', 'Relativo menor profundo', '1 - b3 - 5 - b7 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(4, 'Gm7', 'iim7/IV', 'G', 'Puente ii hacia IV', '1 - b3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 70, degree: 'b3', displayName: 'Bb' },
      ]),
      buildStep(5, 'C9', 'V9/IV', 'C', 'Dominante con 9ª al IV', '1 - 3 - b7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 58, degree: 'b7', displayName: 'Bb' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(6, 'Fmaj9', 'IVMaj9', 'F', 'Subdominante expansivo', '1 - 3 - 5 - 7 - 9', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 67, degree: '9', displayName: 'G' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(7, 'F#dim7', '#IV°7', 'F', 'Acorde disminuido de paso', '1 - b3 - b5 - bb7', [
        { midi: 54, degree: '1', displayName: 'F#' },
        { midi: 57, degree: 'b3', displayName: 'A' },
        { midi: 60, degree: 'b5', displayName: 'C' },
        { midi: 63, degree: 'bb7', displayName: 'Eb' },
      ]),
      buildStep(8, 'F/G', 'V11 (F/G)', 'G', 'Dominante suspendido gospel', '1 - b7 - 9 - 11', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '11', displayName: 'C' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
      ]),
      buildStep(9, 'Cmaj9', 'IMaj9', 'C', 'Resolución cálida', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'marcos-witt',
    name: 'Marcos Witt',
    shortName: 'Marcos Witt',
    styleLabel: 'Adoración Latina / Balada Worship',
    keyLabel: 'Do Mayor · Bajo Caminante',
    defaultBpm: 72,
    groovePattern: 'worship',
    grooveLabel: 'Balada Worship',
    harmonicDna: [
      'Bajos caminantes por grado conjunto usando inversiones (slash chords como G/B, Em7/G y C/E) para crear una línea melódica fluida en el grave.',
      'Acordes abiertos add9 y sus4 que envuelven la voz congregacional con calidez e intimidad.',
      'Resoluciones emotivas apoyadas en el dominante suspendido F/G antes de regresar suavemente a Cadd9.',
    ],
    applicableTrick:
      'Conecta tus acordes usando la 3ª en el bajo (por ejemplo, C → G/B → Am7 → F/A): el bajo desciende nota por nota (Do – Si – La – Sol – Fa – Mi – Re) logrando un acompañamiento conmovedor y natural.',
    progressionSummary: 'Cadd9 – G/B – Am7 – Em7/G – Fmaj7 – C/E – Dm7 – F/G – Cadd9',
    characteristicScales: [
      {
        id: 'witt-mayor-c',
        label: 'Escala Mayor (Do)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Sostiene las melodías claras y el descenso diatónico completo del bajo.',
      },
      {
        id: 'witt-penta-mayor-c',
        label: 'Pentatónica Mayor (Do)',
        rootId: 'C',
        scaleId: 'pentatonica-mayor',
        contextTip: 'Ideal para rellenos pianísticos suaves y adornos en baladas de adoración.',
      },
    ],
    chords: [
      buildStep(1, 'Cadd9', 'Iadd9', 'C', 'Tónica cálida con 9ª', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'G/B', 'V/3', 'B', 'Bajo en 3ª (Do → Si)', '3 (bajo) - 1 - 5', [
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
        { midi: 71, degree: '3', displayName: 'B' },
      ]),
      buildStep(3, 'Am7', 'vim7', 'A', 'Descenso suave a La', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(4, 'Em7/G', 'iiim7/b3', 'G', 'Puente caminante en Sol', 'b3 (bajo) - 1 - 5 - b7', [
        { midi: 55, degree: 'b3', displayName: 'G' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 64, degree: '1', displayName: 'E' },
        { midi: 71, degree: '5', displayName: 'B' },
      ]),
      buildStep(5, 'Fmaj7', 'IVMaj7', 'F', 'Subdominante emotivo', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(6, 'C/E', 'I/3', 'E', '1ª inversión (Fa → Mi)', '3 (bajo) - 1 - 5', [
        { midi: 52, degree: '3', displayName: 'E' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(7, 'Dm7', 'iim7', 'D', 'Preparación cadencial', '1 - b3 - 5 - b7', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(8, 'F/G', 'V11 (F/G)', 'G', 'Dominante suspendido cálido', '1 - b7 - 9 - 11', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '11', displayName: 'C' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
      ]),
      buildStep(9, 'Cadd9', 'Iadd9', 'C', 'Resolución luminosa', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  {
    id: 'dream-theater',
    name: 'Dream Theater',
    shortName: 'Dream Theater',
    styleLabel: 'Metal Progresivo',
    keyLabel: 'Mi menor · Frigio a Lidio',
    defaultBpm: 108,
    groovePattern: 'simple',
    grooveLabel: 'Pulso Progresivo',
    harmonicDna: [
      'Intercambio modal extremo que cruza de la oscuridad del modo Frigio (bII = Fmaj7#11) a la luminosidad épica del modo Lidio (Gmaj7#11).',
      'Mediantes cromáticas y acordes abiertos add9/sus2 que dan claridad polifónica a arreglos complejos de teclado y guitarra.',
      'Contrastes cinematográficos entre cadencias tensas (F#m7b5 – B7b9) y resoluciones expansivas.',
    ],
    applicableTrick:
      'Alterna el acorde menor principal con su bII mayor (Em → Fmaj7#11) para generar tensión progresiva inmediata y luego resuelve sobre un acorde mayor con #11 (Gmaj7#11) para abrir un horizonte épico.',
    progressionSummary: 'Em(add9) – Fmaj7#11 – Cmaj7 – Am9 – F#m7b5 – B7b9 – Em9 – Gmaj7#11',
    characteristicScales: [
      {
        id: 'dt-frigio-e',
        label: 'Modo Frigio (Mi)',
        rootId: 'E',
        scaleId: 'frigio',
        contextTip: 'Su b2 (Fa natural) alimenta el choque dramático entre Em(add9) y Fmaj7#11.',
      },
      {
        id: 'dt-lidio-c',
        label: 'Modo Lidio (Do)',
        rootId: 'C',
        scaleId: 'lidio',
        contextTip: 'Aporta el brillo cinematográfico #4 (Fa#) en las secciones épicas y solos melódicos.',
      },
    ],
    chords: [
      buildStep(1, 'Em(add9)', 'im(add9)', 'E', 'Centro progresivo abierto', '1 - b3 - 5 - 9', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 66, degree: '9', displayName: 'F#' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(2, 'Fmaj7#11', 'bIIMaj7#11', 'F', 'Choque Frigio / Lidio', '1 - 3 - 5 - 7 - #11', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
        { midi: 71, degree: '#11', displayName: 'B' },
      ]),
      buildStep(3, 'Cmaj7', 'bVIMaj7', 'C', 'Amplitud sinfónica', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(4, 'Am9', 'ivm9', 'A', 'Subdominante atmosférico', '1 - b3 - 5 - b7 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(5, 'F#m7b5', 'iiø7', 'F', 'Semidisminuido oscuro', '1 - b3 - b5 - b7', [
        { midi: 54, degree: '1', displayName: 'F#' },
        { midi: 57, degree: 'b3', displayName: 'A' },
        { midi: 60, degree: 'b5', displayName: 'C' },
        { midi: 64, degree: 'b7', displayName: 'E' },
      ]),
      buildStep(6, 'B7b9', 'V7b9', 'B', 'Dominante menor armónica', '1 - 3 - b7 - b9', [
        { midi: 59, degree: '1', displayName: 'B' },
        { midi: 63, degree: '3', displayName: 'D#' },
        { midi: 69, degree: 'b7', displayName: 'A' },
        { midi: 72, degree: 'b9', displayName: 'C' },
      ]),
      buildStep(7, 'Em9', 'im9', 'E', 'Resolución menor moderna', '1 - b3 - 5 - b7 - 9', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 66, degree: '9', displayName: 'F#' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(8, 'Gmaj7#11', 'bIIIMaj7#11', 'G', 'Clímax Lidio luminoso', '1 - 3 - 5 - 7 - #11', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 66, degree: '7', displayName: 'F#' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 73, degree: '#11', displayName: 'C#' },
      ]),
    ],
  },
  {
    id: 'tom-brooks',
    name: 'Tom Brooks',
    shortName: 'Tom Brooks',
    styleLabel: 'Worship Orquestal / Clásico',
    keyLabel: 'Do Mayor · Arreglo Sinfónico / Big Band',
    defaultBpm: 78,
    groovePattern: 'worship',
    grooveLabel: 'Arreglo Orquestal',
    harmonicDna: [
      'Armonía congregacional vestida con color de orquesta sinfónica y Big Band (metales suaves y cuerdas abiertas).',
      'Uso magistral de dominantes suspendidos (9sus4 / F/G) y acordes con extensiones ricas (Maj9 y m11).',
      'Bajos ascendentes y descendentes cuidadosamente diseñados (C → D → E → F → G/F → E → A) y preparaciones para modulación ascendente.',
    ],
    applicableTrick:
      'Coloca un acorde mayor un tono abajo sobre el bajo dominante (ej. F/G en Do Mayor, o Bb/C para modular a Fa Mayor): esa superposición triunfal entrega al instante la amplitud orquestal de Tom Brooks.',
    progressionSummary: 'Cmaj9 – Dm11 – C/E – Fmaj9 – G/F – Em7 – Am11 – Dm9 – F/G – Cmaj9',
    characteristicScales: [
      {
        id: 'brooks-mayor-c',
        label: 'Escala Mayor (Do)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Base clara y majestuosa sobre Cmaj9, Dm11, Fmaj9 y Am11.',
      },
      {
        id: 'brooks-mixolidio-g',
        label: 'Modo Mixolidio (Sol)',
        rootId: 'G',
        scaleId: 'mixolidio',
        contextTip: 'Color exacto sobre el dominante suspendido F/G (G9sus4) antes del clímax.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj9', 'IMaj9', 'C', 'Tónica orquestal luminosa', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'Dm11', 'iim11', 'D', 'Subdominante amplio Big Band', '1 - b3 - b7 - 9 - 11', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 65, degree: 'b3', displayName: 'F' },
        { midi: 67, degree: '11', displayName: 'G' },
      ]),
      buildStep(3, 'C/E', 'I/3', 'E', 'Paso ascendente del bajo', '3 (bajo) - 1 - 5', [
        { midi: 52, degree: '3', displayName: 'E' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
        { midi: 67, degree: '5', displayName: 'G' },
      ]),
      buildStep(4, 'Fmaj9', 'IVMaj9', 'F', 'Clímax cálido en IV', '1 - 3 - 5 - 7 - 9', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 67, degree: '9', displayName: 'G' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(5, 'G/F', 'V/b7', 'F', 'Tensión orquestal con b7 en el bajo', 'b7 (bajo) - 1 - 3 - 5', [
        { midi: 53, degree: 'b7', displayName: 'F' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(6, 'Em7', 'iiim7', 'E', 'Resolución suave (Fa → Mi)', '1 - b3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(7, 'Am11', 'vim11', 'A', 'Relativo menor sinfónico', '1 - b3 - b7 - 9 - 11', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
        { midi: 74, degree: '11', displayName: 'D' },
      ]),
      buildStep(8, 'Dm9', 'iim9', 'D', 'Preparación cadencial rica', '1 - b3 - 5 - b7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(9, 'F/G', 'V9sus4 (F/G)', 'G', 'Dominante suspendido triunfal', '1 - b7 - 9 - 11', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '11', displayName: 'C' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 69, degree: '9', displayName: 'A' },
      ]),
      buildStep(10, 'Cmaj9', 'IMaj9', 'C', 'Final amplio y resonante', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  // 17. Joe Hisaishi
  {
    id: 'joe-hisaishi',
    name: 'Joe Hisaishi',
    shortName: 'Joe Hisaishi',
    styleLabel: 'Cine y Animación · Studio Ghibli',
    keyLabel: 'Do Mayor · Nostalgia Orquestal',
    originalKeyId: 'C',
    defaultBpm: 86,
    groovePattern: 'anime-fantasy',
    grooveLabel: 'Piano Orquestal',
    emotionalIntent:
      'Busca despertar nostalgia luminosa, inocencia y la sensación de volar sobre paisajes mágicos. Al iniciar sobre el IVmaj7 y encadenar acordes con 7ª mayor, 9ª y 13ª, las frases flotan con ternura en lugar de cerrarse con dureza.',
    harmonicDna: [
      'Uso magistral de la progresión japonesa "Royal Road" (IVmaj7 – V – iiim7 – vim7) con conducciones de voz cristalinas.',
      'Acordes abiertos con 9ª añadida (add9) y Maj9 que evocan el impresionismo de Debussy y Ravel.',
      'Dominantes con 13ª (V13) y pedales líricos que convierten cadencias sencillas en temas cinematográficos inolvidables.',
    ],
    applicableTrick:
      'Empieza tu progresión en el IV grado con séptima mayor (Fmaj7 en Do) y resuelve hacia Em7 – Am7 en vez de ir directo al I: conseguirás esa sensación melancólica y soñadora típica de las películas de Studio Ghibli.',
    progressionSummary: 'Fmaj7 – G – Em7 – Am7 – Dm9 – G13 – Cmaj9 – C(add9)',
    characteristicScales: [
      {
        id: 'hisaishi-mayor-c',
        label: 'Do Mayor (Jónico)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Base luminosa y cantable para melodías amplias con saltos expresivos de sexta y octava.',
      },
      {
        id: 'hisaishi-penta-c',
        label: 'Pentatónica Mayor de Do',
        rootId: 'C',
        scaleId: 'pentatonica-mayor',
        contextTip: 'Aporta el lirismo diáfano y oriental característico de sus motivos principales al piano.',
      },
    ],
    chords: [
      buildStep(1, 'Fmaj7', 'IVmaj7', 'F', 'Apertura nostálgica y soñadora', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(2, 'G', 'V', 'G', 'Impulso luminoso ascendente', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(3, 'Em7', 'iiim7', 'E', 'Puente delicado de transición', '1 - b3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(4, 'Am7', 'vim7', 'A', 'Aterrizaje emotivo y cálido', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(5, 'Dm9', 'iim9', 'D', 'Subdominante cinematográfico con 9ª', '1 - b3 - 5 - b7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(6, 'G13', 'V13', 'G', 'Dominante orquestal cálido con 13ª', '1 - 3 - b7 - 13', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 65, degree: 'b7', displayName: 'F' },
        { midi: 71, degree: '3', displayName: 'B' },
        { midi: 76, degree: '13', displayName: 'E' },
      ]),
      buildStep(7, 'Cmaj9', 'Imaj9', 'C', 'Resolución en tónica radiante', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(8, 'C(add9)', 'Iadd9', 'C', 'Cierre íntimo y suspendido', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  // 18. Hiroyuki Sawano
  {
    id: 'hiroyuki-sawano',
    name: 'Hiroyuki Sawano',
    shortName: 'Hiroyuki Sawano',
    styleLabel: 'Bandas Sonoras Épicas · Anime',
    keyLabel: 'Do menor · Clímax Épico e Intercambio Modal',
    originalKeyId: 'C',
    defaultBpm: 134,
    groovePattern: 'anime-epic',
    grooveLabel: 'Pulso Épico Anime',
    emotionalIntent:
      'Busca detonar adrenalina, sacrificio heroico y escala monumental en el clímax de la historia. Encadenar acordes prestados de gravedad épica (bVI, bVII, bII) contra un V7 feroz dispara la tensión al máximo antes de estallar de nuevo en la tónica menor.',
    harmonicDna: [
      'Ciclos menores heroicos (i – bVI – bVII – i) reforzados con ostinatos rítmicos en corcheas.',
      'Uso dramático del acorde Napolitano (bII, Reb mayor en Do menor) justo antes del dominante V7.',
      'Contrastes súbitos entre acordes potentes en registro grave y melodías agudas cargadas de épica.',
    ],
    applicableTrick:
      'Antes de tocar el acorde dominante V7 en una tonalidad menor, inserta el acorde mayor medio tono arriba de la tónica (Db antes de G7 en Do menor): el choque cromático genera un clímax de anime al instante.',
    progressionSummary: 'Cm – Ab – Bb – Cm – Ab – Eb – Db – G7',
    characteristicScales: [
      {
        id: 'sawano-eolico-c',
        label: 'Do Menor Natural (Eólico)',
        rootId: 'C',
        scaleId: 'menor-natural',
        contextTip: 'Escala central para construir los riffs épicos sobre Cm – Ab – Bb – Eb.',
      },
      {
        id: 'sawano-armonica-c',
        label: 'Do Menor Armónica',
        rootId: 'C',
        scaleId: 'menor-armonica',
        contextTip: 'Aporta el drama intenso y la sensible (Si natural) al llegar al dominante G7.',
      },
    ],
    chords: [
      buildStep(1, 'Cm', 'i', 'C', 'Tónica menor decidida', '1 - b3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 63, degree: 'b3', displayName: 'Eb' },
      ]),
      buildStep(2, 'Ab', 'bVI', 'A', 'Descenso heroico majestuoso', '1 - 3 - 5', [
        { midi: 56, degree: '1', displayName: 'Ab' },
        { midi: 60, degree: '3', displayName: 'C' },
        { midi: 63, degree: '5', displayName: 'Eb' },
        { midi: 68, degree: '1', displayName: 'Ab' },
      ]),
      buildStep(3, 'Bb', 'bVII', 'B', 'Empuje rítmico ascendente', '1 - 3 - 5', [
        { midi: 58, degree: '1', displayName: 'Bb' },
        { midi: 62, degree: '3', displayName: 'D' },
        { midi: 65, degree: '5', displayName: 'F' },
        { midi: 70, degree: '1', displayName: 'Bb' },
      ]),
      buildStep(4, 'Cm', 'i', 'C', 'Afirmación de la tónica', '1 - b3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 63, degree: 'b3', displayName: 'Eb' },
      ]),
      buildStep(5, 'Ab', 'bVI', 'A', 'Apertura sinfónica en clímax', '1 - 3 - 5', [
        { midi: 56, degree: '1', displayName: 'Ab' },
        { midi: 60, degree: '3', displayName: 'C' },
        { midi: 63, degree: '5', displayName: 'Eb' },
        { midi: 68, degree: '1', displayName: 'Ab' },
      ]),
      buildStep(6, 'Eb', 'bIII', 'E', 'Destello de luz heroica (relativo mayor)', '1 - 3 - 5', [
        { midi: 51, degree: '1', displayName: 'Eb' },
        { midi: 58, degree: '5', displayName: 'Bb' },
        { midi: 63, degree: '1', displayName: 'Eb' },
        { midi: 67, degree: '3', displayName: 'G' },
      ]),
      buildStep(7, 'Db', 'bII', 'D', 'Acorde Napolitano de choque dramático', '1 - 3 - 5', [
        { midi: 49, degree: '1', displayName: 'Db' },
        { midi: 56, degree: '5', displayName: 'Ab' },
        { midi: 61, degree: '1', displayName: 'Db' },
        { midi: 65, degree: '3', displayName: 'F' },
      ]),
      buildStep(8, 'G7', 'V7', 'G', 'Tensión máxima hacia el reinicio', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
    ],
  },
  // 19. C418 (Daniel Rosenfeld)
  {
    id: 'c418',
    name: 'C418 (Daniel Rosenfeld)',
    shortName: 'C418',
    styleLabel: 'Ambient y Minimalismo · Minecraft',
    keyLabel: 'Do Mayor · Minimalismo Contemplativo',
    originalKeyId: 'C',
    defaultBpm: 72,
    groovePattern: 'ambient',
    grooveLabel: 'Piano Minimalista',
    emotionalIntent:
      'Busca transmitir calma solitaria, asombro silencioso y nostalgia serena ante un paisaje infinito. Al evitar dominantes tensos y dejar respirar acordes Maj7, add9 y sus4 con mucho espacio, logra una paz íntima que parece suspender el tiempo.',
    harmonicDna: [
      'Armonía diatónica depurada que prioriza séptimas mayores (Maj7) y novenas (add9) sobre la tensión funcional.',
      'Influencia directa de Erik Satie y Brian Eno: silencios expresivos y voicings abiertos sin prisa.',
      'Suspensiones suaves (sus4) y regresos plagales (IVmaj7) en lugar de cadencias V7 agresivas.',
    ],
    applicableTrick:
      'Toca una progresión lenta alternando Cmaj7, Am7 y Fmaj7 dejando sonar las notas con el pedal, y sustituye el V7 por un Gsus4 sin resolverlo de golpe: conseguirás la atmósfera contemplativa de Minecraft al instante.',
    progressionSummary: 'Cmaj7 – Am7 – Fmaj7 – C(add9) – Dm7 – Gsus4 – Cmaj9 – Fmaj7',
    characteristicScales: [
      {
        id: 'c418-lidio-c',
        label: 'Do Lidio (color etéreo)',
        rootId: 'C',
        scaleId: 'lidio',
        contextTip: 'La #4 añade una bruma flotante ideal para melodías ambientales minimalistas.',
      },
      {
        id: 'c418-penta-c',
        label: 'Pentatónica Mayor de Do',
        rootId: 'C',
        scaleId: 'pentatonica-mayor',
        contextTip: 'Permite crear motivos sencillos de pocas notas llenos de calma y espacio.',
      },
    ],
    chords: [
      buildStep(1, 'Cmaj7', 'Imaj7', 'C', 'Tónica cálida y serena', '1 - 3 - 5 - 7', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'Am7', 'vim7', 'A', 'Sombra suave e introspectiva', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(3, 'Fmaj7', 'IVmaj7', 'F', 'Horizonte abierto y nostálgico', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(4, 'C(add9)', 'Iadd9', 'C', 'Respiro luminoso con 9ª añadida', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(5, 'Dm7', 'iim7', 'D', 'Movimiento delicado y tibio', '1 - b3 - 5 - b7', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(6, 'Gsus4', 'Vsus4', 'G', 'Suspensión sin tensión agresiva', '1 - 4 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '4', displayName: 'C' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(7, 'Cmaj9', 'Imaj9', 'C', 'Tónica expandida y brillante', '1 - 3 - 5 - 7 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 59, degree: '7', displayName: 'B' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(8, 'Fmaj7', 'IVmaj7', 'F', 'Final abierto que invita a volver', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
    ],
  },
  // 20. Lena Raine
  {
    id: 'lena-raine',
    name: 'Lena Raine',
    shortName: 'Lena Raine',
    styleLabel: 'Electrónica y Orquestal · Videojuegos',
    keyLabel: 'Do Mayor / La menor · Aventura Emotiva',
    originalKeyId: 'C',
    defaultBpm: 112,
    groovePattern: 'kpop',
    grooveLabel: 'Pulso Synth-Orquestal',
    emotionalIntent:
      'Busca capturar vulnerabilidad emocional entrelazada con impulso vital y determinación. Mezcla el brillo de sintetizadores cristalinos con acordes add9, Maj7 y un giro prestado (bVI) que ilumina la melancolía con esperanza.',
    harmonicDna: [
      'Diálogo constante entre la introspección del relativo menor (Am add9) y la luz expansiva del mayor (C add9).',
      'Intercambio modal sorpresivo hacia el bVI (Ab mayor) para abrir un color mágico antes de volver al pulso central.',
      'Texturas rítmicas pulsantes inspiradas en el chiptune moderno y el piano minimalista.',
    ],
    applicableTrick:
      'Cuando lleves una progresión emocional en Do mayor / La menor, inserta un Ab mayor (bVI prestado) seguido de Gsus4 antes de regresar a Am(add9): ese giro cinematográfico refleja el sello de Celeste y Minecraft.',
    progressionSummary: 'Am(add9) – Fmaj7 – G – C(add9) – Dm9 – Fmaj7 – Ab – Gsus4',
    characteristicScales: [
      {
        id: 'lena-eolico-a',
        label: 'La Menor Natural (Eólico)',
        rootId: 'A',
        scaleId: 'menor-natural',
        contextTip: 'Base expresiva para arpegios cristalinos sobre el centro menor emotivo.',
      },
      {
        id: 'lena-mayor-c',
        label: 'Do Mayor (Jónico)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Ilumina los pasajes de superación y esperanza en el clímax de la pieza.',
      },
    ],
    chords: [
      buildStep(1, 'Am(add9)', 'viadd9', 'A', 'Inicio íntimo y vulnerable con 9ª', '1 - b3 - 5 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(2, 'Fmaj7', 'IVmaj7', 'F', 'Expansión melódica cálida', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(3, 'G', 'V', 'G', 'Impulso rítmico hacia la luz', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(4, 'C(add9)', 'Iadd9', 'C', 'Claridad y esperanza luminosa', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(5, 'Dm9', 'iim9', 'D', 'Tensión emotiva llena de color', '1 - b3 - 5 - b7 - 9', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 64, degree: '9', displayName: 'E' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(6, 'Fmaj7', 'IVmaj7', 'F', 'Preparación del giro mágico', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(7, 'Ab', 'bVI', 'A', 'Intercambio modal cinematográfico', '1 - 3 - 5', [
        { midi: 56, degree: '1', displayName: 'Ab' },
        { midi: 60, degree: '3', displayName: 'C' },
        { midi: 63, degree: '5', displayName: 'Eb' },
        { midi: 68, degree: '1', displayName: 'Ab' },
      ]),
      buildStep(8, 'Gsus4', 'Vsus4', 'G', 'Suspensión expectante al reinicio', '1 - 4 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '4', displayName: 'C' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
    ],
  },
  // 21. Juan Gabriel
  {
    id: 'juan-gabriel',
    name: 'Juan Gabriel',
    shortName: 'Juan Gabriel',
    styleLabel: 'Canción Popular y Balada Mexicana',
    keyLabel: 'Do Mayor · Balada Mexicana Apasionada',
    originalKeyId: 'C',
    defaultBpm: 84,
    groovePattern: 'mexican-ballad',
    grooveLabel: 'Balada Mexicana',
    emotionalIntent:
      'Busca expresar entrega sentimental a pecho abierto, nostalgia festiva y desahogo melodramático. Sus giros transparentes con dominante secundario (V7/vi) elevan la voz hacia clímax emotivos que conectan de inmediato con el corazón.',
    harmonicDna: [
      'Círculos armónicos clásicos y directos (I – vi – iim7 – V7) diseñados para que brille la melodía cantada.',
      'Uso apasionado del dominante secundario E7 (V7/vi) para dar dramatismo antes de caer en el relativo menor (Am).',
      'Cadencias amplias y claras que permiten arreglos tanto de balada romántica como de mariachi sinfónico.',
    ],
    applicableTrick:
      'Cuando repitas un círculo clásico (C – Am – Dm7 – G7), en la segunda vuelta cambia el paso hacia Am metiendo E7 (V7/vi) justo antes: sentirás de inmediato el dramatismo romántico de la balada mexicana.',
    progressionSummary: 'C – Am – Dm7 – G7 – C – E7 – Am – G7',
    characteristicScales: [
      {
        id: 'juangabriel-mayor-c',
        label: 'Do Mayor (Jónico)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Escala natural para frases líricas, amplias y llenas de sentimiento.',
      },
      {
        id: 'juangabriel-armonica-a',
        label: 'La Menor Armónica (giro E7 → Am)',
        rootId: 'A',
        scaleId: 'menor-armonica',
        contextTip: 'Incluye el Sol# exacto para cantar o improvisar sobre el dominante secundario E7.',
      },
    ],
    chords: [
      buildStep(1, 'C', 'I', 'C', 'Tónica cálida y cantable', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'Am', 'vi', 'A', 'Suspiro romántico en relativo menor', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(3, 'Dm7', 'iim7', 'D', 'Subdominante emotivo de puente', '1 - b3 - 5 - b7', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(4, 'G7', 'V7', 'G', 'Dominante clásico lleno de empuje', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
      buildStep(5, 'C', 'I', 'C', 'Resolución luminosa del coro', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(6, 'E7', 'V7/vi', 'E', 'Dominante secundario de clímax pasional', '1 - 3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 68, degree: '3', displayName: 'G#' },
      ]),
      buildStep(7, 'Am', 'vi', 'A', 'Desahogo sentimental en La menor', '1 - b3 - 5', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 69, degree: '1', displayName: 'A' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(8, 'G7', 'V7', 'G', 'Cadencia abierta hacia el estribillo', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
    ],
  },
  // 22. Francisco Gabilondo Soler "Cri-Crí"
  {
    id: 'cri-cri',
    name: 'Francisco Gabilondo Soler "Cri-Crí"',
    shortName: 'Cri-Crí',
    styleLabel: 'Música Narrativa e Infantil Clásica',
    keyLabel: 'Do Mayor · Cuento Musical y Foxtrot Clásico',
    originalKeyId: 'C',
    defaultBpm: 114,
    groovePattern: 'foxtrot',
    grooveLabel: 'Foxtrot Narrativo',
    emotionalIntent:
      'Busca narrar historias entrañables con humor, elegancia de salón y ternura nostálgica. En el estilo de "La Patita" usa cadencias claras y saltarinas (I – V7 – IV – I) para retratar el andar alegre, mientras que en el estilo de "El Ropero" introduce el giro IV → iv menor para evocar recuerdos antiguos con dulzura.',
    harmonicDna: [
      'Claridad tonal impecable inspirada en el foxtrot, el vals de salón y el music-hall de la época de oro.',
      'Bajo alternado (tónica–quinta) que da carácter juguetón y teatral a cada personaje del relato.',
      'Intercambio modal refinado (IV mayor → iv menor, F → Fm en Do) para teñir de nostalgia los pasajes tiernos como en "El Ropero".',
    ],
    applicableTrick:
      'En una canción narrativa en Do mayor, alterna bajo en Do y Sol para dar paso saltarín (estilo "La Patita"), y cuando quieras un momento de ternura y recuerdos, pasa de F mayor a Fm menor antes de volver a C (estilo "El Ropero").',
    progressionSummary: 'C – G7 – G7 – C – F – C – G7 – C',
    primaryProgressionLabel: 'Estilo "La Patita" (Foxtrot juguetón)',
    alternateProgression: {
      label: 'Estilo "El Ropero" (Giro nostálgico IV → iv)',
      progressionSummary: 'C – Em – F – Fm – C – Am – Dm7 – G7',
      chords: [
        buildStep(1, 'C', 'I', 'C', 'Apertura cálida de cuento familiar', '1 - 3 - 5', [
          { midi: 48, degree: '1', displayName: 'C' },
          { midi: 55, degree: '5', displayName: 'G' },
          { midi: 60, degree: '1', displayName: 'C' },
          { midi: 64, degree: '3', displayName: 'E' },
        ]),
        buildStep(2, 'Em', 'iii', 'E', 'Puente lírico de nostalgia suave', '1 - b3 - 5', [
          { midi: 52, degree: '1', displayName: 'E' },
          { midi: 59, degree: '5', displayName: 'B' },
          { midi: 64, degree: '1', displayName: 'E' },
          { midi: 67, degree: 'b3', displayName: 'G' },
        ]),
        buildStep(3, 'F', 'IV', 'F', 'Subdominante luminoso de recuerdo', '1 - 3 - 5', [
          { midi: 53, degree: '1', displayName: 'F' },
          { midi: 60, degree: '5', displayName: 'C' },
          { midi: 65, degree: '1', displayName: 'F' },
          { midi: 69, degree: '3', displayName: 'A' },
        ]),
        buildStep(4, 'Fm', 'iv', 'F', 'Giro menor nostálgico (La → Lab)', '1 - b3 - 5', [
          { midi: 53, degree: '1', displayName: 'F' },
          { midi: 60, degree: '5', displayName: 'C' },
          { midi: 65, degree: '1', displayName: 'F' },
          { midi: 68, degree: 'b3', displayName: 'Ab' },
        ]),
        buildStep(5, 'C', 'I', 'C', 'Regreso tierno a la tónica', '1 - 3 - 5', [
          { midi: 48, degree: '1', displayName: 'C' },
          { midi: 55, degree: '5', displayName: 'G' },
          { midi: 60, degree: '1', displayName: 'C' },
          { midi: 64, degree: '3', displayName: 'E' },
        ]),
        buildStep(6, 'Am', 'vi', 'A', 'Relativo menor evocador', '1 - b3 - 5', [
          { midi: 57, degree: '1', displayName: 'A' },
          { midi: 64, degree: '5', displayName: 'E' },
          { midi: 69, degree: '1', displayName: 'A' },
          { midi: 72, degree: 'b3', displayName: 'C' },
        ]),
        buildStep(7, 'Dm7', 'iim7', 'D', 'Preparación elegante de salón', '1 - b3 - 5 - b7', [
          { midi: 50, degree: '1', displayName: 'D' },
          { midi: 57, degree: '5', displayName: 'A' },
          { midi: 60, degree: 'b7', displayName: 'C' },
          { midi: 65, degree: 'b3', displayName: 'F' },
        ]),
        buildStep(8, 'G7', 'V7', 'G', 'Dominante conclusivo clásico', '1 - 3 - 5 - b7', [
          { midi: 55, degree: '1', displayName: 'G' },
          { midi: 59, degree: '3', displayName: 'B' },
          { midi: 62, degree: '5', displayName: 'D' },
          { midi: 65, degree: 'b7', displayName: 'F' },
        ]),
      ],
    },
    characteristicScales: [
      {
        id: 'cricri-mayor-c',
        label: 'Do Mayor (Jónico)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Escala alegre, clara y teatral ideal para melodías narrativas memorables.',
      },
      {
        id: 'cricri-penta-c',
        label: 'Pentatónica Mayor de Do',
        rootId: 'C',
        scaleId: 'pentatonica-mayor',
        contextTip: 'Perfecta para construir motivos infantiles juguetones y fáciles de recordar.',
      },
    ],
    chords: [
      buildStep(1, 'C', 'I', 'C', 'Tónica alegre de inicio del cuento', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(2, 'G7', 'V7', 'G', 'Pregunta juguetona en dominante', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
      buildStep(3, 'G7', 'V7', 'G', 'Suspenso cómico antes de responder', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
      buildStep(4, 'C', 'I', 'C', 'Respuesta rítmica en tónica', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(5, 'F', 'IV', 'F', 'Subdominante brillante de contraste', '1 - 3 - 5', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 65, degree: '1', displayName: 'F' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(6, 'C', 'I', 'C', 'Retorno ligero al centro tonal', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(7, 'G7', 'V7', 'G', 'Impulso cadencial de foxtrot', '1 - 3 - 5 - b7', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 65, degree: 'b7', displayName: 'F' },
      ]),
      buildStep(8, 'C', 'I', 'C', 'Remate redondo y sonriente', '1 - 3 - 5', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 60, degree: '1', displayName: 'C' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
    ],
  },
  // 23. Pdogg & Slow Rabbit
  {
    id: 'pdogg-slow-rabbit',
    name: 'Pdogg & Slow Rabbit',
    shortName: 'Pdogg & Slow Rabbit',
    styleLabel: 'Pop Contemporáneo y K-Pop · BTS',
    keyLabel: 'Do Mayor · Pop Sofisticado y K-Pop',
    originalKeyId: 'C',
    defaultBpm: 116,
    groovePattern: 'kpop',
    grooveLabel: 'Groove K-Pop',
    emotionalIntent:
      'Busca fusionar euforia juvenil, sensibilidad moderna y brillo de estadio. Arrancar en el IVmaj7 con bajos en inversión (V/3) y suspensiones (Gsus4) construye estribillos expansivos que alternan intimidad R&B y energía pop.',
    harmonicDna: [
      'Progresiones pop contemporáneas sofisticadas que evitan tríadas rígidas usando Maj7, m7, add9 y sus4.',
      'Uso del encadenamiento IVmaj7 – V – iiim7 – vim7 con groove síncopado influenciado por el R&B y el synth-pop.',
      'Acordes con bajo invertido (G/B) para suavizar la línea del bajo y mantener el impulso melódico sin cortes.',
    ],
    applicableTrick:
      'Al final de tu estribillo en Do mayor, coloca G/B justo después de C(add9) para regresar con suavidad a Fmaj7 o Am7: ese descenso melódico del bajo le da un acabado profesional de producción K-Pop.',
    progressionSummary: 'Fmaj7 – G – Em7 – Am7 – Dm7 – Gsus4 – C(add9) – G/B',
    characteristicScales: [
      {
        id: 'pdogg-mayor-c',
        label: 'Do Mayor (Jónico)',
        rootId: 'C',
        scaleId: 'mayor',
        contextTip: 'Escala brillante para hooks vocales, sintetizadores lead y coros contagiosos.',
      },
      {
        id: 'pdogg-penta-a',
        label: 'Pentatónica Menor de La',
        rootId: 'A',
        scaleId: 'pentatonica-menor',
        contextTip: 'Aporta el toque R&B moderno para frases melódicas y adornos vocales.',
      },
    ],
    chords: [
      buildStep(1, 'Fmaj7', 'IVmaj7', 'F', 'Entrada expansiva de estribillo', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(2, 'G', 'V', 'G', 'Elevación brillante con pulso pop', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(3, 'Em7', 'iiim7', 'E', 'Color R&B suave y elegante', '1 - b3 - 5 - b7', [
        { midi: 52, degree: '1', displayName: 'E' },
        { midi: 59, degree: '5', displayName: 'B' },
        { midi: 62, degree: 'b7', displayName: 'D' },
        { midi: 67, degree: 'b3', displayName: 'G' },
      ]),
      buildStep(4, 'Am7', 'vim7', 'A', 'Descanso emotivo en el relativo menor', '1 - b3 - 5 - b7', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 67, degree: 'b7', displayName: 'G' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(5, 'Dm7', 'iim7', 'D', 'Subdominante cálido de pre-clímax', '1 - b3 - 5 - b7', [
        { midi: 50, degree: '1', displayName: 'D' },
        { midi: 57, degree: '5', displayName: 'A' },
        { midi: 60, degree: 'b7', displayName: 'C' },
        { midi: 65, degree: 'b3', displayName: 'F' },
      ]),
      buildStep(6, 'Gsus4', 'Vsus4', 'G', 'Tensión suspendida moderna', '1 - 4 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '4', displayName: 'C' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(7, 'C(add9)', 'Iadd9', 'C', 'Resolución luminosa y fresca', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(8, 'G/B', 'V/3', 'B', 'Bajo invertido de enlace fluido', '3 (bajo) - 5 - 1', [
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
        { midi: 74, degree: '5', displayName: 'D' },
      ]),
    ],
  },
  // 24. Alan Walker & K-391
  {
    id: 'alan-walker-k391',
    name: 'Alan Walker & K-391',
    shortName: 'Alan Walker & K-391',
    styleLabel: 'Electrónica Melódica y Progressive House',
    keyLabel: 'La menor · Himno Electrónico Melódico',
    originalKeyId: 'A',
    defaultBpm: 98,
    groovePattern: 'edm',
    grooveLabel: 'Pulso EDM Melódico',
    emotionalIntent:
      'Busca evocar melancolía futurista y euforia colectiva en pistas nocturnas. El ciclo hipnótico i – bVI – bIII – bVII enriquecido con notas add9 y sus4 crea un colchón emocional listo para sintetizadores lead y drops inolvidables.',
    harmonicDna: [
      'Ciclo menor himno del EDM europeo (i – bVI – bIII – bVII) con melodías muy cantables y nostálgicas.',
      'Agregado sistemático de la 9ª (add9) sobre tríadas para obtener brillo espacial y amplitud en el piano.',
      'Uso de Gsus4 al final del ciclo para generar expectativa aérea justo antes de volver a golpear la tónica menor.',
    ],
    applicableTrick:
      'Toca Am – F – C – G pero añade la 9ª a los tres primeros acordes (Si en Am, Sol en F, Re en C): ese simple brillo melódico transforma una secuencia pop básica en un himno electrónico estilo Alan Walker.',
    progressionSummary: 'Am(add9) – F(add9) – C(add9) – G – Am(add9) – Fmaj7 – C(add9) – Gsus4',
    characteristicScales: [
      {
        id: 'walker-eolico-a',
        label: 'La Menor Natural (Eólico)',
        rootId: 'A',
        scaleId: 'menor-natural',
        contextTip: 'Escala esencial para crear leads melancólicos y arpegios de sintetizador.',
      },
      {
        id: 'walker-penta-a',
        label: 'Pentatónica Menor de La',
        rootId: 'A',
        scaleId: 'pentatonica-menor',
        contextTip: 'Ideal para hooks electrónicos memorables que funcionen sobre todo el ciclo.',
      },
    ],
    chords: [
      buildStep(1, 'Am(add9)', 'iadd9', 'A', 'Tónica menor espacial con 9ª', '1 - b3 - 5 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(2, 'F(add9)', 'bVIadd9', 'F', 'Elevación cálida y nostálgica', '1 - 3 - 5 - 9', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 67, degree: '9', displayName: 'G' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(3, 'C(add9)', 'bIIIadd9', 'C', 'Claridad himno de progressive house', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(4, 'G', 'bVII', 'G', 'Impulso rítmico hacia el drop', '1 - 3 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 59, degree: '3', displayName: 'B' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
      buildStep(5, 'Am(add9)', 'iadd9', 'A', 'Regreso hipnótico a la tónica', '1 - b3 - 5 - 9', [
        { midi: 57, degree: '1', displayName: 'A' },
        { midi: 64, degree: '5', displayName: 'E' },
        { midi: 71, degree: '9', displayName: 'B' },
        { midi: 72, degree: 'b3', displayName: 'C' },
      ]),
      buildStep(6, 'Fmaj7', 'bVImaj7', 'F', 'Colchón soñador con 7ª mayor', '1 - 3 - 5 - 7', [
        { midi: 53, degree: '1', displayName: 'F' },
        { midi: 60, degree: '5', displayName: 'C' },
        { midi: 64, degree: '7', displayName: 'E' },
        { midi: 69, degree: '3', displayName: 'A' },
      ]),
      buildStep(7, 'C(add9)', 'bIIIadd9', 'C', 'Brillo máximo del sintetizador', '1 - 3 - 5 - 9', [
        { midi: 48, degree: '1', displayName: 'C' },
        { midi: 55, degree: '5', displayName: 'G' },
        { midi: 62, degree: '9', displayName: 'D' },
        { midi: 64, degree: '3', displayName: 'E' },
      ]),
      buildStep(8, 'Gsus4', 'bVIIsus4', 'G', 'Suspensión aérea previa al reinicio', '1 - 4 - 5', [
        { midi: 55, degree: '1', displayName: 'G' },
        { midi: 60, degree: '4', displayName: 'C' },
        { midi: 62, degree: '5', displayName: 'D' },
        { midi: 67, degree: '1', displayName: 'G' },
      ]),
    ],
  },
];
