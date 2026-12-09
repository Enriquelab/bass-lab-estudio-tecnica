import {
  ALL_BASS_STRINGS,
  DegreeOverrideMap,
  formatFormulaFromSemitones,
  getDegreeLabel,
  getNoteDisplay,
  getNoteOctave,
  getStringLabel,
  NoteNotation,
  StringCount,
  StringId,
} from './musicTheory';
import { ResolvedSequenceNote } from './patterns';

export type HarmonicFretNode = 4 | 5 | 6 | 7 | 12;
export type HarmonicViewMode = 'mapa' | 'acordes';
export type HarmonicVoiceKind =
  | 'fretted'
  | 'natural-harmonic'
  | 'artificial-harmonic';

export interface NaturalHarmonicNodeSpec {
  fret: HarmonicFretNode;
  partial: number;
  semitoneOffset: number;
  divisionLabel: string;
  intervalLabel: {
    latin: string;
    anglo: string;
  };
  shortTag: {
    latin: string;
    anglo: string;
  };
  placementNote: string;
}

export const NATURAL_HARMONIC_FRETS: HarmonicFretNode[] = [4, 5, 6, 7, 12];

export const HARMONIC_NODE_SPECS: Record<HarmonicFretNode, NaturalHarmonicNodeSpec> = {
  12: {
    fret: 12,
    partial: 2,
    semitoneOffset: 12,
    divisionLabel: '1/2',
    intervalLabel: {
      latin: 'Octava (8va · 2.º parcial)',
      anglo: 'Octave (8va · 2nd partial)',
    },
    shortTag: { latin: '8va', anglo: '8va' },
    placementNote: 'Justo sobre la varilla del traste 12. Máxima resonancia y volumen.',
  },
  7: {
    fret: 7,
    partial: 3,
    semitoneOffset: 19,
    divisionLabel: '1/3',
    intervalLabel: {
      latin: 'Octava + 5J (3.er parcial)',
      anglo: 'Octave + P5 (3rd partial)',
    },
    shortTag: { latin: '8va+5J', anglo: '8va+5' },
    placementNote: 'Justo sobre la varilla del traste 7. Produce la quinta justa una octava arriba.',
  },
  5: {
    fret: 5,
    partial: 4,
    semitoneOffset: 24,
    divisionLabel: '1/4',
    intervalLabel: {
      latin: 'Doble octava (2×8va · 4.º parcial)',
      anglo: 'Two Octaves (2×8va · 4th partial)',
    },
    shortTag: { latin: '2×8va', anglo: '2×8va' },
    placementNote: 'Justo sobre la varilla del traste 5. Misma nota que la cuerda al aire, 2 octavas arriba.',
  },
  4: {
    fret: 4,
    partial: 5,
    semitoneOffset: 28,
    divisionLabel: '1/5',
    intervalLabel: {
      latin: '2×8va + 3M (5.º parcial)',
      anglo: '2×8va + M3 (5th partial)',
    },
    shortTag: { latin: '3M', anglo: 'M3' },
    placementNote: 'Sobre la varilla del traste 4 (o ligeramente hacia el 3.9). Clave para tríadas y Maj7/Maj9.',
  },
  6: {
    fret: 6,
    partial: 7,
    semitoneOffset: 34,
    divisionLabel: '2/7',
    intervalLabel: {
      latin: '2×8va + 7m (7.º parcial)',
      anglo: '2×8va + m7 (7th partial)',
    },
    shortTag: { latin: '7m', anglo: 'b7' },
    placementNote: 'Nodo 2/7 justo antes de la varilla del traste 6 (~5.8). Aporta la 7m natural (Sahagian & Bailey).',
  },
};

export interface NaturalHarmonicNode {
  coord: string;
  stringId: StringId;
  fret: HarmonicFretNode;
  midi: number;
  pitchClass: number;
  octave: number;
  partial: number;
  semitoneOffset: number;
  spec: NaturalHarmonicNodeSpec;
}

export function isNaturalHarmonicFret(fret: number): fret is HarmonicFretNode {
  return fret === 4 || fret === 5 || fret === 6 || fret === 7 || fret === 12;
}

export function getNaturalHarmonicAt(
  stringId: StringId,
  fret: number
): NaturalHarmonicNode | null {
  if (!isNaturalHarmonicFret(fret)) return null;
  const str = ALL_BASS_STRINGS[stringId];
  const spec = HARMONIC_NODE_SPECS[fret];
  const midi = str.openMidi + spec.semitoneOffset;
  const pitchClass = ((midi % 12) + 12) % 12;
  return {
    coord: `${stringId}-${fret}`,
    stringId,
    fret,
    midi,
    pitchClass,
    octave: getNoteOctave(midi),
    partial: spec.partial,
    semitoneOffset: spec.semitoneOffset,
    spec,
  };
}

export function getAllNaturalHarmonicNodes(
  stringCount: StringCount,
  fretFilter: HarmonicFretNode | 'todos' = 'todos'
): NaturalHarmonicNode[] {
  const stringIds: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];
  const frets: HarmonicFretNode[] =
    fretFilter === 'todos' ? [12, 7, 5, 4, 6] : [fretFilter];

  const nodes: NaturalHarmonicNode[] = [];
  for (const stringId of stringIds) {
    for (const fret of frets) {
      const node = getNaturalHarmonicAt(stringId, fret);
      if (node) nodes.push(node);
    }
  }
  return nodes;
}

/**
 * Builds a musical arpeggiated playback sequence through the selected natural harmonic nodes
 * so pressing Play auditions the nodes cleanly on the fretboard in sync with audioCtx.currentTime.
 */
export function buildNaturalHarmonicMapSequence(
  stringCount: StringCount,
  fretFilter: HarmonicFretNode | 'todos',
  rootPitchClass: number
): { totalSteps: number; resolvedSteps: ResolvedSequenceNote[] } {
  const stringIds: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];

  let orderedNodes: NaturalHarmonicNode[] = [];
  if (fretFilter !== 'todos') {
    // Play across all strings on the selected node fret (low to high, then back)
    const up = stringIds
      .map((s) => getNaturalHarmonicAt(s, fretFilter))
      .filter((n): n is NaturalHarmonicNode => n !== null);
    const down = [...up].reverse().slice(1, -1);
    orderedNodes = [...up, ...down];
  } else {
    // Showcase the 5 iconic nodes across the strings in ascending harmonic richness (12 -> 7 -> 5 -> 4 -> 6)
    const showcaseCoords: [StringId, HarmonicFretNode][] =
      stringCount === 5
        ? [
            ['B', 12],
            ['E', 12],
            ['A', 7],
            ['D', 7],
            ['G', 7],
            ['D', 5],
            ['G', 5],
            ['G', 4],
          ]
        : [
            ['E', 12],
            ['A', 12],
            ['D', 7],
            ['G', 7],
            ['A', 5],
            ['D', 5],
            ['G', 4],
            ['D', 6],
          ];
    orderedNodes = showcaseCoords
      .map(([s, f]) => getNaturalHarmonicAt(s, f))
      .filter((n): n is NaturalHarmonicNode => n !== null);
  }

  const stepSpacing = 2; // eighth notes
  const totalSteps = Math.max(16, Math.ceil((orderedNodes.length * stepSpacing) / 16) * 16);

  const resolvedSteps: ResolvedSequenceNote[] = orderedNodes.map((node, idx) => ({
    step: idx * stepSpacing,
    semitone: ((node.pitchClass - rootPitchClass) + 12) % 12,
    durationSteps: 3.4, // Let harmonics ring like chimes
    velocity: 0.9,
    articulation: 'harmonic',
    stringId: node.stringId,
    fret: node.fret,
    midi: node.midi,
  }));

  return { totalSteps, resolvedSteps };
}

// ==================== HARMONIC CHORD LIBRARY (SAHAGIAN & BAILEY) ====================

export interface SignatureVoiceSpec {
  stringId: StringId;
  fret: number;
  semitone: number;
  kind: HarmonicVoiceKind;
  finger: string;
}

export interface HarmonicChordDef {
  id: string;
  latinName: string;
  angloName: string;
  shortSymbol: string;
  voicingKind: 'hybrid' | 'natural';
  defaultRoot: number; // Signature root where natural harmonics shine brightest
  recommendedRoots: number[];
  formulaSemitones: number[];
  degreeLabels?: DegreeOverrideMap;
  /** Chord tones to prioritize (excluding root 0, ordered by harmonic importance) */
  targetUpperTones: number[];
  signatureVoicing: SignatureVoiceSpec[];
  defaultBpm: number;
  description: string;
  techniqueTip: {
    latin: string;
    anglo: string;
  };
}

const HARMONIC_DEGREE_OVERRIDES: DegreeOverrideMap = {
  11: { latin: '7M', anglo: 'Maj7' },
  18: { latin: '#11', anglo: '#11' },
  6: { latin: '#11', anglo: '#11' },
};

export const HARMONIC_CHORDS: HarmonicChordDef[] = [
  {
    id: 'harm-major',
    latinName: 'Tríada Mayor con Armónicos',
    angloName: 'Major Triad with Harmonics',
    shortSymbol: 'Mayor',
    voicingKind: 'hybrid',
    defaultRoot: 7, // Sol / G
    recommendedRoots: [7, 2, 0, 9],
    formulaSemitones: [0, 4, 7],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [7, 4],
    signatureVoicing: [
      { stringId: 'E', fret: 3, semitone: 0, kind: 'fretted', finger: '1' },
      { stringId: 'D', fret: 5, semitone: 7, kind: 'natural-harmonic', finger: '◊3' },
      { stringId: 'G', fret: 4, semitone: 4, kind: 'natural-harmonic', finger: '◊2' },
    ],
    defaultBpm: 84,
    description:
      'Tónica grave pisada combinada con quinta justa y tercera mayor en armónicos naturales sobre las cuerdas superiores para un sonido abierto tipo arpa.',
    techniqueTip: {
      latin:
        'Mantén firme la Tónica pisada con el dedo 1 y roza suavemente los nodos de armónico sin presionar la cuerda contra la madera; arpegia de grave a agudo para máxima claridad.',
      anglo:
        'Hold the fretted Root firmly with finger 1 while lightly touching the upper harmonic nodes right above the fretwire; arpeggiate low-to-high for bell-like sustain.',
    },
  },
  {
    id: 'harm-minor',
    latinName: 'Tríada Menor con Armónicos',
    angloName: 'Minor Triad with Harmonics',
    shortSymbol: 'm',
    voicingKind: 'hybrid',
    defaultRoot: 2, // Re / D
    recommendedRoots: [2, 9, 4],
    formulaSemitones: [0, 3, 7],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [7, 3],
    signatureVoicing: [
      { stringId: 'A', fret: 5, semitone: 0, kind: 'fretted', finger: '1' },
      { stringId: 'D', fret: 7, semitone: 7, kind: 'natural-harmonic', finger: '◊4' },
      { stringId: 'G', fret: 6, semitone: 3, kind: 'natural-harmonic', finger: '◊2' },
    ],
    defaultBpm: 80,
    description:
      'Color menor cristalino que aprovecha el 3.er parcial (traste 7) y el 7.º parcial (traste 6, estilo Sahagian) sobre una fundamental pisada.',
    techniqueTip: {
      latin:
        'En el nodo del traste 6 coloca el dedo justo antes de la varilla metálica (punto 2/7 de la cuerda) y pulsa cerca del puente para hacer cantar la tercera menor.',
      anglo:
        'For the 6th-fret harmonic, touch just behind the fretwire (2/7 node) and pluck closer to the bridge pickup so the minor 3rd speaks cleanly.',
    },
  },
  {
    id: 'harm-maj7',
    latinName: 'Acorde Maj7 Híbrido (Sahagian)',
    angloName: 'Hybrid Maj7 Chord (Sahagian)',
    shortSymbol: 'Maj7',
    voicingKind: 'hybrid',
    defaultRoot: 7, // Sol / G
    recommendedRoots: [7, 0, 2],
    formulaSemitones: [0, 4, 7, 11],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [7, 11, 4],
    signatureVoicing: [
      { stringId: 'E', fret: 3, semitone: 0, kind: 'fretted', finger: '1' },
      { stringId: 'A', fret: 5, semitone: 7, kind: 'fretted', finger: '3' },
      { stringId: 'D', fret: 4, semitone: 11, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'G', fret: 4, semitone: 4, kind: 'natural-harmonic', finger: '◊2' },
    ],
    defaultBpm: 78,
    description:
      'Voicing híbrido clásico de cuatro cuerdas: Tónica y 5J pisadas en registro grave sosteniendo el brillo de la 7M y la 3M en armónicos del traste 4.',
    techniqueTip: {
      latin:
        'Puedes tocar las dos notas graves juntas y rozar los armónicos del traste 4 en un ligero arpegio ascendente para evitar mutear accidentalmente la cuerda inferior.',
      anglo:
        'Anchor the two fretted bass voices cleanly, then roll gently across the 4th-fret harmonics in an ascending arpeggio so every voice rings out.',
    },
  },
  {
    id: 'harm-maj9',
    latinName: 'Acorde Maj9 Híbrido (3 Armónicos)',
    angloName: 'Hybrid Maj9 Chord (3 Harmonics)',
    shortSymbol: 'Maj9',
    voicingKind: 'hybrid',
    defaultRoot: 7, // Sol / G
    recommendedRoots: [7, 0, 2],
    formulaSemitones: [0, 4, 11, 14],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [14, 11, 4],
    signatureVoicing: [
      { stringId: 'E', fret: 3, semitone: 0, kind: 'fretted', finger: '1' },
      { stringId: 'A', fret: 5, semitone: 14, kind: 'natural-harmonic', finger: '◊3' },
      { stringId: 'D', fret: 4, semitone: 11, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'G', fret: 4, semitone: 4, kind: 'natural-harmonic', finger: '◊2' },
    ],
    defaultBpm: 74,
    description:
      'Uno de los recursos más exuberantes de Barry Sahagian: una sola nota pisada en el bajo abre tres armónicos naturales simultáneos (9M, 7M y 3M).',
    techniqueTip: {
      latin:
        'Toca primero la Tónica pisada (traste 3) y mientras resuena, libera la mano para rozar los nodos en trastes 5 y 4; el efecto armónico llena todo el espectro como un teclado.',
      anglo:
        'Strike the fretted Root first and let it ring as you float across the 5th and 4th-fret harmonic nodes—creating a lush synth-pad harmonic bloom.',
    },
  },
  {
    id: 'harm-maj9-sharp11',
    latinName: 'Acorde Maj9#11 Lidio (Bailey / Extremes)',
    angloName: 'Lydian Maj9#11 Chord (Bailey / Extremes)',
    shortSymbol: 'Maj9#11',
    voicingKind: 'hybrid',
    defaultRoot: 7, // Sol / G
    recommendedRoots: [7, 0, 5],
    formulaSemitones: [0, 4, 11, 14, 18],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [18, 11, 4, 14],
    signatureVoicing: [
      { stringId: 'E', fret: 3, semitone: 0, kind: 'fretted', finger: '1' },
      { stringId: 'A', fret: 4, semitone: 18, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'D', fret: 4, semitone: 11, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'G', fret: 4, semitone: 4, kind: 'natural-harmonic', finger: '◊2' },
    ],
    defaultBpm: 72,
    description:
      'Voicing lidio de firma al estilo Steve Bailey: fundamental grave pisada con cejilla ligera de armónicos en el traste 4 revelando #11, 7M y 3M.',
    techniqueTip: {
      latin:
        'Pisa la fundamental con dedo 1 y apoya suavemente el dedo 2 plano sobre la varilla del traste 4 en las cuerdas La, Re y Sol para hacer florecer la #11 lidia.',
      anglo:
        'Fret the low Root with finger 1 and lay finger 2 feather-light across the 4th fretwire on A, D, and G strings to unlock the shimmering Lydian #11.',
    },
  },
  {
    id: 'harm-13',
    latinName: 'Acorde Dominante 13 con Armónicos',
    angloName: 'Dominant 13 Harmonic Chord',
    shortSymbol: '13',
    voicingKind: 'hybrid',
    defaultRoot: 9, // La / A
    recommendedRoots: [9, 2, 7],
    formulaSemitones: [0, 10, 14, 21],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [10, 21, 14],
    signatureVoicing: [
      { stringId: 'E', fret: 5, semitone: 0, kind: 'fretted', finger: '2' },
      { stringId: 'A', fret: 6, semitone: 10, kind: 'natural-harmonic', finger: '◊3' },
      { stringId: 'D', fret: 4, semitone: 21, kind: 'natural-harmonic', finger: '◊1' },
      { stringId: 'G', fret: 4, semitone: 14, kind: 'natural-harmonic', finger: '◊1' },
    ],
    defaultBpm: 82,
    description:
      'Acorde dominante sofisticado de jazz/fusión: Tónica pisada con 7m (nodo traste 6), 13M y 9M resonando en armónicos naturales superiores.',
    techniqueTip: {
      latin:
        'Arpegia este acorde con calma (E → A → D → G): el contraste entre el 7.º parcial en traste 6 (7m) y los 5.ºs parciales en traste 4 (13M y 9M) genera un color jazzístico único.',
      anglo:
        'Arpeggiate calmly (E → A → D → G): pairing the 6th-fret 7th partial (b7) with 4th-fret 5th partials (13 and 9) delivers effortless jazz-fusion tension.',
    },
  },
  {
    id: 'harm-sus4',
    latinName: 'Acorde 7sus4 (Armónicos Naturales)',
    angloName: '7sus4 Chord (Natural Harmonics)',
    shortSymbol: '7sus4',
    voicingKind: 'natural',
    defaultRoot: 4, // Mi / E
    recommendedRoots: [4, 9, 11, 2],
    formulaSemitones: [0, 5, 7, 10],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [5, 10, 7],
    signatureVoicing: [
      { stringId: 'E', fret: 12, semitone: 0, kind: 'natural-harmonic', finger: '◊4' },
      { stringId: 'A', fret: 5, semitone: 5, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'D', fret: 5, semitone: 10, kind: 'natural-harmonic', finger: '◊2' },
      { stringId: 'G', fret: 4, semitone: 7, kind: 'natural-harmonic', finger: '◊1' },
    ],
    defaultBpm: 76,
    description:
      'Acorde suspendido 100% de armónicos naturales: Tónica en el nodo del traste 12, cuarta y séptima menor en traste 5 y quinta justa en traste 4.',
    techniqueTip: {
      latin:
        'Pulsa primero la Tónica en traste 12 y desplaza rápido la mano al bloque de trastes 5 y 4 para arpegiar las tres cuerdas superiores mientras sigue vibrando el grave.',
      anglo:
        'Strike the 12th-fret Root harmonic first, then glide smoothly down to frets 5 and 4 to arpeggiate the suspended upper bells while the bass note blooms.',
    },
  },
  {
    id: 'harm-m11-natural',
    latinName: 'Acorde m11 (Armónicos Naturales Puros)',
    angloName: 'm11 Chord (Pure Natural Harmonics)',
    shortSymbol: 'm11',
    voicingKind: 'natural',
    defaultRoot: 4, // Mi / E
    recommendedRoots: [4, 9, 11],
    formulaSemitones: [0, 3, 10, 17],
    degreeLabels: HARMONIC_DEGREE_OVERRIDES,
    targetUpperTones: [17, 10, 3],
    signatureVoicing: [
      { stringId: 'E', fret: 12, semitone: 0, kind: 'natural-harmonic', finger: '◊4' },
      { stringId: 'A', fret: 5, semitone: 17, kind: 'natural-harmonic', finger: '◊1' },
      { stringId: 'D', fret: 5, semitone: 10, kind: 'natural-harmonic', finger: '◊1' },
      { stringId: 'G', fret: 5, semitone: 3, kind: 'natural-harmonic', finger: '◊1' },
    ],
    defaultBpm: 74,
    description:
      'El clásico acorde cuartal de armónicos puros popularizado por Jaco Pastorius, Barry Sahagian y Steve Bailey: 4 cuerdas en los nodos de traste 12 y traste 5.',
    techniqueTip: {
      latin:
        'Toca el armónico de traste 12 en la 4.ª cuerda y haz una barra ligerísima en el traste 5 sobre La, Re y Sol retirando el dedo al instante para escuchar el acorde m11 completo.',
      anglo:
        'Ring the 12th-fret harmonic on the E string, then lightly barre the 5th fretwire across A, D, and G and lift immediately for an effortless ringing m11 chord.',
    },
  },
];

export interface ResolvedHarmonicVoice {
  coord: string;
  stringId: StringId;
  fret: number;
  midi: number;
  pitchClass: number;
  octave: number;
  semitone: number;
  degreeLabel: string;
  noteLabel: string;
  kind: HarmonicVoiceKind;
  fingerLabel: string;
  partial?: number;
  artificialTouchFret?: number;
}

export interface ResolvedHarmonicChord {
  chord: HarmonicChordDef;
  rootPitchClass: number;
  chordTitle: string;
  formulaDisplay: string;
  voices: ResolvedHarmonicVoice[];
  resolvedSteps: ResolvedSequenceNote[];
  totalSteps: number;
  naturalHarmonicCount: number;
  frettedCount: number;
  artificialCount: number;
  fingeringSummary: string;
  isSignatureKey: boolean;
}

const STRING_ORDER_LOW_TO_HIGH_4: StringId[] = ['E', 'A', 'D', 'G'];
const STRING_ORDER_LOW_TO_HIGH_5: StringId[] = ['B', 'E', 'A', 'D', 'G'];
const NODE_PRIORITY_FRETS: HarmonicFretNode[] = [12, 7, 5, 4, 6];

function buildVoiceObject(
  stringId: StringId,
  fret: number,
  semitone: number,
  kind: HarmonicVoiceKind,
  fingerLabel: string,
  notation: NoteNotation,
  degreeLabels?: DegreeOverrideMap
): ResolvedHarmonicVoice {
  const str = ALL_BASS_STRINGS[stringId];
  let midi = str.openMidi + fret;
  let partial: number | undefined;
  let artificialTouchFret: number | undefined;

  if (kind === 'natural-harmonic' && isNaturalHarmonicFret(fret)) {
    const spec = HARMONIC_NODE_SPECS[fret];
    midi = str.openMidi + spec.semitoneOffset;
    partial = spec.partial;
  } else if (kind === 'artificial-harmonic') {
    midi = str.openMidi + fret + 12; // +12 artificial octave harmonic
    partial = 2;
    artificialTouchFret = fret + 12;
  }

  const pitchClass = ((midi % 12) + 12) % 12;
  const noteDisp = getNoteDisplay(pitchClass, notation);
  const degreeLabel = getDegreeLabel(semitone, notation, false, degreeLabels);

  return {
    coord: `${stringId}-${fret}`,
    stringId,
    fret,
    midi,
    pitchClass,
    octave: getNoteOctave(midi),
    semitone,
    degreeLabel,
    noteLabel: noteDisp.label,
    kind,
    fingerLabel,
    partial,
    artificialTouchFret,
  };
}

/**
 * Resolves any harmonic chord in the library for ANY chosen tonic (0..11) and 4 or 5 strings.
 * - On the chord's signature tonic, uses the exact Barry Sahagian / Steve Bailey voicing.
 * - On any transposed tonic, searches for genuine open-string natural harmonics (frets 4,5,6,7,12)
 *   on distinct upper strings above a comfortable bass root, gracefully falling back to artificial
 *   harmonics (+12) when a required color tone doesn't exist as a natural harmonic on the remaining strings.
 */
export function resolveHarmonicChord(
  chord: HarmonicChordDef,
  rootPitchClass: number,
  stringCount: StringCount,
  notation: NoteNotation
): ResolvedHarmonicChord {
  const isSignatureKey = rootPitchClass === chord.defaultRoot;
  let voices: ResolvedHarmonicVoice[] = [];

  if (isSignatureKey) {
    voices = chord.signatureVoicing.map((v) =>
      buildVoiceObject(
        v.stringId,
        v.fret,
        v.semitone,
        v.kind,
        v.finger,
        notation,
        chord.degreeLabels
      )
    );
  } else {
    const stringsLowToHigh =
      stringCount === 5 ? STRING_ORDER_LOW_TO_HIGH_5 : STRING_ORDER_LOW_TO_HIGH_4;

    // 1. Place bass Root (prefer natural harmonic at fret 12 on B/E/A if chord is 'natural' and matches)
    const bassCandidates: StringId[] =
      stringCount === 5 ? ['B', 'E', 'A'] : ['E', 'A'];
    let rootString: StringId = bassCandidates[0];
    let rootFret = 0;
    let rootKind: HarmonicVoiceKind = 'fretted';

    const naturalBassMatch = bassCandidates.find(
      (sId) => ALL_BASS_STRINGS[sId].openPitchClass === rootPitchClass
    );
    if (chord.voicingKind === 'natural' && naturalBassMatch) {
      rootString = naturalBassMatch;
      rootFret = 12;
      rootKind = 'natural-harmonic';
    } else {
      // Pick fretted bass root closest to frets 2..7 for comfortable reach to upper harmonics (4..7)
      let bestScore = Number.POSITIVE_INFINITY;
      for (const sId of bassCandidates) {
        const str = ALL_BASS_STRINGS[sId];
        const fret = ((rootPitchClass - str.openPitchClass) + 12) % 12;
        if (fret <= 10) {
          const distFromSweetSpot = Math.abs(fret - 4.5);
          const stringBonus = sId === 'E' ? 0 : sId === 'A' ? 0.8 : 1.1;
          const score = distFromSweetSpot + stringBonus;
          if (score < bestScore) {
            bestScore = score;
            rootString = sId;
            rootFret = fret;
            rootKind = 'fretted';
          }
        }
      }
    }

    voices.push(
      buildVoiceObject(
        rootString,
        rootFret,
        0,
        rootKind,
        rootKind === 'natural-harmonic' ? '◊4' : rootFret === 0 ? '0' : '1',
        notation,
        chord.degreeLabels
      )
    );

    // 2. Remaining upper strings above the root string
    const rootIdx = stringsLowToHigh.indexOf(rootString);
    const upperStrings = stringsLowToHigh.slice(rootIdx + 1);
    const usedStrings = new Set<StringId>([rootString]);
    const assignedTones = new Set<number>([0]);

    // First pass: assign genuine natural harmonics (frets 4, 5, 6, 7, 12) matching target chord tones
    for (const targetSemi of chord.targetUpperTones) {
      if (usedStrings.size >= stringsLowToHigh.length) break;
      const targetPc = (rootPitchClass + (targetSemi % 12)) % 12;

      let bestMatch: {
        stringId: StringId;
        fret: HarmonicFretNode;
        score: number;
      } | null = null;

      for (const sId of upperStrings) {
        if (usedStrings.has(sId)) continue;
        for (const hFret of NODE_PRIORITY_FRETS) {
          const node = getNaturalHarmonicAt(sId, hFret);
          if (!node || node.pitchClass !== targetPc) continue;
          const distPenalty =
            rootKind === 'fretted' ? Math.abs(hFret - rootFret) * 0.6 : 0;
          const sixthPenalty = hFret === 6 ? 1.4 : 0;
          const twelvePenalty = hFret === 12 && rootKind === 'fretted' && rootFret <= 5 ? 2.5 : 0;
          const score = distPenalty + sixthPenalty + twelvePenalty;
          if (!bestMatch || score < bestMatch.score) {
            bestMatch = { stringId: sId, fret: hFret, score };
          }
        }
      }

      if (bestMatch) {
        usedStrings.add(bestMatch.stringId);
        assignedTones.add(targetSemi);
        voices.push(
          buildVoiceObject(
            bestMatch.stringId,
            bestMatch.fret,
            targetSemi,
            'natural-harmonic',
            `◊${bestMatch.fret}`,
            notation,
            chord.degreeLabels
          )
        );
      }
    }

    // Second pass: any remaining essential upper tones -> place cleanly as Artificial Harmonic (+12)
    // on an unused upper string near the root's hand zone (Steve Bailey technique!)
    for (const targetSemi of chord.targetUpperTones) {
      if (assignedTones.has(targetSemi)) continue;
      const availableUpper = upperStrings.filter((s) => !usedStrings.has(s));
      if (availableUpper.length === 0) break;
      const targetPc = (rootPitchClass + (targetSemi % 12)) % 12;

      let bestArt: { stringId: StringId; fret: number; dist: number } | null = null;
      for (const sId of availableUpper) {
        const str = ALL_BASS_STRINGS[sId];
        const fBase = ((targetPc - str.openPitchClass) + 12) % 12;
        const candidates = fBase <= 3 ? [fBase, fBase + 12] : [fBase];
        for (const cand of candidates) {
          if (cand > 12) continue;
          const dist = Math.abs(cand - Math.max(2, rootFret));
          if (!bestArt || dist < bestArt.dist) {
            bestArt = { stringId: sId, fret: cand, dist };
          }
        }
      }

      if (bestArt) {
        usedStrings.add(bestArt.stringId);
        assignedTones.add(targetSemi);
        voices.push(
          buildVoiceObject(
            bestArt.stringId,
            bestArt.fret,
            targetSemi,
            'artificial-harmonic',
            '+12',
            notation,
            chord.degreeLabels
          )
        );
      }
    }

    // Sort voices low-to-high by string order for musical arpeggiation
    voices.sort(
      (a, b) =>
        stringsLowToHigh.indexOf(a.stringId) - stringsLowToHigh.indexOf(b.stringId)
    );
  }

  // Build synchronized arpeggio playback sequence (low -> high -> shimmer back)
  const resolvedSteps: ResolvedSequenceNote[] = [];
  const voiceCount = voices.length;
  const totalSteps = 16;

  if (voiceCount > 0) {
    // 1 bar of expressive ringing arpeggio (0, 2, 4, 6... then echo upper voices)
    const arpeggioOrder: ResolvedHarmonicVoice[] =
      voiceCount >= 4
        ? [voices[0], voices[1], voices[2], voices[3], voices[2], voices[3], voices[1], voices[2]]
        : voiceCount === 3
        ? [voices[0], voices[1], voices[2], voices[1], voices[0], voices[1], voices[2], voices[1]]
        : [voices[0], voices[voiceCount - 1]];

    arpeggioOrder.forEach((v, idx) => {
      const step = idx * 2;
      if (step < totalSteps) {
        resolvedSteps.push({
          step,
          semitone: v.semitone,
          durationSteps: v.kind === 'fretted' ? 5.5 : 4.2,
          velocity: idx === 0 ? 0.96 : 0.88,
          articulation: v.kind === 'fretted' ? 'finger' : 'harmonic',
          stringId: v.stringId,
          fret: v.fret,
          midi: v.midi,
        });
      }
    });
  }

  const rootDisplay = getNoteDisplay(rootPitchClass, notation);
  const chordTitle = `${rootDisplay.label} ${chord.shortSymbol}`;
  const formulaDisplay = formatFormulaFromSemitones(
    chord.formulaSemitones,
    notation,
    false,
    chord.degreeLabels
  );

  const naturalHarmonicCount = voices.filter((v) => v.kind === 'natural-harmonic').length;
  const frettedCount = voices.filter((v) => v.kind === 'fretted').length;
  const artificialCount = voices.filter((v) => v.kind === 'artificial-harmonic').length;

  const fingeringSummary = voices
    .map(
      (v) =>
        `${getStringLabel(v.stringId, notation)}:${v.fret}${
          v.kind === 'natural-harmonic'
            ? '◊'
            : v.kind === 'artificial-harmonic'
            ? '+12'
            : ''
        }`
    )
    .join(' · ');

  return {
    chord,
    rootPitchClass,
    chordTitle,
    formulaDisplay,
    voices,
    resolvedSteps,
    totalSteps,
    naturalHarmonicCount,
    frettedCount,
    artificialCount,
    fingeringSummary,
    isSignatureKey,
  };
}

/**
 * Computes a live practical Steve Bailey artificial harmonic reference (+12 & +17 frets)
 * for the currently selected root note on the E or A string.
 */
export function getArtificialHarmonicGuide(
  rootPitchClass: number,
  notation: NoteNotation
): {
  stringLabel: string;
  frettedFret: number;
  rootNoteLabel: string;
  octaveTouchFret: number;
  octaveNoteLabel: string;
  fifthTouchFret: number;
  fifthNoteLabel: string;
} {
  // Use A string if fret is 0..7, else E string
  const aFret = ((rootPitchClass - ALL_BASS_STRINGS.A.openPitchClass) + 12) % 12;
  const useA = aFret >= 1 && aFret <= 7;
  const str = useA ? ALL_BASS_STRINGS.A : ALL_BASS_STRINGS.E;
  const frettedFret = ((rootPitchClass - str.openPitchClass) + 12) % 12;
  const baseMidi = str.openMidi + frettedFret;

  const rootDisp = getNoteDisplay(rootPitchClass, notation);
  const fifthPc = (rootPitchClass + 7) % 12;
  const fifthDisp = getNoteDisplay(fifthPc, notation);

  return {
    stringLabel: getStringLabel(str.id, notation),
    frettedFret,
    rootNoteLabel: `${rootDisp.label}${getNoteOctave(baseMidi)}`,
    octaveTouchFret: frettedFret + 12,
    octaveNoteLabel: `${rootDisp.label}${getNoteOctave(baseMidi + 12)}`,
    fifthTouchFret: frettedFret + 17,
    fifthNoteLabel: `${fifthDisp.label}${getNoteOctave(baseMidi + 19)}`,
  };
}
