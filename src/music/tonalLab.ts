import {
  BaseLetter,
  buildVoicedNote,
  KEYBOARD_END_MIDI,
  KEYBOARD_START_MIDI,
  ROOT_OPTIONS,
  RootNoteOption,
  VoicedNote,
} from './theory';

export type TonalFunctionId = 'tonica' | 'subdominante' | 'dominante';
export type ExtensionLevel = 0 | 7 | 9 | 11 | 13;
export type BitonalityPresetId = 'luminosa' | 'moderna-vi' | 'moderna-bvi' | 'tritonal';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

function spellPitchClass(pc: number, useFlats: boolean): string {
  const norm = ((pc % 12) + 12) % 12;
  return useFlats ? FLAT_NAMES[norm] : SHARP_NAMES[norm];
}

function buildKeyConsistentNote(
  midi: number,
  degree: string,
  useFlats: boolean,
  forcedDisplayName?: string
): VoicedNote {
  const display = forcedDisplayName ?? spellPitchClass(midi % 12, useFlats);
  return buildVoicedNote(midi, degree, useFlats, display);
}

// Natural spelling preference for a Major triad or Dominant 7th chord based on its own root pitch class
function majorTriadPrefersFlats(rootPc: number, preferFlatForTritone = false): boolean {
  const norm = ((rootPc % 12) + 12) % 12;
  // Flat major triads: Db(1), Eb(3), F(5), Ab(8), Bb(10); Gb(6) when flat context requested
  if (norm === 1 || norm === 3 || norm === 5 || norm === 8 || norm === 10) return true;
  if (norm === 6) return preferFlatForTritone;
  return false;
}

function dominant7PrefersFlats(rootPc: number): boolean {
  const norm = ((rootPc % 12) + 12) % 12;
  // C7 (Bb), Db7, Eb7, F7 (Eb), Gb7, Ab7, Bb7 use flats; D7, E7, G7, A7, B7 use sharps/naturals
  return norm === 0 || norm === 1 || norm === 3 || norm === 5 || norm === 6 || norm === 8 || norm === 10;
}

export interface TonalFunctionGroupMeta {
  id: TonalFunctionId;
  title: string;
  metaphor: string;
  summary: string;
  principalDegreeIndex: number; // 0=I, 3=IV, 4=V
  degreeIndices: number[]; // indices into 0..6 diatonic degrees
}

export const TONAL_FUNCTION_GROUPS: TonalFunctionGroupMeta[] = [
  {
    id: 'tonica',
    title: 'Tónica',
    metaphor: 'El Hogar / Reposo',
    summary: 'Estabilidad, centro de gravedad y sensación de descanso o llegada.',
    principalDegreeIndex: 0,
    degreeIndices: [0, 5, 2], // I, vi, iii
  },
  {
    id: 'subdominante',
    title: 'Subdominante',
    metaphor: 'El Movimiento / Despegue',
    summary: 'Apertura armónica y transición que aleja suavemente del hogar.',
    principalDegreeIndex: 3,
    degreeIndices: [3, 1], // IV, ii
  },
  {
    id: 'dominante',
    title: 'Dominante',
    metaphor: 'La Tensión / El Imán',
    summary: 'Energía armónica activa con atracción directa para resolver a casa.',
    principalDegreeIndex: 4,
    degreeIndices: [4, 6], // V, vii°
  },
];

interface DegreeBlueprint {
  index: number; // 0..6
  roman: string;
  functionId: TonalFunctionId;
  isPrincipal: boolean;
  scaleSemitone: number;
  quality: 'maj' | 'min' | 'dim';
  triadIntervals: number[];
  triadDegrees: string[];
  ext7: { semitone: number; degree: string };
  ext9: { semitone: number; degree: string };
  ext11: { semitone: number; degree: string };
  ext13: { semitone: number; degree: string };
  emotionTitle: string;
  emotionDescription: string;
  seventhEmotion: string;
  eleventhNuance: string;
  sharedNoteRole: string;
}

const DEGREE_BLUEPRINTS: DegreeBlueprint[] = [
  {
    index: 0,
    roman: 'I',
    functionId: 'tonica',
    isPrincipal: true,
    scaleSemitone: 0,
    quality: 'maj',
    triadIntervals: [0, 4, 7],
    triadDegrees: ['1', '3', '5'],
    ext7: { semitone: 11, degree: '7' },
    ext9: { semitone: 14, degree: '9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 21, degree: '13' },
    emotionTitle: 'Calma, claridad y resolución',
    emotionDescription:
      'Es el punto de partida y el descanso absoluto. Proyecta seguridad, luz y sensación de haber llegado a casa.',
    seventhEmotion: 'Soñador, cálido y cinematográfico (Maj7): suaviza la llegada con elegancia.',
    eleventhNuance: 'Suspensión aérea y moderna sobre la tónica.',
    sharedNoteRole:
      'Es el pilar principal de la función de Tónica; los grados vi y iii comparten 2 de sus 3 notas.',
  },
  {
    index: 1,
    roman: 'ii',
    functionId: 'subdominante',
    isPrincipal: false,
    scaleSemitone: 2,
    quality: 'min',
    triadIntervals: [0, 3, 7],
    triadDegrees: ['1', 'b3', '5'],
    ext7: { semitone: 10, degree: 'b7' },
    ext9: { semitone: 14, degree: '9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 21, degree: '13' },
    emotionTitle: 'Reflexión elegante y preparación',
    emotionDescription:
      'Aporta un movimiento suave y sofisticado hacia el dominante. Es el favorito del jazz, el pop y el bolero para abrir cadencias.',
    seventhEmotion: 'Cálido, aterciopelado y soul (m7): crea un puente sumamente natural hacia el V7.',
    eleventhNuance: 'Atmósfera flotante y abierta tipo jazz moderno (m11).',
    sharedNoteRole:
      'por eso sustituye al IV con un color más íntimo y sofisticado sin perder el impulso subdominante.',
  },
  {
    index: 2,
    roman: 'iii',
    functionId: 'tonica',
    isPrincipal: false,
    scaleSemitone: 4,
    quality: 'min',
    triadIntervals: [0, 3, 7],
    triadDegrees: ['1', 'b3', '5'],
    ext7: { semitone: 10, degree: 'b7' },
    ext9: { semitone: 13, degree: 'b9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 20, degree: 'b13' },
    emotionTitle: 'Dulzura etérea y melancolía sutil',
    emotionDescription:
      'Extiende el reposo con un matiz delicado y ligeramente agridulce, muy usado para prolongar frases románticas.',
    seventhEmotion: 'Cálido y nostálgico (m7): enlaza la calma de la tónica con un brillo emotivo.',
    eleventhNuance: 'Suspensión mística con aire frigio (m11).',
    sharedNoteRole:
      'por eso puede reemplazar o prolongar al I aportando un reposo más ligero y delicado.',
  },
  {
    index: 3,
    roman: 'IV',
    functionId: 'subdominante',
    isPrincipal: true,
    scaleSemitone: 5,
    quality: 'maj',
    triadIntervals: [0, 4, 7],
    triadDegrees: ['1', '3', '5'],
    ext7: { semitone: 11, degree: '7' },
    ext9: { semitone: 14, degree: '9' },
    ext11: { semitone: 18, degree: '#11' },
    ext13: { semitone: 21, degree: '13' },
    emotionTitle: 'Expansión, apertura y esperanza',
    emotionDescription:
      'Abre el horizonte armónico y genera sensación de vuelo o libertad. Despega del hogar sin crear tensión agresiva.',
    seventhEmotion: 'Soñador, luminoso y evocador (Maj7): multiplica la sensación de amplitud.',
    eleventhNuance: 'Brillo Lidio cinematográfico (#11): flotante, mágico y de película.',
    sharedNoteRole:
      'Es el pilar principal de la función Subdominante; el grado ii comparte 2 de sus 3 notas.',
  },
  {
    index: 4,
    roman: 'V',
    functionId: 'dominante',
    isPrincipal: true,
    scaleSemitone: 7,
    quality: 'maj',
    triadIntervals: [0, 4, 7],
    triadDegrees: ['1', '3', '5'],
    ext7: { semitone: 10, degree: 'b7' },
    ext9: { semitone: 14, degree: '9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 21, degree: '13' },
    emotionTitle: 'Impulso, expectativa y magnetismo',
    emotionDescription:
      'Concentra la tensión armónica más fuerte de la tonalidad. Empuja activamente al oído a desear el regreso al I.',
    seventhEmotion: 'Tensión bluesy y magnética (7): forma el tritono que exige resolver a casa.',
    eleventhNuance: 'Suspensión gospel/pop moderna (11): suaviza el choque antes de resolver.',
    sharedNoteRole:
      'Es el pilar principal de la función Dominante; el grado vii° comparte 2 de sus 3 notas y su sensible.',
  },
  {
    index: 5,
    roman: 'vi',
    functionId: 'tonica',
    isPrincipal: false,
    scaleSemitone: 9,
    quality: 'min',
    triadIntervals: [0, 3, 7],
    triadDegrees: ['1', 'b3', '5'],
    ext7: { semitone: 10, degree: 'b7' },
    ext9: { semitone: 14, degree: '9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 20, degree: 'b13' },
    emotionTitle: 'Nostalgia, intimidad y profundidad',
    emotionDescription:
      'Es el relativo menor: descansa como el hogar, pero tiñe el reposo de emoción introspectiva y sensibilidad.',
    seventhEmotion: 'Cálido, profundo y soul (m7): ideal para baladas, pop emotivo y R&B.',
    eleventhNuance: 'Atmósfera envolvente y serena (m11).',
    sharedNoteRole:
      'por eso puede sustituir al I (cadencia rota) sin perder la sensación de hogar.',
  },
  {
    index: 6,
    roman: 'vii°',
    functionId: 'dominante',
    isPrincipal: false,
    scaleSemitone: 11,
    quality: 'dim',
    triadIntervals: [0, 3, 6],
    triadDegrees: ['1', 'b3', 'b5'],
    ext7: { semitone: 10, degree: 'b7' },
    ext9: { semitone: 13, degree: 'b9' },
    ext11: { semitone: 17, degree: '11' },
    ext13: { semitone: 20, degree: 'b13' },
    emotionTitle: 'Suspenso agudo e inestabilidad',
    emotionDescription:
      'Contiene el tritono natural de la escala mayor sin necesidad de séptima; suena como un V7 sin su nota fundamental.',
    seventhEmotion: 'Agridulce y tenso (m7b5 semidisminuido): puente dramático hacia resoluciones.',
    eleventhNuance: 'Tensión cristalina y flotante lista para resolver.',
    sharedNoteRole:
      'por eso hereda la nota sensible del V y funciona como un dominante ligero de paso.',
  },
];

export interface SharedNoteSummary {
  principalRoman: string;
  principalSymbol: string;
  sharedCount: number;
  totalTriadCount: number;
  sharedNotes: VoicedNote[];
  explanation: string;
}

export interface DiatonicDegreeChord {
  index: number;
  roman: string;
  functionId: TonalFunctionId;
  isPrincipal: boolean;
  rootName: string;
  rootSpanish: string;
  rootLetter: BaseLetter;
  rootIsAccidental: boolean;
  triadSymbol: string;
  extendedSymbol: string;
  extensionLevel: ExtensionLevel;
  formula: string;
  triadNotes: VoicedNote[];
  notes: VoicedNote[];
  emotionTitle: string;
  emotionDescription: string;
  extensionEmotionTitle: string;
  extensionEmotionDescription: string;
  sharedWithPrincipal: SharedNoteSummary;
}

export interface TritoneSubAnalysis {
  keyLabel: string;
  ii7Symbol: string;
  v7Symbol: string;
  bII7Symbol: string;
  imaj7Symbol: string;
  ii7Notes: VoicedNote[];
  v7Notes: VoicedNote[];
  bII7Notes: VoicedNote[];
  imaj7Notes: VoicedNote[];
  sharedTritoneNotes: VoicedNote[];
  v7TritoneRoles: string;
  bII7TritoneRoles: string;
  classicalBassLine: string;
  tritoneBassLine: string;
}

export interface BitonalityExample {
  id: BitonalityPresetId;
  categoryIndex: 1 | 2 | 3;
  title: string;
  subtitle: string;
  romanRatio: string;
  slashTitle: string;
  leftHandSymbol: string;
  rightHandSymbol: string;
  resultingColorLabel: string;
  emotionSummary: string;
  practicalTip: string;
  leftHandNotes: VoicedNote[];
  rightHandNotes: VoicedNote[];
  combinedNotes: VoicedNote[];
}

export interface TonalJourneyStep {
  roman: string;
  symbol: string;
  stageLabel: string;
  notes: VoicedNote[];
}

export interface TonalJourneyPreset {
  id: 'basico' | 'emotivo' | 'extendido';
  title: string;
  romanSummary: string;
  arcDescription: string;
  stepMs: number;
  steps: TonalJourneyStep[];
}

export function getRootOption(keyId: string): RootNoteOption {
  return ROOT_OPTIONS.find((r) => r.id === keyId) ?? ROOT_OPTIONS[0];
}

function buildSymbolForDegree(
  rootName: string,
  blueprint: DegreeBlueprint,
  ext: ExtensionLevel
): string {
  const { quality, index } = blueprint;
  if (ext === 0) {
    if (quality === 'maj') return rootName;
    if (quality === 'min') return `${rootName}m`;
    return `${rootName}°`;
  }

  if (quality === 'maj') {
    const isDom = index === 4;
    if (isDom) {
      if (ext === 7) return `${rootName}7`;
      if (ext === 9) return `${rootName}9`;
      if (ext === 11) return `${rootName}11`;
      return `${rootName}13`;
    }
    const isLydian = index === 3;
    if (ext === 7) return `${rootName}maj7`;
    if (ext === 9) return `${rootName}maj9`;
    if (ext === 11) return isLydian ? `${rootName}maj9#11` : `${rootName}maj11`;
    return isLydian ? `${rootName}maj13#11` : `${rootName}maj13`;
  }

  if (quality === 'min') {
    if (ext === 7) return `${rootName}m7`;
    if (ext === 9) return index === 2 ? `${rootName}m7(b9)` : `${rootName}m9`;
    if (ext === 11) return `${rootName}m11`;
    return index === 2 || index === 5 ? `${rootName}m11(b13)` : `${rootName}m13`;
  }

  // Diminished vii° -> half-diminished m7b5 with diatonic extensions
  if (ext === 7) return `${rootName}m7b5`;
  if (ext === 9) return `${rootName}m7b5(b9)`;
  if (ext === 11) return `${rootName}m11b5`;
  return `${rootName}m11b5(b13)`;
}

function describeExtensionEmotion(
  blueprint: DegreeBlueprint,
  ext: ExtensionLevel
): { title: string; description: string } {
  if (ext === 0) {
    return {
      title: 'Tríada Base (Sin Extensiones)',
      description:
        'Sonido puro, directo y enfocado. Activa +7, +9, +11 o +13 para escuchar cómo las capas superiores transforman su emoción.',
    };
  }
  if (ext === 7) {
    return {
      title: 'Color de la 7ª — Profundidad y Madurez',
      description: blueprint.seventhEmotion,
    };
  }
  if (ext === 9) {
    return {
      title: 'Color de la 9ª — Aire, Brillo y Modernidad',
      description:
        'Abre el acorde hacia arriba añadiendo frescura, amplitud espacial y un carácter contemporáneo muy expresivo.',
    };
  }
  if (ext === 11) {
    return {
      title: 'Color de la 11ª — Suspensión y Atmósfera Flotante',
      description: `${blueprint.eleventhNuance} Mezcla movimiento y misterio sin cerrar por completo la resolución.`,
    };
  }
  return {
    title: 'Color de la 13ª — Riqueza Total y Exuberancia Orquestal',
    description:
      'Despliega el espectro armónico completo del acorde: textura lujosa de big band, jazz moderno y cine.',
  };
}

/**
 * Computes all 7 diatonic degrees of a given Major key with cumulative extensions (0, 7, 9, 11, 13)
 * and exact shared-note analysis against the principal chord of each tonal function.
 * All diatonic notes strictly honor the home key's accidental spelling (# or b).
 */
export function computeDiatonicDegrees(
  keyId: string,
  extensionLevel: ExtensionLevel
): DiatonicDegreeChord[] {
  const keyRoot = getRootOption(keyId);
  const preferFlats = keyRoot.preferFlats;

  // First build every triad so we can compute exact shared notes with I, IV, and V
  const baseTriads = DEGREE_BLUEPRINTS.map((bp) => {
    const degreePc = (keyRoot.pitchClass + bp.scaleSemitone) % 12;
    const baseMidi = KEYBOARD_START_MIDI + degreePc; // C3..B3 (48..59)
    const forcedRoot = bp.index === 0 ? keyRoot.label : undefined;

    const triadNotes = bp.triadIntervals.map((interval, idx) =>
      buildKeyConsistentNote(
        baseMidi + interval,
        bp.triadDegrees[idx],
        preferFlats,
        idx === 0 ? forcedRoot : undefined
      )
    );

    const rootNote = triadNotes[0];
    const triadSymbol = buildSymbolForDegree(rootNote.displayName, bp, 0);

    return {
      bp,
      baseMidi,
      rootNote,
      triadSymbol,
      triadNotes,
    };
  });

  return baseTriads.map((entry) => {
    const { bp, baseMidi, rootNote, triadSymbol, triadNotes } = entry;

    // Accumulate extensions cleanly while staying strictly inside C3..B5 (48..83)
    const notes: VoicedNote[] = [...triadNotes];
    const degrees: string[] = [...bp.triadDegrees];

    const appendInterval = (semitone: number, degree: string) => {
      let midi = baseMidi + semitone;
      while (midi > KEYBOARD_END_MIDI) {
        midi -= 12;
      }
      notes.push(buildKeyConsistentNote(midi, degree, preferFlats));
      degrees.push(degree);
    };

    if (extensionLevel >= 7) {
      appendInterval(bp.ext7.semitone, bp.ext7.degree);
    }
    if (extensionLevel >= 9) {
      appendInterval(bp.ext9.semitone, bp.ext9.degree);
    }
    if (extensionLevel >= 11) {
      appendInterval(bp.ext11.semitone, bp.ext11.degree);
    }
    if (extensionLevel >= 13) {
      appendInterval(bp.ext13.semitone, bp.ext13.degree);
    }

    const groupMeta =
      TONAL_FUNCTION_GROUPS.find((g) => g.id === bp.functionId) ?? TONAL_FUNCTION_GROUPS[0];
    const principal = baseTriads[groupMeta.principalDegreeIndex];
    const principalPcs = new Set(principal.triadNotes.map((n) => n.midi % 12));
    const sharedNotes = triadNotes.filter((n) => principalPcs.has(n.midi % 12));

    const sharedNamesList = sharedNotes
      .map((n) => `${n.displayName} (${n.spanishName})`)
      .join(' y ');

    const explanation = bp.isPrincipal
      ? bp.sharedNoteRole
      : `Comparte ${sharedNotes.length} de 3 notas con el ${principal.bp.roman} (${principal.triadSymbol}): ${sharedNamesList} — ${bp.sharedNoteRole}`;

    const extEmotion = describeExtensionEmotion(bp, extensionLevel);

    return {
      index: bp.index,
      roman: bp.roman,
      functionId: bp.functionId,
      isPrincipal: bp.isPrincipal,
      rootName: rootNote.displayName,
      rootSpanish: rootNote.spanishName,
      rootLetter: rootNote.baseLetter,
      rootIsAccidental: rootNote.isAccidental,
      triadSymbol,
      extendedSymbol: buildSymbolForDegree(rootNote.displayName, bp, extensionLevel),
      extensionLevel,
      formula: degrees.join(' - '),
      triadNotes,
      notes,
      emotionTitle: bp.emotionTitle,
      emotionDescription: bp.emotionDescription,
      extensionEmotionTitle: extEmotion.title,
      extensionEmotionDescription: extEmotion.description,
      sharedWithPrincipal: {
        principalRoman: principal.bp.roman,
        principalSymbol: principal.triadSymbol,
        sharedCount: sharedNotes.length,
        totalTriadCount: 3,
        sharedNotes,
        explanation,
      },
    };
  });
}

function placeBassMidi(pc: number, minMidi = KEYBOARD_START_MIDI): number {
  let midi = KEYBOARD_START_MIDI + ((pc % 12) + 12) % 12;
  while (midi < minMidi) midi += 12;
  return midi;
}

function voiceInMidRegister(pc: number, targetMin = 58, targetMax = 74): number {
  let midi = 60 + ((pc % 12) + 12) % 12;
  while (midi < targetMin) midi += 12;
  while (midi > targetMax) midi -= 12;
  return midi;
}

/**
 * Computes the complete Tritone Substitution (V7 <-> bII7) lab for any of the 12 keys,
 * ensuring the shared tritone stays on the EXACT SAME TWO PIANO KEYS between V7 and bII7
 * while each chord uses exact, coherent enharmonic spelling for its own dominant root.
 */
export function computeTritoneSubstitution(keyId: string): TritoneSubAnalysis {
  const keyRoot = getRootOption(keyId);
  const tonicPc = keyRoot.pitchClass;
  const preferFlats = keyRoot.preferFlats;

  const iiPc = (tonicPc + 2) % 12;
  const vPc = (tonicPc + 7) % 12;
  const bIIPc = (tonicPc + 1) % 12;

  // Shared tritone pitch classes:
  // Leading tone (7th degree of key = 3rd of V7 = b7th of bII7)
  // 4th degree of key (b7th of V7 = 3rd of bII7)
  const tritoneLeadPc = (tonicPc + 11) % 12;
  const tritoneFourthPc = (tonicPc + 5) % 12;

  // Place bass line cleanly so ii -> bII -> I drops chromatically (e.g. D3 -> Db3 -> C3)
  const tonicBassMidi = KEYBOARD_START_MIDI + tonicPc; // 48..59
  const iiBassMidi = tonicBassMidi + 2; // 50..61
  const bIIBassMidi = tonicBassMidi + 1; // 49..60
  let vBassMidi = KEYBOARD_START_MIDI + vPc; // 48..59
  if (vBassMidi < KEYBOARD_START_MIDI) vBassMidi += 12;

  // Place the two shared tritone notes in the middle register (above all bass notes)
  const guideMin = Math.max(60, iiBassMidi + 2);
  const tritoneLeadMidi = voiceInMidRegister(tritoneLeadPc, guideMin, 76);
  const tritoneFourthMidi = voiceInMidRegister(tritoneFourthPc, guideMin, 76);

  // Build ii7 (diatonic to home key -> strictly home-key spelling)
  const iiRoot = buildKeyConsistentNote(iiBassMidi, '1', preferFlats);
  const ii7Notes: VoicedNote[] = [
    iiRoot,
    buildKeyConsistentNote(voiceInMidRegister((iiPc + 3) % 12, guideMin, 76), 'b3', preferFlats),
    buildKeyConsistentNote(voiceInMidRegister((iiPc + 7) % 12, guideMin, 76), '5', preferFlats),
    buildKeyConsistentNote(voiceInMidRegister((iiPc + 10) % 12, guideMin, 76), 'b7', preferFlats),
  ].sort((a, b) => a.midi - b.midi);

  // Build V7 (diatonic to home key -> strictly home-key spelling)
  const vRoot = buildKeyConsistentNote(vBassMidi, '1', preferFlats);
  const vFifthMidi = voiceInMidRegister((vPc + 7) % 12, guideMin, 76);
  const vTritone3 = buildKeyConsistentNote(tritoneLeadMidi, '3 (Trit.)', preferFlats);
  const vTritoneB7 = buildKeyConsistentNote(tritoneFourthMidi, 'b7 (Trit.)', preferFlats);
  const v7Notes: VoicedNote[] = [
    vRoot,
    vTritone3,
    buildKeyConsistentNote(vFifthMidi, '5', preferFlats),
    vTritoneB7,
  ].sort((a, b) => a.midi - b.midi);

  // Build bII7 (exact natural spelling for bII7's own root + EXACT SAME TWO TRITONE MIDI KEYS)
  const bIIUseFlats = dominant7PrefersFlats(bIIPc);
  const bIIRoot = buildKeyConsistentNote(bIIBassMidi, '1', bIIUseFlats);
  const bIIFifthMidi = voiceInMidRegister((bIIPc + 7) % 12, guideMin, 76);
  const bIITritone3 = buildKeyConsistentNote(tritoneFourthMidi, '3 (Trit.)', bIIUseFlats);
  const bIITritoneB7 = buildKeyConsistentNote(tritoneLeadMidi, 'b7 (Trit.)', bIIUseFlats);
  const bII7Notes: VoicedNote[] = [
    bIIRoot,
    bIITritone3,
    buildKeyConsistentNote(bIIFifthMidi, '5', bIIUseFlats),
    bIITritoneB7,
  ].sort((a, b) => a.midi - b.midi);

  // Build Imaj7 (diatonic to home key -> strictly home-key spelling)
  const iRoot = buildKeyConsistentNote(tonicBassMidi, '1', preferFlats, keyRoot.label);
  const imaj7Notes: VoicedNote[] = [
    iRoot,
    buildKeyConsistentNote(voiceInMidRegister((tonicPc + 4) % 12, guideMin, 76), '3', preferFlats),
    buildKeyConsistentNote(voiceInMidRegister((tonicPc + 7) % 12, guideMin, 76), '5', preferFlats),
    buildKeyConsistentNote(voiceInMidRegister((tonicPc + 11) % 12, guideMin, 76), '7', preferFlats),
  ].sort((a, b) => a.midi - b.midi);

  const sharedTritoneNotes = [
    buildKeyConsistentNote(tritoneLeadMidi, 'Tritono', preferFlats),
    buildKeyConsistentNote(tritoneFourthMidi, 'Tritono', preferFlats),
  ].sort((a, b) => a.midi - b.midi);

  return {
    keyLabel: `${keyRoot.label} Mayor (${keyRoot.spanish})`,
    ii7Symbol: `${iiRoot.displayName}m7`,
    v7Symbol: `${vRoot.displayName}7`,
    bII7Symbol: `${bIIRoot.displayName}7`,
    imaj7Symbol: `${iRoot.displayName}maj7`,
    ii7Notes,
    v7Notes,
    bII7Notes,
    imaj7Notes,
    sharedTritoneNotes,
    v7TritoneRoles: `${vTritone3.displayName} (${vTritone3.spanishName}) es la 3ª y ${vTritoneB7.displayName} (${vTritoneB7.spanishName}) es la b7ª`,
    bII7TritoneRoles: `${bIITritone3.displayName} (${bIITritone3.spanishName}) pasa a ser la 3ª y ${bIITritoneB7.displayName} (${bIITritoneB7.spanishName}) pasa a ser la b7ª`,
    classicalBassLine: `${iiRoot.displayName} → ${vRoot.displayName} → ${iRoot.displayName}`,
    tritoneBassLine: `${iiRoot.displayName} → ${bIIRoot.displayName} → ${iRoot.displayName}`,
  };
}

/**
 * Computes the 3 practical Bitonality applications (including VI/I and bVI/I variants for Modern Fusion)
 * with strictly separated Left Hand (octave 3) and Right Hand (octave 4-5) inside [48..83]
 * and exact major-triad spelling for every upper triad across all 12 keys.
 */
export function computeBitonalityExamples(keyId: string): BitonalityExample[] {
  const keyRoot = getRootOption(keyId);
  const tonicPc = keyRoot.pitchClass;
  const preferFlats = keyRoot.preferFlats;

  // Base Left Hand triad in octave 3 (kept compact so right hand shines cleanly above)
  const lhBaseMidi = placeBassMidi(tonicPc, KEYBOARD_START_MIDI); // 48..59
  const lhIntervals = [0, 4, 7];
  const lhDegrees = ['MI 1', 'MI 3', 'MI 5'];
  const leftHandNotes = lhIntervals.map((interval, idx) =>
    buildKeyConsistentNote(
      lhBaseMidi + interval,
      lhDegrees[idx],
      preferFlats,
      idx === 0 ? keyRoot.label : undefined
    )
  );
  const lhHighestMidi = Math.max(...leftHandNotes.map((n) => n.midi));
  const lhSymbol = keyRoot.label;

  const buildRightHandTriad = (
    semitoneOffset: number,
    preferFlatForBlackRoot: boolean
  ): { symbol: string; notes: VoicedNote[] } => {
    const rhPc = (tonicPc + semitoneOffset) % 12;
    const rhUseFlats = majorTriadPrefersFlats(rhPc, preferFlatForBlackRoot);

    // Start in octave 4/5 strictly above the left hand's highest note
    let rhRootMidi = 60 + rhPc;
    while (rhRootMidi <= lhHighestMidi) {
      rhRootMidi += 12;
    }

    // If root position [0, 4, 7] exceeds B5 (83), invert smoothly inside octave 4-5 while staying above LH
    let rawSpecs: { midi: number; degree: string }[] = [
      { midi: rhRootMidi, degree: 'MD 1' },
      { midi: rhRootMidi + 4, degree: 'MD 3' },
      { midi: rhRootMidi + 7, degree: 'MD 5' },
    ];

    while (Math.max(...rawSpecs.map((s) => s.midi)) > KEYBOARD_END_MIDI) {
      const maxItem = rawSpecs.reduce((a, b) => (a.midi > b.midi ? a : b));
      if (maxItem.midi - 12 > lhHighestMidi) {
        maxItem.midi -= 12;
      } else {
        rawSpecs = rawSpecs.map((s) => ({ ...s, midi: s.midi - 12 }));
        break;
      }
    }

    rawSpecs.sort((a, b) => a.midi - b.midi);
    const rhRootLabel = spellPitchClass(rhPc, rhUseFlats);
    const notes = rawSpecs.map((spec) =>
      buildKeyConsistentNote(
        Math.max(KEYBOARD_START_MIDI, Math.min(KEYBOARD_END_MIDI, spec.midi)),
        spec.degree,
        rhUseFlats
      )
    );

    return { symbol: rhRootLabel, notes };
  };

  // 1. II / I — Luminous / Cinematic (D over C)
  const rhII = buildRightHandTriad(2, preferFlats);
  // 2a. VI / I — Modern Fusion bright (A over C)
  const rhVI = buildRightHandTriad(9, false);
  // 2b. bVI / I — Modern Fusion neo-soul / modal (Ab over C)
  const rhbVI = buildRightHandTriad(8, true);
  // 3. #IV / I — Tritone Clash / Petrushka (F# over C)
  const rhSharpIV = buildRightHandTriad(6, false);

  const combine = (rhNotes: VoicedNote[]) =>
    [...leftHandNotes, ...rhNotes].sort((a, b) => a.midi - b.midi);

  return [
    {
      id: 'luminosa',
      categoryIndex: 1,
      title: 'Bitonalidad Luminosa / Cinematográfica',
      subtitle: 'Acorde mayor un tono arriba sobre la tónica',
      romanRatio: 'II / I',
      slashTitle: `${rhII.symbol} sobre ${lhSymbol}`,
      leftHandSymbol: `${lhSymbol} Mayor`,
      rightHandSymbol: `${rhII.symbol} Mayor`,
      resultingColorLabel: `${lhSymbol}6/9(#11) (Color Lidio)`,
      emotionSummary:
        'Proyecta una sensación épica, flotante, luminosa y heroica — el recurso estrella de John Williams y Jacob Collier.',
      practicalTip: `Toca ${lhSymbol} en tu mano izquierda y superpone la tríada de ${rhII.symbol} en la derecha: obtienes 9ª, #11ª y 13ª al instante.`,
      leftHandNotes,
      rightHandNotes: rhII.notes,
      combinedNotes: combine(rhII.notes),
    },
    {
      id: 'moderna-vi',
      categoryIndex: 2,
      title: 'Bitonalidad Moderna / Fusión (VI / I)',
      subtitle: 'Tríada mayor del VI grado sobre la tónica',
      romanRatio: 'VI / I',
      slashTitle: `${rhVI.symbol} sobre ${lhSymbol}`,
      leftHandSymbol: `${lhSymbol} Mayor`,
      rightHandSymbol: `${rhVI.symbol} Mayor`,
      resultingColorLabel: `${lhSymbol}13(b9) / Color Fusión`,
      emotionSummary:
        'Crea un color sofisticado, urbano y eléctrico muy característico del jazz fusión y arreglos modernos de vientos.',
      practicalTip: `Superponer ${rhVI.symbol} sobre ${lhSymbol} aporta la 13ª, la b9ª y la 3ª, generando tensión brillante lista para moverse.`,
      leftHandNotes,
      rightHandNotes: rhVI.notes,
      combinedNotes: combine(rhVI.notes),
    },
    {
      id: 'moderna-bvi',
      categoryIndex: 2,
      title: 'Bitonalidad Moderna / Fusión (bVI / I)',
      subtitle: 'Tríada mayor del bVI grado sobre la tónica',
      romanRatio: 'bVI / I',
      slashTitle: `${rhbVI.symbol} sobre ${lhSymbol}`,
      leftHandSymbol: `${lhSymbol} Mayor`,
      rightHandSymbol: `${rhbVI.symbol} Mayor`,
      resultingColorLabel: `${lhSymbol} (b13 / #9) Neo-Soul`,
      emotionSummary:
        'Mezcla la luz del acorde base con un giro oscuro y aterciopelado de intercambio modal, ideal para neo-soul y gospel contemporáneo.',
      practicalTip: `Al tocar ${rhbVI.symbol} en la mano derecha sobre ${lhSymbol} en el bajo, la nota común de la tónica amarra el choque con elegancia.`,
      leftHandNotes,
      rightHandNotes: rhbVI.notes,
      combinedNotes: combine(rhbVI.notes),
    },
    {
      id: 'tritonal',
      categoryIndex: 3,
      title: 'Choque Tritonal / Suspenso',
      subtitle: 'Dos tonalidades separadas por un tritono (Acorde de Petrushka)',
      romanRatio: '#IV / I',
      slashTitle: `${rhSharpIV.symbol} sobre ${lhSymbol}`,
      leftHandSymbol: `${lhSymbol} Mayor`,
      rightHandSymbol: `${rhSharpIV.symbol} Mayor`,
      resultingColorLabel: 'Acorde de Petrushka (#IV / I)',
      emotionSummary:
        'Superpone dos polos opuestos separados por 6 semitonos, proyectando misterio extremo, vértigo y tensión de película.',
      practicalTip: `Inmortalizado por Ígor Stravinski: tocar ${rhSharpIV.symbol} contra ${lhSymbol} crea un choque cinematográfico inmediato de máximo suspenso.`,
      leftHandNotes,
      rightHandNotes: rhSharpIV.notes,
      combinedNotes: combine(rhSharpIV.notes),
    },
  ];
}

/**
 * Computes the 3 quick Tonal Function journeys recalculated live for the chosen key.
 */
export function computeTonalJourneys(keyId: string): TonalJourneyPreset[] {
  const triads = computeDiatonicDegrees(keyId, 0);
  const ninths = computeDiatonicDegrees(keyId, 9);
  const thirteenths = computeDiatonicDegrees(keyId, 13);

  const I = triads[0];
  const IV = triads[3];
  const V = triads[4];
  const vi = triads[5];

  const ii9 = ninths[1];
  const V13 = thirteenths[4];
  const Imaj9 = ninths[0];

  return [
    {
      id: 'basico',
      title: 'Viaje Básico',
      romanSummary: 'I – IV – V – I',
      arcDescription: 'Hogar → Despegue → Tensión → Regreso',
      stepMs: 920,
      steps: [
        { roman: 'I', symbol: I.triadSymbol, stageLabel: 'Hogar', notes: I.notes },
        { roman: 'IV', symbol: IV.triadSymbol, stageLabel: 'Despegue', notes: IV.notes },
        { roman: 'V', symbol: V.triadSymbol, stageLabel: 'Tensión', notes: V.notes },
        { roman: 'I', symbol: I.triadSymbol, stageLabel: 'Regreso', notes: I.notes },
      ],
    },
    {
      id: 'emotivo',
      title: 'Viaje Emotivo',
      romanSummary: 'I – vi – IV – V',
      arcDescription: 'Luz → Nostalgia → Expansión → Impulso',
      stepMs: 920,
      steps: [
        { roman: 'I', symbol: I.triadSymbol, stageLabel: 'Luz', notes: I.notes },
        { roman: 'vi', symbol: vi.triadSymbol, stageLabel: 'Nostalgia', notes: vi.notes },
        { roman: 'IV', symbol: IV.triadSymbol, stageLabel: 'Expansión', notes: IV.notes },
        { roman: 'V', symbol: V.triadSymbol, stageLabel: 'Impulso', notes: V.notes },
      ],
    },
    {
      id: 'extendido',
      title: 'Viaje Extendido',
      romanSummary: 'ii9 – V13 – Imaj9',
      arcDescription: 'Color, aire y extensiones en contexto real',
      stepMs: 1120,
      steps: [
        { roman: 'ii9', symbol: ii9.extendedSymbol, stageLabel: 'Subdominante 9ª', notes: ii9.notes },
        { roman: 'V13', symbol: V13.extendedSymbol, stageLabel: 'Dominante 13ª', notes: V13.notes },
        { roman: 'Imaj9', symbol: Imaj9.extendedSymbol, stageLabel: 'Hogar 9ª', notes: Imaj9.notes },
      ],
    },
  ];
}
