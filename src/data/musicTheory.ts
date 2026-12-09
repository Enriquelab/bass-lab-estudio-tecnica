export type StringId = 'G' | 'D' | 'A' | 'E' | 'B';
export type StringCount = 4 | 5;
export type FretboardOrientation = 'standard' | 'mirror';
export type LabelMode = 'note' | 'degree' | 'fingering';
export type NoteNotation = 'latin' | 'anglo';
export type NaturalLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export interface BassStringDef {
  id: StringId;
  latinLabel: string;
  angloLabel: string;
  openMidi: number;
  openPitchClass: number;
  gaugePx: number;
  wound: boolean;
}

export interface AcademyColorSpec {
  letter: NaturalLetter;
  latinName: string;
  angloName: string;
  colorName: string;
  bg: string;
  bgAccidental: string;
  border: string;
  text: string;
  glow: string;
}

// Código de 7 colores pedagógicos de ENRIQUE LABARIEGA ACADEMY
export const ACADEMY_COLORS: Record<NaturalLetter, AcademyColorSpec> = {
  C: {
    letter: 'C',
    latinName: 'Do',
    angloName: 'C',
    colorName: 'Azul Marino',
    bg: '#1E40AF',
    bgAccidental: '#172E7A',
    border: '#60A5FA',
    text: '#FFFFFF',
    glow: 'rgba(59, 130, 246, 0.45)',
  },
  D: {
    letter: 'D',
    latinName: 'Re',
    angloName: 'D',
    colorName: 'Verde',
    bg: '#22C55E',
    bgAccidental: '#15803D',
    border: '#86EFAC',
    text: '#052E16',
    glow: 'rgba(34, 197, 94, 0.4)',
  },
  E: {
    letter: 'E',
    latinName: 'Mi',
    angloName: 'E',
    colorName: 'Amarillo',
    bg: '#EAB308',
    bgAccidental: '#A16207',
    border: '#FDE047',
    text: '#140F02',
    glow: 'rgba(234, 179, 8, 0.42)',
  },
  F: {
    letter: 'F',
    latinName: 'Fa',
    angloName: 'F',
    colorName: 'Naranja',
    bg: '#F97316',
    bgAccidental: '#C2410C',
    border: '#FDBA74',
    text: '#190A02',
    glow: 'rgba(249, 115, 22, 0.45)',
  },
  G: {
    letter: 'G',
    latinName: 'Sol',
    angloName: 'G',
    colorName: 'Rojo',
    bg: '#EF4444',
    bgAccidental: '#B91C1C',
    border: '#FCA5A5',
    text: '#FFFFFF',
    glow: 'rgba(239, 68, 68, 0.45)',
  },
  A: {
    letter: 'A',
    latinName: 'La',
    angloName: 'A',
    colorName: 'Morado',
    bg: '#A855F7',
    bgAccidental: '#7E22CE',
    border: '#D8B4FE',
    text: '#FFFFFF',
    glow: 'rgba(168, 85, 247, 0.45)',
  },
  B: {
    letter: 'B',
    latinName: 'Si',
    angloName: 'B',
    colorName: 'Rosa Cielo',
    bg: '#FF80AB',
    bgAccidental: '#BE185D',
    border: '#FBCFE8',
    text: '#220612',
    glow: 'rgba(255, 128, 171, 0.45)',
  },
};

export const ACADEMY_COLOR_LIST: AcademyColorSpec[] = [
  ACADEMY_COLORS.C,
  ACADEMY_COLORS.D,
  ACADEMY_COLORS.E,
  ACADEMY_COLORS.F,
  ACADEMY_COLORS.G,
  ACADEMY_COLORS.A,
  ACADEMY_COLORS.B,
];

export interface ChromaticNote {
  pitchClass: number; // 0..11
  latin: string;
  anglo: string;
  baseLetter: NaturalLetter;
  isAccidental: boolean;
}

// Strict unified chromatic sets:
// Latino: Do, Do#, Re, Re#, Mi, Fa, Fa#, Sol, Sol#, La, La#, Si
// Anglosajón: C, C#, D, D#, E, F, F#, G, G#, A, A#, B
export const CHROMATIC_NOTES: ChromaticNote[] = [
  { pitchClass: 0, latin: 'Do', anglo: 'C', baseLetter: 'C', isAccidental: false },
  { pitchClass: 1, latin: 'Do#', anglo: 'C#', baseLetter: 'C', isAccidental: true },
  { pitchClass: 2, latin: 'Re', anglo: 'D', baseLetter: 'D', isAccidental: false },
  { pitchClass: 3, latin: 'Re#', anglo: 'D#', baseLetter: 'D', isAccidental: true },
  { pitchClass: 4, latin: 'Mi', anglo: 'E', baseLetter: 'E', isAccidental: false },
  { pitchClass: 5, latin: 'Fa', anglo: 'F', baseLetter: 'F', isAccidental: false },
  { pitchClass: 6, latin: 'Fa#', anglo: 'F#', baseLetter: 'F', isAccidental: true },
  { pitchClass: 7, latin: 'Sol', anglo: 'G', baseLetter: 'G', isAccidental: false },
  { pitchClass: 8, latin: 'Sol#', anglo: 'G#', baseLetter: 'G', isAccidental: true },
  { pitchClass: 9, latin: 'La', anglo: 'A', baseLetter: 'A', isAccidental: false },
  { pitchClass: 10, latin: 'La#', anglo: 'A#', baseLetter: 'A', isAccidental: true },
  { pitchClass: 11, latin: 'Si', anglo: 'B', baseLetter: 'B', isAccidental: false },
];

export function getNoteDisplay(
  pitchClass: number,
  notation: NoteNotation
): { label: string; color: AcademyColorSpec; isAccidental: boolean } {
  const pc = ((pitchClass % 12) + 12) % 12;
  const note = CHROMATIC_NOTES[pc];
  const color = ACADEMY_COLORS[note.baseLetter];
  const label = notation === 'latin' ? note.latin : note.anglo;
  return { label, color, isAccidental: note.isAccidental };
}

export const ALL_BASS_STRINGS: Record<StringId, BassStringDef> = {
  G: {
    id: 'G',
    latinLabel: 'Sol',
    angloLabel: 'G',
    openMidi: 43,
    openPitchClass: 7,
    gaugePx: 1.8,
    wound: false,
  },
  D: {
    id: 'D',
    latinLabel: 'Re',
    angloLabel: 'D',
    openMidi: 38,
    openPitchClass: 2,
    gaugePx: 2.4,
    wound: true,
  },
  A: {
    id: 'A',
    latinLabel: 'La',
    angloLabel: 'A',
    openMidi: 33,
    openPitchClass: 9,
    gaugePx: 3.1,
    wound: true,
  },
  E: {
    id: 'E',
    latinLabel: 'Mi',
    angloLabel: 'E',
    openMidi: 28,
    openPitchClass: 4,
    gaugePx: 3.9,
    wound: true,
  },
  B: {
    id: 'B',
    latinLabel: 'Si',
    angloLabel: 'B',
    openMidi: 23,
    openPitchClass: 11,
    gaugePx: 4.9,
    wound: true,
  },
};

export function getStringLabel(stringId: StringId, notation: NoteNotation): string {
  const def = ALL_BASS_STRINGS[stringId];
  return notation === 'latin' ? def.latinLabel : def.angloLabel;
}

export function getOrderedStrings(
  stringCount: StringCount,
  orientation: FretboardOrientation
): BassStringDef[] {
  const standardOrder: StringId[] =
    stringCount === 5 ? ['G', 'D', 'A', 'E', 'B'] : ['G', 'D', 'A', 'E'];
  const ids = orientation === 'standard' ? standardOrder : [...standardOrder].reverse();
  return ids.map((id) => ALL_BASS_STRINGS[id]);
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Unified Degrees (Scales, Chords & Extensions):
// Latino: T, 2m, 2M, 3m, 3M, 4J, 5d, 5J, 6m, 6M, 7m, 7M, 8va, 9m, 9M, 9a, 11J, 11a, 13m, 13M
// Anglosajón: R, b2, 2, b3, 3, 4, b5, 5, b6, 6, b7, 7, 8va, b9, 9, #9, 11, #11, b13, 13
const LATIN_DEGREES = ['T', '2m', '2M', '3m', '3M', '4J', '5d', '5J', '6m', '6M', '7m', '7M'];
const ANGLO_DEGREES = ['R', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];
const ANGLO_INTERVALS = ['R', 'm2', 'M2', 'm3', 'M3', 'P4', 'b5', 'P5', 'm6', 'M6', 'm7', 'M7'];

export interface DegreeOverride {
  latin: string;
  anglo: string;
}

export type DegreeOverrideMap = Partial<Record<number, DegreeOverride>>;

const COMPOUND_DEGREES: Record<number, DegreeOverride> = {
  13: { latin: '9m', anglo: 'b9' },
  14: { latin: '9M', anglo: '9' },
  15: { latin: '9a', anglo: '#9' },
  17: { latin: '11J', anglo: '11' },
  18: { latin: '11a', anglo: '#11' },
  20: { latin: '13m', anglo: 'b13' },
  21: { latin: '13M', anglo: '13' },
};

export function getDegreeLabel(
  semitoneDiff: number,
  notation: NoteNotation,
  isOctave = false,
  overrides?: DegreeOverrideMap
): string {
  if (isOctave && (semitoneDiff === 12 || semitoneDiff % 12 === 0)) {
    return '8va';
  }
  const exactOverride = overrides?.[semitoneDiff];
  if (exactOverride) {
    return notation === 'latin' ? exactOverride.latin : exactOverride.anglo;
  }
  const compound = COMPOUND_DEGREES[semitoneDiff];
  if (compound) {
    return notation === 'latin' ? compound.latin : compound.anglo;
  }
  const mod = ((semitoneDiff % 12) + 12) % 12;
  const modOverride = overrides?.[mod];
  if (modOverride) {
    return notation === 'latin' ? modOverride.latin : modOverride.anglo;
  }
  return notation === 'latin' ? LATIN_DEGREES[mod] : ANGLO_DEGREES[mod];
}

export function getIntervalLabel(
  semitoneDiff: number,
  notation: NoteNotation,
  isOctave = false
): string {
  if (isOctave && (semitoneDiff === 12 || semitoneDiff % 12 === 0)) {
    return '8va';
  }
  const mod = ((semitoneDiff % 12) + 12) % 12;
  return notation === 'latin' ? LATIN_DEGREES[mod] : ANGLO_INTERVALS[mod];
}

export function getRootSymbol(notation: NoteNotation): string {
  return notation === 'latin' ? 'T' : 'R';
}

export function getRootTerm(notation: NoteNotation): string {
  return notation === 'latin' ? 'Tónica' : 'Root';
}

export function formatFormulaFromSemitones(
  semitones: number[],
  notation: NoteNotation,
  useIntervalQualityNames = false,
  overrides?: DegreeOverrideMap
): string {
  return semitones
    .map((s) =>
      s === 12
        ? '8va'
        : useIntervalQualityNames
        ? getIntervalLabel(s, notation, false)
        : getDegreeLabel(s, notation, false, overrides)
    )
    .join(' · ');
}

export function getNoteOctave(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export const INLAY_FRETS = new Set([3, 5, 7, 9, 12, 15]);
export const MAX_FRET = 15;
