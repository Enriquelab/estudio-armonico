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

export function getCadenceKeyRoot(keyId: string): RootNoteOption {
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

function preferFlatsForRoot(pc: number, biasFlats: boolean): boolean {
  const norm = mod12(pc);
  if (norm === 1 || norm === 3 || norm === 5 || norm === 8 || norm === 10) return true;
  if (norm === 6) return biasFlats;
  return false;
}

interface ChordToneSpec {
  semitones: number;
  letterSteps: number;
  degree: string;
  preferFlatHint?: boolean;
}

function buildVoicedChord(
  rootName: string,
  rootPc: number,
  quality: 'maj7' | 'm7' | 'dom7',
  preferFlats: boolean
): { symbol: string; notes: VoicedNote[] } {
  const baseMidi = KEYBOARD_START_MIDI + mod12(rootPc);
  const baseChar = rootName[0] as BaseLetter;
  const rootLetterIdx = LETTERS.indexOf(baseChar);

  const specsByQuality: Record<typeof quality, { suffix: string; specs: ChordToneSpec[] }> = {
    maj7: {
      suffix: 'maj7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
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
    dom7: {
      suffix: '7',
      specs: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlatHint: true },
      ],
    },
  };

  const entry = specsByQuality[quality];
  const notes = entry.specs.map((spec, idx) => {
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
          : preferFlats;
    const displayName = spellForLetter(targetLetter, mod12(midi), fallbackFlat);
    return buildVoicedNote(midi, spec.degree, fallbackFlat, displayName);
  });

  return {
    symbol: `${rootName}${entry.suffix}`,
    notes,
  };
}

// ============================================================================
// TIPOS DE CADENCIAS FORMALES Y ANÁLISIS NOTA POR NOTA
// ============================================================================

export type CadenceCategoryId = 'autentica' | 'plagal' | 'media' | 'rota';

export interface VoiceMovementRow {
  voiceLabel: string;
  fromNote: VoicedNote;
  toNote: VoicedNote;
  motionType: 'Resolución ½ tono' | 'Nota común' | 'Grado conjunto' | 'Salto del bajo' | 'Tensión abierta';
  explanation: string;
}

export interface CadenceChordStep {
  roman: string;
  symbol: string;
  functionRole: string;
  notes: VoicedNote[];
}

export interface CadenceVariantDetail {
  variantId: string;
  variantLabel: string;
  romanFormula: string;
  symbolFormula: string;
  emotionalEffect: string;
  deepAnalysis: string;
  commonToneSummary: string;
  chords: CadenceChordStep[];
  voiceMovements: VoiceMovementRow[];
}

export interface CadenceCardBlueprint {
  id: CadenceCategoryId;
  orderNumber: string;
  title: string;
  punctuationMark: string;
  punctuationName: string;
  closureStrength: string;
  headlineSummary: string;
  pedagogicalDeepDive: string;
  musicalExamples: string;
  variants: CadenceVariantDetail[];
}

export interface CadencesLabAnalysis {
  keyRoot: RootNoteOption;
  tonicChord: CadenceChordStep;
  leadingToneNote: VoicedNote;
  fourthDegreeNote: VoicedNote;
  tritoneSummary: string;
  cadences: CadenceCardBlueprint[];
}

export interface PedagogicalPillar {
  title: string;
  sourceLabel: string;
  body: string;
}

export const CADENCE_PEDAGOGICAL_PILLARS: PedagogicalPillar[] = [
  {
    title: 'La Puntuación Armónica del Discurso Musical',
    sourceLabel: 'Claudio Gabis · César A. de la Cerda',
    body: 'Así como un texto necesita comas, puntos, dos puntos y signos de interrogación para respirar y transmitir sentido, la música utiliza las cadencias para articular frases. Una cadencia es el encadenamiento de acordes que cierra, suspende o desvía una idea musical: define si la frase descansa definitivamente en casa, queda en suspenso esperando una respuesta o gira de forma inesperada para abrir una nueva emoción.',
  },
  {
    title: 'El Motor del Tritono y la Fuerza Magnética de la Sensible',
    sourceLabel: 'Berklee Harmony · Armonía Funcional',
    body: 'La tensión direccional de la tonalidad mayor nace de dos puntos críticos de semitono separados por un tritono: el 7º grado (la sensible, que pide subir medio tono hacia la tónica) y el 4º grado (la séptima del acorde V7, que pide bajar medio tono hacia la 3ª de la tónica). Cuando ambos resuelven a la vez sobre Imaj7 obtenemos la Cadencia Auténtica; cuando se quedan suspendidos sin resolver escuchamos la Cadencia Media; y cuando resuelven sobre otro acorde que comparte esas notas nace la Cadencia Rota o Engañosa.',
  },
  {
    title: 'Cómo Escuchar y Reconocer Cada Cadencia de Oído',
    sourceLabel: 'Dick Grove · Entrenamiento Auditivo Funcional',
    body: 'Para distinguir las cuatro cadencias sin dudar, atiende dos señales simultáneas: el movimiento del bajo y el grado de reposo final. Si el bajo cae una quinta justa cerrando toda la tensión, es Auténtica; si el cierre es cálido y sereno sin tensión previa de dominante, es Plagal; si la frase queda abierta y tensa pidiendo continuación, es Media; y si sientes el empuje del dominante pero la llegada sorprende desviándose hacia un color menor melancólico o mayor épico, es Rota o Engañosa.',
  },
];

function findChordToneByPc(notes: VoicedNote[], targetPc: number): VoicedNote {
  return notes.find((n) => mod12(n.midi) === mod12(targetPc)) ?? notes[0];
}

export function computeCadencesLab(keyId: string): CadencesLabAnalysis {
  const keyRoot = getCadenceKeyRoot(keyId);
  const scale = spellMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);

  const I_maj7 = buildVoicedChord(scale[0].name, scale[0].pc, 'maj7', pf);
  const ii_m7 = buildVoicedChord(scale[1].name, scale[1].pc, 'm7', pf);
  const IV_maj7 = buildVoicedChord(scale[3].name, scale[3].pc, 'maj7', pf);
  const V_7 = buildVoicedChord(scale[4].name, scale[4].pc, 'dom7', pf);
  const vi_m7 = buildVoicedChord(scale[5].name, scale[5].pc, 'm7', pf);

  // bVImaj7 (borrowed from parallel Aeolian for modal deceptive resolution V7 -> bVImaj7)
  const bVIPc = mod12(keyRoot.pitchClass + 8);
  const bVILetter = LETTERS[(rootLetterIdx + 5) % 7];
  const bVIName = spellForLetter(bVILetter, bVIPc, true);
  const bVIPreferFlats = bVIName.includes('b') || preferFlatsForRoot(bVIPc, true);
  const bVI_maj7 = buildVoicedChord(bVIName, bVIPc, 'maj7', bVIPreferFlats);

  const tonicNote = I_maj7.notes[0];
  const thirdNote = I_maj7.notes[1];
  const fifthNote = I_maj7.notes[2];
  const leadingToneNote = findChordToneByPc(V_7.notes, scale[6].pc); // 3rd of V7 = 7th scale degree
  const fourthDegreeNote = findChordToneByPc(V_7.notes, scale[3].pc); // b7 of V7 = 4th scale degree
  const secondDegreeNote = findChordToneByPc(V_7.notes, scale[1].pc); // 5th of V7 = 2nd scale degree

  const tonicStep: CadenceChordStep = {
    roman: 'Imaj7',
    symbol: I_maj7.symbol,
    functionRole: 'Tónica · Centro de reposo',
    notes: I_maj7.notes,
  };

  const domStep: CadenceChordStep = {
    roman: 'V7',
    symbol: V_7.symbol,
    functionRole: 'Dominante · Máxima tensión (contiene el tritono)',
    notes: V_7.notes,
  };

  const subIVStep: CadenceChordStep = {
    roman: 'IVmaj7',
    symbol: IV_maj7.symbol,
    functionRole: 'Subdominante principal · Apertura luminosa',
    notes: IV_maj7.notes,
  };

  const subIIStep: CadenceChordStep = {
    roman: 'ii-7',
    symbol: ii_m7.symbol,
    functionRole: 'Subdominante relativo · Preparación hacia V7',
    notes: ii_m7.notes,
  };

  const viStep: CadenceChordStep = {
    roman: 'vi-7',
    symbol: vi_m7.symbol,
    functionRole: 'Relativo de Tónica · Giro dramático menor',
    notes: vi_m7.notes,
  };

  const bVIStep: CadenceChordStep = {
    roman: 'bVImaj7',
    symbol: bVI_maj7.symbol,
    functionRole: 'Intercambio Modal (Eólico) · Giro épico/cinematográfico',
    notes: bVI_maj7.notes,
  };

  // 1. CADENCIA AUTÉNTICA (V7 -> Imaj7)
  const autenticaCard: CadenceCardBlueprint = {
    id: 'autentica',
    orderNumber: '01',
    title: 'Cadencia Auténtica',
    punctuationMark: '.',
    punctuationName: 'Punto final conclusivo',
    closureStrength: 'Cierre máximo (100% concluyente)',
    headlineSummary: `${V_7.symbol} → ${I_maj7.symbol} (V7 → Imaj7): descarga completa del tritono y la sensible hacia la tónica.`,
    pedagogicalDeepDive: `En ${keyRoot.label} Mayor, la Cadencia Auténtica representa la máxima afirmación tonal. El acorde dominante ${V_7.symbol} concentra el tritono interno formado por la sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}) y el 4º grado ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}). Al pasar a ${I_maj7.symbol}, ambas notas críticas resuelven en direcciones opuestas por medio tono mientras el bajo cae una quinta justa (${scale[4].name} → ${scale[0].name}), generando una sensación indiscutible de llegada definitiva.`,
    musicalExamples:
      'Finales de obras clásicas, resoluciones ii–V–I en jazz, estribillos concluyentes en pop, boleros y baladas.',
    variants: [
      {
        variantId: 'autentica-v7-i',
        variantLabel: `Auténtica (${V_7.symbol} → ${I_maj7.symbol})`,
        romanFormula: 'V7 → Imaj7',
        symbolFormula: `${V_7.symbol} → ${I_maj7.symbol}`,
        emotionalEffect: 'Certeza absoluta, descanso pleno y cierre definitivo de la frase.',
        deepAnalysis: `La sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}) sube medio tono hacia la tónica ${tonicNote.displayName} (${tonicNote.spanishName}), y simultáneamente el 4º grado ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) desciende medio tono hacia la 3ª mayor ${thirdNote.displayName} (${thirdNote.spanishName}). Esa doble resolución por semitono convierte la tensión del tritono en reposo total.`,
        commonToneSummary: `Nota común en el enlace: ${fifthNote.displayName} (${fifthNote.spanishName}), fundamental de ${V_7.symbol} que permanece como 5ª justa de ${I_maj7.symbol}.`,
        chords: [domStep, tonicStep],
        voiceMovements: [
          {
            voiceLabel: 'Sensible (7º grado → 1º grado)',
            fromNote: leadingToneNote,
            toNote: tonicNote,
            motionType: 'Resolución ½ tono',
            explanation: `${leadingToneNote.displayName} (${leadingToneNote.spanishName}) es la 3ª de ${V_7.symbol} y sube medio tono con atracción magnética hacia la tónica ${tonicNote.displayName} (${tonicNote.spanishName}).`,
          },
          {
            voiceLabel: '7ª del Dominante (4º grado → 3º grado)',
            fromNote: fourthDegreeNote,
            toNote: thirdNote,
            motionType: 'Resolución ½ tono',
            explanation: `${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) es la b7 de ${V_7.symbol} y desciende medio tono hacia la 3ª mayor ${thirdNote.displayName} (${thirdNote.spanishName}), definiendo el modo mayor de ${I_maj7.symbol}.`,
          },
          {
            voiceLabel: '5ª de V7 (2º grado → 1º grado)',
            fromNote: secondDegreeNote,
            toNote: tonicNote,
            motionType: 'Grado conjunto',
            explanation: `${secondDegreeNote.displayName} (${secondDegreeNote.spanishName}) desciende suavemente un tono hacia la tónica ${tonicNote.displayName} (${tonicNote.spanishName}), reforzando el descanso.`,
          },
          {
            voiceLabel: 'Bajo (5º grado → 1º grado)',
            fromNote: V_7.notes[0],
            toNote: tonicNote,
            motionType: 'Salto del bajo',
            explanation: `El bajo desciende una quinta justa desde ${V_7.notes[0].displayName} hasta ${tonicNote.displayName}, el movimiento armónico más contundente del sistema tonal.`,
          },
        ],
      },
    ],
  };

  // 2. CADENCIA PLAGAL (IVmaj7 -> Imaj7)
  const plagalCard: CadenceCardBlueprint = {
    id: 'plagal',
    orderNumber: '02',
    title: 'Cadencia Plagal',
    punctuationMark: '·',
    punctuationName: 'Reposo cálido / Cadencia "Amén"',
    closureStrength: 'Cierre suave y contemplativo',
    headlineSummary: `${IV_maj7.symbol} → ${I_maj7.symbol} (IVmaj7 → Imaj7): llegada serena sostenida por notas comunes, sin tensión de tritono.`,
    pedagogicalDeepDive: `La Cadencia Plagal resuelve desde el área Subdominante (${IV_maj7.symbol}) directamente hacia la Tónica (${I_maj7.symbol}) sin pasar por el Dominante. Como ${IV_maj7.symbol} no contiene el tritono ni la sensible ${leadingToneNote.displayName}, la llegada no se siente como un choque resuelto con fuerza, sino como un abrazo cálido y recogido. Dos notas clave de ${I_maj7.symbol} ya están presentes dentro de ${IV_maj7.symbol}, lo que vuelve el enlace sumamente estable y fluido.`,
    musicalExamples:
      'Finales "Amén" de música coral y góspel, rock clásico (The Beatles), baladas íntimas, worship y bandas sonoras cálidas.',
    variants: [
      {
        variantId: 'plagal-iv-i',
        variantLabel: `Plagal (${IV_maj7.symbol} → ${I_maj7.symbol})`,
        romanFormula: 'IVmaj7 → Imaj7',
        symbolFormula: `${IV_maj7.symbol} → ${I_maj7.symbol}`,
        emotionalEffect: 'Calidez, nostalgia luminosa, serenidad espiritual y descanso sin agresividad.',
        deepAnalysis: `En ${keyRoot.label} Mayor, ${IV_maj7.symbol} ya contiene la tónica ${tonicNote.displayName} (como su 5ª) y la 3ª mayor ${thirdNote.displayName} (como su 7ª mayor). Al pasar a ${I_maj7.symbol}, esas dos voces se quedan quietas como puente sonoro mientras el 6º grado (${IV_maj7.notes[1].displayName}) desciende dulcemente a la 5ª (${fifthNote.displayName}) y el 4º grado (${IV_maj7.notes[0].displayName}) resuelve a la 3ª (${thirdNote.displayName}).`,
        commonToneSummary: `Conserva 2 notas comunes exactas: ${tonicNote.displayName} (${tonicNote.spanishName}) y ${thirdNote.displayName} (${thirdNote.spanishName}), anclando la suavidad del enlace.`,
        chords: [subIVStep, tonicStep],
        voiceMovements: [
          {
            voiceLabel: '5ª de IVmaj7 → Fundamental de Imaj7',
            fromNote: findChordToneByPc(IV_maj7.notes, scale[0].pc),
            toNote: tonicNote,
            motionType: 'Nota común',
            explanation: `${tonicNote.displayName} (${tonicNote.spanishName}) permanece inmóvil en ambos acordes, actuando como eje de reposo desde antes de llegar a la tónica.`,
          },
          {
            voiceLabel: '7ª de IVmaj7 → 3ª de Imaj7',
            fromNote: findChordToneByPc(IV_maj7.notes, scale[2].pc),
            toNote: thirdNote,
            motionType: 'Nota común',
            explanation: `${thirdNote.displayName} (${thirdNote.spanishName}) se mantiene común y aporta el brillo característico de la séptima mayor sin sobresaltos.`,
          },
          {
            voiceLabel: '3ª de IVmaj7 (6º grado → 5º grado)',
            fromNote: findChordToneByPc(IV_maj7.notes, scale[5].pc),
            toNote: fifthNote,
            motionType: 'Grado conjunto',
            explanation: `${IV_maj7.notes[1].displayName} (${IV_maj7.notes[1].spanishName}) desciende un tono suave hacia la 5ª justa ${fifthNote.displayName} (${fifthNote.spanishName}).`,
          },
          {
            voiceLabel: 'Bajo (4º grado → 1º grado)',
            fromNote: IV_maj7.notes[0],
            toNote: tonicNote,
            motionType: 'Salto del bajo',
            explanation: `El bajo cae una cuarta justa (o sube una quinta) desde ${IV_maj7.notes[0].displayName} hacia ${tonicNote.displayName}, cerrando con peso sereno.`,
          },
        ],
      },
    ],
  };

  // 3. CADENCIA MEDIA / SEMICADENCIA (ii-7 -> V7 y IVmaj7 -> V7)
  const mediaCard: CadenceCardBlueprint = {
    id: 'media',
    orderNumber: '03',
    title: 'Cadencia Media (Semicadencia)',
    punctuationMark: ',',
    punctuationName: 'Coma o pausa interrogativa',
    closureStrength: 'Pausa abierta en suspenso (pide continuación)',
    headlineSummary: `${ii_m7.symbol} → ${V_7.symbol} o ${IV_maj7.symbol} → ${V_7.symbol}: detiene la frase sobre el Dominante dejando el tritono abierto.`,
    pedagogicalDeepDive: `La Cadencia Media (o Semicadencia) termina la frase musical sobre el acorde Dominante ${V_7.symbol} sin resolver a ${I_maj7.symbol}. Al dejar expuesta la sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}) junto al 4º grado ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}), el oído queda en suspenso esperando una segunda frase que responda y complete la idea. Es el equivalente exacto a terminar una oración con coma o signo de pregunta antes del estribillo o de la frase consecuente.`,
    musicalExamples:
      'Final de la primera frase (compás 4) en forma AABA, pre-coros pop que lanzan el estribillo y preguntas melódicas clásicas.',
    variants: [
      {
        variantId: 'media-ii-v7',
        variantLabel: `ii-7 → V7 (${ii_m7.symbol} → ${V_7.symbol})`,
        romanFormula: 'ii-7 → V7',
        symbolFormula: `${ii_m7.symbol} → ${V_7.symbol}`,
        emotionalEffect: 'Suspenso elegante, impulso moderno y expectativa clara de resolución.',
        deepAnalysis: `El enlace ${ii_m7.symbol} → ${V_7.symbol} es el motor de preparación más fluido de la armonía moderna (Berklee / Jazz / Pop). Mantiene dos notas comunes (${ii_m7.notes[0].displayName} y ${fourthDegreeNote.displayName}), mientras la 7ª de ${ii_m7.symbol} (${tonicNote.displayName}) baja medio tono para encender la sensible ${leadingToneNote.displayName} y abrir el tritono sobre ${V_7.symbol}.`,
        commonToneSummary: `Conserva ${secondDegreeNote.displayName} (${secondDegreeNote.spanishName}) y ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) como notas comunes; solo la bajada de ${tonicNote.displayName} a ${leadingToneNote.displayName} activa la tensión dominante.`,
        chords: [subIIStep, domStep],
        voiceMovements: [
          {
            voiceLabel: '7ª de ii-7 → 3ª de V7 (Sensible)',
            fromNote: findChordToneByPc(ii_m7.notes, scale[0].pc),
            toNote: leadingToneNote,
            motionType: 'Tensión abierta',
            explanation: `${tonicNote.displayName} (${tonicNote.spanishName}) desciende medio tono hasta la sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}), encendiendo el tritono sin resolverlo.`,
          },
          {
            voiceLabel: '3ª de ii-7 → b7 de V7 (4º grado)',
            fromNote: findChordToneByPc(ii_m7.notes, scale[3].pc),
            toNote: fourthDegreeNote,
            motionType: 'Nota común',
            explanation: `${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) se mantiene fija y al combinarse con ${leadingToneNote.displayName} completa el tritono abierto.`,
          },
          {
            voiceLabel: 'Fundamental de ii-7 → 5ª de V7',
            fromNote: ii_m7.notes[0],
            toNote: secondDegreeNote,
            motionType: 'Nota común',
            explanation: `${secondDegreeNote.displayName} (${secondDegreeNote.spanishName}) queda en común suavizando la transición al dominante.`,
          },
          {
            voiceLabel: 'Bajo (2º grado → 5º grado)',
            fromNote: ii_m7.notes[0],
            toNote: V_7.notes[0],
            motionType: 'Salto del bajo',
            explanation: `El bajo avanza por quinta descendente (${ii_m7.notes[0].displayName} → ${V_7.notes[0].displayName}), dejando el discurso suspendido sobre el V grado.`,
          },
        ],
      },
      {
        variantId: 'media-iv-v7',
        variantLabel: `IVmaj7 → V7 (${IV_maj7.symbol} → ${V_7.symbol})`,
        romanFormula: 'IVmaj7 → V7',
        symbolFormula: `${IV_maj7.symbol} → ${V_7.symbol}`,
        emotionalEffect: 'Ascenso abierto, empuje dramático directo y pausa expectante.',
        deepAnalysis: `Al subir un tono completo desde ${IV_maj7.symbol} hacia ${V_7.symbol}, el 4º grado (${fourthDegreeNote.displayName}) se transforma en la b7 del dominante y la 5ª de ${IV_maj7.symbol} (${tonicNote.displayName}) baja medio tono hacia la sensible ${leadingToneNote.displayName}. Esta variante clásica y pop empuja la energía hacia arriba y deja el compás colgando en tensión.`,
        commonToneSummary: `Nota común: ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}), fundamental de ${IV_maj7.symbol} que permanece como séptima menor de ${V_7.symbol}.`,
        chords: [subIVStep, domStep],
        voiceMovements: [
          {
            voiceLabel: '5ª de IVmaj7 → 3ª de V7 (Sensible)',
            fromNote: findChordToneByPc(IV_maj7.notes, scale[0].pc),
            toNote: leadingToneNote,
            motionType: 'Tensión abierta',
            explanation: `${tonicNote.displayName} (${tonicNote.spanishName}) cae medio tono a la sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}), activando la necesidad de resolver.`,
          },
          {
            voiceLabel: 'Fundamental de IVmaj7 → b7 de V7',
            fromNote: IV_maj7.notes[0],
            toNote: fourthDegreeNote,
            motionType: 'Nota común',
            explanation: `${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) pasa de ser el apoyo del IV grado a convertirse en la nota tensa que exige bajar a ${thirdNote.displayName}.`,
          },
          {
            voiceLabel: 'Bajo (4º grado → 5º grado)',
            fromNote: IV_maj7.notes[0],
            toNote: V_7.notes[0],
            motionType: 'Grado conjunto',
            explanation: `El bajo asciende un tono completo (${IV_maj7.notes[0].displayName} → ${V_7.notes[0].displayName}), elevando el impulso de la frase.`,
          },
        ],
      },
    ],
  };

  // 4. CADENCIA ROTA / ENGAÑOSA (V7 -> vi-7 y V7 -> bVImaj7)
  const rotaCard: CadenceCardBlueprint = {
    id: 'rota',
    orderNumber: '04',
    title: 'Cadencia Rota / Engañosa (Deceptiva)',
    punctuationMark: ':',
    punctuationName: 'Giro narrativo inesperado',
    closureStrength: 'Desvío expresivo (alarga y sorprende la frase)',
    headlineSummary: `${V_7.symbol} → ${vi_m7.symbol} (diatónica dramática) y ${V_7.symbol} → ${bVI_maj7.symbol} (intercambio modal épico).`,
    pedagogicalDeepDive: `Cuando escuchamos el dominante ${V_7.symbol}, nuestra memoria tonal anticipa casi de forma automática la llegada a ${I_maj7.symbol}. La Cadencia Rota aprovecha esa expectativa para desviar el acorde de llegada hacia otro destino que comparte notas esenciales con la tónica, de modo que el engaño suena lógico, musical y profundamente emotivo —nunca como un error accidental—. Compara abajo cómo la resolución diatónica sobre ${vi_m7.symbol} vira hacia un drama menor íntimo, mientras que la variante de intercambio modal sobre ${bVI_maj7.symbol} abre un horizonte épico y cinematográfico.`,
    musicalExamples:
      'Giros emocionales en baladas románticas, música de cine (John Williams, Joe Hisaishi), anime épico, rock sinfónico y finales extendidos.',
    variants: [
      {
        variantId: 'rota-v7-vi',
        variantLabel: `Diatónica: V7 → vi-7 (${V_7.symbol} → ${vi_m7.symbol})`,
        romanFormula: 'V7 → vi-7',
        symbolFormula: `${V_7.symbol} → ${vi_m7.symbol}`,
        emotionalEffect:
          'Giro dramático, melancólico y emotivo: el reposo esperado se tiñe súbitamente de intimidad menor.',
        deepAnalysis: `¿Por qué suena tan natural el engaño? Porque las dos notas del tritono de ${V_7.symbol} SÍ resuelven exactamente igual que en una cadencia auténtica: la sensible ${leadingToneNote.displayName} sube medio tono a la tónica ${tonicNote.displayName} (ahora b3 de ${vi_m7.symbol}), y el 4º grado ${fourthDegreeNote.displayName} baja medio tono a ${thirdNote.displayName} (ahora 5ª de ${vi_m7.symbol}). Lo único que engaña al oído es el bajo, que sube un tono de ${V_7.notes[0].displayName} a ${vi_m7.notes[0].displayName} en vez de caer a ${tonicNote.displayName}.`,
        commonToneSummary: `${vi_m7.symbol} pertenece al Área de Tónica y comparte 3 notas clave con ${I_maj7.symbol} (${tonicNote.displayName}, ${thirdNote.displayName} y ${fifthNote.displayName}), sosteniendo la coherencia del desvío.`,
        chords: [domStep, viStep],
        voiceMovements: [
          {
            voiceLabel: 'Sensible (7º grado → b3 de vi-7)',
            fromNote: leadingToneNote,
            toNote: findChordToneByPc(vi_m7.notes, scale[0].pc),
            motionType: 'Resolución ½ tono',
            explanation: `${leadingToneNote.displayName} (${leadingToneNote.spanishName}) SÍ resuelve subiendo medio tono a ${tonicNote.displayName} (${tonicNote.spanishName}), que ahora funciona como 3ª menor de ${vi_m7.symbol}.`,
          },
          {
            voiceLabel: 'b7 de V7 (4º grado → 5ª de vi-7)',
            fromNote: fourthDegreeNote,
            toNote: findChordToneByPc(vi_m7.notes, scale[2].pc),
            motionType: 'Resolución ½ tono',
            explanation: `${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) SÍ baja medio tono a ${thirdNote.displayName} (${thirdNote.spanishName}), cumpliendo la resolución esperada del tritono.`,
          },
          {
            voiceLabel: 'Fundamental de V7 → b7 de vi-7',
            fromNote: V_7.notes[0],
            toNote: findChordToneByPc(vi_m7.notes, scale[4].pc),
            motionType: 'Nota común',
            explanation: `${fifthNote.displayName} (${fifthNote.spanishName}) se mantiene común entre ambos acordes, suavizando el paso hacia el color menor.`,
          },
          {
            voiceLabel: 'Bajo sorpresivo (5º grado → 6º grado)',
            fromNote: V_7.notes[0],
            toNote: vi_m7.notes[0],
            motionType: 'Grado conjunto',
            explanation: `En lugar de caer a ${tonicNote.displayName}, el bajo sube un tono a ${vi_m7.notes[0].displayName} (${vi_m7.notes[0].spanishName}), convirtiendo la llegada esperada en un giro melancólico.`,
          },
        ],
      },
      {
        variantId: 'rota-v7-bvi',
        variantLabel: `Intercambio Modal: V7 → bVImaj7 (${V_7.symbol} → ${bVI_maj7.symbol})`,
        romanFormula: 'V7 → bVImaj7',
        symbolFormula: `${V_7.symbol} → ${bVI_maj7.symbol}`,
        emotionalEffect:
          'Giro épico, heroico y cinematográfico: en vez de melancolía menor, el desvío expande la pantalla sonora con grandeza.',
        deepAnalysis: `Aquí ${V_7.symbol} resuelve engañosamente hacia ${bVI_maj7.symbol}, un acorde mayor prestado del modo Eólico paralelo (${keyRoot.label} menor natural). El truco armónico que evita que suene desconectado es doble: la sensible ${leadingToneNote.displayName} resuelve igual subiendo medio tono a la tónica ${tonicNote.displayName} (que brilla ahora como la 3ª mayor de ${bVI_maj7.symbol}), y la fundamental de ${V_7.symbol} (${fifthNote.displayName}) queda como nota común convertida en la 7ª mayor de ${bVI_maj7.symbol}.`,
        commonToneSummary: `Doble ancla del engaño épico: ${tonicNote.displayName} (tónica esperada = 3ª mayor de ${bVI_maj7.symbol}) + ${fifthNote.displayName} (nota común = 7ª mayor de ${bVI_maj7.symbol}), mientras el bajo sube medio tono (${V_7.notes[0].displayName} → ${bVI_maj7.notes[0].displayName}).`,
        chords: [domStep, bVIStep],
        voiceMovements: [
          {
            voiceLabel: 'Sensible (7º grado → 3ª mayor de bVImaj7)',
            fromNote: leadingToneNote,
            toNote: findChordToneByPc(bVI_maj7.notes, scale[0].pc),
            motionType: 'Resolución ½ tono',
            explanation: `${leadingToneNote.displayName} (${leadingToneNote.spanishName}) sube medio tono a la tónica ${tonicNote.displayName} (${tonicNote.spanishName}), que ahora ilumina como 3ª mayor del acorde prestado ${bVI_maj7.symbol}.`,
          },
          {
            voiceLabel: 'Fundamental de V7 → 7ª mayor de bVImaj7',
            fromNote: V_7.notes[0],
            toNote: findChordToneByPc(bVI_maj7.notes, scale[4].pc),
            motionType: 'Nota común',
            explanation: `${fifthNote.displayName} (${fifthNote.spanishName}) se mantiene común y aporta el halo majestuoso de séptima mayor sobre el acorde de intercambio modal.`,
          },
          {
            voiceLabel: 'b7 de V7 (4º grado → 5ª de bVImaj7)',
            fromNote: fourthDegreeNote,
            toNote: findChordToneByPc(bVI_maj7.notes, mod12(keyRoot.pitchClass + 3)),
            motionType: 'Grado conjunto',
            explanation: `${fourthDegreeNote.displayName} desciende hacia ${bVI_maj7.notes[2].displayName} (b3 de la tonalidad), introduciendo el color modal oscuro-heroico.`,
          },
          {
            voiceLabel: 'Bajo sorpresivo ascendente (5º → b6º grado)',
            fromNote: V_7.notes[0],
            toNote: bVI_maj7.notes[0],
            motionType: 'Resolución ½ tono',
            explanation: `El bajo sube sorpresivamente medio tono de ${V_7.notes[0].displayName} a ${bVI_maj7.notes[0].displayName}, provocando el característico impacto cinematográfico.`,
          },
        ],
      },
    ],
  };

  return {
    keyRoot,
    tonicChord: tonicStep,
    leadingToneNote,
    fourthDegreeNote,
    tritoneSummary: `En ${keyRoot.label} Mayor, el tritono vive entre la sensible ${leadingToneNote.displayName} (${leadingToneNote.spanishName}) y el 4º grado ${fourthDegreeNote.displayName} (${fourthDegreeNote.spanishName}) dentro de ${V_7.symbol}.`,
    cadences: [autenticaCard, plagalCard, mediaCard, rotaCard],
  };
}
