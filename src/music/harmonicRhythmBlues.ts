import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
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
const MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11] as const;

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

export function getLabKeyRoot(keyId: string): RootNoteOption {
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

function spellMajorScale(keyRoot: RootNoteOption): {
  name: string;
  letter: BaseLetter;
  pc: number;
}[] {
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  return MAJOR_OFFSETS.map((offset, idx) => {
    const letter = LETTERS[(rootLetterIdx + idx) % 7];
    const pc = mod12(keyRoot.pitchClass + offset);
    const name = spellForLetter(letter, pc, keyRoot.preferFlats);
    return { name, letter, pc };
  });
}

function domPrefersFlats(pc: number): boolean {
  const n = mod12(pc);
  return n === 0 || n === 1 || n === 3 || n === 5 || n === 6 || n === 8 || n === 10;
}

interface ToneSpec {
  semitones: number;
  letterSteps: number;
  degree: string;
  preferFlatHint?: boolean;
}

function spellVoicing(
  rootName: string,
  baseMidi: number,
  specs: ToneSpec[],
  preferFlats: boolean
): VoicedNote[] {
  const baseChar = rootName[0] as BaseLetter;
  const rootLetterIdx = LETTERS.indexOf(baseChar);

  return specs.map((spec, idx) => {
    let midi = baseMidi + spec.semitones;
    while (midi > KEYBOARD_END_MIDI) midi -= 12;
    while (midi < KEYBOARD_START_MIDI) midi += 12;

    if (idx === 0 && spec.semitones === 0) {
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

type LabChordQuality =
  | 'maj'
  | 'maj7'
  | 'maj6'
  | 'min'
  | 'mMaj7'
  | 'm7'
  | 'm6'
  | 'm7b5'
  | 'dom7'
  | 'dom7b9'
  | 'dom7sharp9'
  | 'dim7';

function buildChord(
  rootName: string,
  rootPc: number,
  quality: LabChordQuality,
  preferFlats: boolean,
  anchorOctaveOffset = 0
): { symbol: string; notes: VoicedNote[] } {
  let baseMidi = KEYBOARD_START_MIDI + mod12(rootPc) + anchorOctaveOffset;
  while (baseMidi < KEYBOARD_START_MIDI) baseMidi += 12;

  const catalog: Record<LabChordQuality, { suffix: string; specs: ToneSpec[] }> = {
    maj: {
      suffix: '',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 12, letterSteps: 0, degree: '8' },
      ],
    },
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
    min: {
      suffix: 'm',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 12, letterSteps: 0, degree: '8' },
      ],
    },
    mMaj7: {
      suffix: 'm(maj7)',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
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
    m6: {
      suffix: 'm6',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 9, letterSteps: 5, degree: '6' },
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
    dom7b9: {
      suffix: '7(b9)',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 13, letterSteps: 1, degree: 'b9', preferFlatHint: true },
      ],
    },
    dom7sharp9: {
      suffix: '7(#9)',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
        { semitones: 15, letterSteps: 1, degree: '#9', preferFlatHint: false },
      ],
    },
    dim7: {
      suffix: '°7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlatHint: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlatHint: true },
        { semitones: 9, letterSteps: 6, degree: 'bb7', preferFlatHint: true },
      ],
    },
  };

  const entry = catalog[quality];
  return {
    symbol: `${rootName}${entry.suffix}`,
    notes: spellVoicing(rootName, baseMidi, entry.specs, preferFlats),
  };
}

function buildInvertedMajorTriad(
  rootName: string,
  rootPc: number,
  inversion: 0 | 1 | 2,
  preferFlats: boolean
): { symbol: string; notes: VoicedNote[] } {
  const baseMidi = KEYBOARD_START_MIDI + mod12(rootPc);
  const fullSpecs: ToneSpec[] = [
    { semitones: 0, letterSteps: 0, degree: '1' },
    { semitones: 4, letterSteps: 2, degree: '3' },
    { semitones: 7, letterSteps: 4, degree: '5' },
  ];
  const rotated: ToneSpec[] =
    inversion === 0
      ? [
          fullSpecs[0],
          fullSpecs[1],
          fullSpecs[2],
          { semitones: 12, letterSteps: 0, degree: '8' },
        ]
      : inversion === 1
        ? [
            fullSpecs[1],
            fullSpecs[2],
            { semitones: 12, letterSteps: 0, degree: '1' },
            { semitones: 16, letterSteps: 2, degree: '3' },
          ]
        : [
            fullSpecs[2],
            { semitones: 12, letterSteps: 0, degree: '1' },
            { semitones: 16, letterSteps: 2, degree: '3' },
            { semitones: 19, letterSteps: 4, degree: '5' },
          ];

  const notes = spellVoicing(rootName, baseMidi, rotated, preferFlats);
  const bassName = notes[0].displayName;
  const symbol = inversion === 0 ? rootName : `${rootName}/${bassName}`;
  return { symbol, notes };
}

// ============================================================================
// 1. RITMO ARMÓNICO (Pesos Métricos, Síncopa Armónica y Acordes Estacionarios)
// ============================================================================

export type MetricPlacementId = 'natural' | 'inverted';

export interface MetricBarStep {
  barNumber: number;
  metricWeight: 'Fuerte' | 'Débil' | 'Semifuerte';
  stabilityRole: 'Estable (Tónica)' | 'Inestabilidad Moderada (SD)' | 'Tensión (Dominante)';
  roman: string;
  symbol: string;
  notes: VoicedNote[];
}

export interface MetricPlacementExample {
  id: MetricPlacementId;
  title: string;
  subtitle: string;
  pedagogicalNote: string;
  steps: MetricBarStep[];
}

export type SyncopationPresetId = 'straight' | 'anticipation-4and' | 'double-syncopation';

export interface SyncopationAttack {
  eighthIndex: number; // 0..15 across 2 bars of 4/4 (each bar = 8 eighths)
  durationEighths: number;
  roman: string;
  symbol: string;
  isSyncopated: boolean;
  beatLabel: string;
  notes: VoicedNote[];
}

export interface SyncopationExample {
  id: SyncopationPresetId;
  title: string;
  tag: string;
  explanation: string;
  attacks: SyncopationAttack[];
}

export type StationaryTechniqueId = 'inversions' | 'melodic-cliche' | 'area-alternation';

export interface StationaryMotionExample {
  id: StationaryTechniqueId;
  title: string;
  methodTag: string;
  explanation: string;
  steps: { roman: string; symbol: string; highlightNote: string; notes: VoicedNote[] }[];
}

export interface HarmonicRhythmAnalysis {
  keyRoot: RootNoteOption;
  metricExamples: MetricPlacementExample[];
  syncopationExamples: SyncopationExample[];
  stationaryExamples: StationaryMotionExample[];
}

export function computeHarmonicRhythmLab(keyId: string): HarmonicRhythmAnalysis {
  const keyRoot = getLabKeyRoot(keyId);
  const scale = spellMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;

  const I_maj7 = buildChord(scale[0].name, scale[0].pc, 'maj7', pf);
  const I_6 = buildChord(scale[0].name, scale[0].pc, 'maj6', pf);
  const ii_m7 = buildChord(scale[1].name, scale[1].pc, 'm7', pf);
  const iii_m7 = buildChord(scale[2].name, scale[2].pc, 'm7', pf);
  const IV_maj7 = buildChord(scale[3].name, scale[3].pc, 'maj7', pf);
  const V_7 = buildChord(scale[4].name, scale[4].pc, 'dom7', pf);
  const vi_m7 = buildChord(scale[5].name, scale[5].pc, 'm7', pf);

  const I_root = buildInvertedMajorTriad(scale[0].name, scale[0].pc, 0, pf);
  const I_first = buildInvertedMajorTriad(scale[0].name, scale[0].pc, 1, pf);
  const I_second = buildInvertedMajorTriad(scale[0].name, scale[0].pc, 2, pf);

  const vi_min = buildChord(scale[5].name, scale[5].pc, 'min', pf);
  const vi_mMaj7 = buildChord(scale[5].name, scale[5].pc, 'mMaj7', pf);
  const vi_m6 = buildChord(scale[5].name, scale[5].pc, 'm6', pf);

  const metricExamples: MetricPlacementExample[] = [
    {
      id: 'natural',
      title: 'Colocación Natural (Estable en Fuerte → Inestable en Débil)',
      subtitle: 'Imaj7 (c.1) → ii7 (c.2) → V7 (c.3) → Imaj7 (c.4)',
      pedagogicalNote:
        'En la armonía funcional clásica y popular (Gabis / Berklee), el acorde estable de Tónica descansa en el compás fuerte (1 y 4), mientras Subdominante y Dominante impulsan el movimiento desde los tiempos y compases débiles hacia la resolución.',
      steps: [
        {
          barNumber: 1,
          metricWeight: 'Fuerte',
          stabilityRole: 'Estable (Tónica)',
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          notes: I_maj7.notes,
        },
        {
          barNumber: 2,
          metricWeight: 'Débil',
          stabilityRole: 'Inestabilidad Moderada (SD)',
          roman: 'ii7',
          symbol: ii_m7.symbol,
          notes: ii_m7.notes,
        },
        {
          barNumber: 3,
          metricWeight: 'Semifuerte',
          stabilityRole: 'Tensión (Dominante)',
          roman: 'V7',
          symbol: V_7.symbol,
          notes: V_7.notes,
        },
        {
          barNumber: 4,
          metricWeight: 'Fuerte',
          stabilityRole: 'Estable (Tónica)',
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          notes: I_maj7.notes,
        },
      ],
    },
    {
      id: 'inverted',
      title: 'Peso Invertido (Tensión en Fuerte → Reposo en Débil)',
      subtitle: 'IVmaj7 (c.1) → V7 (c.2) → Imaj7 (c.3) → vi7 (c.4)',
      pedagogicalNote:
        'Colocar un acorde inestable (Subdominante o Dominante) en el compás 1 crea sensación de comienzo en suspensión, dramatismo inmediato y empuje cinematográfico muy común en baladas, pop moderno y jazz.',
      steps: [
        {
          barNumber: 1,
          metricWeight: 'Fuerte',
          stabilityRole: 'Inestabilidad Moderada (SD)',
          roman: 'IVmaj7',
          symbol: IV_maj7.symbol,
          notes: IV_maj7.notes,
        },
        {
          barNumber: 2,
          metricWeight: 'Débil',
          stabilityRole: 'Tensión (Dominante)',
          roman: 'V7',
          symbol: V_7.symbol,
          notes: V_7.notes,
        },
        {
          barNumber: 3,
          metricWeight: 'Semifuerte',
          stabilityRole: 'Estable (Tónica)',
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          notes: I_maj7.notes,
        },
        {
          barNumber: 4,
          metricWeight: 'Débil',
          stabilityRole: 'Estable (Tónica)',
          roman: 'vi7',
          symbol: vi_m7.symbol,
          notes: vi_m7.notes,
        },
      ],
    },
  ];

  const syncopationExamples: SyncopationExample[] = [
    {
      id: 'straight',
      title: 'Cambio Cuadrado (Sin Síncopa)',
      tag: 'Pulsos 1 y 3',
      explanation:
        'Cada cambio de acorde cae exactamente sobre los pulsos fuertes (tiempo 1 y tiempo 3). Brinda máxima claridad y estabilidad rítmica.',
      attacks: [
        {
          eighthIndex: 0,
          durationEighths: 4,
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.1 · t.1',
          notes: I_maj7.notes,
        },
        {
          eighthIndex: 4,
          durationEighths: 4,
          roman: 'IVmaj7',
          symbol: IV_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.1 · t.3',
          notes: IV_maj7.notes,
        },
        {
          eighthIndex: 8,
          durationEighths: 4,
          roman: 'V7',
          symbol: V_7.symbol,
          isSyncopated: false,
          beatLabel: 'c.2 · t.1',
          notes: V_7.notes,
        },
        {
          eighthIndex: 12,
          durationEighths: 4,
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.2 · t.3',
          notes: I_maj7.notes,
        },
      ],
    },
    {
      id: 'anticipation-4and',
      title: 'Síncopa Armónica (Anticipación en "4 y")',
      tag: 'Anticipa c.2',
      explanation:
        'El acorde V7 se adelanta media negra cayendo en la "y" del tiempo 4 (parte débil) y se prolonga sobre el tiempo 1 del compás 2: genera empuje elástico típico del jazz, bossa nova, funk y pop.',
      attacks: [
        {
          eighthIndex: 0,
          durationEighths: 4,
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.1 · t.1',
          notes: I_maj7.notes,
        },
        {
          eighthIndex: 4,
          durationEighths: 3,
          roman: 'IVmaj7',
          symbol: IV_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.1 · t.3',
          notes: IV_maj7.notes,
        },
        {
          eighthIndex: 7,
          durationEighths: 5,
          roman: 'V7',
          symbol: V_7.symbol,
          isSyncopated: true,
          beatLabel: 'c.1 · "4 y" (Síncopa)',
          notes: V_7.notes,
        },
        {
          eighthIndex: 12,
          durationEighths: 4,
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.2 · t.3',
          notes: I_maj7.notes,
        },
      ],
    },
    {
      id: 'double-syncopation',
      title: 'Doble Síncopa ("2 y" y "4 y")',
      tag: 'Groove Bossa / Pop',
      explanation:
        'Tanto vi7 ("2 y") como V7 ("4 y") anticipan los tiempos fuertes, haciendo que la armonía flote por encima del pulso básico con máxima fluidez rítmica.',
      attacks: [
        {
          eighthIndex: 0,
          durationEighths: 3,
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          isSyncopated: false,
          beatLabel: 'c.1 · t.1',
          notes: I_maj7.notes,
        },
        {
          eighthIndex: 3,
          durationEighths: 4,
          roman: 'vi7',
          symbol: vi_m7.symbol,
          isSyncopated: true,
          beatLabel: 'c.1 · "2 y" (Síncopa)',
          notes: vi_m7.notes,
        },
        {
          eighthIndex: 7,
          durationEighths: 5,
          roman: 'ii7',
          symbol: ii_m7.symbol,
          isSyncopated: true,
          beatLabel: 'c.1 · "4 y" (Síncopa)',
          notes: ii_m7.notes,
        },
        {
          eighthIndex: 12,
          durationEighths: 4,
          roman: 'V7',
          symbol: V_7.symbol,
          isSyncopated: false,
          beatLabel: 'c.2 · t.3',
          notes: V_7.notes,
        },
      ],
    },
  ];

  const stationaryExamples: StationaryMotionExample[] = [
    {
      id: 'inversions',
      title: '1. Inversiones con Bajo en Movimiento',
      methodTag: 'Misma Tónica · Bajo melódico',
      explanation: `Cuando ${I_root.symbol} dura dos o más compases, alternar estado fundamental, 1ª inversión y 2ª inversión mantiene la función de Tónica mientras el bajo dibuja una línea fluida.`,
      steps: [
        {
          roman: 'I',
          symbol: I_root.symbol,
          highlightNote: `Bajo en ${I_root.notes[0].displayName} (1)`,
          notes: I_root.notes,
        },
        {
          roman: 'I/3',
          symbol: I_first.symbol,
          highlightNote: `Bajo en ${I_first.notes[0].displayName} (3ª)`,
          notes: I_first.notes,
        },
        {
          roman: 'I/5',
          symbol: I_second.symbol,
          highlightNote: `Bajo en ${I_second.notes[0].displayName} (5ª)`,
          notes: I_second.notes,
        },
        {
          roman: 'I/3',
          symbol: I_first.symbol,
          highlightNote: `Regresa por ${I_first.notes[0].displayName}`,
          notes: I_first.notes,
        },
      ],
    },
    {
      id: 'melodic-cliche',
      title: '2. Clichés Melódicos Internos (Línea Cromática)',
      methodTag: 'Line Cliché · Voz activa',
      explanation: `Una sola voz desciende por grados o semitonos (8 → 7 → b7 → 6) sobre ${vi_min.symbol} estacionario (o 7 → 6 sobre ${I_maj7.symbol}), evitando el estancamiento armónico.`,
      steps: [
        {
          roman: 'vi',
          symbol: vi_min.symbol,
          highlightNote: `Voz en 8ª (${vi_min.notes[3].displayName})`,
          notes: vi_min.notes,
        },
        {
          roman: 'vi(maj7)',
          symbol: vi_mMaj7.symbol,
          highlightNote: `Baja ½ tono a 7ª (${vi_mMaj7.notes[3].displayName})`,
          notes: vi_mMaj7.notes,
        },
        {
          roman: 'vi7',
          symbol: vi_m7.symbol,
          highlightNote: `Baja ½ tono a b7 (${vi_m7.notes[3].displayName})`,
          notes: vi_m7.notes,
        },
        {
          roman: 'vi6',
          symbol: vi_m6.symbol,
          highlightNote: `Baja ½ tono a 6ª (${vi_m6.notes[3].displayName})`,
          notes: vi_m6.notes,
        },
      ],
    },
    {
      id: 'area-alternation',
      title: '3. Alternancia dentro de la Misma Área Tonal',
      methodTag: 'Área de Tónica (I – iii – vi)',
      explanation: `En lugar de repetir ${I_maj7.symbol} estáticamente, alternar sus acordes relativos/auxiliares (${I_maj7.symbol} – ${iii_m7.symbol} – ${vi_m7.symbol} – ${I_6.symbol}) crea color y movimiento sin salir del reposo.`,
      steps: [
        {
          roman: 'Imaj7',
          symbol: I_maj7.symbol,
          highlightNote: 'Principal de Tónica',
          notes: I_maj7.notes,
        },
        {
          roman: 'iii7',
          symbol: iii_m7.symbol,
          highlightNote: 'Auxiliar de Tónica',
          notes: iii_m7.notes,
        },
        {
          roman: 'vi7',
          symbol: vi_m7.symbol,
          highlightNote: 'Relativo de Tónica',
          notes: vi_m7.notes,
        },
        {
          roman: 'I6',
          symbol: I_6.symbol,
          highlightNote: 'Color cálido de Tónica',
          notes: I_6.notes,
        },
      ],
    },
  ];

  return {
    keyRoot,
    metricExamples,
    syncopationExamples,
    stationaryExamples,
  };
}

// ============================================================================
// 2. LABORATORIO DEL BLUES (12 Compases, Blue Notes, I7(#9) y 3 Variantes)
// ============================================================================

export type BluesVariantId = 'major' | 'minor' | 'jazz';

export interface BluesBarCell {
  barNumber: number; // 1..12
  blockId: 'planteo' | 'desarrollo' | 'resolucion';
  isTurnaroundBar: boolean;
  roman: string;
  symbol: string;
  roleHint: string;
  notes: VoicedNote[];
}

export interface BluesVariantChart {
  id: BluesVariantId;
  title: string;
  shortTitle: string;
  subtitle: string;
  groovePattern: 'blues' | 'jazz';
  suggestedBpm: number;
  harmonicHighlight: string;
  bars: BluesBarCell[];
  turnaroundSteps: { roman: string; symbol: string; notes: VoicedNote[] }[];
  turnaroundLabel: string;
  signatureSequence?: {
    title: string;
    description: string;
    steps: { roman: string; symbol: string; notes: VoicedNote[] }[];
  };
}

export interface BluesScaleTone {
  degree: '1' | 'b3' | '4' | 'b5' | '5' | 'b7' | '8';
  isBlueNote: boolean;
  roleLabel: string;
  note: VoicedNote;
}

export interface BluesLabAnalysis {
  keyRoot: RootNoteOption;
  bluesScale: BluesScaleTone[];
  tonicDom7: { symbol: string; notes: VoicedNote[] };
  tonicDom7Sharp9: { symbol: string; notes: VoicedNote[] };
  blueNotesOnly: VoicedNote[];
  clashExplanation: string;
  variants: Record<BluesVariantId, BluesVariantChart>;
}

export function computeBluesLab(keyId: string, quickChange = false): BluesLabAnalysis {
  const keyRoot = getLabKeyRoot(keyId);
  const scale = spellMajorScale(keyRoot);
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);
  const tonicPc = keyRoot.pitchClass;
  const pf = keyRoot.preferFlats;

  const spellBorrowed = (letterSteps: number, semitones: number, preferFlat = true) => {
    const pc = mod12(tonicPc + semitones);
    const letter = LETTERS[(rootLetterIdx + letterSteps) % 7];
    const name = spellForLetter(letter, pc, preferFlat);
    return { name, pc };
  };

  // Blues scale: 1, b3, 4, b5, 5, b7, 8
  const baseMidi = KEYBOARD_START_MIDI + tonicPc;
  const bluesSpecs: {
    semitones: number;
    letterSteps: number;
    degree: BluesScaleTone['degree'];
    isBlueNote: boolean;
    roleLabel: string;
    preferFlatHint?: boolean;
  }[] = [
    { semitones: 0, letterSteps: 0, degree: '1', isBlueNote: false, roleLabel: 'Tónica' },
    {
      semitones: 3,
      letterSteps: 2,
      degree: 'b3',
      isBlueNote: true,
      roleLabel: 'Blue Note · choca con 3ª M (#9)',
      preferFlatHint: true,
    },
    { semitones: 5, letterSteps: 3, degree: '4', isBlueNote: false, roleLabel: '4ª justa' },
    {
      semitones: 6,
      letterSteps: 4,
      degree: 'b5',
      isBlueNote: true,
      roleLabel: 'Blue Note · tensión cromática',
      preferFlatHint: true,
    },
    { semitones: 7, letterSteps: 4, degree: '5', isBlueNote: false, roleLabel: '5ª justa' },
    {
      semitones: 10,
      letterSteps: 6,
      degree: 'b7',
      isBlueNote: true,
      roleLabel: 'Blue Note · color dominante',
      preferFlatHint: true,
    },
    { semitones: 12, letterSteps: 0, degree: '8', isBlueNote: false, roleLabel: 'Octava' },
  ];

  const voicedScaleNotes = spellVoicing(keyRoot.label, baseMidi, bluesSpecs, true);
  const bluesScale: BluesScaleTone[] = bluesSpecs.map((spec, idx) => ({
    degree: spec.degree,
    isBlueNote: spec.isBlueNote,
    roleLabel: spec.roleLabel,
    note: voicedScaleNotes[idx],
  }));

  const blueNotesOnly = bluesScale.filter((t) => t.isBlueNote).map((t) => t.note);

  // Core Blues Chords
  const I7 = buildChord(scale[0].name, scale[0].pc, 'dom7', domPrefersFlats(scale[0].pc));
  const I7Sharp9 = buildChord(
    scale[0].name,
    scale[0].pc,
    'dom7sharp9',
    domPrefersFlats(scale[0].pc)
  );
  const IV7 = buildChord(scale[3].name, scale[3].pc, 'dom7', domPrefersFlats(scale[3].pc));
  const V7 = buildChord(scale[4].name, scale[4].pc, 'dom7', domPrefersFlats(scale[4].pc));
  const V7b9 = buildChord(scale[4].name, scale[4].pc, 'dom7b9', domPrefersFlats(scale[4].pc));

  // Minor Blues Chords
  const im7 = buildChord(scale[0].name, scale[0].pc, 'm7', true);
  const ivm7 = buildChord(scale[3].name, scale[3].pc, 'm7', true);
  const iim7b5 = buildChord(scale[1].name, scale[1].pc, 'm7b5', true);
  const bVI = spellBorrowed(5, 8, true);
  const bVI7 = buildChord(bVI.name, bVI.pc, 'dom7', true);

  // Jazz Blues Chords
  const sharpIVPc = mod12(tonicPc + 6);
  const sharpIVName = pf ? FLAT_NAMES[sharpIVPc] : SHARP_NAMES[sharpIVPc];
  const sharpIVDim7 = buildChord(sharpIVName, sharpIVPc, 'dim7', pf);
  const vm7 = buildChord(scale[4].name, scale[4].pc, 'm7', true);
  const iiim7 = buildChord(scale[2].name, scale[2].pc, 'm7', pf);
  const VI7 = buildChord(scale[5].name, scale[5].pc, 'dom7', domPrefersFlats(scale[5].pc));
  const iim7 = buildChord(scale[1].name, scale[1].pc, 'm7', pf);

  const majorThirdName = I7.notes[1].displayName;
  const blueMinorThirdName = bluesScale[1].note.displayName;
  const sharpNineName = I7Sharp9.notes[4].displayName;

  const clashExplanation = `Sobre ${I7.symbol} conviven la 3ª mayor del acorde (${majorThirdName}) y la Blue Note b3 de la Escala de Blues (${blueMinorThirdName}). Al sonar juntas en el teclado, esa b3 en la octava superior se cifra como #9 (${sharpNineName}), dando vida al icónico acorde ${I7Sharp9.symbol}.`;

  // 1) BLUES MAYOR (12 compases)
  const majorBars: BluesBarCell[] = [
    { barNumber: 1, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Planteo estable', notes: I7.notes },
    quickChange
      ? { barNumber: 2, blockId: 'planteo', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Quick Change', notes: IV7.notes }
      : { barNumber: 2, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Afirma tónica', notes: I7.notes },
    { barNumber: 3, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Mantiene planteo', notes: I7.notes },
    { barNumber: 4, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Prepara a IV7 (V7/IV)', notes: I7.notes },
    { barNumber: 5, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Despegue subdominante', notes: IV7.notes },
    { barNumber: 6, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Prolonga desarrollo', notes: IV7.notes },
    { barNumber: 7, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Regreso al centro', notes: I7.notes },
    { barNumber: 8, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Prepara resolución', notes: I7.notes },
    { barNumber: 9, blockId: 'resolucion', isTurnaroundBar: false, roman: 'V7', symbol: V7.symbol, roleHint: 'Clímax dominante', notes: V7.notes },
    { barNumber: 10, blockId: 'resolucion', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Caída modal blues (V→IV)', notes: IV7.notes },
    { barNumber: 11, blockId: 'resolucion', isTurnaroundBar: true, roman: 'I7', symbol: I7.symbol, roleHint: 'Llegada / inicio Turnaround', notes: I7.notes },
    { barNumber: 12, blockId: 'resolucion', isTurnaroundBar: true, roman: 'V7', symbol: V7.symbol, roleHint: 'Turnback hacia c.1', notes: V7.notes },
  ];

  // 2) BLUES MENOR (12 compases con ii-7(b5) -> V7)
  const minorBars: BluesBarCell[] = [
    { barNumber: 1, blockId: 'planteo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Tónica menor', notes: im7.notes },
    quickChange
      ? { barNumber: 2, blockId: 'planteo', isTurnaroundBar: false, roman: 'iv7', symbol: ivm7.symbol, roleHint: 'Quick Change menor', notes: ivm7.notes }
      : { barNumber: 2, blockId: 'planteo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Afirma clima menor', notes: im7.notes },
    { barNumber: 3, blockId: 'planteo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Prolonga planteo', notes: im7.notes },
    { barNumber: 4, blockId: 'planteo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Impulso hacia iv7', notes: im7.notes },
    { barNumber: 5, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'iv7', symbol: ivm7.symbol, roleHint: 'Subdominante menor', notes: ivm7.notes },
    { barNumber: 6, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'iv7', symbol: ivm7.symbol, roleHint: 'Mantiene tensión', notes: ivm7.notes },
    { barNumber: 7, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Retorno a tónica', notes: im7.notes },
    { barNumber: 8, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'i7', symbol: im7.symbol, roleHint: 'Prepara cadencia menor', notes: im7.notes },
    { barNumber: 9, blockId: 'resolucion', isTurnaroundBar: false, roman: 'ii-7(b5)', symbol: iim7b5.symbol, roleHint: 'Semidisminuido (SD menor)', notes: iim7b5.notes },
    { barNumber: 10, blockId: 'resolucion', isTurnaroundBar: false, roman: 'V7(b9)', symbol: V7b9.symbol, roleHint: 'Dominante menor alterado', notes: V7b9.notes },
    { barNumber: 11, blockId: 'resolucion', isTurnaroundBar: true, roman: 'i7', symbol: im7.symbol, roleHint: 'Resolución menor', notes: im7.notes },
    { barNumber: 12, blockId: 'resolucion', isTurnaroundBar: true, roman: 'V7(b9)', symbol: V7b9.symbol, roleHint: 'Turnback hacia c.1', notes: V7b9.notes },
  ];

  // 3) BLUES DE JAZZ (12 compases con #IV°7, V7/ii y cadenas II-7 -> V7)
  const jazzBars: BluesBarCell[] = [
    { barNumber: 1, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Tónica Blues-Jazz', notes: I7.notes },
    { barNumber: 2, blockId: 'planteo', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Quick Change jazz', notes: IV7.notes },
    { barNumber: 3, blockId: 'planteo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Regreso al I7', notes: I7.notes },
    { barNumber: 4, blockId: 'planteo', isTurnaroundBar: false, roman: 'v7→I7', symbol: vm7.symbol, roleHint: 'II-7/IV preparando a IV7', notes: vm7.notes },
    { barNumber: 5, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'IV7', symbol: IV7.symbol, roleHint: 'Subdominante', notes: IV7.notes },
    { barNumber: 6, blockId: 'desarrollo', isTurnaroundBar: false, roman: '#IV°7', symbol: sharpIVDim7.symbol, roleHint: 'Disminuido de paso ascendente', notes: sharpIVDim7.notes },
    { barNumber: 7, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'I7', symbol: I7.symbol, roleHint: 'Resolución (I7/5)', notes: I7.notes },
    { barNumber: 8, blockId: 'desarrollo', isTurnaroundBar: false, roman: 'VI7 (V7/ii)', symbol: VI7.symbol, roleHint: 'Dominante secundario a ii7', notes: VI7.notes },
    { barNumber: 9, blockId: 'resolucion', isTurnaroundBar: false, roman: 'ii7', symbol: iim7.symbol, roleHint: 'Módulo II-7 → V7', notes: iim7.notes },
    { barNumber: 10, blockId: 'resolucion', isTurnaroundBar: false, roman: 'V7', symbol: V7.symbol, roleHint: 'Dominante principal', notes: V7.notes },
    { barNumber: 11, blockId: 'resolucion', isTurnaroundBar: true, roman: 'iii7 / VI7', symbol: iiim7.symbol, roleHint: 'Turnaround (I/iii → V7/ii)', notes: iiim7.notes },
    { barNumber: 12, blockId: 'resolucion', isTurnaroundBar: true, roman: 'ii7 / V7', symbol: V7.symbol, roleHint: 'Turnback II–V hacia c.1', notes: V7.notes },
  ];

  const variants: Record<BluesVariantId, BluesVariantChart> = {
    major: {
      id: 'major',
      title: `Blues Mayor en ${keyRoot.label}`,
      shortTitle: 'Blues Mayor',
      subtitle: 'Fusión modal-tonal clásica: todos los grados principales son dominantes (I7 – IV7 – V7).',
      groovePattern: 'blues',
      suggestedBpm: 92,
      harmonicHighlight: `El giro V7 → IV7 → I7 (${V7.symbol} → ${IV7.symbol} → ${I7.symbol}) rompe la cadencia clásica para crear el sello inconfundible del blues.`,
      bars: majorBars,
      turnaroundLabel: `${I7.symbol} → ${VI7.symbol} → ${iim7.symbol} → ${V7.symbol}`,
      turnaroundSteps: [
        { roman: 'I7', symbol: I7.symbol, notes: I7.notes },
        { roman: 'VI7 (V7/ii)', symbol: VI7.symbol, notes: VI7.notes },
        { roman: 'ii7', symbol: iim7.symbol, notes: iim7.notes },
        { roman: 'V7', symbol: V7.symbol, notes: V7.notes },
      ],
    },
    minor: {
      id: 'minor',
      title: `Blues Menor en ${keyRoot.label}m`,
      shortTitle: 'Blues Menor',
      subtitle: 'Expresivo y dramático: reemplaza la bajada mayor por la cadencia menor ii-7(b5) → V7(b9).',
      groovePattern: 'blues',
      suggestedBpm: 84,
      harmonicHighlight: `En los compases 9–10 el bloque ${iim7b5.symbol} → ${V7b9.symbol} (o ${bVI7.symbol} → ${V7b9.symbol}) multiplica la tensión antes de resolver a ${im7.symbol}.`,
      bars: minorBars,
      turnaroundLabel: `${im7.symbol} → ${bVI7.symbol} → ${iim7b5.symbol} → ${V7b9.symbol}`,
      turnaroundSteps: [
        { roman: 'i7', symbol: im7.symbol, notes: im7.notes },
        { roman: 'bVI7', symbol: bVI7.symbol, notes: bVI7.notes },
        { roman: 'ii-7(b5)', symbol: iim7b5.symbol, notes: iim7b5.notes },
        { roman: 'V7(b9)', symbol: V7b9.symbol, notes: V7b9.notes },
      ],
      signatureSequence: {
        title: `Cadencia Característica del Blues Menor (${bVI7.symbol} → ${iim7b5.symbol} → ${V7b9.symbol} → ${im7.symbol})`,
        description:
          'Compara cómo el acorde semidisminuido ii-7(b5) y el dominante con b9 conducen hacia la tónica menor.',
        steps: [
          { roman: 'bVI7', symbol: bVI7.symbol, notes: bVI7.notes },
          { roman: 'ii-7(b5)', symbol: iim7b5.symbol, notes: iim7b5.notes },
          { roman: 'V7(b9)', symbol: V7b9.symbol, notes: V7b9.notes },
          { roman: 'i7', symbol: im7.symbol, notes: im7.notes },
        ],
      },
    },
    jazz: {
      id: 'jazz',
      title: `Blues de Jazz en ${keyRoot.label}`,
      shortTitle: 'Blues de Jazz',
      subtitle: 'Enriquecido (Berklee / Dick Grove) con #IV°7 de paso, dominantes secundarios (V7/ii) y cadenas II-7 → V7.',
      groovePattern: 'jazz',
      suggestedBpm: 112,
      harmonicHighlight: `Conecta ${IV7.symbol} con ${I7.symbol} mediante ${sharpIVDim7.symbol} (#IV°7), enlaza a ii7 con ${VI7.symbol} (V7/ii) y cierra con el Turnaround ${iiim7.symbol} → ${VI7.symbol} → ${iim7.symbol} → ${V7.symbol}.`,
      bars: jazzBars,
      turnaroundLabel: `${iiim7.symbol} → ${VI7.symbol} → ${iim7.symbol} → ${V7.symbol}`,
      turnaroundSteps: [
        { roman: 'iii7', symbol: iiim7.symbol, notes: iiim7.notes },
        { roman: 'VI7 (V7/ii)', symbol: VI7.symbol, notes: VI7.notes },
        { roman: 'ii7', symbol: iim7.symbol, notes: iim7.notes },
        { roman: 'V7', symbol: V7.symbol, notes: V7.notes },
      ],
      signatureSequence: {
        title: `Enlace Jazz (#IV°7 y Cadena II-7 → V7)`,
        description: `Escucha la secuencia cromática y funcional de los compases 4 al 10: ${vm7.symbol} → ${I7.symbol} → ${IV7.symbol} → ${sharpIVDim7.symbol} → ${I7.symbol} → ${VI7.symbol} → ${iim7.symbol} → ${V7.symbol}.`,
        steps: [
          { roman: 'v7 (II/IV)', symbol: vm7.symbol, notes: vm7.notes },
          { roman: 'I7 (V7/IV)', symbol: I7.symbol, notes: I7.notes },
          { roman: 'IV7', symbol: IV7.symbol, notes: IV7.notes },
          { roman: '#IV°7', symbol: sharpIVDim7.symbol, notes: sharpIVDim7.notes },
          { roman: 'I7', symbol: I7.symbol, notes: I7.notes },
          { roman: 'VI7 (V7/ii)', symbol: VI7.symbol, notes: VI7.notes },
          { roman: 'ii7', symbol: iim7.symbol, notes: iim7.notes },
          { roman: 'V7', symbol: V7.symbol, notes: V7.notes },
        ],
      },
    },
  };

  return {
    keyRoot,
    bluesScale,
    tonicDom7: I7,
    tonicDom7Sharp9: I7Sharp9,
    blueNotesOnly,
    clashExplanation,
    variants,
  };
}
