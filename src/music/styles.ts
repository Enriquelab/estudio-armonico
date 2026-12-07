import { buildVoicedNote, VoicedNote } from './theory';

export type StyleId =
  | 'funk'
  | 'jazz'
  | 'gospel'
  | 'worship'
  | 'blues'
  | 'salsa'
  | 'cumbia'
  | 'corrido'
  | 'pentecostal'
  | 'bolero'
  | 'prog-metal'
  | 'gospel-moderno'
  | 'worship-adoracion';

export interface StyleMeasureChord {
  bar: number;
  symbol: string;
  romanNumeral: string;
  functionLabel: string;
  formula: string;
  notes: VoicedNote[];
}

export interface HarmonicRecipeItem {
  title: string;
  detail: string;
}

export interface RecommendedScaleInfo {
  rootId: string;
  scaleId: string;
  label: string;
  tip: string;
}

export interface StyleProgressionVariant {
  id: string;
  label: string;
  romanSummary: string;
  keyLabel: string;
  description: string;
  measures: StyleMeasureChord[];
}

export interface StylePreset {
  id: StyleId;
  name: string;
  subtitle: string;
  keyLabel: string;
  defaultBpm: number;
  minBpm: number;
  maxBpm: number;
  groovePattern:
    | 'funk'
    | 'jazz'
    | 'gospel'
    | 'worship'
    | 'blues'
    | 'salsa'
    | 'cumbia'
    | 'corrido'
    | 'pentecostal'
    | 'bolero'
    | 'simple';
  recipeSummary: string;
  recipePoints: HarmonicRecipeItem[];
  recommendedScale: RecommendedScaleInfo;
  measures: StyleMeasureChord[];
  typicalProgressions?: StyleProgressionVariant[];
}

function makeNote(midi: number, degree: string, displayName: string): VoicedNote {
  return buildVoicedNote(midi, degree, displayName.includes('b'), displayName);
}

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'funk',
    name: 'Funk',
    subtitle: 'Base modal dórica con tensiones percusivas y síncopas',
    keyLabel: 'Re Dórico',
    defaultBpm: 102,
    minBpm: 72,
    maxBpm: 126,
    groovePattern: 'funk',
    recipeSummary:
      'El sonido funk sobre el piano eléctrico se construye con ciclos repetitivos de dos a cuatro compases, dominantes con 13ª brillante y acordes menores con 9ª y 11ª tocados con ataques cortos y sincopados.',
    recipePoints: [
      {
        title: 'Extensiones características',
        detail: 'Acordes m9, m11 y dominantes 13 y 7#9 que aportan brillo sin perder precisión rítmica.',
      },
      {
        title: 'Sustitución y cromatismo',
        detail: 'Aproximación cromática de un semitono y uso del dominante alterado (A7#9) para volver al primer compás.',
      },
      {
        title: 'Disposición de voces',
        detail: 'Mano izquierda firme en tónica y séptima, y mano derecha en golpes percusivos de 9ª, 11ª y 13ª.',
      },
    ],
    recommendedScale: {
      rootId: 'D',
      scaleId: 'dorico',
      label: 'Re Modo Dórico',
      tip: 'Su 6ª mayor (Si natural) encaja directo con la 3ª de G13 y le da el toque bailable al solo.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Dm9',
        romanNumeral: 'im9',
        functionLabel: 'Tónica dórica con novena',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(53, 'b3', 'F'),
          makeNote(57, '5', 'A'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
        ],
      },
      {
        bar: 2,
        symbol: 'G13',
        romanNumeral: 'IV13',
        functionLabel: 'Color dórico con trecena',
        formula: '1 - 3 - b7 - 9 - 13',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(65, 'b7', 'F'),
          makeNote(69, '9', 'A'),
          makeNote(76, '13', 'E'),
        ],
      },
      {
        bar: 3,
        symbol: 'Dm11',
        romanNumeral: 'im11',
        functionLabel: 'Acorde modal abierto',
        formula: '1 - b3 - b7 - 9 - 11',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(53, 'b3', 'F'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
          makeNote(67, '11', 'G'),
        ],
      },
      {
        bar: 4,
        symbol: 'A7#9',
        romanNumeral: 'V7#9',
        functionLabel: 'Tensión alterada de retorno',
        formula: '1 - 3 - b7 - #9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(61, '3', 'C#'),
          makeNote(67, 'b7', 'G'),
          makeNote(72, '#9', 'C'),
        ],
      },
    ],
  },
  {
    id: 'jazz',
    name: 'Jazz',
    subtitle: 'Progresión II–V–I–VI con notas guía y alteraciones',
    keyLabel: 'Do Mayor',
    defaultBpm: 92,
    minBpm: 64,
    maxBpm: 132,
    groovePattern: 'jazz',
    recipeSummary:
      'El lenguaje del jazz prioriza la conducción suave entre la 3ª y la 7ª (notas guía), enriquecidas con novenas, oncenas y dominantes alterados antes de resolver con calidez hacia la tónica Maj9.',
    recipePoints: [
      {
        title: 'Extensiones características',
        detail: 'Grado II en m11, grado V alterado (7#9b13) y resolución cálida sobre Maj9.',
      },
      {
        title: 'Sustituciones armónicas',
        detail: 'Las tensiones #9 y b13 en G7alt replican el color de la sustitución tritonal (Db7).',
      },
      {
        title: 'Disposición de voces',
        detail: 'Enlaces cerrados donde las notas superiores se desplazan apenas un semitono o tono entero.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'mayor',
      label: 'Do Escala Mayor',
      tip: 'Cubre los acordes diatónicos de la progresión; puedes alternar notas cromáticas sobre el G7alt.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Dm11',
        romanNumeral: 'iim11',
        functionLabel: 'Subdominante suave',
        formula: '1 - b3 - b7 - 9 - 11',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
          makeNote(65, 'b3', 'F'),
          makeNote(67, '11', 'G'),
        ],
      },
      {
        bar: 2,
        symbol: 'G7alt',
        romanNumeral: 'V7alt',
        functionLabel: 'Dominante alterado (#9, b13)',
        formula: '1 - 3 - b7 - #9 - b13',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(63, 'b13', 'Eb'),
          makeNote(65, 'b7', 'F'),
          makeNote(70, '#9', 'A#'),
        ],
      },
      {
        bar: 3,
        symbol: 'CMaj9',
        romanNumeral: 'IMaj9',
        functionLabel: 'Resolución tónica cálida',
        formula: '1 - 3 - 5 - 7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(59, '7', 'B'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
          makeNote(67, '5', 'G'),
        ],
      },
      {
        bar: 4,
        symbol: 'A7b13',
        romanNumeral: 'VI7b13',
        functionLabel: 'Dominante secundario hacia II',
        formula: '1 - 3 - b7 - b13',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(61, '3', 'C#'),
          makeNote(65, 'b13', 'F'),
          makeNote(67, 'b7', 'G'),
        ],
      },
    ],
  },
  {
    id: 'gospel',
    name: 'Góspel',
    subtitle: 'Acordes de paso disminuidos y dominantes suspendidos',
    keyLabel: 'Do Mayor',
    defaultBpm: 76,
    minBpm: 56,
    maxBpm: 108,
    groovePattern: 'gospel',
    recipeSummary:
      'La armonía góspel destaca por el movimiento ascendente del bajo, los acordes disminuidos de paso entre grados vecinos y los dominantes suspendidos 7sus4 y 9sus4 cargados de expresividad.',
    recipePoints: [
      {
        title: 'Acordes de paso disminuidos',
        detail: 'C#°7 conecta cromáticamente I (CMaj9) con II (Dm9), funcionando como un A7b9 sin nota raíz.',
      },
      {
        title: 'Dominantes suspendidos (7sus4)',
        detail: 'G9sus4 superpone una tríada de Fa mayor sobre bajo en Sol, creando calidez antes de resolver.',
      },
      {
        title: 'Disposición de voces',
        detail: 'Arpegiados rápidos ascendentes en el tiempo 1 y registro medio-grave rico en el piano eléctrico.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'pentatonica-mayor',
      label: 'Do Pentatónica Mayor',
      tip: 'Ideal para floreos melódicos cálidos y adornos cantables sobre toda la progresión góspel.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'CMaj9',
        romanNumeral: 'IMaj9',
        functionLabel: 'Tónica expansiva',
        formula: '1 - 3 - 5 - 7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(59, '7', 'B'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 2,
        symbol: 'C#°7',
        romanNumeral: '#I°7',
        functionLabel: 'Acorde de paso disminuido',
        formula: '1 - b3 - b5 - bb7',
        notes: [
          makeNote(49, '1', 'C#'),
          makeNote(55, 'b5', 'G'),
          makeNote(58, 'bb7', 'Bb'),
          makeNote(64, 'b3', 'E'),
        ],
      },
      {
        bar: 3,
        symbol: 'Dm9',
        romanNumeral: 'iim9',
        functionLabel: 'Llegada expresiva al II grado',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(57, '5', 'A'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
          makeNote(65, 'b3', 'F'),
        ],
      },
      {
        bar: 4,
        symbol: 'G9sus4',
        romanNumeral: 'V9sus4',
        functionLabel: 'Dominante suspendido (F/G)',
        formula: '1 - 4 - 5 - b7 - 9',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(60, '4', 'C'),
          makeNote(62, '5', 'D'),
          makeNote(65, 'b7', 'F'),
          makeNote(69, '9', 'A'),
        ],
      },
    ],
  },
  {
    id: 'worship',
    name: 'Adoración (Worship)',
    subtitle: 'Acordes abiertos con add9 y bajos invertidos',
    keyLabel: 'Sol Mayor',
    defaultBpm: 70,
    minBpm: 54,
    maxBpm: 96,
    groovePattern: 'worship',
    recipeSummary:
      'El estilo de adoración contemporánea busca amplitud atmosférica usando acordes abiertos con novenas agregadas (add9), bajos en primera inversión para líneas suaves y notas comunes sostenidas.',
    recipePoints: [
      {
        title: 'Extensiones add9 y notas pedal',
        detail: 'Mantener la 5ª y la tónica aguda (Re y Sol) como notas comunes aporta cohesión y atmósfera.',
      },
      {
        title: 'Acordes con bajo invertido',
        detail: 'D/F# coloca la tercera en el bajo para enlazar por grado conjunto Sol → Fa# → Mi.',
      },
      {
        title: 'Disposición de voces',
        detail: 'Intervalos abiertos de quinta y novena que dejan respirar la resonancia del piano eléctrico.',
      },
    ],
    recommendedScale: {
      rootId: 'G',
      scaleId: 'mayor',
      label: 'Sol Escala Mayor',
      tip: 'Usa notas largas de Sol Mayor y arpegios suaves sobre Re y La para crear ambientes envolventes.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Gadd9',
        romanNumeral: 'Iadd9',
        functionLabel: 'Tónica abierta luminosa',
        formula: '1 - 5 - 9 - 3',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(62, '5', 'D'),
          makeNote(69, '9', 'A'),
          makeNote(71, '3', 'B'),
        ],
      },
      {
        bar: 2,
        symbol: 'D / F#',
        romanNumeral: 'V / 3',
        functionLabel: 'Bajo invertido en tercera',
        formula: '3 (bajo) - 1 - 5 - 9',
        notes: [
          makeNote(54, '3', 'F#'),
          makeNote(62, '1', 'D'),
          makeNote(69, '5', 'A'),
          makeNote(74, '1', 'D'),
        ],
      },
      {
        bar: 3,
        symbol: 'Em9',
        romanNumeral: 'vim9',
        functionLabel: 'Relativo menor atmosférico',
        formula: '1 - 5 - b7 - 9 - b3',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(59, '5', 'B'),
          makeNote(62, 'b7', 'D'),
          makeNote(66, '9', 'F#'),
          makeNote(67, 'b3', 'G'),
        ],
      },
      {
        bar: 4,
        symbol: 'Cadd9',
        romanNumeral: 'IVadd9',
        functionLabel: 'Subdominante amplio con 9ª',
        formula: '1 - 5 - 9 - 3',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
          makeNote(67, '5', 'G'),
        ],
      },
    ],
  },
  {
    id: 'blues',
    name: 'Blues',
    subtitle: 'Blues lento de 12 compases con dominantes 7, 9 y vuelta final',
    keyLabel: 'Do Blues (12 compases)',
    defaultBpm: 66,
    minBpm: 48,
    maxBpm: 94,
    groovePattern: 'blues',
    recipeSummary:
      'El blues rompe la regla diatónica clásica convirtiendo los tres grados principales (I, IV y V) en acordes dominantes (7 y 9), generando esa tensión cálida y expresiva que remata con una vuelta final en el compás 12.',
    recipePoints: [
      {
        title: 'Dominantes 7 y 9 en I, IV y V',
        detail: 'Tanto C7 como F9 y G9 llevan séptima menor (b7), dando un color terroso y expresivo incluso sobre la tónica.',
      },
      {
        title: 'Cambio rápido y vuelta de cierre',
        detail: 'El IV9 en el compás 2 (cambio rápido) y el V7#9 en el compás 12 crean impulso para reiniciar los 12 compases.',
      },
      {
        title: 'Aire lento y expresivo',
        detail: 'Acordes arpegiados suavemente en el tiempo 1 con respuestas relajadas que dejan espacio a la improvisación.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'blues',
      label: 'Do Escala de Blues',
      tip: 'Apóyate en la Nota Azul (Solb / Fa#) deslizándola hacia Sol para conseguir el fraseo auténtico del blues.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'C7',
        romanNumeral: 'I7',
        functionLabel: 'Tónica blues dominante',
        formula: '1 - 3 - 5 - b7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 2,
        symbol: 'F9',
        romanNumeral: 'IV9',
        functionLabel: 'Cambio rápido al IV grado',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(57, '3', 'A'),
          makeNote(63, 'b7', 'Eb'),
          makeNote(67, '9', 'G'),
        ],
      },
      {
        bar: 3,
        symbol: 'C7',
        romanNumeral: 'I7',
        functionLabel: 'Regreso a la tónica',
        formula: '1 - 3 - 5 - b7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 4,
        symbol: 'C9',
        romanNumeral: 'I9',
        functionLabel: 'Tensión con 9ª hacia el IV',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 5,
        symbol: 'F9',
        romanNumeral: 'IV9',
        functionLabel: 'Subdominante con novena',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(57, '3', 'A'),
          makeNote(63, 'b7', 'Eb'),
          makeNote(67, '9', 'G'),
        ],
      },
      {
        bar: 6,
        symbol: 'F9',
        romanNumeral: 'IV9',
        functionLabel: 'Sostiene el peso del IV grado',
        formula: '1 - 3 - 5 - b7 - 9',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(57, '3', 'A'),
          makeNote(60, '5', 'C'),
          makeNote(63, 'b7', 'Eb'),
          makeNote(67, '9', 'G'),
        ],
      },
      {
        bar: 7,
        symbol: 'C7',
        romanNumeral: 'I7',
        functionLabel: 'Regreso al reposo blues',
        formula: '1 - 3 - 5 - b7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 8,
        symbol: 'C9',
        romanNumeral: 'I9',
        functionLabel: 'Preparación hacia el V grado',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 9,
        symbol: 'G9',
        romanNumeral: 'V9',
        functionLabel: 'Clímax dominante con 9ª',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(65, 'b7', 'F'),
          makeNote(69, '9', 'A'),
        ],
      },
      {
        bar: 10,
        symbol: 'F9',
        romanNumeral: 'IV9',
        functionLabel: 'Descenso expresivo V → IV',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(57, '3', 'A'),
          makeNote(63, 'b7', 'Eb'),
          makeNote(67, '9', 'G'),
        ],
      },
      {
        bar: 11,
        symbol: 'C7',
        romanNumeral: 'I7',
        functionLabel: 'Resolución previa al cierre',
        formula: '1 - 3 - 5 - b7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 12,
        symbol: 'G7#9',
        romanNumeral: 'V7#9',
        functionLabel: 'Vuelta de cierre clásica',
        formula: '1 - 3 - b7 - #9',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(65, 'b7', 'F'),
          makeNote(70, '#9', 'A#'),
        ],
      },
    ],
  },
  {
    id: 'salsa',
    name: 'Salsa / Latino',
    subtitle: 'Montuno sincopado, paso de 6ª a 7ª y II–V–I menor',
    keyLabel: 'Do Menor',
    defaultBpm: 94,
    minBpm: 72,
    maxBpm: 118,
    groovePattern: 'salsa',
    recipeSummary:
      'El piano en la salsa combina el montuno sincopado (arpegios quebrados en octavas) con el movimiento clásico de sexta a séptima (Cm6 → Cm7) y el enlace II–V–I menor (Dm7b5 → G7b9 → Cm9) sostenido por el bajo anticipado llamado tumbao.',
    recipePoints: [
      {
        title: 'Montuno sincopado y paso Cm6 → Cm7',
        detail: 'El piano sube la melodía interna de La (6ª) a Sib (b7ª) sobre Do menor mientras arpegia en contratiempo.',
      },
      {
        title: 'Enlace II–V–I menor con tensión',
        detail: 'Dm7b5 conduce hacia G7b9 (con Lab y Si natural) para crear una resolución irresistible hacia la tónica menor.',
      },
      {
        title: 'Bajo anticipado (Tumbao)',
        detail: 'En lugar de caer siempre en el tiempo 1, el bajo se adelanta en el "y" del tiempo 2 y en el "y" del tiempo 4.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'menor-armonica',
      label: 'Do Menor Armónica',
      tip: 'Su 7ª mayor (Si natural) encaja perfecto sobre el G7b9 y da el sabor clásico de los solos de salsa.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Cm6',
        romanNumeral: 'i6',
        functionLabel: 'Tónica menor con sexta',
        formula: '1 - b3 - 5 - 6',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(57, '6', 'A'),
          makeNote(63, 'b3', 'Eb'),
          makeNote(67, '5', 'G'),
        ],
      },
      {
        bar: 2,
        symbol: 'Cm7',
        romanNumeral: 'im7',
        functionLabel: 'Paso melódico de 6ª a 7ª',
        formula: '1 - b3 - 5 - b7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(63, 'b3', 'Eb'),
          makeNote(67, '5', 'G'),
        ],
      },
      {
        bar: 3,
        symbol: 'Dm7b5',
        romanNumeral: 'ii°7',
        functionLabel: 'Grado II semidisminuido',
        formula: '1 - b3 - b5 - b7',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(56, 'b5', 'Ab'),
          makeNote(60, 'b7', 'C'),
          makeNote(65, 'b3', 'F'),
        ],
      },
      {
        bar: 4,
        symbol: 'G7b9',
        romanNumeral: 'V7b9',
        functionLabel: 'Dominante latino hacia Cm',
        formula: '1 - 3 - b7 - b9',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(65, 'b7', 'F'),
          makeNote(68, 'b9', 'Ab'),
        ],
      },
    ],
  },
  {
    id: 'cumbia',
    name: 'Cumbia Colombiana',
    subtitle: 'Juego sabroso menor–dominante y contratiempo cumbiero',
    keyLabel: 'Do Menor',
    defaultBpm: 94,
    minBpm: 72,
    maxBpm: 114,
    groovePattern: 'cumbia',
    recipeSummary:
      'La cumbia colombiana conquista por su cadencia hipnótica entre la tónica menor y el dominante (i – VI – iv – V7), el acompañamiento picado en el contratiempo ("piano cumbiero") y las melodías de acordeón sobre la escala Menor Armónica.',
    recipePoints: [
      {
        title: 'Juego sabroso Tónica y Dominante',
        detail: 'La vuelta Cm → Ab → Fm → G7 mantiene una energía bailable clara que siempre regresa con sabor al acorde menor.',
      },
      {
        title: 'Acompañamiento en contratiempo',
        detail: 'Mientras el bajo marca la tierra (tiempos 1 y 3), la mano derecha responde con acordes cortos y picados en los contratiempos.',
      },
      {
        title: 'Toque tradicional de acordeón',
        detail: 'Usar la escala Menor Armónica (con Si natural sobre G7) produce exactamente los giros melódicos de la cumbia clásica.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'menor-armonica',
      label: 'Do Menor Armónica',
      tip: 'Prueba frases rápidas bajando desde Si natural a Do y Lab para sonar al instante como un acordeón cumbiero.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Cm',
        romanNumeral: 'i',
        functionLabel: 'Tónica menor bailable',
        formula: '1 - b3 - 5',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(60, '1', 'C'),
          makeNote(63, 'b3', 'Eb'),
          makeNote(67, '5', 'G'),
        ],
      },
      {
        bar: 2,
        symbol: 'Ab',
        romanNumeral: 'VI',
        functionLabel: 'Apertura cálida al VI grado',
        formula: '1 - 3 - 5',
        notes: [
          makeNote(56, '1', 'Ab'),
          makeNote(60, '3', 'C'),
          makeNote(63, '5', 'Eb'),
          makeNote(68, '1', 'Ab'),
        ],
      },
      {
        bar: 3,
        symbol: 'Fm',
        romanNumeral: 'iv',
        functionLabel: 'Subdominante menor tradicional',
        formula: '1 - b3 - 5',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(60, '5', 'C'),
          makeNote(65, '1', 'F'),
          makeNote(68, 'b3', 'Ab'),
        ],
      },
      {
        bar: 4,
        symbol: 'G7',
        romanNumeral: 'V7',
        functionLabel: 'Dominante con sensible hacia Cm',
        formula: '1 - 3 - 5 - b7',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(59, '3', 'B'),
          makeNote(62, '5', 'D'),
          makeNote(65, 'b7', 'F'),
        ],
      },
    ],
  },
  {
    id: 'corrido',
    name: 'Corrido Tumbado',
    subtitle: 'Armonía menor melancólica con 7ª, 9ª y aire de tololoche',
    keyLabel: 'La Menor',
    defaultBpm: 92,
    minBpm: 72,
    maxBpm: 118,
    groovePattern: 'corrido',
    recipeSummary:
      'El corrido tumbado moderno (estilo Peso Pluma y Natanael Cano) mezcla progresiones menores melancólicas con acordes de 7ª y 9ª de herencia urbana, requintos ágiles en Menor Natural/Armónica y un pulso sincopado que evoca el tololoche y la docerola.',
    recipePoints: [
      {
        title: 'Acordes con 7ª y 9ª (toque urbano)',
        detail: 'Am9, FMaj7 y Dm9 sustituyen las tríadas secas por colores suaves y nocturnos con sabor moderno.',
      },
      {
        title: 'Requintos en Menor Natural y Armónica',
        detail: 'Los arreglos de docerola fluyen en La Menor Natural sobre Am9–FMaj7–Dm9 y cambian a Menor Armónica (Sol#) en el E7#9.',
      },
      {
        title: 'Pulso de tololoche y rasgueo sincopado',
        detail: 'El bajo chicotea en el tiempo 1 con rebote sincopado mientras los acordes rasguean contratiempos marcados.',
      },
    ],
    recommendedScale: {
      rootId: 'A',
      scaleId: 'menor-armonica',
      label: 'La Menor Armónica',
      tip: 'Alterna La Menor Natural en los primeros 3 compases y usa el Sol# de La Menor Armónica para rematar el requinto sobre E7#9.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Am9',
        romanNumeral: 'im9',
        functionLabel: 'Tónica menor melancólica',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(71, '9', 'B'),
        ],
      },
      {
        bar: 2,
        symbol: 'FMaj7',
        romanNumeral: 'VIMaj7',
        functionLabel: 'Color nostálgico urbano',
        formula: '1 - 3 - 5 - 7',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(57, '3', 'A'),
          makeNote(60, '5', 'C'),
          makeNote(64, '7', 'E'),
        ],
      },
      {
        bar: 3,
        symbol: 'Dm9',
        romanNumeral: 'ivm9',
        functionLabel: 'Subdominante suave y profundo',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(57, '5', 'A'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
          makeNote(65, 'b3', 'F'),
        ],
      },
      {
        bar: 4,
        symbol: 'E7#9',
        romanNumeral: 'V7#9',
        functionLabel: 'Dominante tenso para requinto',
        formula: '1 - 3 - b7 - #9',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(56, '3', 'G#'),
          makeNote(62, 'b7', 'D'),
          makeNote(67, '#9', 'G'),
        ],
      },
    ],
  },
  {
    id: 'pentecostal',
    name: 'Pentecostal Mexicano',
    subtitle: 'Coritos de fuego con tumbado sincopado y rearmonización moderna',
    keyLabel: 'La Menor',
    defaultBpm: 106,
    minBpm: 82,
    maxBpm: 132,
    groovePattern: 'pentecostal',
    recipeSummary:
      'Los famosos "Coritos de Fuego" nacen en tonalidad menor sobre la base ágil i – iv – V7 (bajo en 1ª y 5ª estilo corrido/cumbia y Escala Menor Armónica). Hoy los músicos modernos los rearmonizan con sabor latino y góspel usando acordes disminuidos de paso, extensiones con novena, dominantes alterados y tumbado sincopado en el piano.',
    recipePoints: [
      {
        title: 'Raíz tradicional (Coritos de Fuego)',
        detail: 'Parte del motor i – iv – V7 en tonalidad menor (Am – Dm – E7) con bajo ágil alternando fundamental y quinta, impulsado por la intensidad de la Escala Menor Armónica.',
      },
      {
        title: 'Rearmonización latina y góspel',
        detail: 'Se inserta A7b9 (C#°7) como acorde de paso disminuido para resolver con fuerza a Dm9, y se enriquecen los acordes con novenas (Am9, Dm9) y dominantes alterados (E7#9 / E7b9).',
      },
      {
        title: 'Tumbado y montuno pentecostal',
        detail: 'El piano combina golpes sincopados y arpegios quebrados en contratiempo, empujando cada compás con anticipaciones llenas de energía y gozo.',
      },
    ],
    recommendedScale: {
      rootId: 'A',
      scaleId: 'menor-armonica',
      label: 'La Menor Armónica',
      tip: 'Esa 7ª mayor (Sol# en La menor) es el secreto del sonido intenso, brillante y apasionado de los coros pentecostales mexicanos.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Am9',
        romanNumeral: 'im9',
        functionLabel: 'Tónica menor con novena moderna',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(71, '9', 'B'),
        ],
      },
      {
        bar: 2,
        symbol: 'A7b9 (C#°7)',
        romanNumeral: 'V7/iv · #III°7',
        functionLabel: 'Acorde de paso disminuido hacia Dm9',
        formula: '1 - 3 - 5 - b7 - b9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(61, '3', 'C#'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(70, 'b9', 'Bb'),
        ],
      },
      {
        bar: 3,
        symbol: 'Dm9',
        romanNumeral: 'ivm9',
        functionLabel: 'Subdominante menor con sabor góspel',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(53, 'b3', 'F'),
          makeNote(57, '5', 'A'),
          makeNote(60, 'b7', 'C'),
          makeNote(64, '9', 'E'),
        ],
      },
      {
        bar: 4,
        symbol: 'E7#9',
        romanNumeral: 'V7#9',
        functionLabel: 'Dominante alterado con Sol# (fuego)',
        formula: '1 - 3 - 5 - b7 - #9',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(56, '3', 'G#'),
          makeNote(59, '5', 'B'),
          makeNote(62, 'b7', 'D'),
          makeNote(67, '#9', 'G'),
        ],
      },
    ],
  },
  {
    id: 'bolero',
    name: 'Bolero (Clásico y Filin)',
    subtitle: 'Cuatríadas, dominantes secundarias, #I°7 y cliché cromático menor',
    keyLabel: 'La Menor / Do Mayor',
    defaultBpm: 76,
    minBpm: 56,
    maxBpm: 98,
    groovePattern: 'bolero',
    recipeSummary:
      'El bolero romántico y el filin cubano construyen su intimidad mediante cuatríadas cálidas (Maj7, m7, m9), dominantes secundarias (VI7, II7, III7), acordes disminuidos de paso (#I°7) que enlazan grados por semitono y el célebre cliché cromático en menor (im – imMaj7 – im7 – im6).',
    recipePoints: [
      {
        title: 'Cuatríadas y color Filin',
        detail:
          'Sustituye las tríadas simples por Maj7, m7, m9 y dominantes 7b9 o 13 para lograr voces suaves, cercanas y aterciopeladas en el piano eléctrico.',
      },
      {
        title: 'Dominantes secundarias y paso #I°7',
        detail:
          'Usa acordes disminuidos cromáticos (#I°7 como C#°7 entre CMaj7 y Dm7) y dominantes secundarias (A7 → Dm7, E7 → Am7) para crear suspenso romántico antes de cada resolución.',
      },
      {
        title: 'Cliché cromático en menor (im – imMaj7 – im7 – im6)',
        detail:
          'Mantiene fija la fundamental menor mientras una voz interna desciende por semitonos (La → Sol# → Sol → Fa#), sello inconfundible de los grandes boleros.',
      },
    ],
    recommendedScale: {
      rootId: 'A',
      scaleId: 'menor-armonica',
      label: 'La Menor Armónica',
      tip: 'Aporta la sensible (Sol#) ideal para resolver sobre el V7 (E7) y dialogar con el movimiento cromático del acorde AmMaj7.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Am',
        romanNumeral: 'im',
        functionLabel: 'Tónica menor (voz en 8ª / La)',
        formula: '1 - b3 - 5 - 8',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(69, '1', 'A'),
        ],
      },
      {
        bar: 2,
        symbol: 'AmMaj7',
        romanNumeral: 'imMaj7',
        functionLabel: 'Descenso cromático a 7ª mayor (Sol#)',
        formula: '1 - b3 - 5 - 7',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(68, '7', 'G#'),
        ],
      },
      {
        bar: 3,
        symbol: 'Am7',
        romanNumeral: 'im7',
        functionLabel: 'Descenso cromático a 7ª menor (Sol)',
        formula: '1 - b3 - 5 - b7',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
        ],
      },
      {
        bar: 4,
        symbol: 'Am6',
        romanNumeral: 'im6',
        functionLabel: 'Descenso cromático a 6ª mayor (Fa#)',
        formula: '1 - b3 - 5 - 6',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(60, 'b3', 'C'),
          makeNote(64, '5', 'E'),
          makeNote(66, '6', 'F#'),
        ],
      },
    ],
    typicalProgressions: [
      {
        id: 'bolero-cliche-menor',
        label: 'Cliché Cromático Menor',
        romanSummary: 'im – imMaj7 – im7 – im6',
        keyLabel: 'La Menor',
        description:
          'Línea interna descendente por semitono (La → Sol# → Sol → Fa#) sobre pedal de tónica menor, esencia pura del bolero nostálgico.',
        measures: [
          {
            bar: 1,
            symbol: 'Am',
            romanNumeral: 'im',
            functionLabel: 'Tónica menor (voz en La)',
            formula: '1 - b3 - 5 - 8',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(60, 'b3', 'C'),
              makeNote(64, '5', 'E'),
              makeNote(69, '1', 'A'),
            ],
          },
          {
            bar: 2,
            symbol: 'AmMaj7',
            romanNumeral: 'imMaj7',
            functionLabel: 'Paso cromático con 7ª mayor (Sol#)',
            formula: '1 - b3 - 5 - 7',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(60, 'b3', 'C'),
              makeNote(64, '5', 'E'),
              makeNote(68, '7', 'G#'),
            ],
          },
          {
            bar: 3,
            symbol: 'Am7',
            romanNumeral: 'im7',
            functionLabel: 'Paso cromático con 7ª menor (Sol)',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(60, 'b3', 'C'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
            ],
          },
          {
            bar: 4,
            symbol: 'Am6',
            romanNumeral: 'im6',
            functionLabel: 'Color filin con 6ª mayor (Fa#)',
            formula: '1 - b3 - 5 - 6',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(60, 'b3', 'C'),
              makeNote(64, '5', 'E'),
              makeNote(66, '6', 'F#'),
            ],
          },
        ],
      },
      {
        id: 'bolero-paso-disminuido',
        label: 'Paso Disminuido #I°7',
        romanSummary: 'IMaj7 – #I°7 – iim7 – V7',
        keyLabel: 'Do Mayor',
        description:
          'Conecta la tónica con el segundo grado usando C#°7 como puente cromático ascendente en el bajo (Do → Do# → Re).',
        measures: [
          {
            bar: 1,
            symbol: 'CMaj7',
            romanNumeral: 'IMaj7',
            functionLabel: 'Tónica con cuatríada mayor',
            formula: '1 - 3 - 5 - 7',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 2,
            symbol: 'C#°7',
            romanNumeral: '#I°7',
            functionLabel: 'Acorde disminuido de paso hacia ii',
            formula: '1 - b3 - b5 - bb7',
            notes: [
              makeNote(49, '1', 'C#'),
              makeNote(55, 'b5', 'G'),
              makeNote(58, 'bb7', 'Bb'),
              makeNote(64, 'b3', 'E'),
            ],
          },
          {
            bar: 3,
            symbol: 'Dm7',
            romanNumeral: 'iim7',
            functionLabel: 'Subdominante suave de bolero',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(60, 'b7', 'C'),
              makeNote(65, 'b3', 'F'),
            ],
          },
          {
            bar: 4,
            symbol: 'G7',
            romanNumeral: 'V7',
            functionLabel: 'Dominante clásico de resolución',
            formula: '1 - 3 - 5 - b7',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(59, '3', 'B'),
              makeNote(62, '5', 'D'),
              makeNote(65, 'b7', 'F'),
            ],
          },
        ],
      },
      {
        id: 'bolero-filin-dominantes',
        label: 'Círculo Filin con Dominantes',
        romanSummary: 'IMaj7 – VI7b9 – iim9 – V13',
        keyLabel: 'Do Mayor',
        description:
          'Viste el círculo de bolero con dominante secundario alterado (A7b9) y extensiones aterciopeladas (Dm9 y G13).',
        measures: [
          {
            bar: 1,
            symbol: 'CMaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Tónica cálida estilo filin',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
              makeNote(67, '5', 'G'),
            ],
          },
          {
            bar: 2,
            symbol: 'A7b9',
            romanNumeral: 'VI7b9',
            functionLabel: 'Dominante secundario hacia ii',
            formula: '1 - 3 - b7 - b9',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(61, '3', 'C#'),
              makeNote(67, 'b7', 'G'),
              makeNote(70, 'b9', 'Bb'),
            ],
          },
          {
            bar: 3,
            symbol: 'Dm9',
            romanNumeral: 'iim9',
            functionLabel: 'Subdominante menor con novena',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(60, 'b7', 'C'),
              makeNote(64, '9', 'E'),
              makeNote(65, 'b3', 'F'),
            ],
          },
          {
            bar: 4,
            symbol: 'G13',
            romanNumeral: 'V13',
            functionLabel: 'Dominante expresivo con trecena',
            formula: '1 - 3 - b7 - 9 - 13',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(59, '3', 'B'),
              makeNote(65, 'b7', 'F'),
              makeNote(69, '9', 'A'),
              makeNote(76, '13', 'E'),
            ],
          },
        ],
      },
      {
        id: 'bolero-cadencia-andaluza',
        label: 'Cadencia Andaluza Romántica',
        romanSummary: 'im – bVII – bVI – V7',
        keyLabel: 'Do Menor',
        description:
          'Descenso apasionado del bajo paso a paso (Do → Sib → Lab → Sol7) que concentra toda la nostalgia del bolero clásico.',
        measures: [
          {
            bar: 1,
            symbol: 'Cm',
            romanNumeral: 'im',
            functionLabel: 'Tónica menor dramática',
            formula: '1 - b3 - 5',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(60, '1', 'C'),
              makeNote(63, 'b3', 'Eb'),
            ],
          },
          {
            bar: 2,
            symbol: 'Bb',
            romanNumeral: 'bVII',
            functionLabel: 'Descenso natural al bVII',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(58, '1', 'Bb'),
              makeNote(62, '3', 'D'),
              makeNote(65, '5', 'F'),
              makeNote(70, '1', 'Bb'),
            ],
          },
          {
            bar: 3,
            symbol: 'Ab',
            romanNumeral: 'bVI',
            functionLabel: 'Aproximación tensa al dominante',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(56, '1', 'Ab'),
              makeNote(60, '3', 'C'),
              makeNote(63, '5', 'Eb'),
              makeNote(68, '1', 'Ab'),
            ],
          },
          {
            bar: 4,
            symbol: 'G7',
            romanNumeral: 'V7',
            functionLabel: 'Dominante con sensible Si natural',
            formula: '1 - 3 - 5 - b7',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(59, '3', 'B'),
              makeNote(62, '5', 'D'),
              makeNote(65, 'b7', 'F'),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'prog-metal',
    name: 'Metal Progresivo / Sinfónico',
    subtitle: 'Contraste dramático entre riffs oscuros (Frigio/Eólico) y secciones épicas (Lidio)',
    keyLabel: 'Mi Menor / Re Menor',
    defaultBpm: 106,
    minBpm: 72,
    maxBpm: 144,
    groovePattern: 'simple',
    recipeSummary:
      'Contraste dramático entre riffs oscuros (Frigio/Eólico) y secciones épicas (Lidio), mediantes cromáticas y acordes abiertos add9/sus2 que proyectan potencia cinematográfica y claridad polifónica.',
    recipePoints: [
      {
        title: 'Contraste Frigio a Lidio',
        detail:
          'Enlazar Em(add9) con Fmaj7#11 (bII mayor) desata una tensión oscura y progresiva que luego se abre en secciones épicas con color Lidio (#11).',
      },
      {
        title: 'Épica Eólica y Tercera de Picardia',
        detail:
          'Las secuencias corales Dm – Bb – F – C – Gm – A7 – D combinan la amplitud del modo Eólico con un cierre mayor triunfal en Re Mayor.',
      },
      {
        title: 'Acordes abiertos add9 / sus2',
        detail:
          'Las disposiciones abiertas en quintas y novenas dejan espacio para guitarras distorsionadas, cuerdas sinfónicas y teclados protagonistas.',
      },
    ],
    recommendedScale: {
      rootId: 'E',
      scaleId: 'frigio',
      label: 'Mi Modo Frigio',
      tip: 'Su 2ª menor (Fa natural) explica el choque dramático entre Em(add9) y Fmaj7#11; combínalo con Do Lidio en las partes épicas.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Em(add9)',
        romanNumeral: 'im(add9)',
        functionLabel: 'Tónica progresiva abierta',
        formula: '1 - b3 - 5 - 9',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(59, '5', 'B'),
          makeNote(66, '9', 'F#'),
          makeNote(67, 'b3', 'G'),
        ],
      },
      {
        bar: 2,
        symbol: 'Fmaj7#11',
        romanNumeral: 'bIIMaj7#11',
        functionLabel: 'Tensión Frigio → Lidio',
        formula: '1 - 3 - 5 - 7 - #11',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(60, '5', 'C'),
          makeNote(64, '7', 'E'),
          makeNote(69, '3', 'A'),
          makeNote(71, '#11', 'B'),
        ],
      },
      {
        bar: 3,
        symbol: 'Cmaj7',
        romanNumeral: 'bVIMaj7',
        functionLabel: 'Apertura épica luminosa',
        formula: '1 - 3 - 5 - 7',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(59, '7', 'B'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 4,
        symbol: 'Am9',
        romanNumeral: 'ivm9',
        functionLabel: 'Subdominante atmosférico',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(71, '9', 'B'),
          makeNote(72, 'b3', 'C'),
        ],
      },
      {
        bar: 5,
        symbol: 'B7b9',
        romanNumeral: 'V7b9',
        functionLabel: 'Dominante menor dramático',
        formula: '1 - 3 - b7 - b9',
        notes: [
          makeNote(59, '1', 'B'),
          makeNote(63, '3', 'D#'),
          makeNote(69, 'b7', 'A'),
          makeNote(72, 'b9', 'C'),
        ],
      },
      {
        bar: 6,
        symbol: 'Em9',
        romanNumeral: 'im9',
        functionLabel: 'Resolución progresiva moderna',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(59, '5', 'B'),
          makeNote(62, 'b7', 'D'),
          makeNote(66, '9', 'F#'),
          makeNote(67, 'b3', 'G'),
        ],
      },
    ],
    typicalProgressions: [
      {
        id: 'prog-metal-frigio-lidio',
        label: 'Progresión Progresiva (Frigio a Lidio)',
        romanSummary: 'Em(add9) – Fmaj7#11 – Cmaj7 – Am9 – B7b9 – Em9',
        keyLabel: 'Mi Menor',
        description:
          'Contrasta el acorde menor abierto con su bII lidio (Fmaj7#11) y resuelve mediante B7b9 hacia un Em9 moderno.',
        measures: [
          {
            bar: 1,
            symbol: 'Em(add9)',
            romanNumeral: 'im(add9)',
            functionLabel: 'Tónica progresiva abierta',
            formula: '1 - b3 - 5 - 9',
            notes: [
              makeNote(52, '1', 'E'),
              makeNote(59, '5', 'B'),
              makeNote(66, '9', 'F#'),
              makeNote(67, 'b3', 'G'),
            ],
          },
          {
            bar: 2,
            symbol: 'Fmaj7#11',
            romanNumeral: 'bIIMaj7#11',
            functionLabel: 'Choque Frigio / Lidio',
            formula: '1 - 3 - 5 - 7 - #11',
            notes: [
              makeNote(53, '1', 'F'),
              makeNote(60, '5', 'C'),
              makeNote(64, '7', 'E'),
              makeNote(69, '3', 'A'),
              makeNote(71, '#11', 'B'),
            ],
          },
          {
            bar: 3,
            symbol: 'Cmaj7',
            romanNumeral: 'bVIMaj7',
            functionLabel: 'Apertura épica luminosa',
            formula: '1 - 3 - 5 - 7',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 4,
            symbol: 'Am9',
            romanNumeral: 'ivm9',
            functionLabel: 'Subdominante atmosférico',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
              makeNote(71, '9', 'B'),
              makeNote(72, 'b3', 'C'),
            ],
          },
          {
            bar: 5,
            symbol: 'B7b9',
            romanNumeral: 'V7b9',
            functionLabel: 'Dominante menor dramático',
            formula: '1 - 3 - b7 - b9',
            notes: [
              makeNote(59, '1', 'B'),
              makeNote(63, '3', 'D#'),
              makeNote(69, 'b7', 'A'),
              makeNote(72, 'b9', 'C'),
            ],
          },
          {
            bar: 6,
            symbol: 'Em9',
            romanNumeral: 'im9',
            functionLabel: 'Resolución progresiva moderna',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(52, '1', 'E'),
              makeNote(59, '5', 'B'),
              makeNote(62, 'b7', 'D'),
              makeNote(66, '9', 'F#'),
              makeNote(67, 'b3', 'G'),
            ],
          },
        ],
      },
      {
        id: 'prog-metal-epica-sinfonica',
        label: 'Progresión Épica Sinfónica',
        romanSummary: 'Dm – Bb – F – C – Gm – A7 – D',
        keyLabel: 'Re Menor → Re Mayor',
        description:
          'Secuencia orquestal en modo Eólico que crece en intensidad dramática y culmina con una Tercera de Picardia triunfal en D Mayor.',
        measures: [
          {
            bar: 1,
            symbol: 'Dm',
            romanNumeral: 'i',
            functionLabel: 'Apertura épica eólica',
            formula: '1 - b3 - 5',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(62, '1', 'D'),
              makeNote(65, 'b3', 'F'),
            ],
          },
          {
            bar: 2,
            symbol: 'Bb',
            romanNumeral: 'bVI',
            functionLabel: 'Amplitud sinfónica',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(58, '1', 'Bb'),
              makeNote(65, '5', 'F'),
              makeNote(70, '1', 'Bb'),
              makeNote(74, '3', 'D'),
            ],
          },
          {
            bar: 3,
            symbol: 'F',
            romanNumeral: 'bIII',
            functionLabel: 'Relativo mayor luminoso',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(53, '1', 'F'),
              makeNote(60, '5', 'C'),
              makeNote(65, '1', 'F'),
              makeNote(69, '3', 'A'),
            ],
          },
          {
            bar: 4,
            symbol: 'C',
            romanNumeral: 'bVII',
            functionLabel: 'Empuje modal heroico',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(60, '1', 'C'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 5,
            symbol: 'Gm',
            romanNumeral: 'iv',
            functionLabel: 'Peso dramático menor',
            formula: '1 - b3 - 5',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(62, '5', 'D'),
              makeNote(67, '1', 'G'),
              makeNote(70, 'b3', 'Bb'),
            ],
          },
          {
            bar: 6,
            symbol: 'A7',
            romanNumeral: 'V7',
            functionLabel: 'Dominante hacia el clímax',
            formula: '1 - 3 - 5 - b7',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
              makeNote(73, '3', 'C#'),
            ],
          },
          {
            bar: 7,
            symbol: 'D',
            romanNumeral: 'I (Picardia)',
            functionLabel: 'Tercera de Picardia triunfal',
            formula: '1 - 3 - 5',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(62, '1', 'D'),
              makeNote(66, '3', 'F#'),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'gospel-moderno',
    name: 'Gospel Moderno',
    subtitle: 'Pasos disminuidos, dominantes 7#9, suspendidos F/G y energía R&B',
    keyLabel: 'Do Mayor',
    defaultBpm: 84,
    minBpm: 60,
    maxBpm: 112,
    groovePattern: 'gospel',
    recipeSummary:
      'Armonía rica con acordes de paso disminuidos, dominantes alterados (7#9), voicings suspendidos 11 (F/G) y movimiento R&B con gran riqueza rítmica y vocal.',
    recipePoints: [
      {
        title: 'Acordes de paso disminuidos (#IV°7)',
        detail:
          'F#dim7 conecta Fmaj9 con F/G por semitono ascendente en el bajo (Fa → Fa# → Sol), aportando tensión cálida e irresistible.',
      },
      {
        title: 'Dominantes alterados (E7#9)',
        detail:
          'La combinación de 3ª mayor (Sol#) y #9 (Sol natural) sobre E7#9 dispara el carácter gospel hacia Am9 en vueltas y cadencias 7-3-6.',
      },
      {
        title: 'Voicings suspendidos 11 (F/G)',
        detail:
          'Superponer la tríada de Fa sobre Sol en el bajo sustituye al G7 tradicional por una resolución moderna, brillante y con pulso R&B.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'blues',
      label: 'Do Escala de Blues',
      tip: 'Aporta el fraseo soul y gospel clásico sobre toda la progresión; usa G# Disminuida sobre los acordes de paso.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Cmaj9',
        romanNumeral: 'IMaj9',
        functionLabel: 'Tónica R&B cálida',
        formula: '1 - 3 - 5 - 7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(59, '7', 'B'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 2,
        symbol: 'E7#9',
        romanNumeral: 'V7#9/vi',
        functionLabel: 'Dominante gospel alterado',
        formula: '1 - 3 - b7 - #9',
        notes: [
          makeNote(52, '1', 'E'),
          makeNote(56, '3', 'G#'),
          makeNote(62, 'b7', 'D'),
          makeNote(67, '#9', 'G'),
        ],
      },
      {
        bar: 3,
        symbol: 'Am9',
        romanNumeral: 'vim9',
        functionLabel: 'Relativo menor aterciopelado',
        formula: '1 - b3 - 5 - b7 - 9',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(71, '9', 'B'),
          makeNote(72, 'b3', 'C'),
        ],
      },
      {
        bar: 4,
        symbol: 'Gm7',
        romanNumeral: 'iim7/IV',
        functionLabel: 'Preparación hacia el IV',
        formula: '1 - b3 - 5 - b7',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(62, '5', 'D'),
          makeNote(65, 'b7', 'F'),
          makeNote(70, 'b3', 'Bb'),
        ],
      },
      {
        bar: 5,
        symbol: 'C9',
        romanNumeral: 'V9/IV',
        functionLabel: 'Dominante con 9ª al IV',
        formula: '1 - 3 - b7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(58, 'b7', 'Bb'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 6,
        symbol: 'Fmaj9',
        romanNumeral: 'IVMaj9',
        functionLabel: 'Subdominante luminoso',
        formula: '1 - 3 - 5 - 7 - 9',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(60, '5', 'C'),
          makeNote(64, '7', 'E'),
          makeNote(67, '9', 'G'),
          makeNote(69, '3', 'A'),
        ],
      },
      {
        bar: 7,
        symbol: 'F#dim7',
        romanNumeral: '#IV°7',
        functionLabel: 'Paso disminuido ascendente',
        formula: '1 - b3 - b5 - bb7',
        notes: [
          makeNote(54, '1', 'F#'),
          makeNote(57, 'b3', 'A'),
          makeNote(60, 'b5', 'C'),
          makeNote(63, 'bb7', 'Eb'),
        ],
      },
      {
        bar: 8,
        symbol: 'F/G',
        romanNumeral: 'V11 (F/G)',
        functionLabel: 'Dominante suspendido gospel',
        formula: '1 - b7 - 9 - 11',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(60, '11', 'C'),
          makeNote(65, 'b7', 'F'),
          makeNote(69, '9', 'A'),
        ],
      },
      {
        bar: 9,
        symbol: 'Cmaj9',
        romanNumeral: 'IMaj9',
        functionLabel: 'Resolución cálida',
        formula: '1 - 3 - 5 - 7 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(59, '7', 'B'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
    ],
    typicalProgressions: [
      {
        id: 'gospel-moderno-vuelta-clasica',
        label: 'Vuelta Gospel Clásica (con paso disminuido)',
        romanSummary: 'Cmaj9 – E7#9 – Am9 – Gm7 – C9 – Fmaj9 – F#dim7 – F/G – Cmaj9',
        keyLabel: 'Do Mayor',
        description:
          'Recorrido emblemático del gospel contemporáneo: combina el golpe alterado E7#9, el enlace Gm7–C9 hacia Fmaj9 y el ascenso F#dim7 → F/G.',
        measures: [
          {
            bar: 1,
            symbol: 'Cmaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Tónica R&B cálida',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 2,
            symbol: 'E7#9',
            romanNumeral: 'V7#9/vi',
            functionLabel: 'Dominante gospel alterado',
            formula: '1 - 3 - b7 - #9',
            notes: [
              makeNote(52, '1', 'E'),
              makeNote(56, '3', 'G#'),
              makeNote(62, 'b7', 'D'),
              makeNote(67, '#9', 'G'),
            ],
          },
          {
            bar: 3,
            symbol: 'Am9',
            romanNumeral: 'vim9',
            functionLabel: 'Relativo menor profundo',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
              makeNote(71, '9', 'B'),
              makeNote(72, 'b3', 'C'),
            ],
          },
          {
            bar: 4,
            symbol: 'Gm7',
            romanNumeral: 'iim7/IV',
            functionLabel: 'Puente ii hacia IV',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(62, '5', 'D'),
              makeNote(65, 'b7', 'F'),
              makeNote(70, 'b3', 'Bb'),
            ],
          },
          {
            bar: 5,
            symbol: 'C9',
            romanNumeral: 'V9/IV',
            functionLabel: 'Dominante hacia IV',
            formula: '1 - 3 - b7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(58, 'b7', 'Bb'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 6,
            symbol: 'Fmaj9',
            romanNumeral: 'IVMaj9',
            functionLabel: 'Subdominante expansivo',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(53, '1', 'F'),
              makeNote(60, '5', 'C'),
              makeNote(64, '7', 'E'),
              makeNote(67, '9', 'G'),
              makeNote(69, '3', 'A'),
            ],
          },
          {
            bar: 7,
            symbol: 'F#dim7',
            romanNumeral: '#IV°7',
            functionLabel: 'Paso disminuido ascendente',
            formula: '1 - b3 - b5 - bb7',
            notes: [
              makeNote(54, '1', 'F#'),
              makeNote(57, 'b3', 'A'),
              makeNote(60, 'b5', 'C'),
              makeNote(63, 'bb7', 'Eb'),
            ],
          },
          {
            bar: 8,
            symbol: 'F/G',
            romanNumeral: 'V11 (F/G)',
            functionLabel: 'Dominante suspendido 11',
            formula: '1 - b7 - 9 - 11',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(60, '11', 'C'),
              makeNote(65, 'b7', 'F'),
              makeNote(69, '9', 'A'),
            ],
          },
          {
            bar: 9,
            symbol: 'Cmaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Resolución cálida',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
        ],
      },
      {
        id: 'gospel-moderno-736251',
        label: 'Cadencia Gospel 7-3-6-2-5-1',
        romanSummary: 'Bm7b5 – E7#9 – Am9 – Dm9 – F/G – Cmaj9',
        keyLabel: 'Do Mayor',
        description:
          'El famoso encadenamiento 7–3–6–2–5–1 del gospel y el R&B, perfecto para cerrar frases o volver con fuerza al coro.',
        measures: [
          {
            bar: 1,
            symbol: 'Bm7b5',
            romanNumeral: 'viiø7',
            functionLabel: 'Grado 7 semidisminuido',
            formula: '1 - b3 - b5 - b7',
            notes: [
              makeNote(59, '1', 'B'),
              makeNote(62, 'b3', 'D'),
              makeNote(65, 'b5', 'F'),
              makeNote(69, 'b7', 'A'),
            ],
          },
          {
            bar: 2,
            symbol: 'E7#9',
            romanNumeral: 'III7#9',
            functionLabel: 'Grado 3 dominante alterado',
            formula: '1 - 3 - b7 - #9',
            notes: [
              makeNote(52, '1', 'E'),
              makeNote(56, '3', 'G#'),
              makeNote(62, 'b7', 'D'),
              makeNote(67, '#9', 'G'),
            ],
          },
          {
            bar: 3,
            symbol: 'Am9',
            romanNumeral: 'vim9',
            functionLabel: 'Grado 6 con 9ª R&B',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
              makeNote(71, '9', 'B'),
              makeNote(72, 'b3', 'C'),
            ],
          },
          {
            bar: 4,
            symbol: 'Dm9',
            romanNumeral: 'iim9',
            functionLabel: 'Grado 2 subdominante',
            formula: '1 - b3 - 5 - b7 - 9',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(60, 'b7', 'C'),
              makeNote(64, '9', 'E'),
              makeNote(65, 'b3', 'F'),
            ],
          },
          {
            bar: 5,
            symbol: 'F/G',
            romanNumeral: 'V11 (F/G)',
            functionLabel: 'Grado 5 suspendido gospel',
            formula: '1 - b7 - 9 - 11',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(60, '11', 'C'),
              makeNote(65, 'b7', 'F'),
              makeNote(69, '9', 'A'),
            ],
          },
          {
            bar: 6,
            symbol: 'Cmaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Grado 1 reposo luminoso',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'worship-adoracion',
    name: 'Worship / Adoración',
    subtitle: 'Bajos caminantes (slash chords), inversiones suaves, add9 y suspendidos',
    keyLabel: 'Do Mayor',
    defaultBpm: 74,
    minBpm: 56,
    maxBpm: 98,
    groovePattern: 'worship',
    recipeSummary:
      'Atmósferas cálidas y orquestales basadas en bajos caminantes (slash chords), inversiones suaves, acordes add9 y dominantes suspendidos (F/G) pensados para sostener melodías congregacionales.',
    recipePoints: [
      {
        title: 'Bajos caminantes (Slash Chords)',
        detail:
          'Conectar C → G/B → Am7 → Em7/G → Fmaj7 → C/E → Dm7 hace que el bajo baje toda la escala nota por nota con gran emotividad.',
      },
      {
        title: 'Acordes add9, Maj9 y m11',
        detail:
          'Las novenas y oncenas aportan color orquestal y amplitud sin endurecer la armonía ni competir con la voz principal.',
      },
      {
        title: 'Dominantes suspendidos (F/G)',
        detail:
          'El acorde F/G prepara la llegada a la tónica con calidez cinematográfica y gran fuerza congregacional.',
      },
    ],
    recommendedScale: {
      rootId: 'C',
      scaleId: 'mayor',
      label: 'Do Escala Mayor',
      tip: 'Usa arpegios suaves con notas de Do Mayor y Do Pentatónica Mayor para acompañar baladas y crescendos orquestales.',
    },
    measures: [
      {
        bar: 1,
        symbol: 'Cadd9',
        romanNumeral: 'Iadd9',
        functionLabel: 'Tónica cálida con 9ª',
        formula: '1 - 3 - 5 - 9',
        notes: [
          makeNote(48, '1', 'C'),
          makeNote(55, '5', 'G'),
          makeNote(62, '9', 'D'),
          makeNote(64, '3', 'E'),
        ],
      },
      {
        bar: 2,
        symbol: 'G/B',
        romanNumeral: 'V/3',
        functionLabel: 'Bajo descendente en Si',
        formula: '3 (bajo) - 1 - 5',
        notes: [
          makeNote(59, '3', 'B'),
          makeNote(62, '5', 'D'),
          makeNote(67, '1', 'G'),
          makeNote(71, '3', 'B'),
        ],
      },
      {
        bar: 3,
        symbol: 'Am7',
        romanNumeral: 'vim7',
        functionLabel: 'Relativo menor íntimo',
        formula: '1 - b3 - 5 - b7',
        notes: [
          makeNote(57, '1', 'A'),
          makeNote(64, '5', 'E'),
          makeNote(67, 'b7', 'G'),
          makeNote(72, 'b3', 'C'),
        ],
      },
      {
        bar: 4,
        symbol: 'Em7/G',
        romanNumeral: 'iiim7/b3',
        functionLabel: 'Puente caminante en Sol',
        formula: 'b3 (bajo) - 1 - 5 - b7',
        notes: [
          makeNote(55, 'b3', 'G'),
          makeNote(62, 'b7', 'D'),
          makeNote(64, '1', 'E'),
          makeNote(71, '5', 'B'),
        ],
      },
      {
        bar: 5,
        symbol: 'Fmaj7',
        romanNumeral: 'IVMaj7',
        functionLabel: 'Subdominante emotivo',
        formula: '1 - 3 - 5 - 7',
        notes: [
          makeNote(53, '1', 'F'),
          makeNote(60, '5', 'C'),
          makeNote(64, '7', 'E'),
          makeNote(69, '3', 'A'),
        ],
      },
      {
        bar: 6,
        symbol: 'C/E',
        romanNumeral: 'I/3',
        functionLabel: '1ª inversión (Fa → Mi)',
        formula: '3 (bajo) - 1 - 5',
        notes: [
          makeNote(52, '3', 'E'),
          makeNote(60, '1', 'C'),
          makeNote(64, '3', 'E'),
          makeNote(67, '5', 'G'),
        ],
      },
      {
        bar: 7,
        symbol: 'Dm7',
        romanNumeral: 'iim7',
        functionLabel: 'Preparación suave',
        formula: '1 - b3 - 5 - b7',
        notes: [
          makeNote(50, '1', 'D'),
          makeNote(57, '5', 'A'),
          makeNote(60, 'b7', 'C'),
          makeNote(65, 'b3', 'F'),
        ],
      },
      {
        bar: 8,
        symbol: 'F/G',
        romanNumeral: 'V11 (F/G)',
        functionLabel: 'Dominante suspendido',
        formula: '1 - b7 - 9 - 11',
        notes: [
          makeNote(55, '1', 'G'),
          makeNote(60, '11', 'C'),
          makeNote(65, 'b7', 'F'),
          makeNote(69, '9', 'A'),
        ],
      },
    ],
    typicalProgressions: [
      {
        id: 'worship-balada-bajo-descendente',
        label: 'Balada de Adoración (Bajo descendente)',
        romanSummary: 'Cadd9 – G/B – Am7 – Em7/G – Fmaj7 – C/E – Dm7 – F/G',
        keyLabel: 'Do Mayor',
        description:
          'Línea de bajo descendente completa (Do – Si – La – Sol – Fa – Mi – Re – Sol) mediante inversiones suaves, ideal para baladas worship.',
        measures: [
          {
            bar: 1,
            symbol: 'Cadd9',
            romanNumeral: 'Iadd9',
            functionLabel: 'Tónica cálida con 9ª',
            formula: '1 - 3 - 5 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 2,
            symbol: 'G/B',
            romanNumeral: 'V/3',
            functionLabel: 'Bajo en 3ª (Do → Si)',
            formula: '3 (bajo) - 1 - 5',
            notes: [
              makeNote(59, '3', 'B'),
              makeNote(62, '5', 'D'),
              makeNote(67, '1', 'G'),
              makeNote(71, '3', 'B'),
            ],
          },
          {
            bar: 3,
            symbol: 'Am7',
            romanNumeral: 'vim7',
            functionLabel: 'Relativo menor íntimo',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(64, '5', 'E'),
              makeNote(67, 'b7', 'G'),
              makeNote(72, 'b3', 'C'),
            ],
          },
          {
            bar: 4,
            symbol: 'Em7/G',
            romanNumeral: 'iiim7/b3',
            functionLabel: 'Paso en Sol hacia F',
            formula: 'b3 (bajo) - 1 - 5 - b7',
            notes: [
              makeNote(55, 'b3', 'G'),
              makeNote(62, 'b7', 'D'),
              makeNote(64, '1', 'E'),
              makeNote(71, '5', 'B'),
            ],
          },
          {
            bar: 5,
            symbol: 'Fmaj7',
            romanNumeral: 'IVMaj7',
            functionLabel: 'Subdominante emotivo',
            formula: '1 - 3 - 5 - 7',
            notes: [
              makeNote(53, '1', 'F'),
              makeNote(60, '5', 'C'),
              makeNote(64, '7', 'E'),
              makeNote(69, '3', 'A'),
            ],
          },
          {
            bar: 6,
            symbol: 'C/E',
            romanNumeral: 'I/3',
            functionLabel: '1ª inversión (Fa → Mi)',
            formula: '3 (bajo) - 1 - 5',
            notes: [
              makeNote(52, '3', 'E'),
              makeNote(60, '1', 'C'),
              makeNote(64, '3', 'E'),
              makeNote(67, '5', 'G'),
            ],
          },
          {
            bar: 7,
            symbol: 'Dm7',
            romanNumeral: 'iim7',
            functionLabel: 'Preparación cadencial',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(57, '5', 'A'),
              makeNote(60, 'b7', 'C'),
              makeNote(65, 'b3', 'F'),
            ],
          },
          {
            bar: 8,
            symbol: 'F/G',
            romanNumeral: 'V11 (F/G)',
            functionLabel: 'Dominante suspendido',
            formula: '1 - b7 - 9 - 11',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(60, '11', 'C'),
              makeNote(65, 'b7', 'F'),
              makeNote(69, '9', 'A'),
            ],
          },
        ],
      },
      {
        id: 'worship-progresion-orquestal',
        label: 'Progresión Worship Orquestal',
        romanSummary: 'Cmaj9 – Dm11 – C/E – Fmaj9 – G/F – Em7 – Am11 – F/G – Cmaj9',
        keyLabel: 'Do Mayor',
        description:
          'Arreglo amplio de estilo sinfónico y Big Band: asciende el bajo desde Cmaj9 hasta Fmaj9, flota sobre G/F y cierra con la amplitud de Am11 – F/G – Cmaj9.',
        measures: [
          {
            bar: 1,
            symbol: 'Cmaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Tónica orquestal',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
          {
            bar: 2,
            symbol: 'Dm11',
            romanNumeral: 'iim11',
            functionLabel: 'Subdominante amplio',
            formula: '1 - b3 - b7 - 9 - 11',
            notes: [
              makeNote(50, '1', 'D'),
              makeNote(60, 'b7', 'C'),
              makeNote(64, '9', 'E'),
              makeNote(65, 'b3', 'F'),
              makeNote(67, '11', 'G'),
            ],
          },
          {
            bar: 3,
            symbol: 'C/E',
            romanNumeral: 'I/3',
            functionLabel: 'Bajo ascendente en Mi',
            formula: '3 (bajo) - 1 - 5',
            notes: [
              makeNote(52, '3', 'E'),
              makeNote(60, '1', 'C'),
              makeNote(64, '3', 'E'),
              makeNote(67, '5', 'G'),
            ],
          },
          {
            bar: 4,
            symbol: 'Fmaj9',
            romanNumeral: 'IVMaj9',
            functionLabel: 'Clímax cálido en IV',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(53, '1', 'F'),
              makeNote(60, '5', 'C'),
              makeNote(64, '7', 'E'),
              makeNote(67, '9', 'G'),
              makeNote(69, '3', 'A'),
            ],
          },
          {
            bar: 5,
            symbol: 'G/F',
            romanNumeral: 'V/b7',
            functionLabel: 'Dominante con b7 en bajo',
            formula: 'b7 (bajo) - 1 - 3 - 5',
            notes: [
              makeNote(53, 'b7', 'F'),
              makeNote(59, '3', 'B'),
              makeNote(62, '5', 'D'),
              makeNote(67, '1', 'G'),
            ],
          },
          {
            bar: 6,
            symbol: 'Em7',
            romanNumeral: 'iiim7',
            functionLabel: 'Enlace suave (Fa → Mi)',
            formula: '1 - b3 - 5 - b7',
            notes: [
              makeNote(52, '1', 'E'),
              makeNote(59, '5', 'B'),
              makeNote(62, 'b7', 'D'),
              makeNote(67, 'b3', 'G'),
            ],
          },
          {
            bar: 7,
            symbol: 'Am11',
            romanNumeral: 'vim11',
            functionLabel: 'Relativo menor sinfónico',
            formula: '1 - b3 - b7 - 9 - 11',
            notes: [
              makeNote(57, '1', 'A'),
              makeNote(67, 'b7', 'G'),
              makeNote(71, '9', 'B'),
              makeNote(72, 'b3', 'C'),
              makeNote(74, '11', 'D'),
            ],
          },
          {
            bar: 8,
            symbol: 'F/G',
            romanNumeral: 'V9sus4 (F/G)',
            functionLabel: 'Dominante suspendido triunfal',
            formula: '1 - b7 - 9 - 11',
            notes: [
              makeNote(55, '1', 'G'),
              makeNote(60, '11', 'C'),
              makeNote(65, 'b7', 'F'),
              makeNote(69, '9', 'A'),
            ],
          },
          {
            bar: 9,
            symbol: 'Cmaj9',
            romanNumeral: 'IMaj9',
            functionLabel: 'Resolución amplia final',
            formula: '1 - 3 - 5 - 7 - 9',
            notes: [
              makeNote(48, '1', 'C'),
              makeNote(55, '5', 'G'),
              makeNote(59, '7', 'B'),
              makeNote(62, '9', 'D'),
              makeNote(64, '3', 'E'),
            ],
          },
        ],
      },
    ],
  },
];

