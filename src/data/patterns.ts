import {
  ALL_BASS_STRINGS,
  DegreeOverrideMap,
  NoteNotation,
  StringCount,
  StringId,
} from './musicTheory';
import { GROOVE_PATTERNS } from './grooves';

export type AppTab =
  | 'diapason'
  | 'fundamentos'
  | 'escalas'
  | 'arpegios'
  | 'grooves'
  | 'armonicos'
  | 'tecnica'
  | 'exponentes';
export type PatternCategory = 'fundamentos' | 'escalas' | 'arpegios' | 'grooves';
export type DrumStyleId = 'funk' | 'rock' | 'blues' | 'motown' | 'reggae' | 'latino' | 'fusion';
export type BassToneId = 'precision' | 'jazz' | 'slap' | 'fretless';
export type NoteArticulation = 'finger' | 'slap' | 'pop' | 'ghost' | 'fretless' | 'harmonic';
export type GrooveSubdivisionId = 'quarters' | 'eighths' | 'sixteenths' | 'triplets';
export type WalkingNoteRole = 'chord-tone' | 'passing' | 'chromatic';
export type WalkingLevelId = 1 | 2 | 3;
export type SlapTechniqueCode = 'T' | 'P' | 'H' | 'L' | 'S' | 'X' | 'Tb↓' | 'Tb↑';

export type GhostAttackCode = 'T' | 'P' | 'F';

export interface SequenceEvent {
  step: number;
  semitone: number;
  durationSteps: number;
  velocity?: number;
  articulation?: NoteArticulation;
  /** Pedagogical note role in Walking Bass (chord target vs diatonic passing vs chromatic approach/surround) */
  noteRole?: WalkingNoteRole;
  /** Slap articulation code (Tony Oppenheim & Victor Wooten) */
  slapCode?: SlapTechniqueCode;
  /** Right-hand attack used on a ghost/dead note (T = thumb, P = pop, F = finger) */
  ghostAttack?: GhostAttackCode;
  /** String offset relative to anchor string where the muted X sits (0 = low/anchor, 1 = mid, 2 = pop/octave) */
  ghostStringOffset?: 0 | 1 | 2;
  /** Optional Roman numeral / harmonic bar tag for Walking Bass charts */
  chordBarLabel?: string;
}

export interface WalkingLevelSpec {
  level: WalkingLevelId;
  shortTitle: string;
  title: string;
  subtitle: string;
  explanation: string;
  formulaSemitones: number[];
  intervals: number[];
  degreeLabels?: DegreeOverrideMap;
  sequence: SequenceEvent[];
}

export type FundamentalsSubGroup = 'intervalos' | 'patrones';
export type ScaleSubGroup =
  | 'modos-mayores'
  | 'menor-armonica'
  | 'menor-melodica'
  | 'napolitanas'
  | 'pentatonicas-exoticas';
export type ArpeggioSubGroup = 'triadas' | 'septimas' | 'extensiones';
export type GrooveSubGroup =
  | 'coritos-jubilo'
  | 'gospel-cromatico'
  | 'worship-moderno'
  | 'afrobeat-bachata'
  | 'regional-tumbado'
  | 'nu-disco-house'
  | 'jazz-walking'
  | 'funk'
  | 'rock-pop'
  | 'blues'
  | 'soul-rnb'
  | 'reggae-dub'
  | 'latino-tumbado';
export type PatternSubGroup =
  | FundamentalsSubGroup
  | ScaleSubGroup
  | ArpeggioSubGroup
  | GrooveSubGroup;

export interface BassPattern {
  id: string;
  latinName: string;
  angloName: string;
  category: PatternCategory;
  subGroup?: PatternSubGroup;
  description: string;
  /** Exact semitone list used to display the degree formula dynamically in Latino or Anglosajón */
  formulaSemitones: number[];
  /** Pitch-class intervals 0..11 highlighted on the fretboard */
  intervals: number[];
  /** Optional enharmonic / compound degree label overrides (e.g. 5a/#5, 7d/bb7, 9M/9, 11J/11, 13M/13) */
  degreeLabels?: DegreeOverrideMap;
  /** Guide tone pitch-class intervals (e.g. 3rd and 7th for arpeggios) */
  guideToneIntervals?: number[];
  /** Recommended left-hand fingering pattern summary */
  recommendedFingering?: string;
  /** Suggested octave span on the bass fretboard (1 or 2 octaves) */
  octaveSpan?: 1 | 2;
  /** Practical accompaniment tip prioritizing bass notes (unified Latino / Anglosajón) */
  bassTip?: {
    latin: string;
    anglo: string;
  };
  defaultBpm: number;
  defaultRoot: number; // 0..11 (Do/C = 0, Mi/E = 4, La/A = 9)
  drumStyle: DrumStyleId;
  recommendedTone: BassToneId;
  genreLabel?: string;
  recommendedSubdivision?: GrooveSubdivisionId;
  totalSteps: number;
  swingAmount?: number;
  /** Optional 3-level progressive Walking Bass curriculum (Bob Magnusson) */
  walkingLevels?: WalkingLevelSpec[];
  /** True when groove displays Slap articulation notation (T, P, H, L, S, X, Tb↓, Tb↑) */
  hasSlapArticulations?: boolean;
  sequence: SequenceEvent[];
}

export function getPatternName(pattern: BassPattern, notation: NoteNotation): string {
  return notation === 'latin' ? pattern.latinName : pattern.angloName;
}

export function getBassTip(
  pattern: BassPattern,
  notation: NoteNotation
): string | null {
  if (!pattern.bassTip) return null;
  return notation === 'latin' ? pattern.bassTip.latin : pattern.bassTip.anglo;
}

function buildScaleSequence(formulaSemitones: number[]): {
  totalSteps: number;
  sequence: SequenceEvent[];
} {
  // Octatonic 9-note scales (including octave 12): play full ascending + descending across 2 bars (32 steps)
  if (formulaSemitones.length >= 9) {
    const up = formulaSemitones;
    const down = [...formulaSemitones].slice(1, -1).reverse(); // 7 descending notes -> 16 notes total
    const notes = [...up, ...down];
    return {
      totalSteps: 32,
      sequence: notes.map((semitone, idx) => ({
        step: idx * 2,
        semitone,
        durationSteps: 2,
        velocity: semitone === 0 || semitone === 12 ? 0.96 : 0.87,
      })),
    };
  }

  // 8-note scales (7 degrees + 8va): 8 even eighth notes in 1 bar (16 steps)
  if (formulaSemitones.length === 8) {
    return {
      totalSteps: 16,
      sequence: formulaSemitones.map((semitone, idx) => ({
        step: idx * 2,
        semitone,
        durationSteps: 2,
        velocity: semitone === 0 || semitone === 12 ? 0.96 : 0.87,
      })),
    };
  }

  // 6-note or 7-note scales (pentatonics, blues, whole tone, hirajoshi): ascend to 8va then step back cleanly to fill 8 eighth notes (16 steps)
  const notes = [...formulaSemitones];
  let backIdx = formulaSemitones.length - 2;
  while (notes.length < 8 && backIdx >= 0) {
    notes.push(formulaSemitones[backIdx]);
    backIdx -= 1;
  }

  return {
    totalSteps: 16,
    sequence: notes.map((semitone, idx) => ({
      step: idx * 2,
      semitone,
      durationSteps: 2,
      velocity: semitone === 0 || semitone === 12 ? 0.96 : 0.87,
    })),
  };
}

export const BASS_PATTERNS: BassPattern[] = [
  // ==================== FUNDAMENTOS E INTERVALOS ====================
  // --- 12 Intervalos esenciales desde la tónica ---
  {
    id: 'int-2m',
    latinName: '2.ª menor (2m)',
    angloName: 'Minor 2nd (m2)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 1 semitono (un traste adelante en la misma cuerda). Genera tensión cromática inmediata y aproximaciones expresivas.',
    formulaSemitones: [0, 1],
    intervals: [0, 1],
    recommendedFingering: '1 - 2',
    defaultBpm: 86,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 1, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 1, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-2M',
    latinName: '2.ª Mayor (2M)',
    angloName: 'Major 2nd (M2)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 1 tono completo (dos trastes adelante en la misma cuerda). Fundamental para notas de paso diatónicas.',
    formulaSemitones: [0, 2],
    intervals: [0, 2],
    recommendedFingering: '1 - 3',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 2, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 2, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-3m',
    latinName: '3.ª menor (3m)',
    angloName: 'Minor 3rd (m3)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 3 semitonos. Define el carácter menor de acordes y escalas; se digita con facilidad entre dedo 1 y dedo 4.',
    formulaSemitones: [0, 3],
    intervals: [0, 3],
    recommendedFingering: '1 - 4',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 3, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 3, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-3M',
    latinName: '3.ª Mayor (3M)',
    angloName: 'Major 3rd (M3)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 4 semitonos (una cuerda más aguda y un traste atrás). Establece el color brillante del modo mayor.',
    formulaSemitones: [0, 4],
    intervals: [0, 4],
    recommendedFingering: '2 - 1',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 4, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 4, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-4J',
    latinName: '4.ª Justa (4J)',
    angloName: 'Perfect 4th (P4)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 5 semitonos (mismo traste en la cuerda inmediatamente más aguda). Es la afinación natural entre las cuerdas del bajo.',
    formulaSemitones: [0, 5],
    intervals: [0, 5],
    recommendedFingering: '1 - 1',
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 5, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 5, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-5d',
    latinName: '5.ª disminuida (5d)',
    angloName: 'Diminished 5th (b5)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Tritono de 6 semitonos (cuerda superior, un traste adelante). Aporta tensión blues, rock y pasos cromáticos hacia la quinta justa.',
    formulaSemitones: [0, 6],
    intervals: [0, 6],
    recommendedFingering: '1 - 2',
    defaultBpm: 86,
    defaultRoot: 9,
    drumStyle: 'blues',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 6, durationSteps: 3.5, velocity: 0.9 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 6, durationSteps: 3.5, velocity: 0.9 },
    ],
  },
  {
    id: 'int-5J',
    latinName: '5.ª Justa (5J)',
    angloName: 'Perfect 5th (P5)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 7 semitonos (cuerda superior, dos trastes adelante). El intervalo más estable y usado en líneas de acompañamiento.',
    formulaSemitones: [0, 7],
    intervals: [0, 7],
    recommendedFingering: '1 - 3 / 1 - 4',
    defaultBpm: 92,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 7, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 7, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-6m',
    latinName: '6.ª menor (6m)',
    angloName: 'Minor 6th (m6)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 8 semitonos (cuerda superior, tres trastes adelante). Color melancólico característico del modo menor natural.',
    formulaSemitones: [0, 8],
    intervals: [0, 8],
    recommendedFingering: '1 - 4',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 8, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 8, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-6M',
    latinName: '6.ª Mayor (6M)',
    angloName: 'Major 6th (M6)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 9 semitonos (dos cuerdas más agudas y un traste atrás). Aporta calidez en soul, blues, jazz y modo dórico.',
    formulaSemitones: [0, 9],
    intervals: [0, 9],
    recommendedFingering: '2 - 1',
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 9, durationSteps: 3.5, velocity: 0.88 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 9, durationSteps: 3.5, velocity: 0.88 },
    ],
  },
  {
    id: 'int-7m',
    latinName: '7.ª menor (7m)',
    angloName: 'Minor 7th (m7)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 10 semitonos (dos cuerdas más agudas en el mismo traste). Esencial en funk, blues, acordes dominantes y menores 7.',
    formulaSemitones: [0, 10],
    intervals: [0, 10],
    recommendedFingering: '1 - 1',
    defaultBpm: 92,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 10, durationSteps: 3.5, velocity: 0.9 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 10, durationSteps: 3.5, velocity: 0.9 },
    ],
  },
  {
    id: 'int-7M',
    latinName: '7.ª Mayor (7M)',
    angloName: 'Major 7th (M7)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 11 semitonos (dos cuerdas más agudas, un traste adelante). Sonoridad luminosa y sensible a un semitono de la octava.',
    formulaSemitones: [0, 11],
    intervals: [0, 11],
    recommendedFingering: '1 - 2',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 11, durationSteps: 3.5, velocity: 0.9 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 11, durationSteps: 3.5, velocity: 0.9 },
    ],
  },
  {
    id: 'int-8va',
    latinName: 'Octava (8va)',
    angloName: 'Octave (8va)',
    category: 'fundamentos',
    subGroup: 'intervalos',
    description:
      'Distancia de 12 semitonos (dos cuerdas más agudas y dos trastes adelante). Duplica la frecuencia de la fundamental con máxima claridad.',
    formulaSemitones: [0, 12],
    intervals: [0],
    recommendedFingering: '1 - 3 / 1 - 4',
    defaultBpm: 94,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 12, durationSteps: 3.5, velocity: 0.92 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.94 },
      { step: 12, semitone: 12, durationSteps: 3.5, velocity: 0.92 },
    ],
  },

  // --- Patrones base de acompañamiento ---
  {
    id: 'fund-root',
    latinName: 'Tónica sola',
    angloName: 'Root Only',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'Sostiene el pulso con seguridad absoluta en negras y corcheas sobre la nota fundamental. Es la base del groove y el control de duración.',
    formulaSemitones: [0],
    intervals: [0],
    recommendedFingering: '1 (o 0 al aire)',
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.4, velocity: 0.96 },
      { step: 4, semitone: 0, durationSteps: 3.4, velocity: 0.86 },
      { step: 8, semitone: 0, durationSteps: 3.4, velocity: 0.92 },
      { step: 12, semitone: 0, durationSteps: 1.8, velocity: 0.85 },
      { step: 14, semitone: 0, durationSteps: 1.8, velocity: 0.88 },
    ],
  },
  {
    id: 'fund-r5',
    latinName: 'Tónica + 5J',
    angloName: 'Root + 5',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'El patrón de acompañamiento más universal del bajo eléctrico. Alterna la fundamental con su quinta justa para dar movimiento estable al compás.',
    formulaSemitones: [0, 7],
    intervals: [0, 7],
    recommendedFingering: '1 - 3 / 1 - 4',
    defaultBpm: 96,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 3.5, velocity: 0.96 },
      { step: 4, semitone: 7, durationSteps: 3.5, velocity: 0.86 },
      { step: 8, semitone: 0, durationSteps: 3.5, velocity: 0.92 },
      { step: 12, semitone: 7, durationSteps: 3.5, velocity: 0.86 },
    ],
  },
  {
    id: 'fund-r58',
    latinName: 'Tónica + 5J + 8va',
    angloName: 'Root + 5 + 8va',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'La caja geométrica clave del diapasón: domina la relación visual entre fundamental, quinta justa y octava para proyectar energía en cualquier estilo.',
    formulaSemitones: [0, 7, 12],
    intervals: [0, 7],
    recommendedFingering: '1 - 3 - 4',
    defaultBpm: 100,
    defaultRoot: 4,
    drumStyle: 'funk',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.5, velocity: 0.96 },
      { step: 3, semitone: 0, durationSteps: 1.0, velocity: 0.78 },
      { step: 4, semitone: 7, durationSteps: 2.0, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2.0, velocity: 0.92 },
      { step: 8, semitone: 0, durationSteps: 2.5, velocity: 0.95 },
      { step: 11, semitone: 7, durationSteps: 1.0, velocity: 0.82 },
      { step: 12, semitone: 12, durationSteps: 2.0, velocity: 0.92 },
      { step: 14, semitone: 7, durationSteps: 1.8, velocity: 0.84 },
    ],
  },
  {
    id: 'fund-r3M5',
    latinName: 'Tónica + 3M + 5J',
    angloName: 'Root + 3 + 5',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'Acompañamiento melódico sobre acorde mayor. La tercera mayor define el color brillante y conecta con fluidez hacia la quinta justa.',
    formulaSemitones: [0, 4, 7],
    intervals: [0, 4, 7],
    guideToneIntervals: [4],
    recommendedFingering: '2 - 1 - 4',
    defaultBpm: 94,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 4, semitone: 4, durationSteps: 2.6, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 2.8, velocity: 0.92 },
      { step: 12, semitone: 4, durationSteps: 2.8, velocity: 0.86 },
    ],
  },
  {
    id: 'fund-r3m5',
    latinName: 'Tónica + 3m + 5J',
    angloName: 'Root + b3 + 5',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'Acompañamiento esencial sobre acorde menor. Interioriza la distancia de tercera menor en la misma cuerda o en la cuerda superior.',
    formulaSemitones: [0, 3, 7],
    intervals: [0, 3, 7],
    guideToneIntervals: [3],
    recommendedFingering: '1 - 4 - 3',
    defaultBpm: 92,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2.8, velocity: 0.96 },
      { step: 4, semitone: 3, durationSteps: 2.6, velocity: 0.88 },
      { step: 8, semitone: 7, durationSteps: 2.8, velocity: 0.92 },
      { step: 12, semitone: 3, durationSteps: 2.8, velocity: 0.86 },
    ],
  },
  {
    id: 'fund-octaves',
    latinName: 'Octavas',
    angloName: 'Octaves',
    category: 'fundamentos',
    subGroup: 'patrones',
    description:
      'Alternancia rítmica entre la nota grave y su octava aguda (dos cuerdas arriba y dos trastes adelante). Clave en disco, funk, pop y rock.',
    formulaSemitones: [0, 12],
    intervals: [0],
    recommendedFingering: '1 - 3 / 1 - 4',
    defaultBpm: 106,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 1.8, velocity: 0.96 },
      { step: 2, semitone: 12, durationSteps: 1.8, velocity: 0.9 },
      { step: 4, semitone: 0, durationSteps: 1.8, velocity: 0.94 },
      { step: 6, semitone: 12, durationSteps: 1.8, velocity: 0.9 },
      { step: 8, semitone: 0, durationSteps: 1.8, velocity: 0.95 },
      { step: 10, semitone: 12, durationSteps: 1.8, velocity: 0.9 },
      { step: 12, semitone: 0, durationSteps: 1.8, velocity: 0.94 },
      { step: 14, semitone: 12, durationSteps: 1.8, velocity: 0.92 },
    ],
  },

  // ==================== ESCALAS (31 escalas completas en 5 categorías) ====================
  // --- 1. Modos Mayores (7) ---
  {
    id: 'scale-major',
    latinName: 'Jónica (Mayor)',
    angloName: 'Ionian (Major)',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Referencia central de toda la armonía occidental. Base brillante y estable para líneas melódicas en pop, soul y rock.',
    formulaSemitones: [0, 2, 4, 5, 7, 9, 11, 12],
    intervals: [0, 2, 4, 5, 7, 9, 11],
    recommendedFingering: '2-4 · 1-2-4 · 1-3-4',
    defaultBpm: 92,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 2, 4, 5, 7, 9, 11, 12]),
  },
  {
    id: 'scale-dorian',
    latinName: 'Dórica',
    angloName: 'Dorian',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Modo menor con sexta mayor característica. Esencial para grooves modernos de funk, neo-soul y líneas sobre acordes m7.',
    formulaSemitones: [0, 2, 3, 5, 7, 9, 10, 12],
    intervals: [0, 2, 3, 5, 7, 9, 10],
    recommendedFingering: '1-3-4 · 1-3 · 1-2-4',
    defaultBpm: 98,
    defaultRoot: 2,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 5, 7, 9, 10, 12]),
  },
  {
    id: 'scale-phrygian',
    latinName: 'Frigia',
    angloName: 'Phrygian',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Modo menor oscuro con segunda menor característica. Muy expresivo en flamenco, metal progresivo y grooves tensos.',
    formulaSemitones: [0, 1, 3, 5, 7, 8, 10, 12],
    intervals: [0, 1, 3, 5, 7, 8, 10],
    recommendedFingering: '1-2-4 · 1-3-4 · 1-3',
    defaultBpm: 90,
    defaultRoot: 4,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 1, 3, 5, 7, 8, 10, 12]),
  },
  {
    id: 'scale-lydian',
    latinName: 'Lidia',
    angloName: 'Lydian',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Modo mayor luminoso y expansivo gracias a su cuarta aumentada. Ideal para acordes Maj7#11, fusión y música cinematográfica.',
    formulaSemitones: [0, 2, 4, 6, 7, 9, 11, 12],
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '2-4 · 1-3-4 · 1-3-4',
    defaultBpm: 90,
    defaultRoot: 5,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 6, 7, 9, 11, 12]),
  },
  {
    id: 'scale-mixolydian',
    latinName: 'Mixolidia',
    angloName: 'Mixolydian',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Escala mayor con séptima menor. Es el lenguaje natural para acompañar acordes dominantes con empuje rítmico en blues y funk.',
    formulaSemitones: [0, 2, 4, 5, 7, 9, 10, 12],
    intervals: [0, 2, 4, 5, 7, 9, 10],
    recommendedFingering: '2-4 · 1-2-4 · 1-2-4',
    defaultBpm: 100,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 5, 7, 9, 10, 12]),
  },
  {
    id: 'scale-minor',
    latinName: 'Eólica (Menor natural)',
    angloName: 'Aeolian (Natural Minor)',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Sonoridad emotiva y profunda con tercera, sexta y séptima menores. Base imprescindible del rock, pop y arreglos menores.',
    formulaSemitones: [0, 2, 3, 5, 7, 8, 10, 12],
    intervals: [0, 2, 3, 5, 7, 8, 10],
    recommendedFingering: '1-3-4 · 1-3-4 · 1-3',
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 2, 3, 5, 7, 8, 10, 12]),
  },
  {
    id: 'scale-locrian',
    latinName: 'Locria',
    angloName: 'Locrian',
    category: 'escalas',
    subGroup: 'modos-mayores',
    description:
      'Modo inestable con segunda menor y quinta disminuida. Corresponde al acorde semidisminuido (m7b5) en cadencias menores.',
    formulaSemitones: [0, 1, 3, 5, 6, 8, 10, 12],
    intervals: [0, 1, 3, 5, 6, 8, 10],
    recommendedFingering: '1-2-4 · 1-2-4 · 1-3',
    defaultBpm: 86,
    defaultRoot: 11,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 5, 6, 8, 10, 12]),
  },

  // --- 2. Menor Armónica y sus modos (7) ---
  {
    id: 'scale-harm-minor',
    latinName: 'Menor armónica',
    angloName: 'Harmonic Minor',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Menor natural con séptima mayor sensible que crea un salto expresivo de tono y medio hacia el séptimo grado. Clave en jazz, metal y latín.',
    formulaSemitones: [0, 2, 3, 5, 7, 8, 11, 12],
    intervals: [0, 2, 3, 5, 7, 8, 11],
    recommendedFingering: '1-3-4 · 1-3-4 · 2-3',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 2, 3, 5, 7, 8, 11, 12]),
  },
  {
    id: 'scale-locrian-nat6',
    latinName: 'Locria #6',
    angloName: 'Locrian #6',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Segundo modo de la menor armónica. Aporta una sexta mayor luminosa sobre el acorde m7b5 para walking bass y líneas modernas.',
    formulaSemitones: [0, 1, 3, 5, 6, 9, 10, 12],
    intervals: [0, 1, 3, 5, 6, 9, 10],
    recommendedFingering: '1-2-4 · 1-2 · 1-2-4',
    defaultBpm: 86,
    defaultRoot: 11,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 5, 6, 9, 10, 12]),
  },
  {
    id: 'scale-ionian-sharp5',
    latinName: 'Jónica #5 (Mayor aumentada)',
    angloName: 'Ionian #5 (Augmented Major)',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Tercer modo de la menor armónica. Escala mayor con quinta aumentada, ideal para acordes Maj7#5 y sonoridades dramáticas.',
    formulaSemitones: [0, 2, 4, 5, 8, 9, 11, 12],
    intervals: [0, 2, 4, 5, 8, 9, 11],
    degreeLabels: { 8: { latin: '5a', anglo: '#5' } },
    recommendedFingering: '2-4 · 1-2 · 1-2-4-4',
    defaultBpm: 88,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 5, 8, 9, 11, 12]),
  },
  {
    id: 'scale-dorian-sharp4',
    latinName: 'Dórica #4',
    angloName: 'Dorian #4',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Cuarto modo de la menor armónica. Combina el carácter dórico con la cuarta aumentada para improvisaciones exóticas sobre acordes m7.',
    formulaSemitones: [0, 2, 3, 6, 7, 9, 10, 12],
    intervals: [0, 2, 3, 6, 7, 9, 10],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '1-3-4 · 2-3 · 1-2-4',
    defaultBpm: 90,
    defaultRoot: 2,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 6, 7, 9, 10, 12]),
  },
  {
    id: 'scale-phrygian-dominant',
    latinName: 'Frigia dominante',
    angloName: 'Phrygian Dominant',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Quinto modo de la menor armónica (española / árabe). Imprescindible sobre acordes dominantes V7 que resuelven a menor.',
    formulaSemitones: [0, 1, 4, 5, 7, 8, 10, 12],
    intervals: [0, 1, 4, 5, 7, 8, 10],
    recommendedFingering: '1-2 · 1-2-4 · 1-3-4',
    defaultBpm: 92,
    defaultRoot: 4,
    drumStyle: 'latino',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 1, 4, 5, 7, 8, 10, 12]),
  },
  {
    id: 'scale-lydian-sharp2',
    latinName: 'Lidia #2',
    angloName: 'Lydian #2',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Sexto modo de la menor armónica. Aporta tensión expresiva de segunda aumentada y cuarta aumentada sobre acordes Maj7.',
    formulaSemitones: [0, 3, 4, 6, 7, 9, 11, 12],
    intervals: [0, 3, 4, 6, 7, 9, 11],
    degreeLabels: {
      6: { latin: '4a', anglo: '#4' },
    },
    recommendedFingering: '1-4 · 1-3-4 · 1-3-4',
    defaultBpm: 86,
    defaultRoot: 5,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 3, 4, 6, 7, 9, 11, 12]),
  },
  {
    id: 'scale-superlocrian-dim',
    latinName: 'Superlocria disminuida',
    angloName: 'Superlocrian Diminished',
    category: 'escalas',
    subGroup: 'menor-armonica',
    description:
      'Séptimo modo de la menor armónica (alterada bb7). Encaja con precisión sobre acordes disminuidos 7 (dim7) en cadencias tensas.',
    formulaSemitones: [0, 1, 3, 4, 6, 8, 9, 12],
    intervals: [0, 1, 3, 4, 6, 8, 9],
    recommendedFingering: '1-2-4 · 1-2-4 · 1-4',
    defaultBpm: 84,
    defaultRoot: 8,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 4, 6, 8, 9, 12]),
  },

  // --- 3. Menor Melódica y sus modos (7) ---
  {
    id: 'scale-mel-minor',
    latinName: 'Menor melódica',
    angloName: 'Melodic Minor',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Escala menor con sexta y séptima mayores (menor jazz). Columna vertebral de la armonía moderna sobre acordes mMaj7 y m6.',
    formulaSemitones: [0, 2, 3, 5, 7, 9, 11, 12],
    intervals: [0, 2, 3, 5, 7, 9, 11],
    recommendedFingering: '1-3-4 · 1-3 · 1-3-4',
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 5, 7, 9, 11, 12]),
  },
  {
    id: 'scale-dorian-b2',
    latinName: 'Dórica b2 (Frigia #6)',
    angloName: 'Dorian b2 (Phrygian #6)',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Segundo modo de la menor melódica. Perfecta sobre acordes sus4(b9) y vampiros modales con color frigio brillante.',
    formulaSemitones: [0, 1, 3, 5, 7, 9, 10, 12],
    intervals: [0, 1, 3, 5, 7, 9, 10],
    recommendedFingering: '1-2-4 · 1-3 · 1-2-4',
    defaultBpm: 92,
    defaultRoot: 2,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 5, 7, 9, 10, 12]),
  },
  {
    id: 'scale-lydian-aug',
    latinName: 'Lidia aumentada',
    angloName: 'Lydian Augmented',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Tercer modo de la menor melódica. Combina cuarta aumentada y quinta aumentada para proyectar una sonoridad aérea sobre Maj7#5.',
    formulaSemitones: [0, 2, 4, 6, 8, 9, 11, 12],
    intervals: [0, 2, 4, 6, 8, 9, 11],
    degreeLabels: {
      6: { latin: '4a', anglo: '#4' },
      8: { latin: '5a', anglo: '#5' },
    },
    recommendedFingering: '2-4 · 1-3 · 1-2-4-4',
    defaultBpm: 88,
    defaultRoot: 0,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 6, 8, 9, 11, 12]),
  },
  {
    id: 'scale-lydian-dom',
    latinName: 'Lidia dominante',
    angloName: 'Lydian Dominant',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Cuarto modo de la menor melódica (acústica). Escala estrella sobre dominantes no resolutivos (7#11) y sustituciones tritonales.',
    formulaSemitones: [0, 2, 4, 6, 7, 9, 10, 12],
    intervals: [0, 2, 4, 6, 7, 9, 10],
    degreeLabels: { 6: { latin: '4a', anglo: '#4' } },
    recommendedFingering: '2-4 · 1-3-4 · 1-2-4',
    defaultBpm: 96,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 6, 7, 9, 10, 12]),
  },
  {
    id: 'scale-mixolydian-b6',
    latinName: 'Mixolidia b6',
    angloName: 'Mixolydian b6',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Quinto modo de la menor melódica (hindú). Aporta melancolía refinada sobre acordes 7b13 y dominantes que conectan hacia IV menor.',
    formulaSemitones: [0, 2, 4, 5, 7, 8, 10, 12],
    intervals: [0, 2, 4, 5, 7, 8, 10],
    recommendedFingering: '2-4 · 1-2-4 · 1-3-4',
    defaultBpm: 92,
    defaultRoot: 7,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 5, 7, 8, 10, 12]),
  },
  {
    id: 'scale-locrian-nat2',
    latinName: 'Locria #2',
    angloName: 'Locrian #2',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Sexto modo de la menor melódica. Opción preferida por bajistas de jazz sobre acordes m7b5 al suavizar el 2.º grado con una 2M.',
    formulaSemitones: [0, 2, 3, 5, 6, 8, 10, 12],
    intervals: [0, 2, 3, 5, 6, 8, 10],
    recommendedFingering: '1-3-4 · 1-2-4 · 1-3',
    defaultBpm: 88,
    defaultRoot: 11,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 5, 6, 8, 10, 12]),
  },
  {
    id: 'scale-altered',
    latinName: 'Alterada (Superlocria)',
    angloName: 'Altered (Superlocrian)',
    category: 'escalas',
    subGroup: 'menor-melodica',
    description:
      'Séptimo modo de la menor melódica. Concentra todas las tensiones alteradas sobre un acorde V7alt (b9, #9, b5, #5) antes de resolver.',
    formulaSemitones: [0, 1, 3, 4, 6, 8, 10, 12],
    intervals: [0, 1, 3, 4, 6, 8, 10],
    degreeLabels: {
      8: { latin: '5a', anglo: '#5' },
    },
    recommendedFingering: '1-2-4 · 1-2-4 · 1-3',
    defaultBpm: 86,
    defaultRoot: 7,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 4, 6, 8, 10, 12]),
  },

  // --- 4. Napolitanas (2) ---
  {
    id: 'scale-neapolitan-minor',
    latinName: 'Menor napolitana',
    angloName: 'Neapolitan Minor',
    category: 'escalas',
    subGroup: 'napolitanas',
    description:
      'Combina la segunda menor del modo frigio con la séptima mayor sensible de la menor armónica. Gran fuerza lírica y teatral.',
    formulaSemitones: [0, 1, 3, 5, 7, 8, 11, 12],
    intervals: [0, 1, 3, 5, 7, 8, 11],
    recommendedFingering: '1-2-4 · 1-3-4 · 2-3',
    defaultBpm: 86,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 1, 3, 5, 7, 8, 11, 12]),
  },
  {
    id: 'scale-neapolitan-major',
    latinName: 'Mayor napolitana',
    angloName: 'Neapolitan Major',
    category: 'escalas',
    subGroup: 'napolitanas',
    description:
      'Tetracordio inferior frigio unido a un tetracordio superior mayor. Sonoridad híbrida muy inspiradora para líneas solistas de bajo.',
    formulaSemitones: [0, 1, 3, 5, 7, 9, 11, 12],
    intervals: [0, 1, 3, 5, 7, 9, 11],
    recommendedFingering: '1-2-4 · 1-3 · 1-3-4',
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 5, 7, 9, 11, 12]),
  },

  // --- 5. Pentatónicas, Blues, Simétricas y Exóticas (8) ---
  {
    id: 'scale-pent-maj',
    latinName: 'Pentatónica mayor',
    angloName: 'Major Pentatonic',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Cinco notas libres de semitonos tensos, ideales para fills limpios, country, gospel, soul y líneas cantables.',
    formulaSemitones: [0, 2, 4, 7, 9, 12],
    intervals: [0, 2, 4, 7, 9],
    recommendedFingering: '2-4 · 1-4 · 1-4',
    defaultBpm: 96,
    defaultRoot: 7,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 2, 4, 7, 9, 12]),
  },
  {
    id: 'scale-pent-min',
    latinName: 'Pentatónica menor',
    angloName: 'Minor Pentatonic',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'La caja más versátil del bajo eléctrico. Fundamental para improvisar grooves, riffs de rock y frases de funk con impacto directo.',
    formulaSemitones: [0, 3, 5, 7, 10, 12],
    intervals: [0, 3, 5, 7, 10],
    recommendedFingering: '1-4 · 1-3 · 1-3',
    defaultBpm: 98,
    defaultRoot: 4,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 3, 5, 7, 10, 12]),
  },
  {
    id: 'scale-blues',
    latinName: 'Blues',
    angloName: 'Blues',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Pentatónica menor enriquecida con la quinta disminuida ("blue note"), generando tensión cromática expresiva entre el 4.º y 5.º grado.',
    formulaSemitones: [0, 3, 5, 6, 7, 10, 12],
    intervals: [0, 3, 5, 6, 7, 10],
    recommendedFingering: '1-4 · 1-2-3 · 1-3',
    defaultBpm: 86,
    defaultRoot: 4,
    drumStyle: 'blues',
    recommendedTone: 'precision',
    swingAmount: 0.22,
    ...buildScaleSequence([0, 3, 5, 6, 7, 10, 12]),
  },
  {
    id: 'scale-double-harmonic',
    latinName: 'Doble armónica mayor (Bizantina)',
    angloName: 'Double Harmonic Major (Byzantine)',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Contiene dos saltos simétricos de segunda aumentada (2m–3M y 6m–7M). Color oriental intenso ideal para pasajes modales exóticos.',
    formulaSemitones: [0, 1, 4, 5, 7, 8, 11, 12],
    intervals: [0, 1, 4, 5, 7, 8, 11],
    recommendedFingering: '1-2 · 1-2-4 · 1-4-4',
    defaultBpm: 88,
    defaultRoot: 4,
    drumStyle: 'latino',
    recommendedTone: 'precision',
    ...buildScaleSequence([0, 1, 4, 5, 7, 8, 11, 12]),
  },
  {
    id: 'scale-whole-tone',
    latinName: 'Tónica entera (Whole Tone)',
    angloName: 'Whole Tone',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Escala simétrica de 6 notas separadas exclusivamente por tonos enteros. Produce una atmósfera flotante sobre acordes aumentados y 7#5.',
    formulaSemitones: [0, 2, 4, 6, 8, 10, 12],
    intervals: [0, 2, 4, 6, 8, 10],
    degreeLabels: {
      6: { latin: '4a', anglo: '#4' },
      8: { latin: '5a', anglo: '#5' },
    },
    recommendedFingering: '1-3 · 1-3 · 1-3-4',
    defaultBpm: 88,
    defaultRoot: 0,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 4, 6, 8, 10, 12]),
  },
  {
    id: 'scale-dim-wh',
    latinName: 'Disminuida (Tono - Semitono)',
    angloName: 'Diminished (Whole - Half)',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Escala octatónica simétrica alternando tono y semitono. Acompaña con exactitud acordes disminuidos 7 (dim7) y pasos cromáticos de jazz.',
    formulaSemitones: [0, 2, 3, 5, 6, 8, 9, 11, 12],
    intervals: [0, 2, 3, 5, 6, 8, 9, 11],
    recommendedFingering: '1-3-4 · 1-2-4 · 1-3-4',
    defaultBpm: 86,
    defaultRoot: 9,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 5, 6, 8, 9, 11, 12]),
  },
  {
    id: 'scale-dim-hw',
    latinName: 'Disminuida (Semitono - Tono)',
    angloName: 'Diminished (Half - Whole)',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Escala octatónica simétrica alternando semitono y tono. Recurso de alto nivel sobre acordes dominantes 7b9, 7#9 y 13b9.',
    formulaSemitones: [0, 1, 3, 4, 6, 7, 9, 10, 12],
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    recommendedFingering: '1-2-4 · 1-3-4 · 1-2-4',
    defaultBpm: 86,
    defaultRoot: 7,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 1, 3, 4, 6, 7, 9, 10, 12]),
  },
  {
    id: 'scale-hirajoshi',
    latinName: 'Hirajoshi',
    angloName: 'Hirajoshi',
    category: 'escalas',
    subGroup: 'pentatonicas-exoticas',
    description:
      'Pentatónica tradicional japonesa con tercera menor y sexta menor. Destaca por sus saltos amplios y su carácter contemplativo en el bajo.',
    formulaSemitones: [0, 2, 3, 7, 8, 12],
    intervals: [0, 2, 3, 7, 8],
    recommendedFingering: '1-3-4 · 3-4 · 3',
    defaultBpm: 86,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'jazz',
    ...buildScaleSequence([0, 2, 3, 7, 8, 12]),
  },

  // ==================== ARPEGIOS ====================
  // --- 1. Triadas y Suspendidos ---
  {
    id: 'arp-maj',
    latinName: 'Mayor',
    angloName: 'Major',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Tríada mayor pura. La tercera mayor es la nota guía que establece el carácter estable y luminoso del acorde.',
    formulaSemitones: [0, 4, 7],
    intervals: [0, 4, 7],
    guideToneIntervals: [4],
    recommendedFingering: '2 - 1 - 4 - 4',
    octaveSpan: 1,
    defaultBpm: 92,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 12, semitone: 4, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    id: 'arp-min',
    latinName: 'Menor',
    angloName: 'Minor',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Tríada menor directa y expresiva. Controla el estiramiento del dedo 1 al 4 en la tercera menor para mantener la mano relajada.',
    formulaSemitones: [0, 3, 7],
    intervals: [0, 3, 7],
    guideToneIntervals: [3],
    recommendedFingering: '1 - 4 - 3 - 3',
    octaveSpan: 1,
    defaultBpm: 92,
    defaultRoot: 9,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 12, semitone: 3, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    id: 'arp-dim',
    latinName: 'Disminuido',
    angloName: 'Diminished',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Tríada simétrica de dos terceras menores superpuestas con tritono interno. Ideal como acorde de paso cromático ascendente.',
    formulaSemitones: [0, 3, 6],
    intervals: [0, 3, 6],
    guideToneIntervals: [3, 6],
    recommendedFingering: '1 - 4 - 2 - 3',
    octaveSpan: 1,
    defaultBpm: 88,
    defaultRoot: 11,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 6, durationSteps: 2, velocity: 0.92 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 6, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 3, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    id: 'arp-aug',
    latinName: 'Aumentado',
    angloName: 'Augmented',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Tríada simétrica formada por terceras mayores. Su quinta aumentada crea una sensación suspendida que empuja hacia el IV o VI grado.',
    formulaSemitones: [0, 4, 8],
    intervals: [0, 4, 8],
    degreeLabels: {
      8: { latin: '5a', anglo: '#5' },
    },
    guideToneIntervals: [4, 8],
    recommendedFingering: '2 - 1 - 4 - 4',
    octaveSpan: 1,
    defaultBpm: 88,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 8, durationSteps: 2, velocity: 0.92 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 8, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 4, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    id: 'arp-sus4',
    latinName: 'Suspendido 4 (sus4)',
    angloName: 'Suspended 4 (sus4)',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Reemplaza la tercera por la cuarta justa para generar tensión abierta y moderna que suele resolver hacia la tercera mayor.',
    formulaSemitones: [0, 5, 7],
    intervals: [0, 5, 7],
    guideToneIntervals: [5],
    recommendedFingering: '1 - 1 - 3 - 4',
    octaveSpan: 1,
    defaultBpm: 94,
    defaultRoot: 7,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 5, durationSteps: 2, velocity: 0.9 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 12, semitone: 5, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },
  {
    id: 'arp-sus2',
    latinName: 'Suspendido 2 (sus2)',
    angloName: 'Suspended 2 (sus2)',
    category: 'arpegios',
    subGroup: 'triadas',
    description:
      'Sustituye la tercera por la segunda mayor. Produce un acorde abierto y limpio muy frecuente en rock contemporáneo, pop y worship.',
    formulaSemitones: [0, 2, 7],
    intervals: [0, 2, 7],
    guideToneIntervals: [2],
    recommendedFingering: '1 - 3 - 3 - 4',
    octaveSpan: 1,
    defaultBpm: 94,
    defaultRoot: 2,
    drumStyle: 'rock',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 2, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 10, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 12, semitone: 2, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 0, durationSteps: 2, velocity: 0.92 },
    ],
  },

  // --- 2. Séptimas y Sextas (Tétradas) ---
  {
    id: 'arp-maj7',
    latinName: 'Mayor 7 (7M)',
    angloName: 'Maj7',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Acorde mayor con séptima mayor. Sus notas guía (tercera mayor y séptima mayor) le dan un color abierto, cálido y sofisticado.',
    formulaSemitones: [0, 4, 7, 11],
    intervals: [0, 4, 7, 11],
    guideToneIntervals: [4, 11],
    recommendedFingering: '2 - 1 - 4 - 3 - 4',
    octaveSpan: 1,
    defaultBpm: 90,
    defaultRoot: 5,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 11, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 11, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-dom7',
    latinName: 'Dominante 7 (7)',
    angloName: 'Dominant 7 (7)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Acorde dominante con tritono interno entre sus notas guía (tercera mayor y séptima menor). Genera máxima tensión hacia la resolución.',
    formulaSemitones: [0, 4, 7, 10],
    intervals: [0, 4, 7, 10],
    guideToneIntervals: [4, 10],
    recommendedFingering: '2 - 1 - 4 - 2 - 4',
    octaveSpan: 1,
    defaultBpm: 96,
    defaultRoot: 7,
    drumStyle: 'blues',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-m7',
    latinName: 'Menor 7 (m7)',
    angloName: 'Minor 7 (m7)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Arpegio menor con séptima menor. Sus notas guía (tercera menor y séptima menor) son esenciales para conducir progresiones II-V-I.',
    formulaSemitones: [0, 3, 7, 10],
    intervals: [0, 3, 7, 10],
    guideToneIntervals: [3, 10],
    recommendedFingering: '1 - 4 - 3 - 1 - 3',
    octaveSpan: 1,
    defaultBpm: 94,
    defaultRoot: 2,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 3, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-mmaj7',
    latinName: 'Menor Mayor 7 (mMaj7)',
    angloName: 'Minor Major 7 (mMaj7)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Combina la tercera menor con la séptima mayor. Color cinematográfico y profundo característico de la escala menor melódica y armónica.',
    formulaSemitones: [0, 3, 7, 11],
    intervals: [0, 3, 7, 11],
    guideToneIntervals: [3, 11],
    recommendedFingering: '1 - 4 - 3 - 2 - 3',
    octaveSpan: 1,
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 11, durationSteps: 2, velocity: 0.94 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 11, durationSteps: 2, velocity: 0.9 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 3, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-m7b5',
    latinName: 'Semidisminuido (m7b5)',
    angloName: 'Half-Diminished (m7b5)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Acorde semidisminuido (II grado en tonalidad menor). Sus notas guía (tercera menor, quinta disminuida y séptima menor) crean tensión oscura y elegante.',
    formulaSemitones: [0, 3, 6, 10],
    intervals: [0, 3, 6, 10],
    guideToneIntervals: [3, 6, 10],
    recommendedFingering: '1 - 4 - 2 - 1 - 3',
    octaveSpan: 1,
    defaultBpm: 88,
    defaultRoot: 11,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 6, durationSteps: 2, velocity: 0.92 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 6, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 3, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-dim7',
    latinName: 'Disminuido 7 (dim7)',
    angloName: 'Diminished 7 (dim7)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Tétrada totalmente simétrica por terceras menores (contiene doble tritono). Se repite cada tres trastes y conecta acordes con gran tensión dramática.',
    formulaSemitones: [0, 3, 6, 9],
    intervals: [0, 3, 6, 9],
    degreeLabels: {
      9: { latin: '7d', anglo: 'bb7' },
    },
    guideToneIntervals: [3, 6, 9],
    recommendedFingering: '2 - 1 - 4 - 2 - 4',
    octaveSpan: 1,
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 6, durationSteps: 2, velocity: 0.9 },
      { step: 6, semitone: 9, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 9, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 6, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 3, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-7sus4',
    latinName: 'Dominante 7sus4',
    angloName: 'Dominant 7sus4',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Dominante suspendido con cuarta justa y séptima menor. Clave en soul, funk, jazz modal y cadencias contemporáneas.',
    formulaSemitones: [0, 5, 7, 10],
    intervals: [0, 5, 7, 10],
    guideToneIntervals: [5, 10],
    recommendedFingering: '1 - 1 - 3 - 1 - 3',
    octaveSpan: 1,
    defaultBpm: 94,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 5, durationSteps: 2, velocity: 0.9 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 5, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-6',
    latinName: 'Sexta Mayor (6)',
    angloName: 'Major 6 (6)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Tríada mayor enriquecida con la sexta mayor. Sonoridad estable, cálida y retro muy presente en swing, bossa nova, motown y bolero.',
    formulaSemitones: [0, 4, 7, 9],
    intervals: [0, 4, 7, 9],
    guideToneIntervals: [4, 9],
    recommendedFingering: '2 - 1 - 4 - 1 - 4',
    octaveSpan: 1,
    defaultBpm: 92,
    defaultRoot: 0,
    drumStyle: 'motown',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 9, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 9, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-m6',
    latinName: 'Sexta Menor (m6)',
    angloName: 'Minor 6 (m6)',
    category: 'arpegios',
    subGroup: 'septimas',
    description:
      'Tríada menor con sexta mayor. Color dórico elegante y nostálgico, fundamental en jazz tradicional, tango y funk suave.',
    formulaSemitones: [0, 3, 7, 9],
    intervals: [0, 3, 7, 9],
    guideToneIntervals: [3, 9],
    recommendedFingering: '1 - 4 - 3 - 1 - 3',
    octaveSpan: 1,
    defaultBpm: 92,
    defaultRoot: 9,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 9, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 12, durationSteps: 2, velocity: 0.94 },
      { step: 10, semitone: 9, durationSteps: 2, velocity: 0.88 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 3, durationSteps: 2, velocity: 0.85 },
    ],
  },

  // --- 3. Extensiones (9, 11 y 13) ---
  // Novenas
  {
    id: 'arp-add9',
    latinName: 'Mayor add9',
    angloName: 'Major add9',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Tríada mayor con la novena añadida en registro agudo (sin séptima). Ofrece un brillo melódico limpio y cristalino.',
    formulaSemitones: [0, 4, 7, 14],
    intervals: [0, 4, 7, 2],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      14: { latin: '9M', anglo: '9' },
    },
    guideToneIntervals: [4, 2],
    recommendedFingering: '2 - 1 - 4 · ext 4 (G)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 5J como base sólida y la 9M en el registro agudo para frases melódicas.',
      anglo: 'Bass priority: R · 3 · 5 as solid foundation, adding the upper 9 for melodic fills.',
    },
    defaultBpm: 90,
    defaultRoot: 5,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 6, semitone: 12, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 14, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-maj9',
    latinName: 'Mayor 9 (Maj9)',
    angloName: 'Maj9',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Acorde mayor con séptima mayor y novena mayor. Su despliegue en 2 octavas realza la calidez de soul, neo-soul, R&B y jazz.',
    formulaSemitones: [0, 4, 7, 11, 14],
    intervals: [0, 4, 7, 11, 2],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      14: { latin: '9M', anglo: '9' },
    },
    guideToneIntervals: [4, 11, 2],
    recommendedFingering: '2 - 1 - 4 - 3 · 9M (4)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7M y la 9M arriba; puedes omitir la 5J para dejar espacio armónico.',
      anglo: 'Bass priority: R · 3 · 7 plus the upper 9; the 5 can be omitted to keep the voicing open.',
    },
    defaultBpm: 88,
    defaultRoot: 5,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 11, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 14, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 11, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 7, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-dom9',
    latinName: '9 Dominante (9)',
    angloName: 'Dominant 9 (9)',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'El acorde rey del funk y el blues urbano. Combina el empuje del dominante con el brillo rítmico de la novena mayor.',
    formulaSemitones: [0, 4, 7, 10, 14],
    intervals: [0, 4, 7, 10, 2],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      14: { latin: '9M', anglo: '9' },
    },
    guideToneIntervals: [4, 10, 2],
    recommendedFingering: '2 - 1 - 4 - 2 · 9M (4)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7m y la 9M en la cuerda aguda para acentos funk o cierres de compás.',
      anglo: 'Bass priority: R · 3 · b7 and the upper 9 on the high string for funk accents and turnarounds.',
    },
    defaultBpm: 94,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 14, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 7, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-m9',
    latinName: 'Menor 9 (m9)',
    angloName: 'Minor 9 (m9)',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Arpegio menor 7 enriquecido con novena mayor. Su sonoridad suave y expresiva domina el neo-soul, jazz fusión y R&B.',
    formulaSemitones: [0, 3, 7, 10, 14],
    intervals: [0, 3, 7, 10, 2],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      14: { latin: '9M', anglo: '9' },
    },
    guideToneIntervals: [3, 10, 2],
    recommendedFingering: '1 - 4 - 3 - 1 · 9M (4)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3m · 7m y la 9M como nota de color cantable sobre tiempos débiles.',
      anglo: 'Bass priority: R · b3 · b7 plus the 9 as a lyrical color tone on weak beats.',
    },
    defaultBpm: 90,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 14, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 7, durationSteps: 2, velocity: 0.85 },
    ],
  },
  {
    id: 'arp-7b9',
    latinName: 'Dominante 7b9',
    angloName: 'Dominant 7b9',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Dominante alterado con novena menor (contiene un acorde disminuido 7 desde su tercera). Máxima tensión para resolver a un acorde menor.',
    formulaSemitones: [0, 4, 7, 10, 13],
    intervals: [0, 4, 7, 10, 1],
    degreeLabels: {
      1: { latin: '9m', anglo: 'b9' },
      13: { latin: '9m', anglo: 'b9' },
    },
    guideToneIntervals: [4, 10, 1],
    recommendedFingering: '2 - 1 - 4 - 2 · 9m (3)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7m y la 9m como tensión cromática que resuelve hacia la 5J del acorde destino.',
      anglo: 'Bass priority: R · 3 · b7 and the b9 as chromatic tension resolving cleanly into the target chord.',
    },
    defaultBpm: 86,
    defaultRoot: 7,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 13, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-7sharp9',
    latinName: 'Dominante 7#9',
    angloName: 'Dominant 7#9',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Dominante con novena aumentada ("acorde Hendrix"). Enfrenta la tercera mayor en el registro medio con la 9a en el registro agudo.',
    formulaSemitones: [0, 4, 7, 10, 15],
    intervals: [0, 4, 7, 10, 3],
    degreeLabels: {
      3: { latin: '9a', anglo: '#9' },
      15: { latin: '9a', anglo: '#9' },
    },
    guideToneIntervals: [4, 10, 3],
    recommendedFingering: '2 - 1 - 4 - 2 · 9a (4)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7m y la 9a en registro agudo para evitar choque grave con la tercera mayor.',
      anglo: 'Bass priority: R · 3 · b7 with the #9 placed in the upper register so it never clashes with the major 3rd.',
    },
    defaultBpm: 92,
    defaultRoot: 4,
    drumStyle: 'funk',
    recommendedTone: 'precision',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 15, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.86 },
    ],
  },

  // Oncenas
  {
    id: 'arp-m11',
    latinName: 'Menor 11 (m11)',
    angloName: 'Minor 11 (m11)',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Arpegio menor extendido hasta la oncena justa en 2 octavas. Sonoridad moderna, espaciosa y abierta muy usada en jazz modal y gospel.',
    formulaSemitones: [0, 3, 7, 10, 14, 17],
    intervals: [0, 3, 7, 10, 2, 5],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      5: { latin: '11J', anglo: '11' },
      14: { latin: '9M', anglo: '9' },
      17: { latin: '11J', anglo: '11' },
    },
    guideToneIntervals: [3, 10, 5],
    recommendedFingering: '1-4 · 3-1 · ext 2-4 (G)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3m · 7m y la 11J en el registro agudo; la 5J y la 9M son opcionales en groove.',
      anglo: 'Bass priority: R · b3 · b7 and the upper 11; the 5 and 9 can be omitted to keep grooves clean.',
    },
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.86 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 14, durationSteps: 2, velocity: 0.92 },
      { step: 10, semitone: 17, durationSteps: 3.5, velocity: 0.95 },
      { step: 14, semitone: 10, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-dom11',
    latinName: '11 Dominante / 9sus4',
    angloName: 'Dominant 11 / 9sus4',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Acorde dominante suspendido con novena y oncena justa (omite la 3M para evitar disonancia). Esencial en soul, pop sofisticado y fusión.',
    formulaSemitones: [0, 7, 10, 14, 17],
    intervals: [0, 7, 10, 2, 5],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      5: { latin: '11J', anglo: '11' },
      14: { latin: '9M', anglo: '9' },
      17: { latin: '11J', anglo: '11' },
    },
    guideToneIntervals: [10, 2, 5],
    recommendedFingering: '1 - 3 - 1 · ext 2 - 4',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 7m · 9M y 11J (omite la 3M para respetar el carácter suspendido limpio).',
      anglo: 'Bass priority: R · b7 · 9 and 11 (omit the major 3rd to preserve the clean suspended sound).',
    },
    defaultBpm: 90,
    defaultRoot: 7,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 7, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 10, durationSteps: 2, velocity: 0.9 },
      { step: 6, semitone: 14, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 17, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 14, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 10, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-maj7sharp11',
    latinName: 'Mayor 7#11 (Maj7#11)',
    angloName: 'Maj7#11',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Sonoridad lidia luminosa y expansiva. La oncena aumentada aporta un brillo flotante inconfundible en el registro agudo del bajo.',
    formulaSemitones: [0, 4, 7, 11, 18],
    intervals: [0, 4, 7, 11, 6],
    degreeLabels: {
      6: { latin: '11a', anglo: '#11' },
      18: { latin: '11a', anglo: '#11' },
    },
    guideToneIntervals: [4, 11, 6],
    recommendedFingering: '2 - 1 - 4 - 3 · 11a (4)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7M y la 11a en la cuerda aguda para proyectar el color lidio sin enturbiar los graves.',
      anglo: 'Bass priority: R · 3 · 7 and the upper #11 on the top string for clear Lydian brightness.',
    },
    defaultBpm: 86,
    defaultRoot: 5,
    drumStyle: 'fusion',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.86 },
      { step: 6, semitone: 11, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 18, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 11, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 7, durationSteps: 2, velocity: 0.85 },
    ],
  },

  // Trecenas
  {
    id: 'arp-maj13',
    latinName: 'Mayor 13 (Maj13)',
    angloName: 'Maj13',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Acorde mayor extendido completo en 2 octavas con séptima mayor, novena y trecena mayor. Color exuberante de jazz contemporáneo y neo-soul.',
    formulaSemitones: [0, 4, 7, 11, 14, 21],
    intervals: [0, 4, 7, 11, 2, 9],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      9: { latin: '13M', anglo: '13' },
      14: { latin: '9M', anglo: '9' },
      21: { latin: '13M', anglo: '13' },
    },
    guideToneIntervals: [4, 11, 9],
    recommendedFingering: '2-1 · 4-3 · ext 1-4 (G)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7M y la 13M característica; omite la 5J y usa la 9M solo como paso melódico.',
      anglo: 'Bass priority: R · 3 · 7 plus the signature 13; omit the 5 and use the 9 as a passing tone.',
    },
    defaultBpm: 86,
    defaultRoot: 5,
    drumStyle: 'motown',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.86 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.85 },
      { step: 6, semitone: 11, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 14, durationSteps: 2, velocity: 0.92 },
      { step: 10, semitone: 21, durationSteps: 3.5, velocity: 0.95 },
      { step: 14, semitone: 11, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-dom13',
    latinName: '13 Dominante (13)',
    angloName: 'Dominant 13 (13)',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'El dominante más completo y elegante del jazz, funk y soul. Despliega la novena y la trecena en el registro agudo con gran empuje armónico.',
    formulaSemitones: [0, 4, 7, 10, 14, 21],
    intervals: [0, 4, 7, 10, 2, 9],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      9: { latin: '13M', anglo: '13' },
      14: { latin: '9M', anglo: '9' },
      21: { latin: '13M', anglo: '13' },
    },
    guideToneIntervals: [4, 10, 9],
    recommendedFingering: '2-1 · 4-2 · ext 1-4 (G)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7m y la 13M en registro agudo; prescinde de la 5J para definir el color dominante 13.',
      anglo: 'Bass priority: R · 3 · b7 and the upper 13; drop the 5 so the dominant 13 color speaks clearly.',
    },
    defaultBpm: 90,
    defaultRoot: 7,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.86 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.85 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 14, durationSteps: 2, velocity: 0.92 },
      { step: 10, semitone: 21, durationSteps: 3.5, velocity: 0.95 },
      { step: 14, semitone: 10, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-m13',
    latinName: 'Menor 13 (m13)',
    angloName: 'Minor 13 (m13)',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Acorde menor dórico extendido hasta la trecena mayor en 2 octavas. Combina profundidad menor con una brillante resolución melódica aguda.',
    formulaSemitones: [0, 3, 7, 10, 14, 21],
    intervals: [0, 3, 7, 10, 2, 9],
    degreeLabels: {
      2: { latin: '9M', anglo: '9' },
      9: { latin: '13M', anglo: '13' },
      14: { latin: '9M', anglo: '9' },
      21: { latin: '13M', anglo: '13' },
    },
    guideToneIntervals: [3, 10, 9],
    recommendedFingering: '1-4 · 3-1 · ext 1-4 (G)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3m · 7m y la 13M dórica en agudos; la 5J y la 9M son secundarias al acompañar.',
      anglo: 'Bass priority: R · b3 · b7 and the upper Dorian 13; the 5 and 9 are optional while grooving.',
    },
    defaultBpm: 88,
    defaultRoot: 9,
    drumStyle: 'funk',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 3, durationSteps: 2, velocity: 0.86 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.85 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.9 },
      { step: 8, semitone: 14, durationSteps: 2, velocity: 0.92 },
      { step: 10, semitone: 21, durationSteps: 3.5, velocity: 0.95 },
      { step: 14, semitone: 10, durationSteps: 2, velocity: 0.86 },
    ],
  },
  {
    id: 'arp-7b13',
    latinName: 'Dominante 7b13',
    angloName: 'Dominant 7b13',
    category: 'arpegios',
    subGroup: 'extensiones',
    description:
      'Dominante alterado con trecena menor. Genera una tensión oscura y expresiva ideal para cadencias V7 hacia acordes menores o mayores.',
    formulaSemitones: [0, 4, 7, 10, 20],
    intervals: [0, 4, 7, 10, 8],
    degreeLabels: {
      8: { latin: '13m', anglo: 'b13' },
      20: { latin: '13m', anglo: 'b13' },
    },
    guideToneIntervals: [4, 10, 8],
    recommendedFingering: '2 - 1 - 4 - 2 · 13m (3)',
    octaveSpan: 2,
    bassTip: {
      latin: 'Prioridad al acompañar: T · 3M · 7m y la 13m arriba (evita duplicar la 5J junto a la 13m para mantener claridad).',
      anglo: 'Bass priority: R · 3 · b7 and the upper b13 (avoid stressing the natural 5 next to b13 for clarity).',
    },
    defaultBpm: 86,
    defaultRoot: 7,
    drumStyle: 'blues',
    recommendedTone: 'jazz',
    totalSteps: 16,
    sequence: [
      { step: 0, semitone: 0, durationSteps: 2, velocity: 0.96 },
      { step: 2, semitone: 4, durationSteps: 2, velocity: 0.88 },
      { step: 4, semitone: 7, durationSteps: 2, velocity: 0.84 },
      { step: 6, semitone: 10, durationSteps: 2, velocity: 0.92 },
      { step: 8, semitone: 20, durationSteps: 3.5, velocity: 0.95 },
      { step: 12, semitone: 10, durationSteps: 2, velocity: 0.88 },
      { step: 14, semitone: 4, durationSteps: 2, velocity: 0.86 },
    ],
  },
  ...GROOVE_PATTERNS,
];

export interface ResolvedSequenceNote {
  step: number;
  midi: number;
  stringId: StringId;
  fret: number;
  semitone: number;
  durationSteps: number;
  velocity: number;
  articulation: NoteArticulation;
  noteRole?: WalkingNoteRole;
  slapCode?: SlapTechniqueCode;
  ghostAttack?: GhostAttackCode;
  chordBarLabel?: string;
  /** Left-hand finger number (1-4) for Technique Gym / Calisthenics */
  fingerNumber?: 1 | 2 | 3 | 4;
  /** Technique articulation tag (H, P, Sost., Ancla) for Technique Gym */
  techTag?: 'H' | 'P' | 'Sost.' | 'Ancla';
  /** Right-hand alternating finger (i = index, m = middle) for right-hand drills */
  rightHand?: 'i' | 'm';
  /** Optional fractional beat offset (e.g. +1/12 or +1/6 beat) for true 0, 1/3, 2/3 triplets */
  timingOffsetBeats?: number;
}

export function resolvePatternToFretboard(
  pattern: BassPattern,
  rootPitchClass: number,
  stringCount: StringCount
): {
  anchorMidi: number;
  anchorString: StringId;
  anchorFret: number;
  boxMinFret: number;
  resolvedSteps: ResolvedSequenceNote[];
} {
  const activeStringIds: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];

  let anchorString: StringId = 'E';
  let anchorFret = 0;

  if (stringCount === 5) {
    if ([11, 0, 1, 2, 3].includes(rootPitchClass)) {
      anchorString = 'B';
      anchorFret = ((rootPitchClass - ALL_BASS_STRINGS.B.openPitchClass) + 12) % 12;
    } else {
      anchorString = 'E';
      anchorFret = ((rootPitchClass - ALL_BASS_STRINGS.E.openPitchClass) + 12) % 12;
    }
  } else {
    if ([4, 5, 6, 7, 8, 9, 10, 11].includes(rootPitchClass)) {
      anchorString = 'E';
      anchorFret = ((rootPitchClass - ALL_BASS_STRINGS.E.openPitchClass) + 12) % 12;
    } else {
      anchorString = 'A';
      anchorFret = ((rootPitchClass - ALL_BASS_STRINGS.A.openPitchClass) + 12) % 12;
    }
  }

  const anchorMidi = ALL_BASS_STRINGS[anchorString].openMidi + anchorFret;
  const maxPlayableMidi = ALL_BASS_STRINGS.G.openMidi + 15; // G string fret 15 = MIDI 58

  // For shapes containing 3M (4) or 6M (9), the interval sits 1 fret behind the root on the upper string
  const needsBackReach =
    pattern.intervals.includes(4) || pattern.intervals.includes(9);
  const boxMinFret = Math.max(
    1,
    anchorFret === 0 ? 1 : needsBackReach ? Math.max(1, anchorFret - 1) : anchorFret
  );

  const resolvedSteps: ResolvedSequenceNote[] = pattern.sequence.map((ev) => {
    // Keep 9, 11, 13 extensions in their natural upper register; only drop an octave if above fret 15 on G
    let targetMidi = anchorMidi + ev.semitone;
    while (targetMidi > maxPlayableMidi) {
      targetMidi -= 12;
    }

    const isUpperExtension = ev.semitone >= 13;
    let bestString: StringId = anchorString;
    let bestFret = anchorFret;
    let bestCost = Number.POSITIVE_INFINITY;

    for (const sId of activeStringIds) {
      const openMidi = ALL_BASS_STRINGS[sId].openMidi;
      const fret = targetMidi - openMidi;
      if (fret < 0 || fret > 15) continue;

      let cost = Math.abs(fret - anchorFret);
      if (fret === 0 && anchorFret <= 3) {
        cost = 0.2;
      } else if (fret >= boxMinFret && fret <= boxMinFret + 3) {
        cost *= 0.65;
      } else if (fret > 12 && !isUpperExtension) {
        cost += 4;
      }

      // Upper extensions (9, 11, 13) sound clearest and sit ergonomically on G or D strings
      if (isUpperExtension && (sId === 'G' || sId === 'D')) {
        cost -= 1.8;
      }

      if (ev.semitone === 0 && sId === anchorString) {
        cost -= 1.2;
      }

      if (cost < bestCost) {
        bestCost = cost;
        bestString = sId;
        bestFret = fret;
      }
    }

    return {
      step: ev.step,
      midi: targetMidi,
      stringId: bestString,
      fret: bestFret,
      semitone: ev.semitone,
      durationSteps: ev.durationSteps,
      velocity: ev.velocity ?? 0.9,
      articulation: ev.articulation ?? 'finger',
    };
  });

  return {
    anchorMidi,
    anchorString,
    anchorFret,
    boxMinFret,
    resolvedSteps,
  };
}

export function getSuggestedFinger(fret: number, boxMinFret: number): string {
  if (fret === 0) return '0';
  const rel = fret - boxMinFret + 1;
  if (rel >= 1 && rel <= 4) {
    return String(rel);
  }
  const zoneFinger = ((fret - 1) % 4) + 1;
  return String(zoneFinger);
}
