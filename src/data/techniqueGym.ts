import {
  ALL_BASS_STRINGS,
  getStringLabel,
  MAX_FRET,
  NoteNotation,
  StringCount,
  StringId,
} from './musicTheory';
import { GrooveSubdivisionId, ResolvedSequenceNote } from './patterns';

export type TechniqueCategoryId =
  | 'cromatico-4-dedos'
  | 'anclados-independencia'
  | 'saltos-cruce'
  | 'arana-ligados'
  | 'mano-derecha-subdivision';

export type TechniqueDirection =
  | 'asc'
  | 'desc'
  | 'ida-vuelta'
  | 'cromatico-mas-1';

export type TechniqueArticulationTag = 'H' | 'P' | 'Sost.' | 'Ancla';

export interface TechniqueCategoryMeta {
  id: TechniqueCategoryId;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export const TECHNIQUE_CATEGORIES: TechniqueCategoryMeta[] = [
  {
    id: 'cromatico-4-dedos',
    label: 'Cromático 4 Dedos y Direcciones',
    shortLabel: 'Cromático 4 Dedos',
    subtitle: 'Bass Fitness Sec. 1–4: permutaciones directas, inversas, alternadas y de contorno',
  },
  {
    id: 'anclados-independencia',
    label: 'Dedos Anclados e Independencia (1 y 4)',
    shortLabel: 'Anclados e Indep. (1 y 4)',
    subtitle: 'Bass Fitness Sec. 1B–1D, 9 y 10: 1, 2 y 3 dedos anclados + aislamiento índice y meñique',
  },
  {
    id: 'saltos-cruce',
    label: 'Saltos de Traste y Cruce de Cuerdas',
    shortLabel: 'Saltos y Cruce',
    subtitle: 'Bass Fitness Sec. 5–8 y Patitucci: saltos, string skipping y cruce en cuartas',
  },
  {
    id: 'arana-ligados',
    label: 'La Araña (The Spider) y Ligados (H / P)',
    shortLabel: 'Araña y Ligados',
    subtitle: 'Patitucci: Araña en 5J/3m, 8va/6m y 11J/9m + ligados aislando dedos 2, 3 y 4',
  },
  {
    id: 'mano-derecha-subdivision',
    label: 'Mano Derecha y Subdivisión',
    shortLabel: 'Mano Derecha',
    subtitle: 'Patitucci: escala mayor y terceras en 8vos, tresillos y 16vos con alternancia estricta i–m',
  },
];

function formatTechniqueIntervals(text: string, notation: NoteNotation): string {
  if (notation === 'latin') return text;
  return text
    .replace(/\b11J\b/g, '11')
    .replace(/\b9m\b/g, 'b9')
    .replace(/\b8va\b/g, '8ve')
    .replace(/\b6m\b/g, 'b6')
    .replace(/\b5J\b/g, '5')
    .replace(/\b3m\b/g, 'b3');
}

export function getTechniqueCategorySubtitle(
  category: TechniqueCategoryMeta,
  notation: NoteNotation
): string {
  return formatTechniqueIntervals(category.subtitle, notation);
}

export function getTechniqueShortTitle(
  exercise: TechniqueExerciseDef,
  notation: NoteNotation
): string {
  return formatTechniqueIntervals(exercise.shortTitle, notation);
}

export function getTechniqueFingeringLabel(
  exercise: TechniqueExerciseDef,
  notation: NoteNotation
): string {
  return formatTechniqueIntervals(exercise.fingeringLabel, notation);
}

type FingerNum = 1 | 2 | 3 | 4;

type TechniqueGeneratorSpec =
  | { kind: 'perm'; order: FingerNum[] }
  | {
      kind: 'perm-alt';
      evenOrder: FingerNum[];
      oddOrder: FingerNum[];
      oddShift?: number;
    }
  | { kind: 'contour'; pattern: FingerNum[] }
  | {
      kind: 'anchored';
      anchoredFingers: FingerNum[];
      movingFingers: FingerNum[];
    }
  | { kind: 'finger-focus'; order: FingerNum[] }
  | {
      kind: 'string-move';
      mode:
        | 'adjacent-split'
        | 'string-skip'
        | 'pendulum'
        | 'fourths-roundtrip'
        | 'fourths-diagonal';
    }
  | { kind: 'spider'; stringGap: 1 | 2 | 3 }
  | {
      kind: 'legato';
      mode: 'alt-hp' | 'isolate-3' | 'isolate-4' | 'isolate-2' | 'stamina-34';
    }
  | {
      kind: 'right-hand-major';
      mode:
        | 'scale-8ths'
        | 'scale-16ths'
        | 'thirds-triplets'
        | 'thirds-cross-16ths';
    };

export interface TechniqueExerciseDef {
  id: string;
  code: string;
  category: TechniqueCategoryId;
  sectionTag: string;
  title: string;
  shortTitle: string;
  fingeringLabel: string;
  defaultBpm: number;
  recommendedSubdivision: GrooveSubdivisionId;
  defaultStartFret: number;
  technicalGoal: string;
  practiceTip: string;
  sustainNotes?: boolean;
  showRightHand?: boolean;
  generator: TechniqueGeneratorSpec;
}

const RELAX_SLOW_BASE =
  'Empieza despacio (60–72 BPM) con pulgar, muñeca y hombros relajados; sube 4–6 BPM solo cuando cada nota suene limpia y sin tensión.';

export const TECHNIQUE_EXERCISES: TechniqueExerciseDef[] = [
  // =========================================================================
  // 1. CROMÁTICO 4 DEDOS Y DIRECCIONES (Bass Fitness — Secciones 1 a 4)
  // =========================================================================
  {
    id: 'bf-1234',
    code: 'BF-01',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-2-3-4 (Base Cromática Directa)',
    shortTitle: 'Cromática 1-2-3-4',
    fingeringLabel: '1 - 2 - 3 - 4',
    defaultBpm: 76,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Establecer postura de 1 dedo por traste, cercanía a la varilla y sincronía exacta entre mano izquierda y pulsación alternada.',
    practiceTip:
      'Deja apoyados los dedos previos mientras avanzas 1 → 4 para economizar movimiento. ' +
      RELAX_SLOW_BASE,
    generator: { kind: 'perm', order: [1, 2, 3, 4] },
  },
  {
    id: 'bf-1243',
    code: 'BF-02',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-2-4-3 (Cierre Meñique–Anular)',
    shortTitle: 'Cromática 1-2-4-3',
    fingeringLabel: '1 - 2 - 4 - 3',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Fortalecer la transición 4 → 3 sin perder volumen ni levantar el anular lejos del diapasón.',
    practiceTip:
      'Mantén el dedo 3 preparado sobre su traste al caer el 4; busca igualdad sonora y cero rigidez en el antebrazo antes de acelerar.',
    generator: { kind: 'perm', order: [1, 2, 4, 3] },
  },
  {
    id: 'bf-1324',
    code: 'BF-03',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-3-2-4 (Alternancia Impares–Pares)',
    shortTitle: 'Cromática 1-3-2-4',
    fingeringLabel: '1 - 3 - 2 - 4',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Romper el hábito lineal alternando dedos impares (1-3) y pares (2-4) con independencia limpia.',
    practiceTip:
      'Mantén el pulgar detrás del traste 2 del bloque y evita esconder el meñique debajo del mástil. Practica lento y suelto.',
    generator: { kind: 'perm', order: [1, 3, 2, 4] },
  },
  {
    id: 'bf-1342',
    code: 'BF-04',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-3-4-2 (Subida 3–4 y Resolución en 2)',
    shortTitle: 'Cromática 1-3-4-2',
    fingeringLabel: '1 - 3 - 4 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Coordinar el salto 1 → 3 seguido del par 3–4 y un aterrizaje preciso sobre el dedo medio (2).',
    practiceTip:
      'No tensar el dedo 2 mientras tocan 3 y 4; baja el tempo si sientes tirones en la palma y respira relajado.',
    generator: { kind: 'perm', order: [1, 3, 4, 2] },
  },
  {
    id: 'bf-1423',
    code: 'BF-05',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-4-2-3 (Apertura Extrema y Centro)',
    shortTitle: 'Cromática 1-4-2-3',
    fingeringLabel: '1 - 4 - 2 - 3',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Entrenar la apertura completa 1 → 4 sin girar la muñeca, resolviendo al centro con 2 y 3.',
    practiceTip:
      'Empieza en traste 5 o 7 donde los trastes son más estrechos; relaja la mano tras el estiramiento 1 → 4 antes de subir BPM.',
    generator: { kind: 'perm', order: [1, 4, 2, 3] },
  },
  {
    id: 'bf-1432',
    code: 'BF-06',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 1-4-3-2 (Salto al Meñique y Regreso)',
    shortTitle: 'Cromática 1-4-3-2',
    fingeringLabel: '1 - 4 - 3 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Controlar el salto inmediato al dedo 4 seguido de descenso cromático 4 → 3 → 2 uniforme.',
    practiceTip:
      'Aterriza con el dedo 4 redondeado (no plano) y suelta suavemente hacia 3 y 2 a tempo cómodo y relajado.',
    generator: { kind: 'perm', order: [1, 4, 3, 2] },
  },
  {
    id: 'bf-2134',
    code: 'BF-07',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-1-3-4 (Ataque en Dedo 2)',
    shortTitle: 'Cromática 2-1-3-4',
    fingeringLabel: '2 - 1 - 3 - 4',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Iniciar la frase con el dedo medio (2), soltar limpiamente al índice (1) y subir 3–4 sin apurar el pulso.',
    practiceTip:
      'Coloca el dedo 1 listo detrás del 2 desde el primer ataque para que 2 → 1 suene sin ruidos de traste. Prioriza relajación.',
    generator: { kind: 'perm', order: [2, 1, 3, 4] },
  },
  {
    id: 'bf-2143',
    code: 'BF-08',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-1-4-3 (Parejas Descendentes)',
    shortTitle: 'Cromática 2-1-4-3',
    fingeringLabel: '2 - 1 - 4 - 3',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Dominar dos parejas descendentes consecutivas (2–1 y 4–3) manteniendo el pulso firme al cruzar de cuerda.',
    practiceTip:
      'Cuida que el salto 1 → 4 no se adelante al metrónomo; practica lento con pulsación ligera y mano relajada.',
    generator: { kind: 'perm', order: [2, 1, 4, 3] },
  },
  {
    id: 'bf-2314',
    code: 'BF-09',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-3-1-4 (Centro hacia Extremos)',
    shortTitle: 'Cromática 2-3-1-4',
    fingeringLabel: '2 - 3 - 1 - 4',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Separar la coordinación del núcleo central (2–3) frente a la apertura total de los extremos (1–4).',
    practiceTip:
      'Evita encoger la mano al tocar 2–3 para no forzar el salto 1 → 4. Comienza despacio y sin apretar el mástil.',
    generator: { kind: 'perm', order: [2, 3, 1, 4] },
  },
  {
    id: 'bf-2341',
    code: 'BF-10',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-3-4-1 (Subida 2–3–4 y Cierre en 1)',
    shortTitle: 'Cromática 2-3-4-1',
    fingeringLabel: '2 - 3 - 4 - 1',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Alinear el cambio de cuerda desde el dedo 1 hacia el dedo 2 de la cuerda siguiente con articulación pareja.',
    practiceTip:
      'Mantén el dedo 1 relajado sobre su traste durante 2–3–4; toca lento hasta sentir total fluidez en el cruce.',
    generator: { kind: 'perm', order: [2, 3, 4, 1] },
  },
  {
    id: 'bf-2413',
    code: 'BF-11',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-4-1-3 (Pares hacia Impares)',
    shortTitle: 'Cromática 2-4-1-3',
    fingeringLabel: '2 - 4 - 1 - 3',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Desarrollar agilidad en saltos internos comenzando en el bloque par (2–4) y respondiendo con el impar (1–3).',
    practiceTip:
      'Escucha que la nota del dedo 4 tenga la misma duración que la del dedo 2; mantén los hombros sueltos y tempo moderado.',
    generator: { kind: 'perm', order: [2, 4, 1, 3] },
  },
  {
    id: 'bf-2431',
    code: 'BF-12',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 2-4-3-1 (Extensión 2–4 y Descenso)',
    shortTitle: 'Cromática 2-4-3-1',
    fingeringLabel: '2 - 4 - 3 - 1',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Reforzar la independencia entre los dedos 2, 4 y 3 antes de liberar hacia el índice (1).',
    practiceTip:
      'No levantes el dedo 3 bruscamente al tocar 2 → 4; practica despacio concentrándote en el silencio entre cambios de cuerda.',
    generator: { kind: 'perm', order: [2, 4, 3, 1] },
  },
  {
    id: 'bf-3124',
    code: 'BF-13',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 3-1-2-4 (Inicio en Anular)',
    shortTitle: 'Cromática 3-1-2-4',
    fingeringLabel: '3 - 1 - 2 - 4',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Activar el dedo 3 (anular) como líder de frase y encadenar con 1–2–4 sin perder precisión rítmica.',
    practiceTip:
      'El anular suele ser menos autónomo; empieza a 64–68 BPM buscando un ataque seguro y sin tensión en el pulgar.',
    generator: { kind: 'perm', order: [3, 1, 2, 4] },
  },
  {
    id: 'bf-3214',
    code: 'BF-14',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 3-2-1-4 (Descenso y Salto al 4)',
    shortTitle: 'Cromática 3-2-1-4',
    fingeringLabel: '3 - 2 - 1 - 4',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Practicar liberación cromática 3 → 2 → 1 seguida de extensión limpia al dedo 4 al cierre de cada cuerda.',
    practiceTip:
      'No dejes caer el meñique fuera del diapasón mientras haces 3–2–1; mantenlo flotando a 1 cm de la cuerda y ve lento.',
    generator: { kind: 'perm', order: [3, 2, 1, 4] },
  },
  {
    id: 'bf-3412',
    code: 'BF-15',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 3-4-1-2 (Bloque Agudo → Bloque Grave)',
    shortTitle: 'Cromática 3-4-1-2',
    fingeringLabel: '3 - 4 - 1 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Dar protagonismo inicial a los dedos más débiles (3 y 4) antes de resolver en la pareja fuerte (1 y 2).',
    practiceTip:
      'Iguala el volumen de 3–4 con el de 1–2 usando toque relajado y controlado. Sube velocidad solo con sonido parejo.',
    generator: { kind: 'perm', order: [3, 4, 1, 2] },
  },
  {
    id: 'bf-4321',
    code: 'BF-16',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 4-3-2-1 (Base Cromática Inversa)',
    shortTitle: 'Cromática 4-3-2-1',
    fingeringLabel: '4 - 3 - 2 - 1',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Dominar el descenso cromático completo colocando los 4 dedos con anticipación y soltando uno por uno.',
    practiceTip:
      'Prepara el bloque 1-2-3-4 suave sobre la cuerda al entrar con el dedo 4 para que cada bajada suene impecable y relajada.',
    generator: { kind: 'perm', order: [4, 3, 2, 1] },
  },
  {
    id: 'bf-4312',
    code: 'BF-17',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 4-3-1-2 (Meñique–Anular y Subida 1–2)',
    shortTitle: 'Cromática 4-3-1-2',
    fingeringLabel: '4 - 3 - 1 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Afiancar el ataque inicial con el dedo 4 y cambiar de dirección al caer en el índice (1 → 2).',
    practiceTip:
      'Cuida que el dedo 4 no colapse en la falange distal; practica a tempo lento sintiendo el peso natural del brazo.',
    generator: { kind: 'perm', order: [4, 3, 1, 2] },
  },
  {
    id: 'bf-4213',
    code: 'BF-18',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 4-2-1-3 (Salto Inverso 4–2–1–3)',
    shortTitle: 'Cromática 4-2-1-3',
    fingeringLabel: '4 - 2 - 1 - 3',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Entrenar la separación 4 → 2 y el cierre en el dedo 3 con precisión milimétrica de afinación y pulso.',
    practiceTip:
      'Mantén el dedo 2 listo al soltar el 4; respira y conserva la muñeca neutra antes de incrementar el metrónomo.',
    generator: { kind: 'perm', order: [4, 2, 1, 3] },
  },
  {
    id: 'bf-4123',
    code: 'BF-19',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 1',
    title: 'Permutación 4-1-2-3 (Meñique a Índice + Subida)',
    shortTitle: 'Cromática 4-1-2-3',
    fingeringLabel: '4 - 1 - 2 - 3',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Controlar el salto inverso máximo 4 → 1 seguido de avance cromático fluido 1–2–3.',
    practiceTip:
      'Deja el dedo 1 apoyado suavemente mientras ataca el 4 para que el salto 4 → 1 no genere trasteo. ' +
      RELAX_SLOW_BASE,
    generator: { kind: 'perm', order: [4, 1, 2, 3] },
  },
  {
    id: 'bf-alt-1234-4321',
    code: 'BF-20',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 2',
    title: 'Dirección Alternada 1-2-3-4 ⇄ 4-3-2-1 entre Cuerdas',
    shortTitle: 'Alternada 1234 ⇄ 4321',
    fingeringLabel: '1-2-3-4 ⇄ 4-3-2-1',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Cambiar de sentido en cada cuerda (subiendo en cuerdas pares y bajando en impares) manteniendo el pulso intacto.',
    practiceTip:
      'Usa el dedo 4 como pivote limpio al pasar a la siguiente cuerda; comienza lento para automatizar el cambio de dirección.',
    generator: {
      kind: 'perm-alt',
      evenOrder: [1, 2, 3, 4],
      oddOrder: [4, 3, 2, 1],
    },
  },
  {
    id: 'bf-alt-1324-4231',
    code: 'BF-21',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 2',
    title: 'Dirección Alternada Cruzada 1-3-2-4 ⇄ 4-2-3-1',
    shortTitle: 'Alternada 1324 ⇄ 4231',
    fingeringLabel: '1-3-2-4 ⇄ 4-2-3-1',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Integrar permutaciones cruzadas con inversión instantánea al cambiar de cuerda sin perder sincronía.',
    practiceTip:
      'Piensa el bloque en espejo entre cuerdas consecutivas; practica despacio con batería o metrónomo en corcheas.',
    generator: {
      kind: 'perm-alt',
      evenOrder: [1, 3, 2, 4],
      oddOrder: [4, 2, 3, 1],
    },
  },
  {
    id: 'bf-alt-2143-3412',
    code: 'BF-22',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 3',
    title: 'Alternancia de Parejas 2-1-4-3 ⇄ 3-4-1-2',
    shortTitle: 'Parejas 2143 ⇄ 3412',
    fingeringLabel: '2-1-4-3 ⇄ 3-4-1-2',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Alternar parejas descendentes y ascendentes al cruzar cuerdas para agilizar la lectura y reflejos de mano izquierda.',
    practiceTip:
      'Mantén la presión mínima necesaria para que cada nota cante; relaja los dedos entre frases antes de subir BPM.',
    generator: {
      kind: 'perm-alt',
      evenOrder: [2, 1, 4, 3],
      oddOrder: [3, 4, 1, 2],
    },
  },
  {
    id: 'bf-contorno-piramide',
    code: 'BF-23',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 3',
    title: 'Contorno Piramidal (1-2-3-4-3-2 por Cuerda)',
    shortTitle: 'Contorno 1-2-3-4-3-2',
    fingeringLabel: '1 - 2 - 3 - 4 - 3 - 2',
    defaultBpm: 72,
    recommendedSubdivision: 'triplets',
    defaultStartFret: 5,
    technicalGoal:
      'Trabajar flujo de ida y vuelta dentro de cada cuerda con fraseo de 6 notas (ideal en tresillos o corcheas).',
    practiceTip:
      'Acentúa suavemente el primer golpe de cada grupo de 3 notas y evita rigidez en el retorno 4 → 3 → 2.',
    generator: { kind: 'contour', pattern: [1, 2, 3, 4, 3, 2] },
  },
  {
    id: 'bf-contorno-grupos-3',
    code: 'BF-24',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 4',
    title: 'Variación Rítmica en Grupos de 3 (1-2-3 · 2-3-4)',
    shortTitle: 'Grupos de 3 (123·234)',
    fingeringLabel: '1-2-3 · 2-3-4',
    defaultBpm: 72,
    recommendedSubdivision: 'triplets',
    defaultStartFret: 5,
    technicalGoal:
      'Desarrollar precisión en secuencias escalonadas de 3 notas por grupo que fortalecen los dedos 2, 3 y 4.',
    practiceTip:
      'Escucha el acento ternario sin acelerar el paso de 3 → 2; mantén mano izquierda liviana y constante.',
    generator: { kind: 'contour', pattern: [1, 2, 3, 2, 3, 4] },
  },
  {
    id: 'bf-contorno-zigzag',
    code: 'BF-25',
    category: 'cromatico-4-dedos',
    sectionTag: 'Bass Fitness · Sec. 4',
    title: 'Contorno Zig-Zag Cromático (1-2-4-3 · 2-3-1-4)',
    shortTitle: 'Zig-Zag Cromático',
    fingeringLabel: '1-2-4-3 ⇄ 2-3-1-4',
    defaultBpm: 68,
    recommendedSubdivision: 'sixteenths',
    defaultStartFret: 5,
    technicalGoal:
      'Combinar dos contornos asimétricos entre cuerdas vecinas para romper patrones mecánicos en semicorcheas o corcheas.',
    practiceTip:
      'Inicia en corcheas o a 60 BPM en semicorcheas; busca articulación cristalina y cero tensión antes de acelerar.',
    generator: {
      kind: 'perm-alt',
      evenOrder: [1, 2, 4, 3],
      oddOrder: [2, 3, 1, 4],
    },
  },

  // =========================================================================
  // 2. DEDOS ANCLADOS E INDEPENDENCIA (1 Y 4) — Bass Fitness Sec. 1B–1D, 9 y 10
  // =========================================================================
  {
    id: 'bf-ancla-1-fijo',
    code: 'BF-26',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1B',
    title: '1 Dedo Anclado (Dedo 1 Fijo · 2-3-4 Cruzan)',
    shortTitle: '1 Ancla (Dedo 1)',
    fingeringLabel: '1 (Ancla) · 2 - 3 - 4',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Mantener el dedo 1 anclado en la cuerda grave mientras 2, 3 y 4 articulan con independencia en la cuerda superior.',
    practiceTip:
      'No presiones de más el dedo anclado: solo sostenlo firme sin ahogar la cuerda vecina. Empieza lento y relajado.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [1],
      movingFingers: [2, 3, 4],
    },
  },
  {
    id: 'bf-ancla-4-fijo',
    code: 'BF-27',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1B',
    title: '1 Dedo Anclado (Dedo 4 Fijo · 1-2-3 Cruzan)',
    shortTitle: '1 Ancla (Dedo 4)',
    fingeringLabel: '4 (Ancla) · 1 - 2 - 3',
    defaultBpm: 64,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Dejar el meñique (4) apoyado como punto de referencia mientras los dedos 1, 2 y 3 cruzan a la cuerda contigua.',
    practiceTip:
      'Arquea bien el meñique para no rozar la cuerda aguda; si notas fatiga, baja 6–8 BPM y descansa 15 segundos.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [4],
      movingFingers: [1, 2, 3],
    },
  },
  {
    id: 'bf-ancla-2-fijos-12',
    code: 'BF-28',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1C',
    title: '2 Dedos Anclados (Dedos 1 y 2 Fijos · 3 y 4 Cruzan)',
    shortTitle: '2 Anclas (1 y 2)',
    fingeringLabel: '1-2 (Ancla) · 3 - 4',
    defaultBpm: 64,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Aislar y fortalecer el par anular–meñique (3 y 4) manteniendo 1 y 2 inmóviles sobre la cuerda grave.',
    practiceTip:
      'Mantén 1 y 2 suaves sobre el traste sin apretar el pulgar; concéntrate en el cruce limpio de 3 y 4 a tempo lento.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [1, 2],
      movingFingers: [3, 4],
    },
  },
  {
    id: 'bf-ancla-2-fijos-34',
    code: 'BF-29',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1C',
    title: '2 Dedos Anclados (Dedos 3 y 4 Fijos · 1 y 2 Cruzan)',
    shortTitle: '2 Anclas (3 y 4)',
    fingeringLabel: '3-4 (Ancla) · 1 - 2',
    defaultBpm: 64,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Sostener 3 y 4 anclados mientras 1 y 2 cruzan libremente, mejorando la estabilidad del costado externo de la mano.',
    practiceTip:
      'Arquea las yemas de 3 y 4 para dejar vibrar la cuerda superior sin zumbidos. Practica despacio y sin rigidez.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [3, 4],
      movingFingers: [1, 2],
    },
  },
  {
    id: 'bf-ancla-3-fijos-solo4',
    code: 'BF-30',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1D',
    title: '3 Dedos Anclados (1-2-3 Fijos · Solo Dedo 4 Cruza)',
    shortTitle: '3 Anclas (Solo Dedo 4)',
    fingeringLabel: '1-2-3 (Ancla) · 4',
    defaultBpm: 60,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Máximo aislamiento neuromuscular del dedo 4 (meñique) mientras 1, 2 y 3 permanecen quietos en la cuerda grave.',
    practiceTip:
      'Ejercicio exigente: comienza en trastes 5–7 a 60 BPM, usa mínima fuerza en los 3 dedos anclados y detente si aparece tensión.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [1, 2, 3],
      movingFingers: [4],
    },
  },
  {
    id: 'bf-ancla-3-fijos-solo1',
    code: 'BF-31',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 1D',
    title: '3 Dedos Anclados (2-3-4 Fijos · Solo Dedo 1 Cruza)',
    shortTitle: '3 Anclas (Solo Dedo 1)',
    fingeringLabel: '2-3-4 (Ancla) · 1',
    defaultBpm: 60,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Independizar el índice (dedo 1) manteniendo 2, 3 y 4 apoyados como ancla estable sobre la cuerda inferior.',
    practiceTip:
      'Asegúrate de no colapsar la muñeca; trabaja lentamente buscando limpieza absoluta en la nota del dedo 1.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [2, 3, 4],
      movingFingers: [1],
    },
  },
  {
    id: 'bf-indep-d1-asc',
    code: 'BF-32',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 9',
    title: 'Independencia Dedo 1 Ascendente (1-2-1-3-1-4)',
    shortTitle: 'Indep. Dedo 1 (1-2-1-3-1-4)',
    fingeringLabel: '1 - 2 - 1 - 3 - 1 - 4',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Usar el dedo 1 como pivote constante articulando aperturas progresivas hacia 2, 3 y 4 en todas las cuerdas.',
    practiceTip:
      'Mantén el dedo 1 posado cerca de la cuerda todo el tiempo; evita presionar con exceso el pulgar al estirar 1 → 4.',
    generator: { kind: 'finger-focus', order: [1, 2, 1, 3, 1, 4] },
  },
  {
    id: 'bf-indep-d1-comb',
    code: 'BF-33',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 9',
    title: 'Independencia Dedo 1 Combinada (1-3-1-4-1-2)',
    shortTitle: 'Indep. Dedo 1 (1-3-1-4-1-2)',
    fingeringLabel: '1 - 3 - 1 - 4 - 1 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Alternar el dedo 1 primero contra los dedos externos (3 y 4) y cerrar con el dedo 2 manteniendo estabilidad de bloque.',
    practiceTip:
      'Deja que el dedo 1 permanezca relajado pero presente en su traste; sube el tempo gradualmente con sonido parejo.',
    generator: { kind: 'finger-focus', order: [1, 3, 1, 4, 1, 2] },
  },
  {
    id: 'bf-indep-d1-desc',
    code: 'BF-34',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 9',
    title: 'Independencia Dedo 1 Descendente (1-4-1-3-1-2)',
    shortTitle: 'Indep. Dedo 1 (1-4-1-3-1-2)',
    fingeringLabel: '1 - 4 - 1 - 3 - 1 - 2',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Controlar el regreso desde la extensión máxima (1–4) pasando por 1–3 hasta 1–2 con volumen homogéneo.',
    practiceTip:
      'No aceleres el cierre 1–2 respecto al 1–4; escucha la igualdad de cada subdivisión a pulso lento y relajado.',
    generator: { kind: 'finger-focus', order: [1, 4, 1, 3, 1, 2] },
  },
  {
    id: 'bf-indep-d4-asc',
    code: 'BF-35',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 10',
    title: 'Independencia Dedo 4 Ascendente (1-4-2-4-3-4)',
    shortTitle: 'Indep. Dedo 4 (1-4-2-4-3-4)',
    fingeringLabel: '1 - 4 - 2 - 4 - 3 - 4',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Fortalecer y estabilizar el meñique (dedo 4) como nota objetivo repetida frente a 1, 2 y 3.',
    practiceTip:
      'Golpea con la punta firme del dedo 4 cerca del traste; si el meñique se cansa, baja el tempo y relaja la mano.',
    generator: { kind: 'finger-focus', order: [1, 4, 2, 4, 3, 4] },
  },
  {
    id: 'bf-indep-d4-dir',
    code: 'BF-36',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 10',
    title: 'Independencia Dedo 4 Directa (4-1-4-2-4-3)',
    shortTitle: 'Indep. Dedo 4 (4-1-4-2-4-3)',
    fingeringLabel: '4 - 1 - 4 - 2 - 4 - 3',
    defaultBpm: 66,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Liderar el pulso fuerte con el dedo 4 y alternar hacia 1, 2 y 3 con claridad y sin pérdida de ataque.',
    practiceTip:
      'Apoya ligeramente el dedo destino (1, 2 o 3) justo antes de levantar el 4 para evitar ruidos de cuerda abierta.',
    generator: { kind: 'finger-focus', order: [4, 1, 4, 2, 4, 3] },
  },
  {
    id: 'bf-indep-d4-desc',
    code: 'BF-37',
    category: 'anclados-independencia',
    sectionTag: 'Bass Fitness · Sec. 10',
    title: 'Independencia Dedo 4 Descendente (4-3-4-2-4-1)',
    shortTitle: 'Indep. Dedo 4 (4-3-4-2-4-1)',
    fingeringLabel: '4 - 3 - 4 - 2 - 4 - 1',
    defaultBpm: 66,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Separar el acoplamiento tendinoso entre dedos 4 y 3 y abrir progresivamente hasta 4–1 con control total.',
    practiceTip:
      'Presta especial atención a la claridad de 4 → 3; trabaja despacio, con muñeca recta y sin apretar el mástil.',
    generator: { kind: 'finger-focus', order: [4, 3, 4, 2, 4, 1] },
  },

  // =========================================================================
  // 3. SALTOS DE TRASTE Y CRUCE DE CUERDAS (Bass Fitness Sec. 5–8 y Patitucci)
  // =========================================================================
  {
    id: 'bf-salto-1324',
    code: 'BF-38',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 5',
    title: 'Saltos de Traste 1-3-2-4 (Bloque de Terceras)',
    shortTitle: 'Salto Traste 1-3-2-4',
    fingeringLabel: '1 - 3 - 2 - 4 (saltos)',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Saltar un traste de forma sistemática (1→3 y 2→4) entrenando precisión espacial en registros graves y medios.',
    practiceTip:
      'Evita encoger el bloque al saltar de 1 a 3; mantén los 4 dedos alineados sobre sus trastes y empieza despacio.',
    generator: { kind: 'perm', order: [1, 3, 2, 4] },
  },
  {
    id: 'bf-salto-2413',
    code: 'BF-39',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 5',
    title: 'Saltos de Traste 2-4-1-3 (Inicio en Pares)',
    shortTitle: 'Salto Traste 2-4-1-3',
    fingeringLabel: '2 - 4 - 1 - 3 (saltos)',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Ejecutar saltos internos comenzando por el par 2–4 y cruzando hacia 1–3 sin perder la referencia del traste.',
    practiceTip:
      'Controla el retorno 4 → 1 con soltura; practica lento y activa "Cromático +1 traste" para recorrer el mástil.',
    generator: { kind: 'perm', order: [2, 4, 1, 3] },
  },
  {
    id: 'bf-salto-3142',
    code: 'BF-40',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 5',
    title: 'Saltos de Traste 3-1-4-2 (Salto Cruzado Inverso)',
    shortTitle: 'Salto Traste 3-1-4-2',
    fingeringLabel: '3 - 1 - 4 - 2 (saltos)',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Dominar saltos descendentes de tono (3→1 y 4→2) combinados con el salto ascendente máximo 1→4.',
    practiceTip:
      'Mantén el dedo 1 listo debajo del 3 para una caída limpia; no subas BPM hasta sentir cero tensión en el pulgar.',
    generator: { kind: 'perm', order: [3, 1, 4, 2] },
  },
  {
    id: 'bf-salto-4231',
    code: 'BF-41',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 5',
    title: 'Saltos de Traste 4-2-3-1 (Descenso con Salto)',
    shortTitle: 'Salto Traste 4-2-3-1',
    fingeringLabel: '4 - 2 - 3 - 1 (saltos)',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Coordinar saltos descendentes desde el meñique (4→2 y 3→1) manteniendo limpieza y articulación uniforme.',
    practiceTip:
      'Evita golpear el traste al aterrizar con el dedo 4; busca movimientos pequeños, suaves y a tempo controlado.',
    generator: { kind: 'perm', order: [4, 2, 3, 1] },
  },
  {
    id: 'bf-salto-ancla',
    code: 'BF-42',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 5B',
    title: 'Saltos de Traste con Dedo Anclado (1 Ancla · 3-2-4)',
    shortTitle: 'Saltos + Dedo Anclado',
    fingeringLabel: '1 (Ancla) · 3 - 2 - 4',
    defaultBpm: 66,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Combinar la disciplina de dedo 1 anclado en cuerda grave con saltos de traste 3–2–4 en la cuerda superior.',
    practiceTip:
      'No levantes el dedo 1 mientras 3, 2 y 4 saltan en la cuerda contigua; prioriza postura relajada y tempo pausado.',
    generator: {
      kind: 'anchored',
      anchoredFingers: [1],
      movingFingers: [3, 2, 4],
    },
  },
  {
    id: 'bf-salto-alternado',
    code: 'BF-43',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 6',
    title: 'Saltos de Traste con Dirección Alternada (+1 Semitono)',
    shortTitle: 'Saltos + Dir. Alternada',
    fingeringLabel: '1-3-2-4 ⇄ 4-2-3-1 (+1 tr)',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Unir saltos de traste, cambio de dirección y desplazamiento lateral de +1 semitono entre cuerdas adyacentes.',
    practiceTip:
      'Mueve el pulgar junto con toda la mano como una unidad al desplazar el semitono. Practica despacio mirando el traste destino.',
    generator: {
      kind: 'perm-alt',
      evenOrder: [1, 3, 2, 4],
      oddOrder: [4, 2, 3, 1],
      oddShift: 1,
    },
  },
  {
    id: 'bf-mov-cuerdas-ady',
    code: 'BF-44',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 7',
    title: 'Movimiento entre Cuerdas Adyacentes (1-2 Grave · 3-4 Aguda)',
    shortTitle: 'Cruce 1-2 / 3-4',
    fingeringLabel: '1-2 (grave) · 3-4 (aguda)',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Sincronizar el cruce continuo de parejas de dedos entre cuerdas vecinas sin dejar notas sonando a la vez.',
    practiceTip:
      'Apaga suavemente la cuerda grave con mano derecha o yema izquierda al pasar a 3–4; trabaja lento y limpio.',
    generator: { kind: 'string-move', mode: 'adjacent-split' },
  },
  {
    id: 'bf-string-skipping',
    code: 'BF-45',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 8',
    title: 'Salto de Cuerdas (String Skipping · E↔D / A↔G)',
    shortTitle: 'String Skipping',
    fingeringLabel: '1-2-3-4 (salto de cuerda)',
    defaultBpm: 72,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Desarrollar puntería en mano derecha e izquierda al saltar una cuerda intermedia sin producir ruidos parásitos.',
    practiceTip:
      'Usa el pulgar derecho o los dedos libres izquierdos para mutear la cuerda intermedia. Empieza despacio para clavar la puntería.',
    generator: { kind: 'string-move', mode: 'string-skip' },
  },
  {
    id: 'bf-pendulo-cuerdas',
    code: 'BF-46',
    category: 'saltos-cruce',
    sectionTag: 'Bass Fitness · Sec. 8B',
    title: 'Ir y Venir entre Cuerdas (Péndulo 1-2-3-4)',
    shortTitle: 'Péndulo entre Cuerdas',
    fingeringLabel: '1↓ 2↑ 3↓ 4↑ · 4↓ 3↑ 2↓ 1↑',
    defaultBpm: 70,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Alternar cada nota entre dos cuerdas vecinas (ida y vuelta) afinando el cruce constante de ambas manos.',
    practiceTip:
      'Mantén estricta alternancia índice–medio (i–m) en la mano derecha aunque cambies de cuerda en cada nota. Practica relajado.',
    generator: { kind: 'string-move', mode: 'pendulum' },
  },
  {
    id: 'pt-cuartas-ida-vuelta',
    code: 'PT-01',
    category: 'saltos-cruce',
    sectionTag: 'Patitucci · Cuartas',
    title: 'Cruce de Cuerdas en Cuartas (E-A-D-G-D-A-E por Semitonos)',
    shortTitle: 'Cuartas E-A-D-G-D-A-E',
    fingeringLabel: '1 (E-A-D-G-D-A-E) → 2 → 3 → 4',
    defaultBpm: 76,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 3,
    technicalGoal:
      'Dominar el cruce vertical en cuartas justas a través de todas las cuerdas (4 o 5) avanzando por semitonos dedo por dedo.',
    practiceTip:
      'Aplica rodado (rolling) limpio con la falange para que cada cuerda suene separada y nunca como acorde. Sube BPM gradualmente.',
    generator: { kind: 'string-move', mode: 'fourths-roundtrip' },
  },
  {
    id: 'pt-cuartas-diagonales',
    code: 'PT-02',
    category: 'saltos-cruce',
    sectionTag: 'Patitucci · Cuartas',
    title: 'Cuartas Diagonales por Semitonos (1-2-3-4 Cruzando)',
    shortTitle: 'Cuartas Diagonales',
    fingeringLabel: '1-2-3-4 (sube) · 4-3-2-1 (+1 tr)',
    defaultBpm: 74,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 4,
    technicalGoal:
      'Cruzar cuerdas en diagonal desplazando un traste por cuerda y avanzando por semitonos con sincronía total.',
    practiceTip:
      'Mantén alternancia i–m constante incluso al bajar de la cuerda aguda a la grave; comienza lento y suelto.',
    generator: { kind: 'string-move', mode: 'fourths-diagonal' },
  },

  // =========================================================================
  // 4. LA ARAÑA (THE SPIDER) Y LIGADOS (H / P) — John Patitucci
  // =========================================================================
  {
    id: 'pt-spider-5-3m',
    code: 'PT-03',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · La Araña',
    title: 'La Araña en 5.ª Justa y 3.ª menor (Sostener Notas)',
    shortTitle: 'Araña (5J y 3m)',
    fingeringLabel: '1-3 (5J) · 2-4 (5J) · 4-2 (3m) · Sost.',
    defaultBpm: 62,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    sustainNotes: true,
    technicalGoal:
      'Desarrollar independencia real manteniendo cada nota sostenida mientras el otro par de dedos articula 5.ª justa y 3.ª menor.',
    practiceTip:
      'Deja sonar cada nota hasta el instante exacto en que ese dedo debe moverse; arquea los dedos y toca muy despacio sin tensión.',
    generator: { kind: 'spider', stringGap: 1 },
  },
  {
    id: 'pt-spider-8-6m',
    code: 'PT-04',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · La Araña',
    title: 'La Araña en 8.ª (Octava) y 6.ª menor (Sostener Notas)',
    shortTitle: 'Araña (8va y 6m)',
    fingeringLabel: '1-3 (8va) · 2-4 (8va) · 4-2 (6m) · Sost.',
    defaultBpm: 58,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    sustainNotes: true,
    technicalGoal:
      'Ampliar la apertura vertical de la araña cruzando 2 cuerdas en octavas y sextas menores dejando resonar ambas voces.',
    practiceTip:
      'Mantén la muñeca neutra y baja ligeramente el codo si necesitas ángulo; escucha las dos notas sostenerse limpias a tempo lento.',
    generator: { kind: 'spider', stringGap: 2 },
  },
  {
    id: 'pt-spider-11-9m',
    code: 'PT-05',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · La Araña',
    title: 'La Araña en 11.ª Justa y 9.ª menor (Extensión Total)',
    shortTitle: 'Araña (11J y 9m)',
    fingeringLabel: '1-3 (11J) · 2-4 (11J) · 4-2 (9m) · Sost.',
    defaultBpm: 54,
    recommendedSubdivision: 'quarters',
    defaultStartFret: 5,
    sustainNotes: true,
    technicalGoal:
      'Lograr elasticidad y control máximo cruzando 3 cuerdas (E↔G, y B↔D en 5 cuerdas) en intervalos de 11.ª justa y 9.ª menor.',
    practiceTip:
      'Empieza en negras a 54–60 BPM en traste 5 o 7; jamás fuerces la mano si notas tirantez y deja sonar ambas cuerdas limpias.',
    generator: { kind: 'spider', stringGap: 3 },
  },
  {
    id: 'pt-legato-alt-hp',
    code: 'PT-06',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · Ligados',
    title: 'Ligados Alternados Hammer-On y Pull-Off (1-2-3-4-3-2-1)',
    shortTitle: 'Ligados Alt. H / P',
    fingeringLabel: '1-2(H)-3(H)-4(H)-3(P)-2(P)-1(P)',
    defaultBpm: 68,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Encadenar hammer-ons ascendentes y pull-offs descendentes manteniendo el mismo volumen que las notas pulsadas.',
    practiceTip:
      'La clave del ligado parejo es velocidad de caída/liberación del dedo, no fuerza bruta. Practica lento escuchando cada nota.',
    generator: { kind: 'legato', mode: 'alt-hp' },
  },
  {
    id: 'pt-legato-aislar-3',
    code: 'PT-07',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · Ligados',
    title: 'Aislamiento Ligado Dedo 3 (Referencia Fija en Otra Cuerda)',
    shortTitle: 'Aislar Dedo 3 (H / P)',
    fingeringLabel: '2 (Ancla) · 1-3(H)-1(P)',
    defaultBpm: 64,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Fortalecer el dedo 3 (anular) en hammer-on y pull-off manteniendo una referencia fija (ancla) en la cuerda vecina.',
    practiceTip:
      'No despegues el dedo anclado al articular con el 3; golpea vertical detrás del traste y relaja el pulgar antes de subir BPM.',
    generator: { kind: 'legato', mode: 'isolate-3' },
  },
  {
    id: 'pt-legato-aislar-4',
    code: 'PT-08',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · Ligados',
    title: 'Aislamiento Ligado Dedo 4 (Meñique con Referencia Fija)',
    shortTitle: 'Aislar Dedo 4 (H / P)',
    fingeringLabel: '1 (Ancla) · 2-4(H)-2(P)',
    defaultBpm: 62,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Desarrollar potencia, precisión y resistencia del meñique (4) en H/P mientras el índice ancla la posición en otra cuerda.',
    practiceTip:
      'En el pull-off 4 → 2 jala levemente hacia abajo para mantener el cuerpo del sonido; trabaja despacio en tandas cortas.',
    generator: { kind: 'legato', mode: 'isolate-4' },
  },
  {
    id: 'pt-legato-aislar-2',
    code: 'PT-09',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · Ligados',
    title: 'Aislamiento Ligado Dedo 2 (Control del Dedo Medio)',
    shortTitle: 'Aislar Dedo 2 (H / P)',
    fingeringLabel: '3 (Ancla) · 1-2(H)-1(P)',
    defaultBpm: 66,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Aislar el dedo 2 en hammer-ons y pull-offs precisos sosteniendo el dedo 3 como referencia relajada en la cuerda vecina.',
    practiceTip:
      'Mantén el dedo 3 ligero y curvado; escucha que el semitono 1–2(H)–1(P) conserve articulación pareja y pulso exacto.',
    generator: { kind: 'legato', mode: 'isolate-2' },
  },
  {
    id: 'pt-legato-combo-34',
    code: 'PT-10',
    category: 'arana-ligados',
    sectionTag: 'Patitucci · Ligados',
    title: 'Resistencia Combinada H / P en Dedos 3 y 4',
    shortTitle: 'Combo H / P (3 y 4)',
    fingeringLabel: '1-3(H)-4(H)-3(P)-4(H)-3(P)',
    defaultBpm: 64,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 5,
    technicalGoal:
      'Construir resistencia sostenida y homogeneidad tímbrica en trinos y ligados continuos entre los dedos 3 y 4.',
    practiceTip:
      'Si el antebrazo se carga, reduce 8 BPM y suelta la mano 10 segundos; prioriza control rítmico y sonido lleno.',
    generator: { kind: 'legato', mode: 'stamina-34' },
  },

  // =========================================================================
  // 5. MANO DERECHA Y SUBDIVISIÓN — John Patitucci
  // =========================================================================
  {
    id: 'pt-rh-major-8ths',
    code: 'PT-11',
    category: 'mano-derecha-subdivision',
    sectionTag: 'Patitucci · Mano Derecha',
    title: 'Escala Mayor en Corcheas (8th-Notes · Alternancia i–m)',
    shortTitle: 'Escala Mayor (Corcheas)',
    fingeringLabel: '2-4 / 1-2-4 / 1-3-4 · i-m',
    defaultBpm: 88,
    recommendedSubdivision: 'eighths',
    defaultStartFret: 4,
    showRightHand: true,
    technicalGoal:
      'Consolidar tono redondo y alternancia estricta índice–medio (i–m / m–i o púa alternada) en corcheas parejos.',
    practiceTip:
      'Escucha que el ataque de índice (i) y medio (m) suene idéntico en volumen y timbre; empieza relajado antes de acelerar.',
    generator: { kind: 'right-hand-major', mode: 'scale-8ths' },
  },
  {
    id: 'pt-rh-major-16ths',
    code: 'PT-12',
    category: 'mano-derecha-subdivision',
    sectionTag: 'Patitucci · Mano Derecha',
    title: 'Escala Mayor en Semicorcheas (16th-Notes · Alternancia i–m)',
    shortTitle: 'Escala Mayor (16avos)',
    fingeringLabel: '2-4 / 1-2-4 / 1-3-4 · i-m 16avos',
    defaultBpm: 74,
    recommendedSubdivision: 'sixteenths',
    defaultStartFret: 4,
    showRightHand: true,
    technicalGoal:
      'Sostener subdivisión continua de semicorcheas (1-e-y-a) con precisión de reloj y alternancia estricta al cruzar cuerdas.',
    practiceTip:
      'Empieza entre 65 y 74 BPM con toque liviano (deja trabajar al amplificador) y cero rigidez en el antebrazo derecho.',
    generator: { kind: 'right-hand-major', mode: 'scale-16ths' },
  },
  {
    id: 'pt-rh-thirds-triplets',
    code: 'PT-13',
    category: 'mano-derecha-subdivision',
    sectionTag: 'Patitucci · Mano Derecha',
    title: 'Tresillos / Agrupación en Terceras Diatónicas (Escala Mayor)',
    shortTitle: 'Terceras en Tresillos',
    fingeringLabel: '1-3 · 2-4 · 3-5 · 4-6 · i-m',
    defaultBpm: 76,
    recommendedSubdivision: 'triplets',
    defaultStartFret: 4,
    showRightHand: true,
    technicalGoal:
      'Articular intervalos de tercera diatónica con empuje de tresillo, coordinando cruces de cuerda limpios en mano derecha.',
    practiceTip:
      'Mantén la alternancia estricta i–m (o púa alternada ↓↑) sin repetir dedo al cambiar de cuerda; sube el tempo poco a poco.',
    generator: { kind: 'right-hand-major', mode: 'thirds-triplets' },
  },
  {
    id: 'pt-rh-thirds-cross-16ths',
    code: 'PT-14',
    category: 'mano-derecha-subdivision',
    sectionTag: 'Patitucci · Mano Derecha',
    title: 'Semicorcheas Alternadas en Terceras Cruzando Cuerdas',
    shortTitle: '16avos Terceras Cruzando',
    fingeringLabel: '1-3-4-2 · 3-5-6-4 · i-m 16avos',
    defaultBpm: 68,
    recommendedSubdivision: 'sixteenths',
    defaultStartFret: 4,
    showRightHand: true,
    technicalGoal:
      'Dominar el cruce rápido y alternado entre cuerdas en terceras (subiendo y bajando) en semicorcheas con alternancia i–m.',
    practiceTip:
      'Trabaja primero a 60–68 BPM buscando economía de movimiento en los dedos i–m y muteo limpio de cuerdas vecinas.',
    generator: { kind: 'right-hand-major', mode: 'thirds-cross-16ths' },
  },
];

interface RawTechNote {
  stringId: StringId;
  fret: number;
  finger: FingerNum;
  tag?: TechniqueArticulationTag;
}

export interface TechniqueFretMeta {
  coord: string;
  finger: FingerNum;
  tag?: TechniqueArticulationTag;
}

export interface ResolvedTechniqueExercise {
  exercise: TechniqueExerciseDef;
  startFret: number;
  startString: StringId;
  startPositionLabel: string;
  fretSpanLabel: string;
  totalSteps: number;
  swingAmount: number;
  resolvedSteps: ResolvedSequenceNote[];
  fretMetaMap: Map<string, TechniqueFretMeta>;
  boxMinFret: number;
}

function clampFret(fret: number): number {
  return Math.max(1, Math.min(MAX_FRET, fret));
}

function buildMajorScaleBoxNotes(
  baseFret: number,
  stringsLowToHigh: StringId[]
): RawTechNote[] {
  // Classic Patitucci 4-fret 1-octave + 9th/10th major scale box:
  // s0: f2 (root, finger 2), f4 (2M, finger 4)
  // s1: f1 (3M, finger 1), f2 (4J, finger 2), f4 (5J, finger 4)
  // s2: f1 (6M, finger 1), f3 (7M, finger 3), f4 (8va, finger 4)
  // s3: f1 (9M, finger 1), f3 (10M, finger 3)
  const f1 = clampFret(baseFret);
  const f2 = clampFret(f1 + 1);
  const f3 = clampFret(f1 + 2);
  const f4 = clampFret(f1 + 3);
  const s0 = stringsLowToHigh[0];
  const s1 = stringsLowToHigh[1] ?? s0;
  const s2 = stringsLowToHigh[2] ?? s1;
  const s3 = stringsLowToHigh[3] ?? s2;

  return [
    { stringId: s0, fret: f2, finger: 2 }, // 1
    { stringId: s0, fret: f4, finger: 4 }, // 2
    { stringId: s1, fret: f1, finger: 1 }, // 3
    { stringId: s1, fret: f2, finger: 2 }, // 4
    { stringId: s1, fret: f4, finger: 4 }, // 5
    { stringId: s2, fret: f1, finger: 1 }, // 6
    { stringId: s2, fret: f3, finger: 3 }, // 7
    { stringId: s2, fret: f4, finger: 4 }, // 8
    { stringId: s3, fret: f1, finger: 1 }, // 9
    { stringId: s3, fret: f3, finger: 3 }, // 10
  ];
}

function buildAscendingRawNotes(
  exercise: TechniqueExerciseDef,
  startFret: number,
  stringsLowToHigh: StringId[]
): RawTechNote[] {
  const f1 = clampFret(startFret);
  const f2 = clampFret(f1 + 1);
  const f3 = clampFret(f1 + 2);
  const f4 = clampFret(f1 + 3);
  const notes: RawTechNote[] = [];

  const pushOrderOnString = (
    sId: StringId,
    base: number,
    order: FingerNum[]
  ) => {
    for (const finger of order) {
      notes.push({
        stringId: sId,
        fret: clampFret(base + (finger - 1)),
        finger,
      });
    }
  };

  const gen = exercise.generator;

  switch (gen.kind) {
    case 'perm': {
      for (const sId of stringsLowToHigh) {
        pushOrderOnString(sId, f1, gen.order);
      }
      break;
    }

    case 'perm-alt': {
      const shift = gen.oddShift ?? 0;
      const oddBase = Math.min(f1 + shift, MAX_FRET - 3);
      stringsLowToHigh.forEach((sId, idx) => {
        if (idx % 2 === 0) {
          pushOrderOnString(sId, f1, gen.evenOrder);
        } else {
          pushOrderOnString(sId, oddBase, gen.oddOrder);
        }
      });
      break;
    }

    case 'contour': {
      for (const sId of stringsLowToHigh) {
        pushOrderOnString(sId, f1, gen.pattern);
      }
      break;
    }

    case 'anchored': {
      for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
        const lowStr = stringsLowToHigh[i];
        const highStr = stringsLowToHigh[i + 1];
        for (const af of gen.anchoredFingers) {
          notes.push({
            stringId: lowStr,
            fret: clampFret(f1 + (af - 1)),
            finger: af,
            tag: 'Ancla',
          });
        }
        for (const mf of gen.movingFingers) {
          notes.push({
            stringId: highStr,
            fret: clampFret(f1 + (mf - 1)),
            finger: mf,
          });
        }
      }
      break;
    }

    case 'finger-focus': {
      for (const sId of stringsLowToHigh) {
        pushOrderOnString(sId, f1, gen.order);
      }
      break;
    }

    case 'string-move': {
      if (gen.mode === 'adjacent-split') {
        for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
          const lowStr = stringsLowToHigh[i];
          const highStr = stringsLowToHigh[i + 1];
          notes.push({ stringId: lowStr, fret: f1, finger: 1 });
          notes.push({ stringId: lowStr, fret: f2, finger: 2 });
          notes.push({ stringId: highStr, fret: f3, finger: 3 });
          notes.push({ stringId: highStr, fret: f4, finger: 4 });
        }
      } else if (gen.mode === 'string-skip') {
        // Jump across 1 skipped string (E<->D, A<->G; plus B<->A in 5-string)
        for (let i = 0; i < stringsLowToHigh.length - 2; i++) {
          const lowStr = stringsLowToHigh[i];
          const skipStr = stringsLowToHigh[i + 2];
          pushOrderOnString(lowStr, f1, [1, 2, 3, 4]);
          pushOrderOnString(skipStr, f1, [1, 2, 3, 4]);
        }
      } else if (gen.mode === 'pendulum') {
        for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
          const lowStr = stringsLowToHigh[i];
          const highStr = stringsLowToHigh[i + 1];
          notes.push({ stringId: lowStr, fret: f1, finger: 1 });
          notes.push({ stringId: highStr, fret: f2, finger: 2 });
          notes.push({ stringId: lowStr, fret: f3, finger: 3 });
          notes.push({ stringId: highStr, fret: f4, finger: 4 });
          notes.push({ stringId: lowStr, fret: f4, finger: 4 });
          notes.push({ stringId: highStr, fret: f3, finger: 3 });
          notes.push({ stringId: lowStr, fret: f2, finger: 2 });
          notes.push({ stringId: highStr, fret: f1, finger: 1 });
        }
      } else if (gen.mode === 'fourths-roundtrip') {
        // Exact E-A-D-G-D-A-E (or B-E-A-D-G-D-A-E-B) advancing by semitones finger 1->2->3->4
        const roundTrip: StringId[] = [
          ...stringsLowToHigh,
          ...stringsLowToHigh.slice(0, -1).reverse(),
        ];
        const fingers: FingerNum[] = [1, 2, 3, 4];
        for (const finger of fingers) {
          const targetFret = clampFret(f1 + (finger - 1));
          for (const sId of roundTrip) {
            notes.push({ stringId: sId, fret: targetFret, finger });
          }
        }
      } else if (gen.mode === 'fourths-diagonal') {
        const shift2 = Math.min(f1 + 1, MAX_FRET - 3);
        stringsLowToHigh.forEach((sId, idx) => {
          const finger = ((idx % 4) + 1) as FingerNum;
          notes.push({
            stringId: sId,
            fret: clampFret(f1 + (finger - 1)),
            finger,
          });
        });
        const rev = [...stringsLowToHigh].reverse();
        rev.forEach((sId, idx) => {
          const finger = (4 - (idx % 4)) as FingerNum;
          notes.push({
            stringId: sId,
            fret: clampFret(shift2 + (finger - 1)),
            finger,
          });
        });
      }
      break;
    }

    case 'spider': {
      // Exact bass geometry:
      // gap 1: +5 +2 = 5J, +5 -2 = 3m
      // gap 2: +10 +2 = 8va, +10 -2 = 6m
      // gap 3: +15 +2 = 11J, +15 -2 = 9m
      const gap = gen.stringGap;
      for (let i = 0; i < stringsLowToHigh.length - gap; i++) {
        const lowStr = stringsLowToHigh[i];
        const highStr = stringsLowToHigh[i + gap];
        // Wider interval pairs (5J / 8va / 11J)
        notes.push({ stringId: lowStr, fret: f1, finger: 1, tag: 'Sost.' });
        notes.push({ stringId: highStr, fret: f3, finger: 3, tag: 'Sost.' });
        notes.push({ stringId: lowStr, fret: f2, finger: 2, tag: 'Sost.' });
        notes.push({ stringId: highStr, fret: f4, finger: 4, tag: 'Sost.' });
        // Closer interval pairs (3m / 6m / 9m)
        notes.push({ stringId: lowStr, fret: f4, finger: 4, tag: 'Sost.' });
        notes.push({ stringId: highStr, fret: f2, finger: 2, tag: 'Sost.' });
        notes.push({ stringId: lowStr, fret: f3, finger: 3, tag: 'Sost.' });
        notes.push({ stringId: highStr, fret: f1, finger: 1, tag: 'Sost.' });
      }
      break;
    }

    case 'legato': {
      if (gen.mode === 'alt-hp') {
        for (const sId of stringsLowToHigh) {
          notes.push({ stringId: sId, fret: f1, finger: 1 });
          notes.push({ stringId: sId, fret: f2, finger: 2, tag: 'H' });
          notes.push({ stringId: sId, fret: f3, finger: 3, tag: 'H' });
          notes.push({ stringId: sId, fret: f4, finger: 4, tag: 'H' });
          notes.push({ stringId: sId, fret: f3, finger: 3, tag: 'P' });
          notes.push({ stringId: sId, fret: f2, finger: 2, tag: 'P' });
          notes.push({ stringId: sId, fret: f1, finger: 1, tag: 'P' });
        }
      } else if (gen.mode === 'isolate-3') {
        // Finger 2 fixed on lower string while Finger 3 executes H/P on upper string
        for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
          const refStr = stringsLowToHigh[i];
          const playStr = stringsLowToHigh[i + 1];
          notes.push({ stringId: refStr, fret: f2, finger: 2, tag: 'Ancla' });
          notes.push({ stringId: playStr, fret: f1, finger: 1 });
          notes.push({ stringId: playStr, fret: f3, finger: 3, tag: 'H' });
          notes.push({ stringId: playStr, fret: f1, finger: 1, tag: 'P' });
          notes.push({ stringId: playStr, fret: f3, finger: 3, tag: 'H' });
          notes.push({ stringId: playStr, fret: f1, finger: 1, tag: 'P' });
        }
      } else if (gen.mode === 'isolate-4') {
        // Finger 1 fixed on lower string while Finger 4 executes H/P from Finger 2 on upper string
        for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
          const refStr = stringsLowToHigh[i];
          const playStr = stringsLowToHigh[i + 1];
          notes.push({ stringId: refStr, fret: f1, finger: 1, tag: 'Ancla' });
          notes.push({ stringId: playStr, fret: f2, finger: 2 });
          notes.push({ stringId: playStr, fret: f4, finger: 4, tag: 'H' });
          notes.push({ stringId: playStr, fret: f2, finger: 2, tag: 'P' });
          notes.push({ stringId: playStr, fret: f4, finger: 4, tag: 'H' });
          notes.push({ stringId: playStr, fret: f2, finger: 2, tag: 'P' });
        }
      } else if (gen.mode === 'isolate-2') {
        // Finger 3 fixed on lower string while Finger 2 executes H/P from Finger 1 on upper string
        for (let i = 0; i < stringsLowToHigh.length - 1; i++) {
          const refStr = stringsLowToHigh[i];
          const playStr = stringsLowToHigh[i + 1];
          notes.push({ stringId: refStr, fret: f3, finger: 3, tag: 'Ancla' });
          notes.push({ stringId: playStr, fret: f1, finger: 1 });
          notes.push({ stringId: playStr, fret: f2, finger: 2, tag: 'H' });
          notes.push({ stringId: playStr, fret: f1, finger: 1, tag: 'P' });
          notes.push({ stringId: playStr, fret: f2, finger: 2, tag: 'H' });
          notes.push({ stringId: playStr, fret: f1, finger: 1, tag: 'P' });
        }
      } else if (gen.mode === 'stamina-34') {
        for (const sId of stringsLowToHigh) {
          notes.push({ stringId: sId, fret: f1, finger: 1 });
          notes.push({ stringId: sId, fret: f3, finger: 3, tag: 'H' });
          notes.push({ stringId: sId, fret: f4, finger: 4, tag: 'H' });
          notes.push({ stringId: sId, fret: f3, finger: 3, tag: 'P' });
          notes.push({ stringId: sId, fret: f4, finger: 4, tag: 'H' });
          notes.push({ stringId: sId, fret: f3, finger: 3, tag: 'P' });
        }
      }
      break;
    }

    case 'right-hand-major': {
      const box = buildMajorScaleBoxNotes(f1, stringsLowToHigh);
      if (gen.mode === 'scale-8ths') {
        // Degrees 1..8 (1 octave)
        notes.push(...box.slice(0, 8));
      } else if (gen.mode === 'scale-16ths') {
        // Degrees 1..8 + 7..2 continuous 16th-note pulse (14 notes + octave cap -> 16 notes with repeat)
        notes.push(...box.slice(0, 8), ...box.slice(0, 7).reverse(), box[1]);
      } else if (gen.mode === 'thirds-triplets') {
        // Diatonic thirds ascending: 1-3, 2-4, 3-5, 4-6, 5-7, 6-8, 7-9, 8-10
        for (let i = 0; i <= 7; i++) {
          notes.push(box[i], box[i + 2]);
        }
      } else if (gen.mode === 'thirds-cross-16ths') {
        // Alternating diatonic 3rds (up then down) crossing strings:
        // (1-3, 4-2), (3-5, 6-4), (5-7, 8-6), (7-9, 10-8)
        const groups = [
          [0, 2, 3, 1],
          [2, 4, 5, 3],
          [4, 6, 7, 5],
          [6, 8, 9, 7],
        ];
        for (const g of groups) {
          for (const degIdx of g) {
            notes.push(box[degIdx]);
          }
        }
      }
      break;
    }
  }

  return notes;
}

export function resolveTechniqueExercise(
  exercise: TechniqueExerciseDef,
  requestedStartFret: number,
  direction: TechniqueDirection,
  subdivision: GrooveSubdivisionId,
  stringCount: StringCount,
  notation: NoteNotation
): ResolvedTechniqueExercise {
  const safeStartFret = Math.max(1, Math.min(12, requestedStartFret));
  const stringsLowToHigh: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];

  const ascNotes = buildAscendingRawNotes(
    exercise,
    safeStartFret,
    stringsLowToHigh
  );

  let orderedNotes: RawTechNote[];
  if (direction === 'asc') {
    orderedNotes = ascNotes;
  } else if (direction === 'desc') {
    orderedNotes = [...ascNotes].reverse();
  } else if (direction === 'cromatico-mas-1') {
    // Full pattern at startFret, then shift +1 semitone up the neck (capped safely inside 1..15)
    const shiftedStart = Math.min(MAX_FRET - 3, safeStartFret + 1);
    const shiftedNotes = buildAscendingRawNotes(
      exercise,
      shiftedStart,
      stringsLowToHigh
    );
    orderedNotes = [...ascNotes, ...shiftedNotes];
  } else {
    // Ida y vuelta: smooth turnaround without duplicating the peak note
    const descReturn =
      ascNotes.length > 2
        ? [...ascNotes].slice(0, -1).reverse()
        : [...ascNotes].reverse();
    orderedNotes = [...ascNotes, ...descReturn];
  }

  const firstNote = orderedNotes[0] ?? {
    stringId: stringsLowToHigh[0],
    fret: safeStartFret,
    finger: 1 as const,
  };
  const anchorMidi =
    ALL_BASS_STRINGS[firstNote.stringId].openMidi + firstNote.fret;

  const fretMetaMap = new Map<string, TechniqueFretMeta>();
  let minFret = MAX_FRET;
  let maxFret = 1;

  // Map subdivision cleanly onto the unified AudioContext clock (including true 0, 1/3, 2/3 triplets)
  const isTriplets = subdivision === 'triplets';
  let stepStride = 2;
  let durationSteps = exercise.sustainNotes ? 3.6 : 1.85;
  const swingAmount = 0;

  if (subdivision === 'quarters') {
    stepStride = 4;
    durationSteps = exercise.sustainNotes ? 7.0 : 3.6;
  } else if (subdivision === 'eighths') {
    stepStride = 2;
    durationSteps = exercise.sustainNotes ? 3.6 : 1.85;
  } else if (isTriplets) {
    stepStride = 1;
    // Each true triplet slot spans 4/3 of a 16th-note (1/3 of a quarter-note beat)
    durationSteps = exercise.sustainNotes ? 2.6 : 1.28;
  } else if (subdivision === 'sixteenths') {
    stepStride = 1;
    durationSteps = exercise.sustainNotes ? 2.2 : 0.92;
  }

  const resolvedSteps: ResolvedSequenceNote[] = orderedNotes.map((n, idx) => {
    const midi = ALL_BASS_STRINGS[n.stringId].openMidi + n.fret;
    const coord = `${n.stringId}-${n.fret}`;
    const existing = fretMetaMap.get(coord);
    if (!existing || (!existing.tag && n.tag)) {
      fretMetaMap.set(coord, {
        coord,
        finger: n.finger,
        tag: n.tag ?? existing?.tag,
      });
    }
    if (n.fret < minFret) minFret = n.fret;
    if (n.fret > maxFret) maxFret = n.fret;

    const accentCycle = isTriplets ? 3 : 4;
    let step = idx * stepStride;
    let timingOffsetBeats: number | undefined;

    if (isTriplets) {
      const beatIdx = Math.floor(idx / 3);
      const posInTriplet = idx % 3;
      step = beatIdx * 4 + posInTriplet;
      // Align exactly onto 0, 1/3, and 2/3 of each quarter-note beat
      timingOffsetBeats =
        posInTriplet === 0
          ? 0
          : posInTriplet === 1
          ? 1 / 3 - 0.25
          : 2 / 3 - 0.5;
    }

    return {
      step,
      midi,
      stringId: n.stringId,
      fret: n.fret,
      semitone: ((midi - anchorMidi) % 12 + 12) % 12,
      durationSteps,
      velocity:
        idx % accentCycle === 0
          ? 0.96
          : n.tag === 'H' || n.tag === 'P'
          ? 0.88
          : 0.86,
      articulation: 'finger',
      fingerNumber: n.finger,
      techTag: n.tag,
      rightHand: exercise.showRightHand
        ? idx % 2 === 0
          ? 'i'
          : 'm'
        : undefined,
      timingOffsetBeats,
    };
  });

  const rawEndStep = isTriplets
    ? Math.max(4, Math.ceil(resolvedSteps.length / 3) * 4)
    : Math.max(4, resolvedSteps.length * stepStride);
  const totalSteps = Math.max(16, Math.ceil(rawEndStep / 4) * 4);
  const startStringLabel = getStringLabel(firstNote.stringId, notation);
  const startPositionLabel = `Cda ${startStringLabel} · Traste ${safeStartFret}`;
  const fretSpanLabel =
    minFret <= maxFret
      ? `Trastes ${minFret}–${maxFret}`
      : `Traste ${safeStartFret}`;

  return {
    exercise,
    startFret: safeStartFret,
    startString: firstNote.stringId,
    startPositionLabel,
    fretSpanLabel,
    totalSteps,
    swingAmount,
    resolvedSteps,
    fretMetaMap,
    boxMinFret: minFret,
  };
}
