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

export function getVLKeyRoot(keyId: string): RootNoteOption {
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

function clampMidiToRange(midi: number, minMidi = KEYBOARD_START_MIDI, maxMidi = KEYBOARD_END_MIDI): number {
  let m = midi;
  while (m < minMidi) m += 12;
  while (m > maxMidi) m -= 12;
  return m;
}

function spellNoteAtMidi(
  midi: number,
  degree: string,
  rootName: string,
  letterSteps: number,
  preferFlats: boolean
): VoicedNote {
  const clamped = clampMidiToRange(midi);
  const baseChar = rootName[0] as BaseLetter;
  const rootLetterIdx = LETTERS.indexOf(baseChar);
  const targetLetter = LETTERS[(rootLetterIdx + letterSteps) % 7];
  const displayName =
    letterSteps === 0 && mod12(clamped) === mod12(LETTER_NATURAL_PC[baseChar] + (rootName.includes('#') ? 1 : rootName.includes('b') ? -1 : 0))
      ? rootName
      : spellForLetter(targetLetter, mod12(clamped), preferFlats);
  return buildVoicedNote(clamped, degree, preferFlats, displayName);
}

interface ToneOffset {
  semitones: number;
  letterSteps: number;
  degree: string;
  preferFlats?: boolean;
}

function buildRootPositionChord(
  rootName: string,
  rootPc: number,
  quality: 'maj7' | 'm7' | 'dom7' | 'dom7b9' | 'dim7' | 'm7b5' | 'maj',
  preferFlats: boolean,
  baseOctaveStart = KEYBOARD_START_MIDI
): { symbol: string; notes: VoicedNote[] } {
  const baseMidi = clampMidiToRange(baseOctaveStart + mod12(rootPc), KEYBOARD_START_MIDI, 63);
  const catalog: Record<typeof quality, { suffix: string; tones: ToneOffset[] }> = {
    maj: {
      suffix: '',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
      ],
    },
    maj7: {
      suffix: 'maj7',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 11, letterSteps: 6, degree: '7' },
      ],
    },
    m7: {
      suffix: 'm7',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlats: true },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlats: true },
      ],
    },
    dom7: {
      suffix: '7',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlats: true },
      ],
    },
    dom7b9: {
      suffix: '7(b9)',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 4, letterSteps: 2, degree: '3' },
        { semitones: 7, letterSteps: 4, degree: '5' },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlats: true },
        { semitones: 13, letterSteps: 1, degree: 'b9', preferFlats: true },
      ],
    },
    dim7: {
      suffix: '°7',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlats: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlats: true },
        { semitones: 9, letterSteps: 6, degree: 'bb7', preferFlats: true },
      ],
    },
    m7b5: {
      suffix: 'm7(b5)',
      tones: [
        { semitones: 0, letterSteps: 0, degree: '1' },
        { semitones: 3, letterSteps: 2, degree: 'b3', preferFlats: true },
        { semitones: 6, letterSteps: 4, degree: 'b5', preferFlats: true },
        { semitones: 10, letterSteps: 6, degree: 'b7', preferFlats: true },
      ],
    },
  };

  const entry = catalog[quality];
  const notes = entry.tones.map((t, idx) => {
    const midi = clampMidiToRange(baseMidi + t.semitones);
    if (idx === 0) {
      return buildVoicedNote(midi, t.degree, preferFlats, rootName);
    }
    return spellNoteAtMidi(midi, t.degree, rootName, t.letterSteps, t.preferFlats ?? preferFlats);
  });

  return {
    symbol: `${rootName}${entry.suffix}`,
    notes,
  };
}

// ============================================================================
// 1. CONDUCCIÓN DE VOCES (VOICE LEADING), NOTAS COMUNES Y APROXIMACIONES
// ============================================================================

export interface TheoryPillar {
  source: string;
  title: string;
  body: string;
}

export const VOICE_LEADING_PILLARS: TheoryPillar[] = [
  {
    source: 'Economía de Movimiento · Carácter Vocal',
    title: 'Por qué mover las voces por grados suena más musical que saltar en bloque',
    body: 'Cuando tocamos cada acorde en estado fundamental saltando con toda la mano de un extremo al otro del teclado, cada cambio se percibe como un bloque aislado y mecánico. La conducción de voces (Voice Leading) trata cada nota del acorde como una línea melódica independiente: si cada voz viaja la menor distancia posible (quedándose quieta o moviéndose por semitono o tono), los acordes se funden en una textura cantable, elegante y profesional.',
  },
  {
    source: 'Conservación de Notas Comunes · Berklee & Gabis',
    title: 'Anclar lo que se repite y mover solo lo imprescindible',
    body: 'Antes de cambiar de acorde, identifica qué notas ya pertenecen al acorde siguiente y déjalas exactamente en la misma tecla (misma octava). Las voces restantes se desplazan preferentemente medio tono o un tono. Esta conservación de notas comunes actúa como un pegamento invisible que guía el oído con naturalidad incluso en modulaciones o enlaces cromáticos complejos.',
  },
  {
    source: 'Equilibrio Contrapuntístico · Dick Grove',
    title: 'Movimiento contrario respecto al bajo',
    body: 'Mientras el bajo suele moverse por saltos estructurales (cuartas y quintas), conducir las voces superiores en dirección opuesta al bajo —por ejemplo, si el bajo sube hacia V7, las voces altas descienden por grado— evita la rigidez de los bloques paralelos y genera una sensación tridimensional de amplitud y balance orquestal.',
  },
];

export interface VoiceLeadingStep {
  roman: string;
  symbol: string;
  notes: VoicedNote[];
  bassNote: VoicedNote;
  upperNotes: VoicedNote[];
}

export interface VoiceTransitionBreakdown {
  fromLabel: string;
  toLabel: string;
  fixedNoteNames: string[];
  movedVoices: string[];
  contraryMotionNote: string;
}

export type BridgeExampleId = 'dim-passing' | 'dim-auxiliary' | 'half-dim-modal';

export interface BridgeExample {
  id: BridgeExampleId;
  title: string;
  subtitle: string;
  romanFormula: string;
  symbolFormula: string;
  voiceResolutionExplanation: string;
  steps: { roman: string; symbol: string; roleTag: string; notes: VoicedNote[] }[];
}

export type VLQuizCategoryId = 'dim-passing' | 'common-tones' | 'chromatic-approach';

export interface VLQuizChallenge {
  id: VLQuizCategoryId;
  title: string;
  shortCue: string;
  romanFormula: string;
  symbolFormula: string;
  explanation: string;
  steps: { roman: string; symbol: string; notes: VoicedNote[] }[];
}

export interface VoiceLeadingLabAnalysis {
  keyRoot: RootNoteOption;
  progressionRoman: string;
  progressionSymbols: string;
  blockSteps: VoiceLeadingStep[];
  voicedSteps: VoiceLeadingStep[];
  transitions: VoiceTransitionBreakdown[];
  bridgeExamples: BridgeExample[];
  quizPool: VLQuizChallenge[];
}

export function computeVoiceLeadingLab(keyId: string): VoiceLeadingLabAnalysis {
  const keyRoot = getVLKeyRoot(keyId);
  const scale = spellMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;
  const tonicPc = keyRoot.pitchClass;

  // --- A) Comparador: Enlace en Bloque vs. Conducción de Voces (Imaj7 -> vi-7 -> ii-7 -> V7) ---
  const I_block = buildRootPositionChord(scale[0].name, scale[0].pc, 'maj7', pf, 48);
  const vi_block = buildRootPositionChord(scale[5].name, scale[5].pc, 'm7', pf, 48);
  const ii_block = buildRootPositionChord(scale[1].name, scale[1].pc, 'm7', pf, 48);
  const V_block = buildRootPositionChord(scale[4].name, scale[4].pc, 'dom7', pf, 48);

  const blockSteps: VoiceLeadingStep[] = [
    {
      roman: 'Imaj7',
      symbol: I_block.symbol,
      notes: I_block.notes,
      bassNote: I_block.notes[0],
      upperNotes: I_block.notes.slice(1),
    },
    {
      roman: 'vi-7',
      symbol: vi_block.symbol,
      notes: vi_block.notes,
      bassNote: vi_block.notes[0],
      upperNotes: vi_block.notes.slice(1),
    },
    {
      roman: 'ii-7',
      symbol: ii_block.symbol,
      notes: ii_block.notes,
      bassNote: ii_block.notes[0],
      upperNotes: ii_block.notes.slice(1),
    },
    {
      roman: 'V7',
      symbol: V_block.symbol,
      notes: V_block.notes,
      bassNote: V_block.notes[0],
      upperNotes: V_block.notes.slice(1),
    },
  ];

  // Smooth voice-led realization in the exact same upper register across all 12 keys:
  // Choose tonic upper anchor so every upper voice (offsets +4..+12 from upperBase) stays cleanly in [60..83]
  const upperBase = tonicPc <= 7 ? 60 + tonicPc : 52 + tonicPc; // e.g., C -> 60 (E4=64..C5=72); B -> 63? Wait: let's keep upperBase = tonicPc <= 7 ? 60 + tonicPc : 48 + tonicPc + 12 -> wait: for tonicPc=11 (B), 60+11=71, +12=83! 83 === KEYBOARD_END_MIDI!
  // Let's verify: for tonicPc=0..11, 60+tonicPc is 60..71, and max offset is +12 => 72..83 (STRICTLY <= 83!).
  // Wait: bass sits in 48..59, upper voices sit in (60+tonicPc)+4 .. (60+tonicPc)+12 = 64..83, ALWAYS strictly above bass!
  const tonicUpperBase = 60 + tonicPc;

  const makeVLStep = (
    roman: string,
    symbol: string,
    bassScaleIdx: number,
    upperDefs: { offsetFromTonic: number; scaleIdx: number; degree: string }[]
  ): VoiceLeadingStep => {
    const bassMidi = 48 + scale[bassScaleIdx].pc;
    const bassNote = buildVoicedNote(bassMidi, '1', pf, scale[bassScaleIdx].name);
    const upperNotes = upperDefs.map((d) =>
      buildVoicedNote(tonicUpperBase + d.offsetFromTonic, d.degree, pf, scale[d.scaleIdx].name)
    );
    return {
      roman,
      symbol,
      bassNote,
      upperNotes,
      notes: [bassNote, ...upperNotes],
    };
  };

  // Offsets relative to tonicUpperBase:
  // Imaj7: 3 (+4), 5 (+7), 7 (+11)
  // vi-7:  5 (+4 = scale[2]), b7 (+7 = scale[4]), b3 (+12 = scale[0]) -> +4 and +7 STAY FIXED; +11 -> +12 (+1 semitone!)
  // ii-7:  b3 (+5 = scale[3]), 5 (+9 = scale[5]), b7 (+12 = scale[0]) -> +12 STAYS FIXED; +4 -> +5 (+1 st), +7 -> +9 (+2 st)
  // V7:    b7 (+5 = scale[3]), 1 (+7 = scale[4]), 3 (+11 = scale[6]) -> +5 STAYS FIXED; +9 -> +7 (-2 st), +12 -> +11 (-1 st)
  const vlI = makeVLStep('Imaj7', I_block.symbol, 0, [
    { offsetFromTonic: 4, scaleIdx: 2, degree: '3' },
    { offsetFromTonic: 7, scaleIdx: 4, degree: '5' },
    { offsetFromTonic: 11, scaleIdx: 6, degree: '7' },
  ]);

  const vlVi = makeVLStep('vi-7', vi_block.symbol, 5, [
    { offsetFromTonic: 4, scaleIdx: 2, degree: '5' },
    { offsetFromTonic: 7, scaleIdx: 4, degree: 'b7' },
    { offsetFromTonic: 12, scaleIdx: 0, degree: 'b3' },
  ]);

  const vlIi = makeVLStep('ii-7', ii_block.symbol, 1, [
    { offsetFromTonic: 5, scaleIdx: 3, degree: 'b3' },
    { offsetFromTonic: 9, scaleIdx: 5, degree: '5' },
    { offsetFromTonic: 12, scaleIdx: 0, degree: 'b7' },
  ]);

  const vlV = makeVLStep('V7', V_block.symbol, 4, [
    { offsetFromTonic: 5, scaleIdx: 3, degree: 'b7' },
    { offsetFromTonic: 7, scaleIdx: 4, degree: '1' },
    { offsetFromTonic: 11, scaleIdx: 6, degree: '3' },
  ]);

  // Unused local helper variable cleanup (keep upperBase clean)
  void upperBase;

  const voicedSteps = [vlI, vlVi, vlIi, vlV];

  const transitions: VoiceTransitionBreakdown[] = [
    {
      fromLabel: `${vlI.symbol} (Imaj7)`,
      toLabel: `${vlVi.symbol} (vi-7)`,
      fixedNoteNames: [
        `${scale[2].name} (${vlI.upperNotes[0].spanishName})`,
        `${scale[4].name} (${vlI.upperNotes[1].spanishName})`,
      ],
      movedVoices: [
        `${scale[6].name} (${vlI.upperNotes[2].spanishName}) ↑ ½ tono hacia ${scale[0].name} (${vlVi.upperNotes[2].spanishName})`,
      ],
      contraryMotionNote: `Dos voces quedan inmóviles en la misma tecla mientras la voz aguda sube apenas medio tono, convirtiendo la llegada a ${vlVi.symbol} en una transición casi imperceptible.`,
    },
    {
      fromLabel: `${vlVi.symbol} (vi-7)`,
      toLabel: `${vlIi.symbol} (ii-7)`,
      fixedNoteNames: [`${scale[0].name} (${vlVi.upperNotes[2].spanishName})`],
      movedVoices: [
        `${scale[2].name} ↑ ½ tono hacia ${scale[3].name}`,
        `${scale[4].name} ↑ 1 tono hacia ${scale[5].name}`,
      ],
      contraryMotionNote: `Movimiento contrario ejemplar: la voz superior se queda anclada en ${scale[0].name} y las dos voces intermedias ascienden por grado conjunto mientras el bajo desciende hacia ${scale[1].name}.`,
    },
    {
      fromLabel: `${vlIi.symbol} (ii-7)`,
      toLabel: `${vlV.symbol} (V7)`,
      fixedNoteNames: [`${scale[3].name} (${vlIi.upperNotes[0].spanishName})`],
      movedVoices: [
        `${scale[5].name} ↓ 1 tono hacia ${scale[4].name}`,
        `${scale[0].name} ↓ ½ tono hacia la sensible ${scale[6].name}`,
      ],
      contraryMotionNote: `Mientras el bajo avanza hacia ${scale[4].name}, las voces superiores descienden suavemente activando el tritono (${scale[3].name} + ${scale[6].name}) listo para resolver de vuelta a ${vlI.symbol}.`,
    },
  ];

  // --- B) Acordes Disminuidos (°7) y Semidisminuidos (m7(b5)) como Puentes ---
  const sharpIPc = mod12(tonicPc + 1);
  const sharpIName = SHARP_NAMES[sharpIPc];
  const sharpIDim = buildRootPositionChord(sharpIName, sharpIPc, 'dim7', false, 48);

  const sharpIIPc = mod12(tonicPc + 3);
  const sharpIIName = SHARP_NAMES[sharpIIPc];
  const sharpIIDim = buildRootPositionChord(sharpIIName, sharpIIPc, 'dim7', false, 48);

  const iii_m7 = buildRootPositionChord(scale[2].name, scale[2].pc, 'm7', pf, 48);
  const I_dim7 = buildRootPositionChord(scale[0].name, scale[0].pc, 'dim7', true, 48);

  // Minor / modal half-diminished sequence: ii-7(b5) -> V7(b9) -> i-7 and iv-7 -> ii-7(b5) -> V7 -> Imaj7
  const ii_m7b5 = buildRootPositionChord(scale[1].name, scale[1].pc, 'm7b5', true, 48);
  const V_7b9 = buildRootPositionChord(scale[4].name, scale[4].pc, 'dom7b9', true, 48);
  const i_m7 = buildRootPositionChord(scale[0].name, scale[0].pc, 'm7', true, 48);

  const bridgeExamples: BridgeExample[] = [
    {
      id: 'dim-passing',
      title: '1. Disminuidos Ascendentes de Paso (#I°7 y #II°7)',
      subtitle: 'Puentes cromáticos que conectan grados diatónicos por semitono ascendente',
      romanFormula: 'Imaj7 → #I°7 → ii-7 → #II°7 → iii-7',
      symbolFormula: `${I_block.symbol} → ${sharpIDim.symbol} → ${ii_block.symbol} → ${sharpIIDim.symbol} → ${iii_m7.symbol}`,
      voiceResolutionExplanation: `El acorde ${sharpIDim.symbol} funciona exactamente como un dominante secundario sin fundamental hacia ${ii_block.symbol} (es la parte superior de V7(b9)/ii). Su bajo cromático ${sharpIName} actúa como sensible temporal subiendo medio tono hacia ${scale[1].name}, mientras su séptima disminuida baja suavemente hacia la 5ª de ${ii_block.symbol}. Exactamente el mismo mecanismo impulsa ${sharpIIDim.symbol} hacia ${iii_m7.symbol}, generando una línea de bajo cromática imparable (${scale[0].name} → ${sharpIName} → ${scale[1].name} → ${sharpIIName} → ${scale[2].name}).`,
      steps: [
        { roman: 'Imaj7', symbol: I_block.symbol, roleTag: 'Tónica de partida', notes: I_block.notes },
        {
          roman: '#I°7',
          symbol: sharpIDim.symbol,
          roleTag: 'Puente cromático hacia ii-7',
          notes: sharpIDim.notes,
        },
        { roman: 'ii-7', symbol: ii_block.symbol, roleTag: 'Llegada a Subdominante', notes: ii_block.notes },
        {
          roman: '#II°7',
          symbol: sharpIIDim.symbol,
          roleTag: 'Puente cromático hacia iii-7',
          notes: sharpIIDim.notes,
        },
        { roman: 'iii-7', symbol: iii_m7.symbol, roleTag: 'Resolución en iii-7', notes: iii_m7.notes },
      ],
    },
    {
      id: 'dim-auxiliary',
      title: '2. Disminuido Auxiliar o de Nota Común (I°7 → Imaj7)',
      subtitle: 'Embellece y prolonga la tónica sin mover el bajo',
      romanFormula: 'Imaj7 → I°7 → Imaj7',
      symbolFormula: `${I_block.symbol} → ${I_dim7.symbol} → ${I_block.symbol}`,
      voiceResolutionExplanation: `A diferencia del disminuido de paso, el disminuido auxiliar (${I_dim7.symbol}) NO cambia la fundamental del bajo: conserva la tónica ${scale[0].name} fija como nota común mientras sus tres voces internas descienden cromáticamente a b3, b5 y 6 (bb7) y luego ascienden nuevamente por semitono hacia la 3ª, 5ª y 7ª de ${I_block.symbol}. Es un recurso clásico del bolero, jazz tradicional, bossa nova y teatro musical para dar brillo y suspensión sobre un acorde estacionario.`,
      steps: [
        { roman: 'Imaj7', symbol: I_block.symbol, roleTag: 'Tónica inicial', notes: I_block.notes },
        {
          roman: 'I°7',
          symbol: I_dim7.symbol,
          roleTag: 'Disminuido auxiliar (mismo bajo)',
          notes: I_dim7.notes,
        },
        { roman: 'Imaj7', symbol: I_block.symbol, roleTag: 'Resolución luminosa', notes: I_block.notes },
      ],
    },
    {
      id: 'half-dim-modal',
      title: '3. Semidisminuido (m7(b5)) en Enlaces Menores y Modales',
      subtitle: 'La b5 como puente expresivo hacia la b9 y la 5ª del Dominante',
      romanFormula: 'ii-7(b5) → V7(b9) → i-7 (o Imaj7)',
      symbolFormula: `${ii_m7b5.symbol} → ${V_7b9.symbol} → ${i_m7.symbol}`,
      voiceResolutionExplanation: `El acorde semidisminuido ${ii_m7b5.symbol} contiene la 5ª disminuida (${ii_m7b5.notes[2].displayName}, que es el b6 de la tonalidad). Al enlazar con ${V_7b9.symbol}, esa nota ${ii_m7b5.notes[2].displayName} se mantiene como nota común convertida en la tensión dramática b9 del dominante y luego desciende medio tono hacia la 5ª de ${i_m7.symbol} (${scale[4].name}). Además, funciona igual de bien como préstamo de intercambio modal antes de resolver a ${I_block.symbol} mayor en baladas y jazz.`,
      steps: [
        {
          roman: 'ii-7(b5)',
          symbol: ii_m7b5.symbol,
          roleTag: 'Semidisminuido (prepara b6/b9)',
          notes: ii_m7b5.notes,
        },
        {
          roman: 'V7(b9)',
          symbol: V_7b9.symbol,
          roleTag: 'Dominante alterado (nota común b9)',
          notes: V_7b9.notes,
        },
        { roman: 'i-7', symbol: i_m7.symbol, roleTag: 'Resolución menor expresiva', notes: i_m7.notes },
        {
          roman: 'Imaj7 (modal)',
          symbol: I_block.symbol,
          roleTag: 'Variante modal a Tónica Mayor',
          notes: I_block.notes,
        },
      ],
    },
  ];

  // --- C) Pool del Ejercicio Auditivo de Enlaces y Aproximaciones ---
  const bIIPc = mod12(tonicPc + 1);
  const bIIName = FLAT_NAMES[bIIPc];
  const bII_7 = buildRootPositionChord(bIIName, bIIPc, 'dom7', true, 48);

  const quizPool: VLQuizChallenge[] = [
    {
      id: 'dim-passing',
      title: 'Acorde Disminuido de Paso Ascendente',
      shortCue: 'Puente cromático ascendente (#I°7) conectando I con ii-7',
      romanFormula: 'Imaj7 → #I°7 → ii-7',
      symbolFormula: `${I_block.symbol} → ${sharpIDim.symbol} → ${ii_block.symbol}`,
      explanation: `Escuchaste el disminuido ascendente de paso ${sharpIDim.symbol} entre ${I_block.symbol} y ${ii_block.symbol}. Su tensión simétrica con bajo cromático ascendente (${scale[0].name} → ${sharpIName} → ${scale[1].name}) empuja hacia arriba con atracción de sensible hacia ${ii_block.symbol}.`,
      steps: [
        { roman: 'Imaj7', symbol: I_block.symbol, notes: I_block.notes },
        { roman: '#I°7', symbol: sharpIDim.symbol, notes: sharpIDim.notes },
        { roman: 'ii-7', symbol: ii_block.symbol, notes: ii_block.notes },
      ],
    },
    {
      id: 'common-tones',
      title: 'Resolución por Notas Comunes (Voice Leading)',
      shortCue: 'Voces superiores fijas en la misma octava mientras cambia el bajo',
      romanFormula: 'Imaj7 → vi-7 → ii-7',
      symbolFormula: `${vlI.symbol} → ${vlVi.symbol} → ${vlIi.symbol}`,
      explanation: `Escuchaste una conducción de voces sostenida por notas comunes: de ${vlI.symbol} a ${vlVi.symbol} permanecen inmóviles ${scale[2].name} y ${scale[4].name} mientras solo ${scale[6].name} sube medio tono a ${scale[0].name}, y hacia ${vlIi.symbol} esa nota ${scale[0].name} se mantiene fija como pivote.`,
      steps: [
        { roman: 'Imaj7', symbol: vlI.symbol, notes: vlI.notes },
        { roman: 'vi-7', symbol: vlVi.symbol, notes: vlVi.notes },
        { roman: 'ii-7', symbol: vlIi.symbol, notes: vlIi.notes },
      ],
    },
    {
      id: 'chromatic-approach',
      title: 'Aproximación Cromática Descendente',
      shortCue: 'Deslizamiento paralelo por semitono hacia la tónica (ii-7 → bII7 → Imaj7)',
      romanFormula: 'ii-7 → bII7 → Imaj7',
      symbolFormula: `${ii_block.symbol} → ${bII_7.symbol} → ${I_block.symbol}`,
      explanation: `Escuchaste una aproximación cromática descendente (${ii_block.symbol} → ${bII_7.symbol} → ${I_block.symbol}). El acorde ${bII_7.symbol} desciende medio tono en bloque desde arriba hacia ${I_block.symbol} (${scale[1].name} → ${bIIName} → ${scale[0].name}), creando un aterrizaje aterciopelado muy usado en jazz y neo-soul.`,
      steps: [
        { roman: 'ii-7', symbol: ii_block.symbol, notes: ii_block.notes },
        { roman: 'bII7', symbol: bII_7.symbol, notes: bII_7.notes },
        { roman: 'Imaj7', symbol: I_block.symbol, notes: I_block.notes },
      ],
    },
  ];

  return {
    keyRoot,
    progressionRoman: 'Imaj7 → vi-7 → ii-7 → V7',
    progressionSymbols: `${I_block.symbol} → ${vi_block.symbol} → ${ii_block.symbol} → ${V_block.symbol}`,
    blockSteps,
    voicedSteps,
    transitions,
    bridgeExamples,
    quizPool,
  };
}

// ============================================================================
// 2. POLIACORDES Y SUPERPOSICIÓN ARMÓNICA (CONEXIÓN CON BITONALIDAD)
// ============================================================================

export const POLYCHORD_PILLARS: TheoryPillar[] = [
  {
    source: 'Distinción Teórica Fundamental · Berklee & Dick Grove',
    title: 'Extensiones vs. Slash Chords (Híbridos) vs. Poliacordes Verdaderos',
    body: 'Un acorde extendido (como C13) se piensa como una sola estructura apilada por terceras. Un acorde híbrido o slash chord (como D/C) coloca una tríada sobre una sola nota en el bajo sin construir un acorde completo abajo. En cambio, un verdadero poliacorde superpone dos acordes completos e independientes —una Estructura Inferior (mano izquierda, que fija la función armónica) y una Estructura Superior o Upper Structure (mano derecha, una tríada mayor o menor completa que proyecta tensiones de alto color)—.',
  },
  {
    source: 'Acústica y Registro · Límites de Intervalos Graves',
    title: 'Espaciado registral para evitar choques embarrados',
    body: 'Por física de la serie armónica, agrupar segundas menores o tríadas densas en el registro grave enturbia el sonido. La regla de oro del poliacorde es separar claramente los registros: la mano izquierda sostiene una base abierta y limpia (fundamental + notas guía 3ª y 7ª, o tríada base en la zona grave-media), y la mano derecha toca la tríada superior más arriba para que el oído perciba simultáneamente ambos colores con nitidez cristalina.',
  },
];

export type PolychordPresetId =
  | 'dom-sharp11'
  | 'dom-altered'
  | 'lydian-maj'
  | 'bitonal-tritone';

export interface PolychordCardBlueprint {
  id: PolychordPresetId;
  title: string;
  quizLabel: string;
  quizCue: string;
  polychordNotation: string;
  romanRatio: string;
  lowerStructureSymbol: string;
  lowerStructureRole: string;
  upperStructureSymbol: string;
  upperStructureRole: string;
  resultingChordSymbol: string;
  resultingTensionsLabel: string;
  auditoryEffect: string;
  spacingExplanation: string;
  lowerNotes: VoicedNote[];
  upperNotes: VoicedNote[];
  combinedNotes: VoicedNote[];
}

export interface PolychordsLabAnalysis {
  keyRoot: RootNoteOption;
  polychords: PolychordCardBlueprint[];
}

function buildUpperMajorTriad(
  upperRootName: string,
  upperRootPc: number,
  preferFlats: boolean,
  minMidi: number
): VoicedNote[] {
  // Prefer root position if root+7 <= KEYBOARD_END_MIDI and root >= minMidi;
  // otherwise pick the cleanest inversion strictly inside [minMidi .. KEYBOARD_END_MIDI]
  const rootPosCandidates = [60 + upperRootPc, 72 + upperRootPc];
  for (const rMidi of rootPosCandidates) {
    if (rMidi >= minMidi && rMidi + 7 <= KEYBOARD_END_MIDI) {
      return [
        buildVoicedNote(rMidi, '1 (MD)', preferFlats, upperRootName),
        spellNoteAtMidi(rMidi + 4, '3 (MD)', upperRootName, 2, preferFlats),
        spellNoteAtMidi(rMidi + 7, '5 (MD)', upperRootName, 4, preferFlats),
      ];
    }
  }

  // Fallback to 2nd or 1st inversion strictly within [minMidi .. KEYBOARD_END_MIDI]
  const rawMidis = [
    { pc: upperRootPc, letterSteps: 0, degree: '1 (MD)', isRoot: true },
    { pc: mod12(upperRootPc + 4), letterSteps: 2, degree: '3 (MD)', isRoot: false },
    { pc: mod12(upperRootPc + 7), letterSteps: 4, degree: '5 (MD)', isRoot: false },
  ];

  const placed = rawMidis.map((item) => {
    let m = 60 + item.pc;
    while (m < minMidi) m += 12;
    while (m > KEYBOARD_END_MIDI) m -= 12;
    return item.isRoot
      ? buildVoicedNote(m, item.degree, preferFlats, upperRootName)
      : spellNoteAtMidi(m, item.degree, upperRootName, item.letterSteps, preferFlats);
  });

  return placed.sort((a, b) => a.midi - b.midi);
}

export function computePolychordsLab(keyId: string): PolychordsLabAnalysis {
  const keyRoot = getVLKeyRoot(keyId);
  const scale = spellMajorScale(keyRoot);
  const pf = keyRoot.preferFlats;
  const tonicPc = keyRoot.pitchClass;
  const rootLetterIdx = LETTERS.indexOf(keyRoot.baseLetter);

  const spellByInterval = (letterSteps: number, semitones: number, preferFlat: boolean) => {
    const pc = mod12(tonicPc + semitones);
    const letter = LETTERS[(rootLetterIdx + letterSteps) % 7];
    const name = spellForLetter(letter, pc, preferFlat);
    return { name, pc };
  };

  // Lower shell anchor: keep root in 48..59 (C3..B3)
  const bassRootMidi = 48 + tonicPc;

  // Helper to build clean lower shell strictly below upper triad
  const domShellNotes = (): VoicedNote[] => {
    const r = buildVoicedNote(bassRootMidi, '1', pf, keyRoot.label);
    const third = spellNoteAtMidi(bassRootMidi + 4, '3', keyRoot.label, 2, pf);
    const b7 = spellNoteAtMidi(bassRootMidi + 10, 'b7', keyRoot.label, 6, true);
    return [r, third, b7];
  };

  const domAlteredShellNotes = (): VoicedNote[] => {
    const r = buildVoicedNote(bassRootMidi, '1', pf, keyRoot.label);
    const third = spellNoteAtMidi(bassRootMidi + 4, '3', keyRoot.label, 2, pf);
    const b7 = spellNoteAtMidi(bassRootMidi + 10, 'b7', keyRoot.label, 6, true);
    const b9 = spellNoteAtMidi(bassRootMidi + 13, 'b9', keyRoot.label, 1, true);
    return [r, third, b7, b9];
  };

  const maj7ShellNotes = (): VoicedNote[] => {
    const r = buildVoicedNote(bassRootMidi, '1', pf, keyRoot.label);
    const third = spellNoteAtMidi(bassRootMidi + 4, '3', keyRoot.label, 2, pf);
    const maj7 = spellNoteAtMidi(bassRootMidi + 11, '7', keyRoot.label, 6, pf);
    return [r, third, maj7];
  };

  const majorTriadLowerNotes = (): VoicedNote[] => {
    const r = buildVoicedNote(bassRootMidi, '1', pf, keyRoot.label);
    const third = spellNoteAtMidi(bassRootMidi + 4, '3', keyRoot.label, 2, pf);
    const fifth = spellNoteAtMidi(bassRootMidi + 7, '5', keyRoot.label, 4, pf);
    return [r, third, fifth];
  };

  // 1) Tríada Mayor un tono arriba sobre Dominante (II / I7 -> 9, #11, 13)
  const superII = spellByInterval(1, 2, false);
  const domShell = domShellNotes();
  const minUpperForDom = Math.min(72, domShell[domShell.length - 1].midi + 2);
  const upperIIOnDom = buildUpperMajorTriad(superII.name, superII.pc, false, minUpperForDom);

  // 2) Tríada Mayor en bVI sobre Dominante alterado (bVI / I7(b9) -> b9, #9, b13)
  const superBVI = spellByInterval(5, 8, true);
  const domAltShell = domAlteredShellNotes();
  const minUpperForAlt = Math.min(72, domAltShell[domAltShell.length - 1].midi + 1);
  const upperBVIOnDom = buildUpperMajorTriad(superBVI.name, superBVI.pc, true, minUpperForAlt);

  // 3) Tríada Mayor un tono arriba sobre Imaj7 (II / Imaj7 -> Lidio luminoso 9, #11, 13)
  const majShell = maj7ShellNotes();
  const minUpperForMaj = Math.min(72, majShell[majShell.length - 1].midi + 2);
  const upperIIOnMaj = buildUpperMajorTriad(superII.name, superII.pc, false, minUpperForMaj);

  // 4) Superposición Bitonal Contrastante a distancia de tritono (bV / I -> Petrushka / Bitonal)
  const tritonePc = mod12(tonicPc + 6);
  const tritoneName = pf ? FLAT_NAMES[tritonePc] : SHARP_NAMES[tritonePc];
  const lowerTriad = majorTriadLowerNotes();
  const minUpperForBito = Math.min(72, lowerTriad[lowerTriad.length - 1].midi + 3);
  const upperTritoneTriad = buildUpperMajorTriad(tritoneName, tritonePc, pf, minUpperForBito);

  const polychords: PolychordCardBlueprint[] = [
    {
      id: 'dom-sharp11',
      title: `1. Dominante #11 Brillante (${superII.name} sobre ${keyRoot.label}7)`,
      quizLabel: 'Dominante #11 Brillante (US II)',
      quizCue: 'Tríada mayor un tono arriba sobre acorde dominante → 9, #11 y 13',
      polychordNotation: `${superII.name} / ${keyRoot.label}7`,
      romanRatio: 'II / I7 (Upper Structure II)',
      lowerStructureSymbol: `${keyRoot.label}7 (1–3–b7)`,
      lowerStructureRole: `Base dominante en registro grave-medio (${domShell.map((n) => n.displayName).join(' – ')})`,
      upperStructureSymbol: `${superII.name} Mayor`,
      upperStructureRole: `Tríada mayor un tono arriba (${upperIIOnDom.map((n) => n.displayName).join(' – ')})`,
      resultingChordSymbol: `${keyRoot.label}13(#11)`,
      resultingTensionsLabel: `9 (${upperIIOnDom[0].displayName}), #11 (${upperIIOnDom[1].displayName}) y 13 (${upperIIOnDom[2].displayName})`,
      auditoryEffect:
        'Sonoridad Lidia Dominante abierta, brillante y sofisticada; muy usada en big band, jazz moderno, fusiones funk y finales luminosos.',
      spacingExplanation: `Al dejar el esqueleto 1–3–b7 de ${keyRoot.label}7 abajo y ubicar la tríada de ${superII.name} Mayor en el registro superior, el choque del tritono (#11) se escucha expansivo y limpio sin ensuciar el bajo.`,
      lowerNotes: domShell,
      upperNotes: upperIIOnDom,
      combinedNotes: [...domShell, ...upperIIOnDom].sort((a, b) => a.midi - b.midi),
    },
    {
      id: 'dom-altered',
      title: `2. Dominante Alterada Tensa (${superBVI.name} sobre ${keyRoot.label}7(b9))`,
      quizLabel: 'Dominante Alterada Tensa (US bVI)',
      quizCue: 'Tríada mayor en bVI sobre dominante → b9, #9 y b13',
      polychordNotation: `${superBVI.name} / ${keyRoot.label}7(b9)`,
      romanRatio: 'bVI / I7(b9) (Upper Structure bVI)',
      lowerStructureSymbol: `${keyRoot.label}7(b9) (1–3–b7–b9)`,
      lowerStructureRole: `Base dominante con b9 (${domAltShell.map((n) => n.displayName).join(' – ')})`,
      upperStructureSymbol: `${superBVI.name} Mayor`,
      upperStructureRole: `Tríada mayor en bVI (${upperBVIOnDom.map((n) => n.displayName).join(' – ')})`,
      resultingChordSymbol: `${keyRoot.label}7(b9,#9,b13)`,
      resultingTensionsLabel: `b9 (${domAltShell[3].displayName}), #9 y b13 (${upperBVIOnDom.map((n) => n.displayName).join(', ')})`,
      auditoryEffect:
        'Máxima tensión alterada de jazz y gospel avanzado: oscura, dramática y con una atracción explosiva que exige resolver hacia la tónica menor o mayor.',
      spacingExplanation: `Separar las notas guía de ${keyRoot.label}7(b9) en la mano izquierda y proyectar la tríada de ${superBVI.name} arriba permite percibir simultáneamente la b9, la #9 y la b13 con gran claridad orquestal.`,
      lowerNotes: domAltShell,
      upperNotes: upperBVIOnDom,
      combinedNotes: [...domAltShell, ...upperBVIOnDom].sort((a, b) => a.midi - b.midi),
    },
    {
      id: 'lydian-maj',
      title: `3. Color Lidio Luminoso (${superII.name} sobre ${keyRoot.label}maj7)`,
      quizLabel: 'Color Lidio Luminoso (II / Imaj7)',
      quizCue: 'Tríada mayor un tono arriba sobre Imaj7 → brillo cinematográfico #11',
      polychordNotation: `${superII.name} / ${keyRoot.label}maj7`,
      romanRatio: 'II / Imaj7 (Poliacorde Lidio)',
      lowerStructureSymbol: `${keyRoot.label}maj7 (1–3–7)`,
      lowerStructureRole: `Base mayor 7ª abierta (${majShell.map((n) => n.displayName).join(' – ')})`,
      upperStructureSymbol: `${superII.name} Mayor`,
      upperStructureRole: `Tríada mayor del II grado (${upperIIOnMaj.map((n) => n.displayName).join(' – ')})`,
      resultingChordSymbol: `${keyRoot.label}maj13(#11)`,
      resultingTensionsLabel: `9 (${upperIIOnMaj[0].displayName}), #11 (${upperIIOnMaj[1].displayName}) y 13 (${upperIIOnMaj[2].displayName})`,
      auditoryEffect:
        'Atmósfera mágica, flotante y cinematográfica (John Williams, Joe Hisaishi, jazz contemporáneo): la tónica brilla sin perder serenidad.',
      spacingExplanation: `Al omitir la 5ª abajo y situar ${superII.name} Mayor arriba de la 7ª mayor (${scale[6].name}), la #11 brilla como un rayo de luz sin chocar de forma áspera en los graves.`,
      lowerNotes: majShell,
      upperNotes: upperIIOnMaj,
      combinedNotes: [...majShell, ...upperIIOnMaj].sort((a, b) => a.midi - b.midi),
    },
    {
      id: 'bitonal-tritone',
      title: `4. Superposición Bitonal Contrastante (${tritoneName} sobre ${keyRoot.label})`,
      quizLabel: 'Contraste Bitonal (bV / I)',
      quizCue: 'Dos tríadas mayores a distancia de tritono (Acorde Petrushka)',
      polychordNotation: `${tritoneName} / ${keyRoot.label}`,
      romanRatio: 'bV / I (Poliacorde Bitonal)',
      lowerStructureSymbol: `${keyRoot.label} Mayor`,
      lowerStructureRole: `Tríada mayor de tónica (${lowerTriad.map((n) => n.displayName).join(' – ')})`,
      upperStructureSymbol: `${tritoneName} Mayor`,
      upperStructureRole: `Tríada mayor a un tritono (${upperTritoneTriad.map((n) => n.displayName).join(' – ')})`,
      resultingChordSymbol: `${tritoneName} / ${keyRoot.label} (Bitonal)`,
      resultingTensionsLabel: `b9, #11 y 7ª mayor superpuestas simultáneamente como dos centros tonales opuestos`,
      auditoryEffect:
        'Tensión enigmática, moderna y de ciencia ficción o suspenso sinfónico (Stravinsky, música de cine y jazz vanguardista): dos tonalidades completas conviven en choque controlado.',
      spacingExplanation: `Ambas tríadas son completamente estables por separado (${keyRoot.label} abajo y ${tritoneName} arriba); mantenerlas en registros distintos permite que el oído distinga las dos identidades tonales a la vez.`,
      lowerNotes: lowerTriad,
      upperNotes: upperTritoneTriad,
      combinedNotes: [...lowerTriad, ...upperTritoneTriad].sort((a, b) => a.midi - b.midi),
    },
  ];

  return {
    keyRoot,
    polychords,
  };
}
