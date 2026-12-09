import { BassPattern } from './patterns';
import { TechniqueExerciseDef } from './techniqueGym';

export type DifficultyLevel = 'principiante' | 'intermedio' | 'avanzado';
export type DifficultyFilter = 'todos' | DifficultyLevel;

export interface DifficultyMeta {
  id: DifficultyLevel;
  label: string;
  badgeClass: string;
}

export const DIFFICULTY_META: Record<DifficultyLevel, DifficultyMeta> = {
  principiante: {
    id: 'principiante',
    label: 'Principiante',
    badgeClass: 'border-[#10B981]/40 bg-[#10B981]/12 text-[#6EE7B7]',
  },
  intermedio: {
    id: 'intermedio',
    label: 'Intermedio',
    badgeClass: 'border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FDE68A]',
  },
  avanzado: {
    id: 'avanzado',
    label: 'Avanzado',
    badgeClass: 'border-[#C084FC]/40 bg-[#C084FC]/14 text-[#E9D5FF]',
  },
};

export const DIFFICULTY_FILTER_OPTIONS: { id: DifficultyFilter; label: string }[] = [
  { id: 'todos', label: 'Todos los niveles' },
  { id: 'principiante', label: 'Principiante' },
  { id: 'intermedio', label: 'Intermedio' },
  { id: 'avanzado', label: 'Avanzado' },
];

const BEGINNER_SCALE_IDS = new Set([
  'scale-major',
  'scale-minor',
  'scale-pent-maj',
  'scale-pent-min',
  'scale-blues',
]);

const INTERMEDIATE_SCALE_IDS = new Set([
  'scale-dorian',
  'scale-phrygian',
  'scale-lydian',
  'scale-mixolydian',
  'scale-harm-minor',
  'scale-mel-minor',
  'scale-phrygian-dominant',
]);

const BEGINNER_GROOVE_IDS = new Set([
  'groove-corito-jubilo',
  'groove-corito-cumbia',
  'groove-worship-driving',
  'groove-alabanza-festiva',
  'groove-rock-driving',
  'groove-pop-melodico',
  'groove-blues-shuffle',
  'groove-blues-slow',
  'groove-reggae-onedrop',
  'groove-cumbia-nortena',
]);

const ADVANCED_GROOVE_IDS = new Set([
  'groove-gospel-shout',
  'groove-funk-percusivo',
  'groove-walking-blues-12',
  'groove-slap-octavas-deadnotes',
  'groove-slap-hammer-slide',
  'groove-slap-double-thumb',
]);

export function getPatternDifficulty(pattern: BassPattern): DifficultyLevel {
  if (pattern.category === 'escalas') {
    if (BEGINNER_SCALE_IDS.has(pattern.id)) return 'principiante';
    if (INTERMEDIATE_SCALE_IDS.has(pattern.id)) return 'intermedio';
    return 'avanzado';
  }

  if (pattern.category === 'grooves') {
    if (pattern.hasSlapArticulations || ADVANCED_GROOVE_IDS.has(pattern.id)) {
      return 'avanzado';
    }
    if (BEGINNER_GROOVE_IDS.has(pattern.id)) return 'principiante';
    return 'intermedio';
  }

  if (pattern.category === 'arpegios') {
    if (pattern.subGroup === 'triadas') return 'principiante';
    if (pattern.subGroup === 'extensiones') return 'avanzado';
    return 'intermedio';
  }

  return 'principiante';
}

const BEGINNER_TECHNIQUE_IDS = new Set([
  'bf-1234',
  'bf-1243',
  'bf-2134',
  'bf-4321',
  'bf-alt-1234-4321',
  'bf-contorno-piramide',
  'bf-mov-cuerdas-ady',
  'pt-legato-alt-hp',
  'pt-rh-major-8ths',
]);

const ADVANCED_TECHNIQUE_IDS = new Set([
  'bf-ancla-2-fijos-12',
  'bf-ancla-2-fijos-34',
  'bf-ancla-3-fijos-solo4',
  'bf-ancla-3-fijos-solo1',
  'bf-salto-ancla',
  'bf-string-skipping',
  'bf-pendulo-cuerdas',
  'pt-cuartas-diagonales',
  'pt-spider-8-6m',
  'pt-spider-11-9m',
  'pt-legato-aislar-3',
  'pt-legato-aislar-4',
  'pt-legato-combo-34',
  'pt-rh-thirds-cross-16ths',
]);

export function getTechniqueDifficulty(ex: TechniqueExerciseDef): DifficultyLevel {
  if (BEGINNER_TECHNIQUE_IDS.has(ex.id)) return 'principiante';
  if (ADVANCED_TECHNIQUE_IDS.has(ex.id)) return 'avanzado';
  return 'intermedio';
}
