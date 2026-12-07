import {
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  midiToToneName,
  ROOT_OPTIONS,
  VoicedNote,
} from './theory';

export type ScaleCategory =
  | 'esenciales'
  | 'modos'
  | 'jazz-avanzado'
  | 'pentatonicas-simetricas';
export type StepCode = 'T' | 'S' | 'T+S';
export type HarmonicFunctionType = 'tonica' | 'subdominante' | 'dominante';

export type ChordStackLevelId =
  | 'triadas'
  | 'septimas'
  | 'novenas'
  | 'oncenas'
  | 'trecenas';

export interface ChordStackLevelOption {
  id: ChordStackLevelId;
  label: string;
  shortLabel: string;
  noteCount: number;
  formulaLabel: string;
}

export const CHORD_STACK_LEVELS: ChordStackLevelOption[] = [
  {
    id: 'triadas',
    label: 'Tríadas',
    shortLabel: 'Tríadas (3)',
    noteCount: 3,
    formulaLabel: '1 - 3 - 5',
  },
  {
    id: 'septimas',
    label: 'Séptimas / Tétradas',
    shortLabel: 'Séptimas (4)',
    noteCount: 4,
    formulaLabel: '1 - 3 - 5 - 7',
  },
  {
    id: 'novenas',
    label: 'Novenas',
    shortLabel: 'Novenas (5)',
    noteCount: 5,
    formulaLabel: '1 - 3 - 5 - 7 - 9',
  },
  {
    id: 'oncenas',
    label: 'Oncenas',
    shortLabel: 'Oncenas (6)',
    noteCount: 6,
    formulaLabel: '1 - 3 - 5 - 7 - 9 - 11',
  },
  {
    id: 'trecenas',
    label: 'Trecenas',
    shortLabel: 'Trecenas (7)',
    noteCount: 7,
    formulaLabel: '1 - 3 - 5 - 7 - 9 - 11 - 13',
  },
];

export interface ScaleDefinition {
  id: string;
  name: string;
  shortName: string;
  category: ScaleCategory;
  modeDegreeLabel?: string;
  intervals: number[]; // Includes octave return (12)
  degrees: string[];
  blueNoteIndex?: number; // Index inside intervals/degrees for Blues scale b5
  moodTitle: string;
  moodDescription: string;
  characteristicNote: string;
  musicalExamples: string;
}

export const SCALE_CATEGORIES: { id: ScaleCategory; label: string }[] = [
  { id: 'esenciales', label: 'Fundamentales (4)' },
  { id: 'modos', label: 'Modos Griegos (7)' },
  { id: 'jazz-avanzado', label: 'Jazz Avanzado (7)' },
  { id: 'pentatonicas-simetricas', label: 'Pentatónicas, Blues y Simétricas (6)' },
];

export const SCALES: ScaleDefinition[] = [
  // Escalas Base
  {
    id: 'mayor',
    name: 'Escala Mayor',
    shortName: 'Mayor',
    category: 'esenciales',
    intervals: [0, 2, 4, 5, 7, 9, 11, 12],
    degrees: ['1', '2', '3', '4', '5', '6', '7', '8'],
    moodTitle: 'Luminosa, optimista y brillante',
    moodDescription:
      'Es la referencia central de la música occidental: transmite claridad, alegría y sensación natural de resolución.',
    characteristicNote: '3ª mayor y 7ª mayor (nota sensible que resuelve a la tónica)',
    musicalExamples: 'Pop luminoso, bandas sonoras épicas, música clásica y baladas alegres.',
  },
  {
    id: 'menor-natural',
    name: 'Menor Natural',
    shortName: 'Menor Natural',
    category: 'esenciales',
    intervals: [0, 2, 3, 5, 7, 8, 10, 12],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7', '8'],
    moodTitle: 'Emotiva, nostálgica y profunda',
    moodDescription:
      'Su tercera menor y sexta menor crean un ambiente introspectivo ideal para baladas, corridos modernos y temas dramáticos.',
    characteristicNote: 'b3 y b6 (el descenso melancólico hacia la quinta)',
    musicalExamples: 'Baladas, corridos tumbados, rock clásico y música cinematográfica.',
  },
  {
    id: 'menor-armonica',
    name: 'Menor Armónica',
    shortName: 'Menor Armónica',
    category: 'esenciales',
    intervals: [0, 2, 3, 5, 7, 8, 11, 12],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', '7', '8'],
    moodTitle: 'Dramática, apasionada y con sabor latino',
    moodDescription:
      'Al subir la séptima nota medio tono crea un salto exótico de tono y medio (T+S) y un acorde dominante V7 con gran fuerza resolutiva.',
    characteristicNote: '7ª mayor sobre base menor (salto T+S entre b6 y 7)',
    musicalExamples:
      'Cumbia colombiana tradicional, salsa menor, coritos pentecostales, requintos de corrido tumbado y flamenco.',
  },
  {
    id: 'menor-melodica',
    name: 'Menor Melódica',
    shortName: 'Menor Melódica',
    category: 'esenciales',
    intervals: [0, 2, 3, 5, 7, 9, 11, 12],
    degrees: ['1', '2', 'b3', '4', '5', '6', '7', '8'],
    moodTitle: 'Sofisticada, elegante y de cine moderno',
    moodDescription:
      'Mezcla el comienzo serio de una escala menor con el final luminoso de una escala mayor; suaviza la tensión y suena a jazz moderno.',
    characteristicNote: '3ª menor combinada con 6ª y 7ª mayores (acorde m(Maj7))',
    musicalExamples: 'Jazz contemporáneo, música de cine, fusión y arreglos modernos de piano.',
  },
  {
    id: 'pentatonica-mayor',
    name: 'Pentatónica Mayor',
    shortName: 'Pentatónica Mayor',
    category: 'pentatonicas-simetricas',
    intervals: [0, 2, 4, 7, 9, 12],
    degrees: ['1', '2', '3', '5', '6', '8'],
    moodTitle: 'Abierta, cantable y sin disonancias',
    moodDescription:
      'Fórmula 1 - 2 - 3 - 5 - 6. Al eliminar los semitonos (4ª y 7ª), cualquier frase suena melodiosa, cálida y limpia sobre acordes mayores.',
    characteristicNote: 'Saltos amplios de tono y medio (T+S) con 6ª mayor dulce',
    musicalExamples: 'Pop, country, góspel, melodías abiertas y solos sobre acordes mayores (Maj7, 6/9).',
  },
  {
    id: 'pentatonica-menor',
    name: 'Pentatónica Menor',
    shortName: 'Pentatónica Menor',
    category: 'pentatonicas-simetricas',
    intervals: [0, 3, 5, 7, 10, 12],
    degrees: ['1', 'b3', '4', '5', 'b7', '8'],
    moodTitle: 'Directa, expresiva y versátil en jazz',
    moodDescription:
      'Fórmula 1 - b3 - 4 - 5 - b7. Herramienta esencial del rock y blues, y clave para superposición estilo Chick Corea (ej. tocar Dm pentatónica sobre Cm7 para sacar 9ª, 11ª y 13ª).',
    characteristicNote: 'Salto inicial 1 → b3 y superposición un tono arriba sobre m7 (9ª, 11ª, 13ª)',
    musicalExamples: 'Rock, blues, funk y jazz fusión (superposición estilo Chick Corea sobre acordes menores).',
  },
  {
    id: 'blues',
    name: 'Escala de Blues',
    shortName: 'Blues',
    category: 'pentatonicas-simetricas',
    intervals: [0, 3, 5, 6, 7, 10, 12],
    degrees: ['1', 'b3', '4', '#4', '5', 'b7', '8'],
    blueNoteIndex: 3,
    moodTitle: 'Alma, garra y expresividad',
    moodDescription:
      'Fórmula 1 - b3 - 4 - #4 - 5 - b7. Parte de la pentatónica menor y resalta la célebre "blue note" (#4) como puente cromático lleno de sentimiento.',
    characteristicNote: 'Blue Note (#4) — roce expresivo entre la 4ª y la 5ª',
    musicalExamples: 'Blues, jazz-blues, rock clásico, góspel y funk.',
  },
  {
    id: 'disminuida-ts',
    name: 'Disminuida Tono-Semitono',
    shortName: 'Disminuida T-S',
    category: 'pentatonicas-simetricas',
    intervals: [0, 2, 3, 5, 6, 8, 9, 11, 12],
    degrees: ['1', '2', 'b3', '4', 'b5', 'b6', '6', '7', '8'],
    moodTitle: 'Simétrica, elegante y cromática (8 notas)',
    moodDescription:
      'Fórmula 1 - 2 - b3 - 4 - b5 - b6 - 6 - 7. Alterna Tono y Semitono de forma exacta sobre acordes disminuidos de paso (°7), añadiendo tensiones limpias un tono arriba de cada voz.',
    characteristicNote: 'Simetría T–S sobre el arpegio °7 (solo existen 3 escalas disminuidas únicas)',
    musicalExamples: 'Acordes disminuidos de paso (°7) en bolero (#I°7 en Sabor a Mí), jazz y góspel.',
  },
  {
    id: 'disminuida-st',
    name: 'Disminuida Semitono-Tono',
    shortName: 'Disminuida S-T',
    category: 'pentatonicas-simetricas',
    intervals: [0, 1, 3, 4, 6, 7, 9, 10, 12],
    degrees: ['1', 'b2', '#2', '3', '#4', '5', '6', 'b7', '8'],
    moodTitle: 'Tensión dominante brillante de jazz avanzado',
    moodDescription:
      'Fórmula 1 - b2 - #2 - 3 - #4 - 5 - 6 - b7. Reúne las cuatro grandes tensiones dominantes (b9, #9, #11 y 13) dentro de un patrón simétrico irresistible.',
    characteristicNote: 'Combina b9, #9, #11 y 13 sobre el acorde dominante 7',
    musicalExamples: 'Dominantes con tensión (7b9, #9, #11, 13) en jazz avanzado, bebop y fusión.',
  },
  {
    id: 'tonos-enteros',
    name: 'Tonos Enteros',
    shortName: 'Tonos Enteros',
    category: 'pentatonicas-simetricas',
    intervals: [0, 2, 4, 6, 8, 10, 12],
    degrees: ['1', '2', '3', '#4', '#5', 'b7', '8'],
    moodTitle: 'Etérea, onírica y sin gravedad tonal',
    moodDescription:
      'Fórmula 1 - 2 - 3 - #4 - #5 - b7. Formada únicamente por tonos enteros (6 notas simétricas): borra la sensación de reposo para flotar con misterio.',
    characteristicNote: 'Solo tonos enteros (#4 y #5) — existen únicamente 2 escalas en todo el piano',
    musicalExamples: 'Dominantes aumentados (7#5), jazz impresionista (Monk, Debussy) y cine de ensueño o misterio.',
  },

  // Los 7 Modos Griegos
  {
    id: 'jonico',
    name: 'Modo Jónico',
    shortName: 'Jónico',
    category: 'modos',
    modeDegreeLabel: 'Grado I',
    intervals: [0, 2, 4, 5, 7, 9, 11, 12],
    degrees: ['1', '2', '3', '4', '5', '6', '7', '8'],
    moodTitle: 'Estable, triunfal y transparente',
    moodDescription:
      'Comparte la misma estructura de la escala mayor: ofrece máxima estabilidad tonal y sensación de llegada a casa.',
    characteristicNote: '4ª justa y 7ª mayor equilibradas',
    musicalExamples: 'Himnos, temas principales luminosos y pop clásico.',
  },
  {
    id: 'dorico',
    name: 'Modo Dórico',
    shortName: 'Dórico',
    category: 'modos',
    modeDegreeLabel: 'Grado II',
    intervals: [0, 2, 3, 5, 7, 9, 10, 12],
    degrees: ['1', '2', 'b3', '4', '5', '6', 'b7', '8'],
    moodTitle: 'Misterioso pero con ritmo funk y estilo Santana',
    moodDescription:
      'Es un modo menor con un toque de luz gracias a su sexta mayor: elegante, bailable y lleno de carácter.',
    characteristicNote: '6ª mayor sobre una base menor (el color IV7 en tono menor)',
    musicalExamples: 'Funk, rock latino (Santana), jazz modal y soul moderno.',
  },
  {
    id: 'frigio',
    name: 'Modo Frigio',
    shortName: 'Frigio',
    category: 'modos',
    modeDegreeLabel: 'Grado III',
    intervals: [0, 1, 3, 5, 7, 8, 10, 12],
    degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7', '8'],
    moodTitle: 'Exótico, español, intenso y oscuro',
    moodDescription:
      'Comienza con un semitono inmediato desde la nota raíz, desatando una tensión dramática inconfundible.',
    characteristicNote: 'b2 (segunda menor inmediata sobre la tónica)',
    musicalExamples: 'Flamenco, música española, cine de acción y metal progresivo.',
  },
  {
    id: 'lidio',
    name: 'Modo Lidio',
    shortName: 'Lidio',
    category: 'modos',
    modeDegreeLabel: 'Grado IV',
    intervals: [0, 2, 4, 6, 7, 9, 11, 12],
    degrees: ['1', '2', '3', '#4', '5', '6', '7', '8'],
    moodTitle: 'Sonido espacial y de película de fantasía',
    moodDescription:
      'Una escala mayor con la cuarta elevada (#4) que flota en el aire: soñadora, mágica y cinematográfica.',
    characteristicNote: '#4 (cuarta aumentada que elimina el peso de la gravedad)',
    musicalExamples: 'Bandas sonoras de fantasía (E.T., Los Simpson), jazz fusión y pop atmosférico.',
  },
  {
    id: 'mixolidio',
    name: 'Modo Mixolidio',
    shortName: 'Mixolidio',
    category: 'modos',
    modeDegreeLabel: 'Grado V',
    intervals: [0, 2, 4, 5, 7, 9, 10, 12],
    degrees: ['1', '2', '3', '4', '5', '6', 'b7', '8'],
    moodTitle: 'Alegre, rockero y con sabor a blues',
    moodDescription:
      'Tiene toda la energía de la escala mayor pero con una séptima menor (b7) rebelde y relajada.',
    characteristicNote: 'b7 sobre tríada mayor (el corazón del acorde dominante 7)',
    musicalExamples: 'Rock clásico, blues-rock, funk brillante y música celta.',
  },
  {
    id: 'eolico',
    name: 'Modo Eólico',
    shortName: 'Eólico',
    category: 'modos',
    modeDegreeLabel: 'Grado VI',
    intervals: [0, 2, 3, 5, 7, 8, 10, 12],
    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7', '8'],
    moodTitle: 'Épico, melancólico y narrativo',
    moodDescription:
      'Corresponde a la escala menor natural: equilibra emoción profunda con un pulso épico muy versátil.',
    characteristicNote: 'b6 (sexta menor expresiva)',
    musicalExamples: 'Rock épico, pop cinematográfico, corridos y bandas sonoras.',
  },
  {
    id: 'locrio',
    name: 'Modo Locrio',
    shortName: 'Locrio',
    category: 'modos',
    modeDegreeLabel: 'Grado VII',
    intervals: [0, 1, 3, 5, 6, 8, 10, 12],
    degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7', '8'],
    moodTitle: 'Suspenso inquietante e inestabilidad total',
    moodDescription:
      'El único modo sin quinta justa: su quinta disminuida (b5) genera misterio extremo y tensión cinematográfica.',
    characteristicNote: 'b2 y b5 (tritono directo desde la nota raíz)',
    musicalExamples: 'Bandas sonoras de suspenso, jazz sobre acordes m7b5 y metal técnico.',
  },

  // Jazz Avanzado (Modos de Menor Melódica y Menor Armónica)
  {
    id: 'lidio-aumentado',
    name: 'Lidio Aumentado',
    shortName: 'Lidio Aumentado',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'III Menor Melódica',
    intervals: [0, 2, 4, 6, 8, 9, 11, 12],
    degrees: ['1', '2', '3', '#4', '#5', '6', '7', '8'],
    moodTitle: 'Etéreo, onírico y cinematográfico',
    moodDescription:
      'Tercer modo de la Menor Melódica: combina 4ª aumentada (#4) y 5ª aumentada (#5) sobre tónica mayor.',
    characteristicNote: '#4 y #5 juntas — genera el acorde Maj7#5',
    musicalExamples: 'Jazz contemporáneo, cine fantástico y rearmonización de acordes Maj7.',
  },
  {
    id: 'lidio-dominante',
    name: 'Lidio Dominante',
    shortName: 'Lidio Dominante',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'IV Menor Melódica',
    intervals: [0, 2, 4, 6, 7, 9, 10, 12],
    degrees: ['1', '2', '3', '#4', '5', '6', 'b7', '8'],
    moodTitle: 'Brillante, jazzístico y sin notas a evitar',
    moodDescription:
      'Cuarto modo de la Menor Melódica: dominante con #11 limpia ideal para sustitutos tritonales.',
    characteristicNote: '#4 (#11) sobre dominante 7 — acorde 7#11 / 13#11',
    musicalExamples: 'Sustitutos tritonales (bII7), jazz fusión, funk avanzado y TV/cine.',
  },
  {
    id: 'mixolidio-b6',
    name: 'Mixolidio b6',
    shortName: 'Mixolidio b6',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'V Menor Melódica',
    intervals: [0, 2, 4, 5, 7, 8, 10, 12],
    degrees: ['1', '2', '3', '4', '5', 'b6', 'b7', '8'],
    moodTitle: 'Nostálgico, cálido y romántico',
    moodDescription:
      'Quinto modo de la Menor Melódica: dominante mayor con sexta menor (b13) de gran carga emotiva.',
    characteristicNote: 'b6 (b13) junto a la 3ª mayor — acorde V7b13',
    musicalExamples: 'Bolero jazz, dominantes hacia menor y cine romántico.',
  },
  {
    id: 'locrio-nat2',
    name: 'Locrio #2',
    shortName: 'Locrio #2',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'VI Menor Melódica',
    intervals: [0, 2, 3, 5, 6, 8, 10, 12],
    degrees: ['1', '2', 'b3', '4', 'b5', 'b6', 'b7', '8'],
    moodTitle: 'Semidisminuido elegante y moderno',
    moodDescription:
      'Sexto modo de la Menor Melódica: eleva la 2ª a natural (9ª) para suavizar el acorde m7b5.',
    characteristicNote: '9ª natural sobre m7b5 — elimina la fricción de la b9',
    musicalExamples: 'Acordes iiø7 en cadencias II–V–i menores de jazz moderno y bossa nova.',
  },
  {
    id: 'alterado',
    name: 'Alterado / Superlocrio',
    shortName: 'Alterado',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'VII Menor Melódica',
    intervals: [0, 1, 3, 4, 6, 8, 10, 12],
    degrees: ['1', 'b2', '#2', '3', 'b5', 'b6', 'b7', '8'],
    moodTitle: 'Máxima tensión dominante resuelta',
    moodDescription:
      'Séptimo modo de la Menor Melódica: contiene todas las alteraciones (b9, #9, b5/#11, b13) sobre un dominante.',
    characteristicNote: 'b9, #9, #11 y b13 simultáneas — acorde 7alt',
    musicalExamples: 'Dominantes V7alt en jazz bebop, góspel y rearmonización avanzada.',
  },
  {
    id: 'frigio-dominante',
    name: 'Frigio Dominante',
    shortName: 'Frigio Dominante',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'V Menor Armónica',
    intervals: [0, 1, 4, 5, 7, 8, 10, 12],
    degrees: ['1', 'b2', '3', '4', '5', 'b6', 'b7', '8'],
    moodTitle: 'Flamenco, apasionado y oriental',
    moodDescription:
      'Quinto modo de la Menor Armónica: une 2ª menor (b9) con 3ª mayor natural y b6 (b13).',
    characteristicNote: 'Salto de T+S entre b2 y 3ª mayor — acorde V7b9b13',
    musicalExamples: 'Flamenco, salsa clásica, bolero, música árabe y V7b9 en jazz menor.',
  },
  {
    id: 'lidio-sharp2',
    name: 'Lidio #2',
    shortName: 'Lidio #2',
    category: 'jazz-avanzado',
    modeDegreeLabel: 'VI Menor Armónica',
    intervals: [0, 3, 4, 6, 7, 9, 11, 12],
    degrees: ['1', '#2', '3', '#4', '5', '6', '7', '8'],
    moodTitle: 'Exótico, místico y brillante',
    moodDescription:
      'Sexto modo de la Menor Armónica: eleva la 2ª (#2) y la 4ª (#4) sobre un acorde Maj7.',
    characteristicNote: '#2 y #4 combinadas — sonoridad mística de cine',
    musicalExamples: 'Jazz modal moderno, bandas sonoras y acordes bVIMaj7 en tonalidad menor.',
  },
];

export interface ScaleStepTransition {
  fromNote: VoicedNote;
  toNote: VoicedNote;
  semitones: number;
  code: StepCode;
  labelSpanish: string;
}

export interface ComputedScale {
  definition: ScaleDefinition;
  rootLabel: string;
  rootSpanish: string;
  notes: VoicedNote[];
  steps: ScaleStepTransition[];
  formulaString: string;
}

export interface StackingSlot {
  positionNumber: number; // 1..13
  note: VoicedNote;
  isStacked: boolean; // true = Apilada (1, 3, 5, 7, 9, 11, 13), false = Saltada (2, 4, 6, 8, 10, 12)
  chordRoleLabel: string; // e.g., '1', 'b3', '5', '7', '9', '11', 'b13' or 'se salta'
}

export interface ChordLevelVariant {
  symbol: string;
  nameSpanish: string;
  formula: string;
  notes: VoicedNote[];
  stackingSlots: StackingSlot[];
}

export interface HarmonicFieldChord {
  degreeIndex: number; // 0..6
  romanNumeral: string;
  functionType: HarmonicFunctionType;
  functionLabel: string;
  levels: Record<ChordStackLevelId, ChordLevelVariant>;
}

export function semitonesToStep(semitones: number): { code: StepCode; labelSpanish: string } {
  if (semitones === 1) {
    return { code: 'S', labelSpanish: 'Semitono' };
  }
  if (semitones === 3) {
    return { code: 'T+S', labelSpanish: 'Tono y Medio' };
  }
  return { code: 'T', labelSpanish: 'Tono' };
}

export function computeScale(rootId: string, scaleId: string): ComputedScale {
  const root = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];
  const definition = SCALES.find((s) => s.id === scaleId) ?? SCALES[0];

  const startOctaveOffset = root.pitchClass <= 5 ? 12 : 0;
  const baseMidi = KEYBOARD_START_MIDI + startOctaveOffset + root.pitchClass;

  const notes: VoicedNote[] = definition.intervals.map((semitones, index) => {
    const midi = baseMidi + semitones;
    const degree = definition.degrees[index];
    const forced = index === 0 || index === definition.intervals.length - 1 ? root.label : undefined;
    const stepPreferFlats = degree.includes('#')
      ? false
      : degree.includes('b')
        ? true
        : root.preferFlats;
    const note = buildVoicedNote(midi, degree, stepPreferFlats, forced);
    if (definition.blueNoteIndex === index) {
      return { ...note, isBlueNote: true };
    }
    return note;
  });

  const steps: ScaleStepTransition[] = [];
  for (let i = 0; i < notes.length - 1; i++) {
    const semitones = notes[i + 1].midi - notes[i].midi;
    const info = semitonesToStep(semitones);
    steps.push({
      fromNote: notes[i],
      toNote: notes[i + 1],
      semitones,
      code: info.code,
      labelSpanish: info.labelSpanish,
    });
  }

  return {
    definition,
    rootLabel: root.label,
    rootSpanish: root.spanish,
    notes,
    steps,
    formulaString: steps.map((s) => s.code).join(' - '),
  };
}

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];

const FUNCTION_LABELS: Record<HarmonicFunctionType, string> = {
  tonica: 'Tónica (Reposo)',
  subdominante: 'Subdominante (Movimiento)',
  dominante: 'Dominante (Tensión)',
};

function getHarmonicFunction(scaleId: string, degreeIdx: number): HarmonicFunctionType {
  if (scaleId === 'frigio') {
    if (degreeIdx === 0 || degreeIdx === 2 || degreeIdx === 5) return 'tonica';
    if (degreeIdx === 1 || degreeIdx === 6) return 'dominante';
    return 'subdominante';
  }
  if (scaleId === 'lidio') {
    if (degreeIdx === 0 || degreeIdx === 2 || degreeIdx === 5) return 'tonica';
    if (degreeIdx === 1 || degreeIdx === 3) return 'subdominante';
    return 'dominante';
  }
  if (scaleId === 'mixolidio') {
    if (degreeIdx === 0 || degreeIdx === 5) return 'tonica';
    if (degreeIdx === 3 || degreeIdx === 1) return 'subdominante';
    if (degreeIdx === 4 || degreeIdx === 6 || degreeIdx === 2) return 'dominante';
  }
  if (scaleId === 'locrio') {
    if (degreeIdx === 0) return 'tonica';
    if (degreeIdx === 1 || degreeIdx === 4) return 'dominante';
    return 'subdominante';
  }

  if (degreeIdx === 0 || degreeIdx === 2 || degreeIdx === 5) return 'tonica';
  if (degreeIdx === 1 || degreeIdx === 3) return 'subdominante';
  return 'dominante';
}

function getIntervalRoleLabel(slotIdx: number, semitonesFromRoot: number): string {
  switch (slotIdx) {
    case 0:
      return '1';
    case 2:
      return semitonesFromRoot === 3 ? 'b3' : semitonesFromRoot === 5 ? '4' : '3';
    case 4:
      return semitonesFromRoot === 6 ? 'b5' : semitonesFromRoot === 8 ? '#5' : '5';
    case 6:
      return semitonesFromRoot === 9 ? 'bb7' : semitonesFromRoot === 10 ? 'b7' : '7';
    case 8:
      return semitonesFromRoot === 13 ? 'b9' : semitonesFromRoot === 15 ? '#9' : '9';
    case 10:
      return semitonesFromRoot === 16 ? 'b11' : semitonesFromRoot === 18 ? '#11' : '11';
    case 12:
      return semitonesFromRoot === 20 ? 'b13' : semitonesFromRoot === 22 ? '#13' : '13';
    default:
      return '';
  }
}

function classifyTriadBase(thirdSemi: number, fifthSemi: number): {
  suffix: string;
  romanModifier: string;
  isMajorBase: boolean;
  spanish: string;
} {
  if (thirdSemi === 4 && fifthSemi === 7) {
    return { suffix: '', romanModifier: '', isMajorBase: true, spanish: 'Mayor' };
  }
  if (thirdSemi === 3 && fifthSemi === 7) {
    return { suffix: 'm', romanModifier: '', isMajorBase: false, spanish: 'Menor' };
  }
  if (thirdSemi === 3 && fifthSemi === 6) {
    return { suffix: '°', romanModifier: '°', isMajorBase: false, spanish: 'Disminuido' };
  }
  if (thirdSemi === 4 && fifthSemi === 8) {
    return { suffix: '+', romanModifier: '+', isMajorBase: true, spanish: 'Aumentado' };
  }
  return { suffix: '', romanModifier: '', isMajorBase: true, spanish: 'Tríada' };
}

function nameExtendedChord(
  rootDisplay: string,
  rootSpanish: string,
  semis: {
    third: number;
    fifth: number;
    seventh: number;
    ninth: number;
    eleventh: number;
    thirteenth: number;
  },
  level: ChordStackLevelId
): { symbol: string; nameSpanish: string } {
  const { third, fifth, seventh, ninth, eleventh, thirteenth } = semis;
  const triad = classifyTriadBase(third, fifth);

  if (level === 'triadas') {
    return {
      symbol: `${rootDisplay}${triad.suffix}`,
      nameSpanish: `${rootSpanish} ${triad.spanish}`,
    };
  }

  const isMaj3 = third === 4;
  const isMin3 = third === 3;
  const isPerf5 = fifth === 7;
  const isDim5 = fifth === 6;
  const isAug5 = fifth === 8;
  const isMaj7 = seventh === 11;
  const isMin7 = seventh === 10;
  const isDim7 = seventh === 9;

  // Alteration descriptors for extensions (9, 11, 13)
  const nineTag = ninth === 13 ? 'b9' : ninth === 15 ? '#9' : '';
  const elevenTag = eleventh === 18 ? '#11' : eleventh === 16 ? 'b11' : '';
  const thirteenTag = thirteenth === 20 ? 'b13' : '';

  const extNum =
    level === 'septimas'
      ? '7'
      : level === 'novenas'
        ? '9'
        : level === 'oncenas'
          ? '11'
          : '13';

  const extSpanish =
    level === 'septimas'
      ? 'con 7ª'
      : level === 'novenas'
        ? 'con 9ª'
        : level === 'oncenas'
          ? 'con 11ª'
          : 'con 13ª';

  const formatAlts = (list: string[]) => {
    const clean = list.filter(Boolean);
    return clean.length > 0 ? `(${clean.join(',')})` : '';
  };

  // 1. Menor con Séptima Mayor: Cm(Maj7) -> Cm(Maj9) -> Cm(Maj11) -> Cm(Maj13)
  if (isMin3 && isPerf5 && isMaj7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}m(Maj7)`, nameSpanish: `${rootSpanish} Menor (7ª Mayor)` };
    }
    if (level === 'novenas') {
      return {
        symbol: nineTag ? `${rootDisplay}m(Maj7,${nineTag})` : `${rootDisplay}m(Maj9)`,
        nameSpanish: `${rootSpanish} Menor (9ª Mayor)`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}m(Maj11)`,
        nameSpanish: `${rootSpanish} Menor (11ª Mayor)`,
      };
    }
    return {
      symbol: `${rootDisplay}m(Maj13)`,
      nameSpanish: `${rootSpanish} Menor (13ª Mayor)`,
    };
  }

  // 2. Mayor con Séptima Mayor: CMaj7 -> CMaj9 -> CMaj11 -> CMaj13
  if (isMaj3 && isPerf5 && isMaj7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}Maj7`, nameSpanish: `${rootSpanish} Séptima Mayor` };
    }
    if (level === 'novenas') {
      return {
        symbol: `${rootDisplay}Maj9${formatAlts([nineTag])}`,
        nameSpanish: `${rootSpanish} Mayor ${extSpanish}`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}Maj11${formatAlts([nineTag, elevenTag])}`,
        nameSpanish: `${rootSpanish} Mayor ${extSpanish}`,
      };
    }
    return {
      symbol: `${rootDisplay}Maj13${formatAlts([nineTag, elevenTag, thirteenTag])}`,
      nameSpanish: `${rootSpanish} Mayor ${extSpanish}`,
    };
  }

  // 3. Aumentado con Séptima Mayor: EbMaj7#5 -> EbMaj9#5 -> EbMaj11#5 -> EbMaj13#5
  if (isMaj3 && isAug5 && isMaj7) {
    const alts =
      level === 'septimas'
        ? []
        : level === 'novenas'
          ? [nineTag]
          : level === 'oncenas'
            ? [nineTag, elevenTag]
            : [nineTag, elevenTag, thirteenTag];
    return {
      symbol: `${rootDisplay}Maj${extNum}#5${formatAlts(alts)}`,
      nameSpanish: `${rootSpanish} Aumentado ${extSpanish}`,
    };
  }

  // 4. Dominante: G7 -> G9 -> G11 -> G13 (con b9/#9/#11/b13 si aplica)
  if (isMaj3 && isPerf5 && isMin7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}7`, nameSpanish: `${rootSpanish} Dominante 7` };
    }
    if (level === 'novenas') {
      return {
        symbol: nineTag ? `${rootDisplay}7(${nineTag})` : `${rootDisplay}9`,
        nameSpanish: `${rootSpanish} Dominante ${extSpanish}`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}11${formatAlts([nineTag, elevenTag])}`,
        nameSpanish: `${rootSpanish} Dominante ${extSpanish}`,
      };
    }
    return {
      symbol: `${rootDisplay}13${formatAlts([nineTag, elevenTag, thirteenTag])}`,
      nameSpanish: `${rootSpanish} Dominante ${extSpanish}`,
    };
  }

  // 5. Dominante Aumentado: 7#5 -> 9#5 -> 11#5 -> 13#5
  if (isMaj3 && isAug5 && isMin7) {
    const alts =
      level === 'septimas'
        ? []
        : level === 'novenas'
          ? [nineTag]
          : level === 'oncenas'
            ? [nineTag, elevenTag]
            : [nineTag, elevenTag, thirteenTag];
    return {
      symbol: `${rootDisplay}${extNum}#5${formatAlts(alts)}`,
      nameSpanish: `${rootSpanish} Dominante Aumentado ${extSpanish}`,
    };
  }

  // 6. Menor con Séptima Menor: Dm7 -> Dm9 -> Dm11 -> Dm13
  if (isMin3 && isPerf5 && isMin7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}m7`, nameSpanish: `${rootSpanish} Menor 7` };
    }
    if (level === 'novenas') {
      return {
        symbol: nineTag ? `${rootDisplay}m7(${nineTag})` : `${rootDisplay}m9`,
        nameSpanish: `${rootSpanish} Menor ${extSpanish}`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}m11${formatAlts([nineTag, elevenTag])}`,
        nameSpanish: `${rootSpanish} Menor ${extSpanish}`,
      };
    }
    return {
      symbol: `${rootDisplay}m13${formatAlts([nineTag, elevenTag, thirteenTag])}`,
      nameSpanish: `${rootSpanish} Menor ${extSpanish}`,
    };
  }

  // 7. Semidisminuido: Dm7b5 -> Dm9b5 -> Dm11b5 -> Dm13b5
  if (isMin3 && isDim5 && isMin7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}m7b5`, nameSpanish: `${rootSpanish} Semidisminuido` };
    }
    if (level === 'novenas') {
      return {
        symbol: nineTag ? `${rootDisplay}m7b5(${nineTag})` : `${rootDisplay}m9b5`,
        nameSpanish: `${rootSpanish} Semidisminuido ${extSpanish}`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}m11b5${formatAlts([nineTag, elevenTag])}`,
        nameSpanish: `${rootSpanish} Semidisminuido ${extSpanish}`,
      };
    }
    return {
      symbol: `${rootDisplay}m13b5${formatAlts([nineTag, elevenTag, thirteenTag])}`,
      nameSpanish: `${rootSpanish} Semidisminuido ${extSpanish}`,
    };
  }

  // 8. Disminuido Completo: B°7 -> B°9 -> B°11 -> B°13
  if (isMin3 && isDim5 && isDim7) {
    if (level === 'septimas') {
      return { symbol: `${rootDisplay}°7`, nameSpanish: `${rootSpanish} Disminuido 7` };
    }
    if (level === 'novenas') {
      return {
        symbol: nineTag ? `${rootDisplay}°7(${nineTag})` : `${rootDisplay}°9`,
        nameSpanish: `${rootSpanish} Disminuido ${extSpanish}`,
      };
    }
    if (level === 'oncenas') {
      return {
        symbol: `${rootDisplay}°11${formatAlts([nineTag, elevenTag])}`,
        nameSpanish: `${rootSpanish} Disminuido ${extSpanish}`,
      };
    }
    return {
      symbol: `${rootDisplay}°13${formatAlts([nineTag, elevenTag, thirteenTag])}`,
      nameSpanish: `${rootSpanish} Disminuido ${extSpanish}`,
    };
  }

  return {
    symbol: `${rootDisplay}${extNum}`,
    nameSpanish: `${rootSpanish} ${extSpanish}`,
  };
}

function fitMidiShiftToKeyboard(notes: VoicedNote[]): number {
  let shift = 0;
  let maxMidi = Math.max(...notes.map((n) => n.midi));
  let minMidi = Math.min(...notes.map((n) => n.midi));
  while (maxMidi > KEYBOARD_END_MIDI && minMidi - 12 >= KEYBOARD_START_MIDI) {
    shift -= 12;
    maxMidi -= 12;
    minMidi -= 12;
  }
  return shift;
}

function applyMidiShift(note: VoicedNote, shift: number): VoicedNote {
  if (shift === 0) return note;
  const shifted = note.midi + shift;
  return {
    ...note,
    midi: shifted,
    octave: Math.floor(shifted / 12) - 1,
    toneName: midiToToneName(shifted),
  };
}

function buildDiatonicStackVariants(
  baseMidi: number,
  pitchOffsets: number[],
  scaleSpellings: VoicedNote[],
  degreeIndex: number,
  preferFlats: boolean
): {
  levels: Record<ChordStackLevelId, ChordLevelVariant>;
  romanModifier: string;
  isMajorBase: boolean;
} {
  // Build 13 consecutive scale tones starting on degreeIndex: positions 0..12 (1st through 13th)
  const thirteenScaleNotes: VoicedNote[] = [];
  const rootMidi = baseMidi + pitchOffsets[degreeIndex];

  for (let step = 0; step < 13; step++) {
    const targetIdx = degreeIndex + step;
    const octaveShift = Math.floor(targetIdx / 7) * 12;
    const wrappedIdx = targetIdx % 7;
    const midi = baseMidi + pitchOffsets[wrappedIdx] + octaveShift;
    const spelling = scaleSpellings[wrappedIdx];
    const isOddStackPosition = step % 2 === 0; // 0(1), 2(3), 4(5), 6(7), 8(9), 10(11), 12(13)
    const roleLabel = isOddStackPosition
      ? getIntervalRoleLabel(step, midi - rootMidi)
      : `${step + 1}ª`;

    thirteenScaleNotes.push(buildVoicedNote(midi, roleLabel, preferFlats, spelling.displayName));
  }

  const semis = {
    third: thirteenScaleNotes[2].midi - rootMidi,
    fifth: thirteenScaleNotes[4].midi - rootMidi,
    seventh: thirteenScaleNotes[6].midi - rootMidi,
    ninth: thirteenScaleNotes[8].midi - rootMidi,
    eleventh: thirteenScaleNotes[10].midi - rootMidi,
    thirteenth: thirteenScaleNotes[12].midi - rootMidi,
  };

  const triadBase = classifyTriadBase(semis.third, semis.fifth);
  const rootSpelling = scaleSpellings[degreeIndex];

  // Shift consistently based on full 13th span so all 5 levels share the exact same root octave on the piano!
  const fullChordRaw = [0, 2, 4, 6, 8, 10, 12].map((idx) => thirteenScaleNotes[idx]);
  const octaveShift = fitMidiShiftToKeyboard(fullChordRaw);
  const shiftedThirteen = thirteenScaleNotes.map((n) => applyMidiShift(n, octaveShift));

  const buildLevel = (levelId: ChordStackLevelId, maxStepIndex: number): ChordLevelVariant => {
    const { symbol, nameSpanish } = nameExtendedChord(
      rootSpelling.displayName,
      rootSpelling.spanishName,
      semis,
      levelId
    );

    const stackedNotes: VoicedNote[] = [];
    const stackingSlots: StackingSlot[] = [];

    for (let s = 0; s <= maxStepIndex; s++) {
      const isStacked = s % 2 === 0;
      const noteObj = shiftedThirteen[s];
      if (isStacked) {
        stackedNotes.push(noteObj);
      }
      stackingSlots.push({
        positionNumber: s + 1,
        note: noteObj,
        isStacked,
        chordRoleLabel: isStacked ? noteObj.degree : 'se salta',
      });
    }

    return {
      symbol,
      nameSpanish,
      formula: stackedNotes.map((n) => n.degree).join(' - '),
      notes: stackedNotes,
      stackingSlots,
    };
  };

  return {
    levels: {
      triadas: buildLevel('triadas', 4), // 1, (2), 3, (4), 5
      septimas: buildLevel('septimas', 6), // 1..(6)..7
      novenas: buildLevel('novenas', 8), // 1..(8)..9
      oncenas: buildLevel('oncenas', 10), // 1..(10)..11
      trecenas: buildLevel('trecenas', 12), // 1..(12)..13
    },
    romanModifier: triadBase.romanModifier,
    isMajorBase: triadBase.isMajorBase,
  };
}

export function computeHarmonicField(rootId: string, scaleId: string): HarmonicFieldChord[] {
  const root = ROOT_OPTIONS.find((r) => r.id === rootId) ?? ROOT_OPTIONS[0];

  // For Blues (6 notes) we build the 7-note Blues-Mixolydian parent diatonic framework with classic Blues dominant flavors
  // so every degree (I al VII) supports all 5 tertian stacking levels cleanly!
  if (scaleId === 'blues') {
    const baseMidi = KEYBOARD_START_MIDI + root.pitchClass;
    const bluesParentOffsets = [0, 2, 3, 5, 7, 9, 10]; // Dorian/Blues-minor parent for b3, 4, 5, 6, b7
    const bluesMajorMixOffsets = [0, 2, 4, 5, 7, 9, 10]; // Mixolydian parent for I7, IV9, V7 blues dominance
    const preferFlats = true;

    const bluesSpecs: {
      offset: number;
      roman: string;
      fn: HarmonicFunctionType;
      useMixolydian: boolean;
      forcedDegreeOffset?: number;
      isBlueDim?: boolean;
    }[] = [
      { offset: 0, roman: 'I7', fn: 'tonica', useMixolydian: true },
      { offset: 3, roman: 'bIII', fn: 'tonica', useMixolydian: false },
      { offset: 5, roman: 'IV7', fn: 'subdominante', useMixolydian: true },
      { offset: 6, roman: '#IV°', fn: 'subdominante', useMixolydian: false, isBlueDim: true },
      { offset: 7, roman: 'V7', fn: 'dominante', useMixolydian: true },
      { offset: 8, roman: 'bVI', fn: 'subdominante', useMixolydian: false },
      { offset: 10, roman: 'bVII', fn: 'dominante', useMixolydian: true },
    ];

    return bluesSpecs.map((spec, idx) => {
      // Create a tailored 7-note diatonic ladder rooted on this Blues chord's pitch so stacking 1-3-5-7-9-11-13 is authentic!
      const localLadder = spec.isBlueDim
        ? [0, 1, 3, 5, 6, 8, 9] // Diminished/Locrian passing ladder for #IV° (Blue Note)
        : spec.useMixolydian
          ? bluesMajorMixOffsets // Dominant 1 - 2 - 3 - 4 - 5 - 6 - b7 (gives 7 -> 9 -> 11 -> 13!)
          : [0, 2, 4, 5, 7, 9, 11]; // Major/Lydian warmth for bIII and bVI

      const localBaseMidi = baseMidi + spec.offset;
      const localPreferFlats = spec.isBlueDim ? false : preferFlats;
      const localSpellings = localLadder.map((st, sIdx) =>
        buildVoicedNote(localBaseMidi + st, `${sIdx + 1}`, localPreferFlats)
      );

      const built = buildDiatonicStackVariants(
        localBaseMidi,
        localLadder,
        localSpellings,
        0,
        localPreferFlats
      );

      // Keep bluesParentOffsets referenced cleanly if needed
      void bluesParentOffsets;

      return {
        degreeIndex: idx,
        romanNumeral: spec.roman,
        functionType: spec.fn,
        functionLabel: FUNCTION_LABELS[spec.fn],
        levels: built.levels,
      };
    });
  }

  // Symmetrical scales (6 or 8 notes) do not form a 7-degree diatonic harmonic field
  if (
    scaleId === 'disminuida-ts' ||
    scaleId === 'disminuida-st' ||
    scaleId === 'tonos-enteros'
  ) {
    return [];
  }

  // For Pentatonic scales (5 notes): inherit the complete 7-degree diatonic harmonic field of their parent scale
  const effectiveScaleId =
    scaleId === 'pentatonica-mayor'
      ? 'mayor'
      : scaleId === 'pentatonica-menor'
        ? 'menor-natural'
        : scaleId;

  const parentDef = SCALES.find((s) => s.id === effectiveScaleId) ?? SCALES[0];
  const pitchOffsets = parentDef.intervals.slice(0, 7);
  const scaleDegrees = parentDef.degrees.slice(0, 7);

  const baseMidi = KEYBOARD_START_MIDI + root.pitchClass;

  const preferFlats =
    root.preferFlats ||
    [
      'menor-natural',
      'menor-armonica',
      'menor-melodica',
      'dorico',
      'frigio',
      'eolico',
      'locrio',
    ].includes(effectiveScaleId);

  const scaleSpellings = pitchOffsets.map((offset, idx) => {
    const degreeLabel = scaleDegrees[idx];
    const forced = idx === 0 ? root.label : undefined;
    return buildVoicedNote(baseMidi + offset, degreeLabel, preferFlats, forced);
  });

  return pitchOffsets.map((_, i) => {
    const built = buildDiatonicStackVariants(
      baseMidi,
      pitchOffsets,
      scaleSpellings,
      i,
      preferFlats
    );

    const degreeText = scaleDegrees[i];
    const prefix = degreeText.startsWith('b') ? 'b' : degreeText.startsWith('#') ? '#' : '';
    const romanBase = built.isMajorBase ? ROMAN_UPPER[i] : ROMAN_LOWER[i];
    const romanNumeral = `${prefix}${romanBase}${built.romanModifier}`;
    const functionType = getHarmonicFunction(effectiveScaleId, i);

    return {
      degreeIndex: i,
      romanNumeral,
      functionType,
      functionLabel: FUNCTION_LABELS[functionType],
      levels: built.levels,
    };
  });
}
