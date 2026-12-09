import {
  BassPattern,
  SequenceEvent,
  SlapTechniqueCode,
  WalkingNoteRole,
} from './patterns';

export interface SlapLegendItem {
  code: SlapTechniqueCode;
  name: string;
  hand: 'Derecha' | 'Izquierda';
  hint: string;
  colorClass: string;
}

export const SLAP_ARTICULATION_LEGEND: SlapLegendItem[] = [
  {
    code: 'T',
    name: 'Pulgar (Thumb)',
    hand: 'Derecha',
    hint: 'Golpe seco del pulgar contra la cuerda junto al final del diapasón.',
    colorClass: 'border-[#F97316]/60 bg-[#F97316]/15 text-[#FDBA74]',
  },
  {
    code: 'P',
    name: 'Pop / Jale',
    hand: 'Derecha',
    hint: 'Tirón rápido hacia arriba con índice o medio en cuerdas agudas.',
    colorClass: 'border-[#38BDF8]/60 bg-[#38BDF8]/15 text-[#7DD3FC]',
  },
  {
    code: 'H',
    name: 'Hammer-on',
    hand: 'Izquierda',
    hint: 'Ligado ascendente golpeando el traste con fuerza sin volver a pulsar.',
    colorClass: 'border-[#22C55E]/60 bg-[#22C55E]/15 text-[#86EFAC]',
  },
  {
    code: 'L',
    name: 'Lift-off',
    hand: 'Izquierda',
    hint: 'Liberación controlada del dedo (pull-off suave o corte limpio de cuerda).',
    colorClass: 'border-[#EAB308]/60 bg-[#EAB308]/15 text-[#FEF08A]',
  },
  {
    code: 'S',
    name: 'Slide',
    hand: 'Izquierda',
    hint: 'Deslizamiento continuo hasta la nota objetivo manteniendo la presión.',
    colorClass: 'border-[#A855F7]/60 bg-[#A855F7]/15 text-[#D8B4FE]',
  },
  {
    code: 'X',
    name: 'Dead note',
    hand: 'Izquierda',
    hint: 'Nota percusiva muteada apoyando los dedos sobre la cuerda sin pisar.',
    colorClass: 'border-[#64748B]/60 bg-[#64748B]/20 text-[#CBD5E1]',
  },
  {
    code: 'Tb↓',
    name: 'Double Thumb ↓',
    hand: 'Derecha',
    hint: 'Ataque descendente atravesando la cuerda (estilo Victor Wooten).',
    colorClass: 'border-[#FB7185]/60 bg-[#FB7185]/15 text-[#FDA4AF]',
  },
  {
    code: 'Tb↑',
    name: 'Double Thumb ↑',
    hand: 'Derecha',
    hint: 'Regreso ascendente del pulgar como púa para duplicar velocidad.',
    colorClass: 'border-[#F43F5E]/60 bg-[#F43F5E]/15 text-[#FECDD3]',
  },
];

// Helper to create walking quarter-note sequences cleanly (step = beatIdx * 4)
function buildWalkingSequence(
  entries: [number, WalkingNoteRole, string][]
): SequenceEvent[] {
  return entries.map(([semitone, noteRole, chordBarLabel], idx) => ({
    step: idx * 4,
    semitone,
    durationSteps: 3.75,
    velocity: idx % 4 === 0 ? 0.96 : noteRole === 'chord-tone' ? 0.9 : 0.85,
    articulation: 'finger',
    noteRole,
    chordBarLabel,
  }));
}

// ==================== WALKING BASS PROGRESIVO (BOB MAGNUSSON) ====================

const II_V_I_LEVEL_1: SequenceEvent[] = buildWalkingSequence([
  // Compás 1: IIm7 (T · 3m · 5J · 7m) -> 7m (12) resuelve por semitono a 3M de V7 (11)
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [9, 'chord-tone', 'IIm7'],
  [12, 'chord-tone', 'IIm7'],
  // Compás 2: V7 en 1.ª inversión (3M · T · 7m · 5J) -> 5J (2) baja a T de Imaj7 (0)
  [11, 'chord-tone', 'V7'],
  [7, 'chord-tone', 'V7'],
  [5, 'chord-tone', 'V7'],
  [2, 'chord-tone', 'V7'],
  // Compás 3: Imaj7 (T · 3M · 5J · 7M)
  [0, 'chord-tone', 'Imaj7'],
  [4, 'chord-tone', 'Imaj7'],
  [7, 'chord-tone', 'Imaj7'],
  [11, 'chord-tone', 'Imaj7'],
  // Compás 4: Imaj7 -> VI7 turnaround (5J · 3M · VI · 3M de VI7) -> 1 resuelve a 2 (IIm7)
  [7, 'chord-tone', 'Imaj7'],
  [4, 'chord-tone', 'Imaj7'],
  [9, 'chord-tone', 'VI7'],
  [1, 'chord-tone', 'VI7'],
]);

const II_V_I_LEVEL_2: SequenceEvent[] = buildWalkingSequence([
  // Compás 1: IIm7 (Tren Local: T · paso · 3m · 5J)
  [2, 'chord-tone', 'IIm7'],
  [4, 'passing', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [9, 'chord-tone', 'IIm7'],
  // Compás 2: V7 (Tren Expreso descendente: T · 7m · paso · 5J -> hacia I)
  [7, 'chord-tone', 'V7'],
  [5, 'chord-tone', 'V7'],
  [4, 'passing', 'V7'],
  [2, 'chord-tone', 'V7'],
  // Compás 3: Imaj7 (Tren Expreso ascendente diatónico: T · paso · 3M · paso)
  [0, 'chord-tone', 'Imaj7'],
  [2, 'passing', 'Imaj7'],
  [4, 'chord-tone', 'Imaj7'],
  [5, 'passing', 'Imaj7'],
  // Compás 4: Imaj7 -> VI7 (5J · paso · 3M · T -> salta suave a II)
  [7, 'chord-tone', 'Imaj7'],
  [5, 'passing', 'Imaj7'],
  [4, 'chord-tone', 'Imaj7'],
  [0, 'chord-tone', 'Imaj7'],
]);

const II_V_I_LEVEL_3: SequenceEvent[] = buildWalkingSequence([
  // Compás 1: IIm7 + Chromatic Surround (6 -> 8 -> 7) hacia V7
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [6, 'chromatic', 'IIm7'],
  [8, 'chromatic', 'IIm7'],
  // Compás 2: V7 + Chromatic Approach descendente (1 -> 0) hacia Imaj7
  [7, 'chord-tone', 'V7'],
  [11, 'chord-tone', 'V7'],
  [2, 'chord-tone', 'V7'],
  [1, 'chromatic', 'V7'],
  // Compás 3: Imaj7 + Chord-Tone-to-Chord-Tone cromático (4 -> 5 -> 6 -> 7)
  [0, 'chord-tone', 'Imaj7'],
  [4, 'chord-tone', 'Imaj7'],
  [5, 'chromatic', 'Imaj7'],
  [6, 'chromatic', 'Imaj7'],
  // Compás 4: Imaj7 -> VI7 + Chromatic Surround (3 -> 1 -> 2) de regreso a IIm7
  [7, 'chord-tone', 'Imaj7'],
  [9, 'chord-tone', 'VI7'],
  [3, 'chromatic', 'VI7'],
  [1, 'chromatic', 'VI7'],
]);

const BLUES_12_LEVEL_1: SequenceEvent[] = buildWalkingSequence([
  // C1: I7
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  // C2: IV7 (quick change) -> 3 (7m de IV7) sube por semitono a 4 (3M de I7)
  [5, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [12, 'chord-tone', 'IV7'],
  [3, 'chord-tone', 'IV7'],
  // C3: I7 (1.ª inversión para enlace suave)
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [10, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  // C4: I7 -> 4 resuelve por semitono a 5 (IV7)
  [0, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [10, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  // C5: IV7
  [5, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [12, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  // C6: IV7
  [5, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [12, 'chord-tone', 'IV7'],
  [3, 'chord-tone', 'IV7'],
  // C7: I7 -> 10 baja por semitono a 9 (VI7)
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [10, 'chord-tone', 'I7'],
  // C8: VI7 -> 1 sube por semitono a 2 (IIm7)
  [9, 'chord-tone', 'VI7'],
  [7, 'chord-tone', 'VI7'],
  [4, 'chord-tone', 'VI7'],
  [1, 'chord-tone', 'VI7'],
  // C9: IIm7
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [9, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  // C10: V7 -> 2 baja a 0 (I7)
  [7, 'chord-tone', 'V7'],
  [11, 'chord-tone', 'V7'],
  [5, 'chord-tone', 'V7'],
  [2, 'chord-tone', 'V7'],
  // C11: I7 - VI7
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [9, 'chord-tone', 'VI7'],
  [1, 'chord-tone', 'VI7'],
  // C12: IIm7 - V7 turnaround -> 11 sube por semitono a 0 (I7)
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [7, 'chord-tone', 'V7'],
  [11, 'chord-tone', 'V7'],
]);

const BLUES_12_LEVEL_2: SequenceEvent[] = buildWalkingSequence([
  // C1: I7 (Local con nota de paso 2M)
  [0, 'chord-tone', 'I7'],
  [2, 'passing', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  // C2: IV7 (Local con paso 7)
  [5, 'chord-tone', 'IV7'],
  [7, 'passing', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [3, 'chord-tone', 'IV7'],
  // C3: I7 (Tren Expreso ascendente continuo por grado conjunto)
  [4, 'chord-tone', 'I7'],
  [5, 'passing', 'I7'],
  [7, 'chord-tone', 'I7'],
  [9, 'passing', 'I7'],
  // C4: I7 (Tren Expreso descendente hacia IV7)
  [10, 'chord-tone', 'I7'],
  [9, 'passing', 'I7'],
  [7, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  // C5: IV7 (Ascenso diatónico)
  [5, 'chord-tone', 'IV7'],
  [7, 'passing', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [10, 'passing', 'IV7'],
  // C6: IV7 (Descenso expreso)
  [12, 'chord-tone', 'IV7'],
  [10, 'passing', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [3, 'chord-tone', 'IV7'],
  // C7: I7
  [0, 'chord-tone', 'I7'],
  [2, 'passing', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  // C8: VI7 -> paso diatónico hacia IIm7
  [9, 'chord-tone', 'VI7'],
  [7, 'chord-tone', 'VI7'],
  [5, 'passing', 'VI7'],
  [4, 'chord-tone', 'VI7'],
  // C9: IIm7
  [2, 'chord-tone', 'IIm7'],
  [4, 'passing', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [9, 'chord-tone', 'IIm7'],
  // C10: V7 (Tren Expreso descendente a I7)
  [7, 'chord-tone', 'V7'],
  [5, 'chord-tone', 'V7'],
  [4, 'passing', 'V7'],
  [2, 'chord-tone', 'V7'],
  // C11: I7 - VI7
  [0, 'chord-tone', 'I7'],
  [2, 'passing', 'I7'],
  [9, 'chord-tone', 'VI7'],
  [7, 'chord-tone', 'VI7'],
  // C12: IIm7 - V7
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [7, 'chord-tone', 'V7'],
  [11, 'chord-tone', 'V7'],
]);

const BLUES_12_LEVEL_3: SequenceEvent[] = buildWalkingSequence([
  // C1: I7 + approach cromático descendente (6 -> 5) hacia IV7
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [6, 'chromatic', 'I7'],
  // C2: IV7 + approach cromático descendente (1 -> 0) hacia I7
  [5, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [3, 'chord-tone', 'IV7'],
  [1, 'chromatic', 'IV7'],
  // C3: I7 + enlace cromático chord-tone-to-chord-tone (4 -> 5 -> 6 -> 7)
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [5, 'chromatic', 'I7'],
  [6, 'chromatic', 'I7'],
  // C4: I7 + chromatic surround (6 -> 4 -> 5) hacia IV7
  [7, 'chord-tone', 'I7'],
  [10, 'chord-tone', 'I7'],
  [6, 'chromatic', 'I7'],
  [4, 'chromatic', 'I7'],
  // C5: IV7 + enlace cromático ascendente (9 -> 10 -> 11 -> 12)
  [5, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [10, 'chromatic', 'IV7'],
  [11, 'chromatic', 'IV7'],
  // C6: IV7 -> #IVdim approach cromático hacia I7
  [12, 'chord-tone', 'IV7'],
  [9, 'chord-tone', 'IV7'],
  [6, 'chromatic', '#IVdim'],
  [1, 'chromatic', '#IVdim'],
  // C7: I7 + approach ascendente (8 -> 9) hacia VI7
  [0, 'chord-tone', 'I7'],
  [4, 'chord-tone', 'I7'],
  [7, 'chord-tone', 'I7'],
  [8, 'chromatic', 'I7'],
  // C8: VI7 + chromatic surround (3 -> 1 -> 2) hacia IIm7
  [9, 'chord-tone', 'VI7'],
  [7, 'chord-tone', 'VI7'],
  [3, 'chromatic', 'VI7'],
  [1, 'chromatic', 'VI7'],
  // C9: IIm7 + chromatic surround (6 -> 8 -> 7) hacia V7
  [2, 'chord-tone', 'IIm7'],
  [5, 'chord-tone', 'IIm7'],
  [6, 'chromatic', 'IIm7'],
  [8, 'chromatic', 'IIm7'],
  // C10: V7 + approach descendente (1 -> 0) hacia I7
  [7, 'chord-tone', 'V7'],
  [5, 'chord-tone', 'V7'],
  [2, 'chord-tone', 'V7'],
  [1, 'chromatic', 'V7'],
  // C11: I7 - VI7 turnaround cromático
  [0, 'chord-tone', 'I7'],
  [8, 'chromatic', 'I7'],
  [9, 'chord-tone', 'VI7'],
  [1, 'chromatic', 'VI7'],
  // C12: IIm7 - V7 turnaround cromático hacia I7
  [2, 'chord-tone', 'IIm7'],
  [6, 'chromatic', 'IIm7'],
  [7, 'chord-tone', 'V7'],
  [11, 'chromatic', 'V7'],
]);

export const WALKING_BASS_PATTERNS: BassPattern[] = [
  {
    id: 'groove-walking-ii-v-i',
    latinName: 'Walking Bass — Cadencia II - V - I (3 Niveles)',
    angloName: 'Walking Bass — II - V - I Cadence (3 Levels)',
    category: 'grooves',
    subGroup: 'jazz-walking',
    genreLabel: 'Jazz / Walking Bass',
    recommendedSubdivision: 'triplets',
    description:
      'Cadencia esencial de jazz en 4 compases (IIm7 · V7 · Imaj7 · VI7) con progresión en 3 niveles al estilo de Bob Magnusson: tonos del acorde, diatónico (Local vs. Expreso) y cromático.',
    formulaSemitones: [0, 2, 4, 5, 7, 9, 11, 12],
    intervals: [0, 2, 4, 5, 7, 9, 11],
    recommendedFingering: '2-1-4-2',
    bassTip: {
      latin:
        'Mantén negras ligadas con peso constante en cada tiempo (pulso de contrabajo) y escucha cómo el tiempo 4 prepara siempre la nota objetivo del siguiente compás.',
      anglo:
        'Keep connected legato quarter notes with steady upright-bass momentum, feeling beat 4 lean directly into the target note of the next bar.',
    },
    defaultBpm: 118,
    defaultRoot: 0, // Do / C (Dm7 - G7 - Cmaj7 - A7)
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    swingAmount: 0.2,
    totalSteps: 64,
    sequence: II_V_I_LEVEL_1,
    walkingLevels: [
      {
        level: 1,
        shortTitle: 'Nivel 1 · Acorde',
        title: 'Nivel 1 — Tonos del acorde (Arpegios e Inversiones)',
        subtitle: 'Fundamental, 3.ª, 5.ª y 7.ª enlazadas por conducción de voces',
        explanation:
          'Usa exclusivamente tonos objetivo de cada acorde (IIm7 → V7 → Imaj7 → VI7). Observa cómo la 7m de IIm7 baja medio tono a la 3M de V7 (1.ª inversión) para lograr un enlace limpio sin saltos bruscos.',
        formulaSemitones: [0, 1, 2, 4, 5, 7, 9, 11, 12],
        intervals: [0, 1, 2, 4, 5, 7, 9, 11],
        sequence: II_V_I_LEVEL_1,
      },
      {
        level: 2,
        shortTitle: 'Nivel 2 · Diatónico',
        title: 'Nivel 2 — Diatónico ("Tren Local vs. Tren Expreso")',
        subtitle: 'Notas de paso de la escala mayor conectando tonos objetivo',
        explanation:
          'Tren Local: marca cada acorde en el tiempo 1 rellenando con notas diatónicas de paso dentro del compás. Tren Expreso: traza líneas escalonadas continuas que atraviesan compases (como V7 → Imaj7) priorizando el contorno melódico.',
        formulaSemitones: [0, 2, 4, 5, 7, 9, 11],
        intervals: [0, 2, 4, 5, 7, 9, 11],
        sequence: II_V_I_LEVEL_2,
      },
      {
        level: 3,
        shortTitle: 'Nivel 3 · Cromático',
        title: 'Nivel 3 — Cromático (Approach & Surround)',
        subtitle: 'Aproximaciones por semitono, envolvimientos y enlaces cromáticos',
        explanation:
          'Integra los recursos clásicos de Bob Magnusson: Chromatic Surround hacia V7 y IIm7 (rodear la nota objetivo por abajo y arriba), Approach descendente hacia Imaj7 y puente cromático chord-tone-to-chord-tone en el compás 3.',
        formulaSemitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11],
        intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11],
        degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
        sequence: II_V_I_LEVEL_3,
      },
    ],
  },
  {
    id: 'groove-walking-blues-12',
    latinName: 'Walking Bass — Blues de 12 Compases (3 Niveles)',
    angloName: 'Walking Bass — 12-Bar Jazz Blues (3 Levels)',
    category: 'grooves',
    subGroup: 'jazz-walking',
    genreLabel: 'Jazz / Walking Bass',
    recommendedSubdivision: 'triplets',
    description:
      'Forma completa de Jazz Blues en 12 compases (I7 · IV7 · I7 · IV7 · VI7 · IIm7 · V7) con 3 niveles progresivos de construcción de walking bass sobre la tónica y posición elegidas.',
    formulaSemitones: [0, 2, 3, 4, 5, 7, 9, 10, 11, 12],
    intervals: [0, 2, 3, 4, 5, 7, 9, 10, 11],
    recommendedFingering: '2-1-4-3',
    bassTip: {
      latin:
        'Visualiza la estructura en 3 bloques de 4 compases: compases 1–4 establecen I7/IV7, compases 5–8 llevan a IV7 y VI7, y compases 9–12 resuelven con el turnaround IIm7 – V7.',
      anglo:
        'Think in three 4-bar phrases: bars 1–4 establish I7/IV7, bars 5–8 pivot through IV7 to VI7, and bars 9–12 close cleanly with the classic IIm7 – V7 jazz-blues turnaround.',
    },
    defaultBpm: 112,
    defaultRoot: 5, // Fa / F (el blues jazzístico más estándar)
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    swingAmount: 0.22,
    totalSteps: 192,
    sequence: BLUES_12_LEVEL_1,
    walkingLevels: [
      {
        level: 1,
        shortTitle: 'Nivel 1 · Acorde',
        title: 'Nivel 1 — Tonos del acorde (12 Compases)',
        subtitle: 'T · 3 · 5 · 7 de cada acorde con inversiones suaves entre cambios',
        explanation:
          'Delinea los 12 compases del blues usando solo tonos del acorde. Observa cómo la 7m del IV7 (compás 2) resuelve medio tono arriba a la 3M del I7 (compás 3) para caminar con fluidez.',
        formulaSemitones: [0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12],
        intervals: [0, 1, 2, 3, 4, 5, 7, 9, 10, 11],
        sequence: BLUES_12_LEVEL_1,
      },
      {
        level: 2,
        shortTitle: 'Nivel 2 · Diatónico',
        title: 'Nivel 2 — Diatónico ("Tren Local vs. Tren Expreso")',
        subtitle: 'Notas de paso mixolidias y contornos largos de 2 compases',
        explanation:
          'Combina compases "Tren Local" (fundamental en el 1 con pasos diatónicos) y tramos "Tren Expreso" (compases 3–4 y 5–6) donde la línea asciende y desciende por grado conjunto sin romper el flujo.',
        formulaSemitones: [0, 2, 3, 4, 5, 7, 9, 10, 11, 12],
        intervals: [0, 2, 3, 4, 5, 7, 9, 10, 11],
        sequence: BLUES_12_LEVEL_2,
      },
      {
        level: 3,
        shortTitle: 'Nivel 3 · Cromático',
        title: 'Nivel 3 — Cromático (Approach, Surround y #IVdim)',
        subtitle: 'Semitonos de aproximación, envolvimientos y enlaces cromáticos',
        explanation:
          'Incorpora aproximaciones cromáticas en cada cambio de acorde, chromatic surrounds hacia IV7 (c.4), IIm7 (c.8) y V7 (c.9), el paso clásico #IVdim (c.6) y enlaces cromáticos entre tonos del acorde.',
        formulaSemitones: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
        sequence: BLUES_12_LEVEL_3,
      },
    ],
  },
];

// ==================== SLAP GROOVES CON ARTICULACIONES (OPPENHEIM & WOOTEN) ====================

export const SLAP_GROOVE_PATTERNS: BassPattern[] = [
  {
    id: 'groove-slap-octavas-deadnotes',
    latinName: 'Slap Clásico: Octavas, Pop y Dead Notes (Slap It!)',
    angloName: 'Classic Slap: Octaves, Pops & Dead Notes (Slap It!)',
    category: 'grooves',
    subGroup: 'funk',
    genreLabel: 'Funk / Slap',
    recommendedSubdivision: 'sixteenths',
    hasSlapArticulations: true,
    description:
      'Patrón esencial de Slap al estilo Tony Oppenheim combinando golpes de pulgar (T), jalones de octava (P), notas muteadas percusivas (X) y cortes limpios con mano izquierda (L).',
    formulaSemitones: [0, 7, 10, 12],
    intervals: [0, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Mantén la muñeca relajada rotando como si giraras una perilla: golpea T de rebote, apaga la cuerda con la mano izquierda en cada X y jala P en la octava con el dedo índice.',
      anglo:
        'Rotate your forearm like turning a doorknob: bounce T cleanly off the string, lay fretting fingers flat for crisp percussive X dead notes, and snap each octave P upward.',
    },
    defaultBpm: 102,
    defaultRoot: 4, // Mi / E
    drumStyle: 'funk',
    recommendedTone: 'slap',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.5, velocity: 0.98, articulation: 'slap', slapCode: 'T' },
      { step: 2, semitone: 0, durationSteps: 0.8, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
      { step: 3, semitone: 12, durationSteps: 1.3, velocity: 0.95, articulation: 'pop', slapCode: 'P' },
      { step: 5, semitone: 0, durationSteps: 0.8, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
      { step: 6, semitone: 0, durationSteps: 1.4, velocity: 0.92, articulation: 'slap', slapCode: 'T' },
      { step: 7, semitone: 12, durationSteps: 1.2, velocity: 0.92, articulation: 'pop', slapCode: 'P' },
      { step: 8, semitone: 10, durationSteps: 1.1, velocity: 0.88, articulation: 'finger', slapCode: 'L' },
      { step: 10, semitone: 12, durationSteps: 0.8, velocity: 0.58, articulation: 'ghost', slapCode: 'X', ghostAttack: 'P', ghostStringOffset: 2 },
      { step: 11, semitone: 7, durationSteps: 1.3, velocity: 0.9, articulation: 'slap', slapCode: 'T' },
      { step: 12, semitone: 0, durationSteps: 1.4, velocity: 0.95, articulation: 'slap', slapCode: 'T' },
      { step: 14, semitone: 10, durationSteps: 1.3, velocity: 0.92, articulation: 'pop', slapCode: 'P' },
      { step: 15, semitone: 12, durationSteps: 1.1, velocity: 0.9, articulation: 'finger', slapCode: 'H' },
    ],
  },
  {
    id: 'groove-slap-hammer-slide',
    latinName: 'Slap con Hammer-On entre Cuerdas y Slide',
    angloName: 'Slap Cross-String Hammer-On & Slide Groove',
    category: 'grooves',
    subGroup: 'funk',
    genreLabel: 'Funk / Slap',
    recommendedSubdivision: 'sixteenths',
    hasSlapArticulations: true,
    description:
      'Groove funk melódico integrando hammer-ons potentes de mano izquierda (H), slides expresivos (S), lift-offs (L), dead notes (X) y pops brillantes (P).',
    formulaSemitones: [0, 3, 4, 5, 7, 10, 12],
    intervals: [0, 3, 4, 5, 7, 10],
    recommendedFingering: '1-2-3-4',
    bassTip: {
      latin:
        'En los pares T → H (como 3m → 3M o 7m → 8va), golpea solo la primera nota con el pulgar y deja que el hammer-on de mano izquierda produzca el segundo ataque con volumen parejo.',
      anglo:
        'On T → H pairs (b3 → 3 and b7 → 8va), strike only the first note with the thumb and snap your fretting finger down strongly so the hammer-on matches the thumb volume.',
    },
    defaultBpm: 98,
    defaultRoot: 9, // La / A
    drumStyle: 'funk',
    recommendedTone: 'slap',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.5, velocity: 0.98, articulation: 'slap', slapCode: 'T' },
      { step: 2, semitone: 3, durationSteps: 1.1, velocity: 0.9, articulation: 'slap', slapCode: 'T' },
      { step: 3, semitone: 4, durationSteps: 1.4, velocity: 0.92, articulation: 'finger', slapCode: 'H' },
      { step: 5, semitone: 0, durationSteps: 0.8, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
      { step: 6, semitone: 12, durationSteps: 1.3, velocity: 0.95, articulation: 'pop', slapCode: 'P' },
      { step: 8, semitone: 5, durationSteps: 1.2, velocity: 0.9, articulation: 'slap', slapCode: 'T' },
      { step: 9, semitone: 7, durationSteps: 1.5, velocity: 0.93, articulation: 'finger', slapCode: 'S' },
      { step: 11, semitone: 12, durationSteps: 0.8, velocity: 0.58, articulation: 'ghost', slapCode: 'X', ghostAttack: 'P', ghostStringOffset: 2 },
      { step: 12, semitone: 10, durationSteps: 1.1, velocity: 0.92, articulation: 'pop', slapCode: 'P' },
      { step: 13, semitone: 12, durationSteps: 1.2, velocity: 0.94, articulation: 'finger', slapCode: 'H' },
      { step: 14, semitone: 10, durationSteps: 1.3, velocity: 0.88, articulation: 'finger', slapCode: 'L' },
    ],
  },
  {
    id: 'groove-slap-double-thumb',
    latinName: 'Slap Double Thumb Sincopado (Victor Wooten)',
    angloName: 'Syncopated Double Thumb Slap (Victor Wooten)',
    category: 'grooves',
    subGroup: 'funk',
    genreLabel: 'Funk / Slap',
    recommendedSubdivision: 'sixteenths',
    hasSlapArticulations: true,
    description:
      'Técnica moderna de Bass Extremes: pulgar bidireccional abajo/arriba (Tb↓ · Tb↑) alternado con pop (P), hammer-on (H) y dead notes (X) para velocidad y precisión rítmica.',
    formulaSemitones: [0, 5, 7, 10, 12],
    intervals: [0, 5, 7, 10],
    recommendedFingering: '1-3-1-3',
    bassTip: {
      latin:
        'Atraviesa la cuerda hacia abajo con el borde del pulgar (Tb↓) apoyándote en la cuerda siguiente, y regresa inmediatamente hacia arriba (Tb↑) enganchando la misma cuerda antes de rematar con el Pop (P).',
      anglo:
        'Strike through the string downward (Tb↓) resting briefly on the adjacent string, then hook upward on the return stroke (Tb↑) like a plectrum before snapping the Pop (P).',
    },
    defaultBpm: 94,
    defaultRoot: 4, // Mi / E
    drumStyle: 'funk',
    recommendedTone: 'slap',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.0, velocity: 0.98, articulation: 'slap', slapCode: 'Tb↓' },
      { step: 1, semitone: 0, durationSteps: 1.0, velocity: 0.88, articulation: 'slap', slapCode: 'Tb↑' },
      { step: 2, semitone: 12, durationSteps: 1.2, velocity: 0.96, articulation: 'pop', slapCode: 'P' },
      { step: 4, semitone: 0, durationSteps: 0.8, velocity: 0.56, articulation: 'ghost', slapCode: 'X', ghostAttack: 'T', ghostStringOffset: 0 },
      { step: 5, semitone: 0, durationSteps: 1.0, velocity: 0.9, articulation: 'slap', slapCode: 'Tb↓' },
      { step: 6, semitone: 0, durationSteps: 1.0, velocity: 0.86, articulation: 'slap', slapCode: 'Tb↑' },
      { step: 7, semitone: 10, durationSteps: 1.2, velocity: 0.94, articulation: 'pop', slapCode: 'P' },
      { step: 8, semitone: 0, durationSteps: 1.1, velocity: 0.96, articulation: 'slap', slapCode: 'Tb↓' },
      { step: 9, semitone: 5, durationSteps: 1.1, velocity: 0.9, articulation: 'finger', slapCode: 'H' },
      { step: 10, semitone: 7, durationSteps: 1.2, velocity: 0.92, articulation: 'slap', slapCode: 'Tb↑' },
      { step: 11, semitone: 12, durationSteps: 1.2, velocity: 0.96, articulation: 'pop', slapCode: 'P' },
      { step: 12, semitone: 12, durationSteps: 0.8, velocity: 0.58, articulation: 'ghost', slapCode: 'X', ghostAttack: 'P', ghostStringOffset: 2 },
      { step: 13, semitone: 0, durationSteps: 1.0, velocity: 0.92, articulation: 'slap', slapCode: 'Tb↓' },
      { step: 14, semitone: 10, durationSteps: 1.1, velocity: 0.9, articulation: 'slap', slapCode: 'Tb↑' },
      { step: 15, semitone: 12, durationSteps: 1.1, velocity: 0.96, articulation: 'pop', slapCode: 'P' },
    ],
  },
];
