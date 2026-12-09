export type TimeSignatureId = '4/4' | '3/4' | '2/4' | '6/8' | '5/4' | '7/8' | '5/8';

export type DrumVariationId = 'cell-accent' | 'ostinato' | 'kick-anchor';

export interface MeterGroupingOption {
  id: string;
  label: string;
  groups: number[];
  feelHint: string;
}

export interface TimeSignatureSpec {
  id: TimeSignatureId;
  label: string;
  category: 'simple' | 'compuesto' | 'amalgama';
  numerator: number;
  denominator: 4 | 8;
  /** Number of 16th-note engine steps per pulse (4 for /4 meters, 2 for /8 meters) */
  stepsPerPulse: 2 | 4;
  defaultGroupingId: string;
  groupings: MeterGroupingOption[];
  bassQuickTip: string;
}

export const TIME_SIGNATURES: TimeSignatureSpec[] = [
  {
    id: '4/4',
    label: '4/4',
    category: 'simple',
    numerator: 4,
    denominator: 4,
    stepsPerPulse: 4,
    defaultGroupingId: '4',
    groupings: [
      { id: '4', label: '1·2·3·4', groups: [4], feelHint: 'Compás cuaternario estándar (bombo 1 y 3, caja 2 y 4)' },
      { id: '2+2', label: '2+2', groups: [2, 2], feelHint: 'Doble célula binaria (1-2 | 3-4) para pulso de groove firme' },
    ],
    bassQuickTip: 'Usa 4/4 como base para probar polimetría práctica: toca un motivo de 3 pulsos repitiéndolo sobre el compás de 4.',
  },
  {
    id: '3/4',
    label: '3/4',
    category: 'simple',
    numerator: 3,
    denominator: 4,
    stepsPerPulse: 4,
    defaultGroupingId: '3',
    groupings: [
      { id: '3', label: '1·2·3', groups: [3], feelHint: 'Compás ternario / jazz waltz (apoyo en tiempo 1)' },
    ],
    bassQuickTip: 'Siente el impulso circular del tiempo 1 (tónica) y conecta los tiempos 2 y 3 con notas de paso o quinta.',
  },
  {
    id: '2/4',
    label: '2/4',
    category: 'simple',
    numerator: 2,
    denominator: 4,
    stepsPerPulse: 4,
    defaultGroupingId: '2',
    groupings: [
      { id: '2', label: '1·2', groups: [2], feelHint: 'Pulso binario ágil (tónica en 1, respuesta en 2)' },
    ],
    bassQuickTip: 'Ideal para alternar tónica y quinta (cumbia, marcha, polka o líneas de bajo con corte directo).',
  },
  {
    id: '6/8',
    label: '6/8',
    category: 'compuesto',
    numerator: 6,
    denominator: 8,
    stepsPerPulse: 2,
    defaultGroupingId: '3+3',
    groupings: [
      { id: '3+3', label: '3+3', groups: [3, 3], feelHint: 'Compuesto binario en dos macro-pulsos (1-2-3 | 4-5-6)' },
      { id: '2+2+2', label: '2+2+2', groups: [2, 2, 2], feelHint: 'Hemiola de 3 bloques de 2 corcheas (afro-latino / jazz)' },
    ],
    bassQuickTip: 'Siente dos apoyos grandes (corcheas 1 y 4) y juega cambiando a 2+2+2 para generar tensión de hemiola.',
  },
  {
    id: '5/4',
    label: '5/4',
    category: 'amalgama',
    numerator: 5,
    denominator: 4,
    stepsPerPulse: 4,
    defaultGroupingId: '3+2',
    groupings: [
      { id: '3+2', label: '3+2', groups: [3, 2], feelHint: 'Amalgama clásica (1-2-3 | 4-5, estilo Take Five)' },
      { id: '2+3', label: '2+3', groups: [2, 3], feelHint: 'Amalgama invertida (1-2 | 3-4-5, empuje progresivo)' },
    ],
    bassQuickTip: 'No cuentes hasta 5: respira en dos frases cortas (3 + 2 ó 2 + 3) apoyando tónica/quinta al iniciar cada bloque.',
  },
  {
    id: '7/8',
    label: '7/8',
    category: 'amalgama',
    numerator: 7,
    denominator: 8,
    stepsPerPulse: 2,
    defaultGroupingId: '3+2+2',
    groupings: [
      { id: '3+2+2', label: '3+2+2', groups: [3, 2, 2], feelHint: 'Célula larga al frente (1-2-3 | 4-5 | 6-7)' },
      { id: '2+2+3', label: '2+2+3', groups: [2, 2, 3], feelHint: 'Cierre largo al final (1-2 | 3-4 | 5-6-7)' },
      { id: '2+3+2', label: '2+3+2', groups: [2, 3, 2], feelHint: 'Amalgama simétrica con centro largo (1-2 | 3-4-5 | 6-7)' },
    ],
    bassQuickTip: 'Agrupa en palabras rítmicas (TA-ki-ta · TA-ka · TA-ka) y amarra tu mano derecha al bombo en el inicio de cada célula.',
  },
  {
    id: '5/8',
    label: '5/8',
    category: 'amalgama',
    numerator: 5,
    denominator: 8,
    stepsPerPulse: 2,
    defaultGroupingId: '3+2',
    groupings: [
      { id: '3+2', label: '3+2', groups: [3, 2], feelHint: 'Célula larga + corta en corcheas (1-2-3 | 4-5)' },
      { id: '2+3', label: '2+3', groups: [2, 3], feelHint: 'Célula corta + larga en corcheas (1-2 | 3-4-5)' },
    ],
    bassQuickTip: 'Mantén el toque ligero en corcheas constantes; marca la tónica en el 1 y la quinta/octava en el inicio de la 2.ª célula.',
  },
];

export interface DrumVariationSpec {
  id: DrumVariationId;
  label: string;
  shortLabel: string;
  description: string;
}

export const DRUM_VARIATIONS: DrumVariationSpec[] = [
  {
    id: 'cell-accent',
    label: 'Acento en células',
    shortLabel: 'Células',
    description: 'Bombo y caja marcan el inicio de cada subgrupo para ubicar con claridad el giro del compás.',
  },
  {
    id: 'ostinato',
    label: 'Ostinato Ride / Hi-Hat',
    shortLabel: 'Ostinato',
    description: 'Pulso continuo de Ride/Hi-Hat constante mientras el bajo articula libremente la amalgama.',
  },
  {
    id: 'kick-anchor',
    label: 'Anclaje de Bombo',
    shortLabel: 'Anclaje Kick',
    description: 'Bombo sólido en cada punto de apoyo de la célula para cerrar filas entre bajo y batería.',
  },
];

export function getTimeSignatureSpec(id: TimeSignatureId): TimeSignatureSpec {
  return TIME_SIGNATURES.find((m) => m.id === id) ?? TIME_SIGNATURES[0];
}

export function getGroupingSpec(
  meterId: TimeSignatureId,
  groupingId: string
): MeterGroupingOption {
  const meter = getTimeSignatureSpec(meterId);
  return (
    meter.groupings.find((g) => g.id === groupingId) ?? meter.groupings[0]
  );
}

/**
 * Computes the 0-based pulse indices where each accent cell begins.
 * Example: groups [3, 2, 2] -> Set { 0, 3, 5 } (pulses 1, 4, 6 in 1-based counting).
 */
export function getCellStartIndices(groups: number[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const size of groups) {
    starts.push(cursor);
    cursor += size;
  }
  return starts;
}

export interface AmalgamationGuideItem {
  title: string;
  body: string;
}

export function getAmalgamationBassTips(
  meter: TimeSignatureSpec,
  grouping: MeterGroupingOption
): AmalgamationGuideItem[] {
  const cellStarts1Based = getCellStartIndices(grouping.groups)
    .map((idx) => idx + 1)
    .join(', ');

  return [
    {
      title: '1. Sentir por células (no contar de corrido)',
      body:
        meter.category === 'amalgama' || meter.id === '6/8'
          ? `Piensa el ${meter.label} en bloques (${grouping.label}) como frases cortas con su propio respiro; apoya visualmente en los pulsos ${cellStarts1Based}.`
          : `Agrupa el ${meter.label} (${grouping.label}) con intención de fraseo y escucha el retorno natural al pulso 1 sin contar mecánicamente.`,
    },
    {
      title: '2. Apoyos de Tónica / 5.ª vs. línea corrida',
      body: `Primero marca la tónica o quinta junto al bombo en los inicios de célula (${cellStarts1Based}); luego prueba un groove continuo que cruce la división de célula sin frenar.`,
    },
    {
      title: '3. Cruce rítmico y polimetría práctica',
      body:
        meter.id === '5/4' || meter.id === '5/8'
          ? 'Alterna 2 compases en 3+2 y 2 compases en 2+3 manteniendo la misma línea de bajo para ganar independencia de acento.'
          : meter.id === '7/8'
          ? 'Prueba cambiar entre 3+2+2 y 2+2+3 sin detener el pulso, o deja sonar el Ostinato de Ride mientras desplazas el acento.'
          : 'Practica tocar un motivo melódico de 3 pulsos sobre 4/4 (o alternar 3+3 y 2+2+2 en 6/8) para desarrollar soltura polirítmica.',
    },
  ];
}
