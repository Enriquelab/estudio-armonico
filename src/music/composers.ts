import { BaseLetter, buildVoicedNote, VoicedNote } from './theory';
import { GroovePatternId } from '../audio/rhodesEngine';

export interface ComposerChordStep {
  bar: number;
  symbol: string;
  roman: string;
  rootLetter: BaseLetter;
  functionNote: string;
  formula: string;
  notes: VoicedNote[];
}

export interface ComposerProfile {
  id: string;
  name: string;
  shortName: string;
  styleLabel: string;
  keyLabel: string;
  defaultBpm: number;
  groovePattern: GroovePatternId;
  grooveLabel: string;
  harmonicDna: string[];
  applicableTrick: string;
  progressionSummary: string;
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
];
