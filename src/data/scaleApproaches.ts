import {
  ALL_BASS_STRINGS,
  getStringLabel,
  MAX_FRET,
  NoteNotation,
  StringCount,
  StringId,
} from './musicTheory';
import { BassPattern, ResolvedSequenceNote } from './patterns';

export type ScaleApproachId =
  | 'finger-2'
  | 'finger-1'
  | 'finger-4'
  | '3nps'
  | 'blocks-7modes'
  | 'horizontal';

export type ScaleApproachGroup = 'cerradas' | 'extendidas';

export interface ScaleApproachMeta {
  id: ScaleApproachId;
  group: ScaleApproachGroup;
  label: string;
  shortLabel: string;
  tagline: string;
  whenToUse: string;
}

export const SCALE_APPROACHES: ScaleApproachMeta[] = [
  // Digitaciones cerradas (por octava — bloque de 4 trastes)
  {
    id: 'finger-2',
    group: 'cerradas',
    label: 'Dedo 2 (Medio)',
    shortLabel: 'Dedo 2',
    tagline: 'Bloque cerrado estándar de 4 trastes',
    whenToUse:
      'Posición base cómoda y equilibrada: inicia la tónica con el dedo medio (2) para cubrir toda la octava sin abrir la mano más allá de 4 trastes.',
  },
  {
    id: 'finger-1',
    group: 'cerradas',
    label: 'Dedo 1 (Índice)',
    shortLabel: 'Dedo 1',
    tagline: 'Avance hacia trastes agudos',
    whenToUse:
      'Arranca la tónica con el índice (1) cuando quieras extenderte hacia trastes más agudos o enlazar con una segunda octava sin mover toda la mano.',
  },
  {
    id: 'finger-4',
    group: 'cerradas',
    label: 'Dedo 4 (Meñique)',
    shortLabel: 'Dedo 4',
    tagline: 'Retroceso hacia el clavijero',
    whenToUse:
      'Empieza con el meñique (4) para desplazarte hacia atrás (hacia el clavijero); ideal en zonas altas del mástil o para evitar cambios de posición bruscos.',
  },

  // Formas extendidas en el mástil
  {
    id: '3nps',
    group: 'extendidas',
    label: '3 notas por cuerda (3NPS)',
    shortLabel: '3NPS',
    tagline: 'Cruce diagonal fluido',
    whenToUse:
      'Agrupa 3 notas consecutivas por cuerda con un desplazamiento diagonal uniforme. Perfecto para ganar velocidad, legato, fraseo moderno y fluidez entre octavas.',
  },
  {
    id: 'blocks-7modes',
    group: 'extendidas',
    label: 'Bloques de posición (7 modos)',
    shortLabel: 'Bloques (7 modos)',
    tagline: 'Zona vertical completa en el mástil',
    whenToUse:
      'Agrupa todas las notas disponibles de la escala en un bloque vertical del mástil: cubre casi 2 octavas en 4 cuerdas y alcanza 2 octavas completas en 5 cuerdas sin cambiar de traste.',
  },
  {
    id: 'horizontal',
    group: 'extendidas',
    label: '1 o 2 cuerdas (Horizontal)',
    shortLabel: 'Horizontal (1–2 cdas)',
    tagline: 'Recorrido lineal para grooves y slides',
    whenToUse:
      'Recorre la escala de forma lineal o diagonal sobre 1 o 2 cuerdas contiguas. Ideal para líneas cantables, arreglos melódicos, grooves y conectar posiciones con slides.',
  },
];

export function getScaleApproachMeta(id: ScaleApproachId): ScaleApproachMeta {
  return SCALE_APPROACHES.find((a) => a.id === id) ?? SCALE_APPROACHES[0];
}

export interface ScaleApproachResolution {
  approachId: ScaleApproachId;
  anchorString: StringId;
  anchorFret: number;
  boxMinFret: number;
  /** Map keyed by `${stringId}-${fret}` -> exact finger string ('0'|'1'|'2'|'3'|'4') */
  highlightedFingers: Map<string, string>;
  /** Exact sequence steps resolved along the chosen approach */
  resolvedSteps: ResolvedSequenceNote[];
  /** Readable string-by-string finger pattern summary (e.g., "Mi: 2-4 · La: 1-2-4 · Re: 1-3-4") */
  fingeringSummary: string;
  /** Fret range covered by the active approach (e.g. "Trastes 4–7") */
  fretSpanLabel: string;
  /** Approximate octave coverage note */
  rangeNote: string;
}

function fingerInWindow(fret: number, windowMin: number): string {
  if (fret === 0) return '0';
  const rel = fret - windowMin + 1;
  if (rel <= 1) return '1';
  if (rel === 2) return '2';
  if (rel === 3) return '3';
  return '4';
}

function assignThreeNoteFingers(frets: number[]): string[] {
  if (frets.length === 0) return [];
  if (frets.length === 1) return [frets[0] === 0 ? '0' : '1'];
  if (frets.length === 2) {
    const gap = frets[1] - frets[0];
    if (frets[0] === 0) return ['0', gap <= 2 ? String(Math.max(1, gap)) : '3'];
    return ['1', gap === 1 ? '2' : gap === 2 ? '3' : '4'];
  }
  const [f0, f1, f2] = frets;
  if (f0 === 0) {
    return ['0', f1 <= 2 ? String(f1) : '2', f2 <= 4 ? String(Math.min(4, f2)) : '4'];
  }
  const d1 = f1 - f0;
  const d2 = f2 - f0;
  // Classic bass 3NPS ergonomics:
  // Whole-Whole (0,2,4) -> 1-2-4 (micro-shift)
  // Half-Whole (0,1,3) -> 1-2-4
  // Whole-Half (0,2,3) -> 1-3-4
  // Half-Half (0,1,2) -> 1-2-3
  if (d2 <= 2) return ['1', '2', '3'];
  if (d1 === 1) return ['1', '2', '4'];
  if (d1 === 2 && d2 === 3) return ['1', '3', '4'];
  return ['1', '2', '4'];
}

function chooseAnchor(
  rootPitchClass: number,
  stringCount: StringCount,
  minFretRequired: number,
  maxFretPreferred: number
): { stringId: StringId; fret: number; midi: number } {
  const lowCandidates: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A'] : ['E', 'A', 'D'];

  // First pass: find the lowest string whose root fret is within [minFretRequired, maxFretPreferred]
  for (const sId of lowCandidates) {
    const def = ALL_BASS_STRINGS[sId];
    const fret = ((rootPitchClass - def.openPitchClass) + 12) % 12;
    if (fret >= minFretRequired && fret <= maxFretPreferred) {
      return { stringId: sId, fret, midi: def.openMidi + fret };
    }
  }

  // Second pass: allow +12 octave on the lowest string if still <= 12
  for (const sId of lowCandidates) {
    const def = ALL_BASS_STRINGS[sId];
    const fret = ((rootPitchClass - def.openPitchClass) + 12) % 12;
    if (fret + 12 >= minFretRequired && fret + 12 <= 13) {
      return { stringId: sId, fret: fret + 12, midi: def.openMidi + fret + 12 };
    }
  }

  // Fallback
  const fallbackStr: StringId = stringCount === 5 ? 'B' : 'E';
  const def = ALL_BASS_STRINGS[fallbackStr];
  const fret = ((rootPitchClass - def.openPitchClass) + 12) % 12;
  return { stringId: fallbackStr, fret, midi: def.openMidi + fret };
}

export function resolveScaleApproach(
  pattern: BassPattern,
  rootPitchClass: number,
  stringCount: StringCount,
  approachId: ScaleApproachId,
  notation: NoteNotation,
  overrideAnchor?: { stringId: StringId; fret: number } | null
): ScaleApproachResolution {
  const activeStringIds: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];
  const scalePitchClasses = new Set(
    pattern.intervals.map((iv) => (rootPitchClass + iv) % 12)
  );
  const highlightedFingers = new Map<string, string>();
  const coordsByMidi = new Map<number, { stringId: StringId; fret: number }>();

  const validOverride =
    overrideAnchor &&
    activeStringIds.includes(overrideAnchor.stringId) &&
    overrideAnchor.fret >= 0 &&
    overrideAnchor.fret <= MAX_FRET
      ? {
          stringId: overrideAnchor.stringId,
          fret: overrideAnchor.fret,
          midi: ALL_BASS_STRINGS[overrideAnchor.stringId].openMidi + overrideAnchor.fret,
        }
      : null;

  let anchorString: StringId = stringCount === 5 ? 'B' : 'E';
  let anchorFret = 0;
  let anchorMidi = 28;
  let boxMinFret = 1;
  let rangeNote = '1 octava';

  if (approachId === 'finger-2' || approachId === 'finger-1' || approachId === 'finger-4') {
    const minAnchor =
      approachId === 'finger-4' ? 3 : approachId === 'finger-2' ? 1 : 0;
    const maxAnchor =
      approachId === 'finger-1' ? 8 : approachId === 'finger-2' ? 9 : 11;
    const anchor =
      validOverride ??
      chooseAnchor(rootPitchClass, stringCount, minAnchor, maxAnchor);
    anchorString = anchor.stringId;
    anchorFret = anchor.fret;
    anchorMidi = anchor.midi;

    // 4-fret closed box bounds
    let winMin: number;
    let winMax: number;
    if (approachId === 'finger-2') {
      winMin = Math.max(0, anchorFret - 1);
      winMax = Math.min(MAX_FRET, winMin + 3);
      boxMinFret = Math.max(1, winMin);
    } else if (approachId === 'finger-1') {
      winMin = anchorFret;
      winMax = Math.min(MAX_FRET, anchorFret + 4); // finger 1..4 + occasional 1-fret reach
      boxMinFret = Math.max(1, anchorFret);
    } else {
      // finger-4: move backward toward headstock
      winMin = Math.max(0, anchorFret - 3);
      winMax = anchorFret;
      boxMinFret = Math.max(1, winMin);
    }

    const startStrIdx = activeStringIds.indexOf(anchorString);
    const candidateStrings = activeStringIds.slice(startStrIdx);

    // Resolve each degree in the 1-octave scale strictly inside the closed hand window
    for (const semi of pattern.formulaSemitones) {
      const targetMidi = anchorMidi + semi;
      let best: { stringId: StringId; fret: number; cost: number } | null = null;

      for (const sId of candidateStrings) {
        const fret = targetMidi - ALL_BASS_STRINGS[sId].openMidi;
        if (fret < 0 || fret > MAX_FRET) continue;

        let cost = 0;
        if (fret >= winMin && fret <= winMax) {
          // Strongly prefer notes strictly inside the 4-fret hand window
          if (approachId === 'finger-2') {
            cost = Math.abs(fret - (winMin + 1.5)) * 0.5;
          } else if (approachId === 'finger-1') {
            cost = (fret - winMin) * 0.45;
            if (fret === winMin + 4) cost += 1.4; // slight penalty for 5th-fret stretch
          } else {
            cost = (winMax - fret) * 0.45;
          }
        } else {
          const outsideDist = fret < winMin ? winMin - fret : fret - winMax;
          cost = 20 + outsideDist * 5;
        }

        if (semi === 0 && sId === anchorString) {
          cost -= 5;
        }

        if (!best || cost < best.cost) {
          best = { stringId: sId, fret, cost };
        }
      }

      if (best) {
        coordsByMidi.set(targetMidi, { stringId: best.stringId, fret: best.fret });
        const finger =
          semi === 0 && best.fret > 0
            ? approachId === 'finger-2'
              ? '2'
              : approachId === 'finger-1'
              ? '1'
              : '4'
            : fingerInWindow(best.fret, boxMinFret);
        highlightedFingers.set(`${best.stringId}-${best.fret}`, finger);
      }
    }

    rangeNote = '1 octava · bloque de 4 trastes';
  } else if (approachId === '3nps') {
    const anchor = validOverride ?? chooseAnchor(rootPitchClass, stringCount, 1, 7);
    anchorString = anchor.stringId;
    anchorFret = anchor.fret;
    anchorMidi = anchor.midi;
    boxMinFret = Math.max(1, anchorFret);

    const startStrIdx = activeStringIds.indexOf(anchorString);
    const usableStrings = activeStringIds.slice(startStrIdx);

    // Build ascending multi-octave scale MIDI list from anchorMidi
    const baseOffsets = [...pattern.intervals].sort((a, b) => a - b);
    const ascendingMidis: number[] = [];
    for (let oct = 0; oct < 3; oct++) {
      for (const iv of baseOffsets) {
        const m = anchorMidi + oct * 12 + iv;
        if (m <= ALL_BASS_STRINGS.G.openMidi + MAX_FRET) {
          ascendingMidis.push(m);
        }
      }
    }

    let noteCursor = 0;
    for (let i = 0; i < usableStrings.length; i++) {
      const sId = usableStrings[i];
      const openMidi = ALL_BASS_STRINGS[sId].openMidi;
      const fretsOnString: number[] = [];
      const midisOnString: number[] = [];

      while (fretsOnString.length < 3 && noteCursor < ascendingMidis.length) {
        const m = ascendingMidis[noteCursor];
        const f = m - openMidi;
        if (f < 0) {
          noteCursor++;
          continue;
        }
        if (f > MAX_FRET) break;
        // Avoid impossible >5 fret stretch on one string (for wide pentatonic/hirajoshi intervals, cap at 2 notes on that string)
        if (fretsOnString.length > 0 && f - fretsOnString[0] > 5) {
          break;
        }
        fretsOnString.push(f);
        midisOnString.push(m);
        noteCursor++;
      }

      const fingers = assignThreeNoteFingers(fretsOnString);
      fretsOnString.forEach((f, idx) => {
        highlightedFingers.set(`${sId}-${f}`, fingers[idx]);
        coordsByMidi.set(midisOnString[idx], { stringId: sId, fret: f });
      });
    }

    rangeNote =
      stringCount === 5
        ? 'Diagonal 3NPS · hasta 2 octavas'
        : 'Diagonal 3NPS · cruce fluido';
  } else if (approachId === 'blocks-7modes') {
    const anchor = validOverride ?? chooseAnchor(rootPitchClass, stringCount, 1, 9);
    anchorString = anchor.stringId;
    anchorFret = anchor.fret;
    anchorMidi = anchor.midi;

    // Vertical 5-fret position block across ALL strings centered around the chosen position
    const blockMin = Math.max(0, Math.min(MAX_FRET - 4, anchorFret - 1));
    const blockMax = Math.min(MAX_FRET, blockMin + 4);
    boxMinFret = Math.max(1, blockMin);

    for (const sId of activeStringIds) {
      const openMidi = ALL_BASS_STRINGS[sId].openMidi;
      const fretsOnStr: number[] = [];
      for (let f = blockMin; f <= blockMax; f++) {
        const midi = openMidi + f;
        const pc = ((midi % 12) + 12) % 12;
        if (scalePitchClasses.has(pc)) {
          fretsOnStr.push(f);
          if (!coordsByMidi.has(midi) || sId === anchorString) {
            coordsByMidi.set(midi, { stringId: sId, fret: f });
          }
        }
      }
      if (fretsOnStr.length <= 3) {
        const fingers = assignThreeNoteFingers(fretsOnStr);
        fretsOnStr.forEach((f, idx) => {
          highlightedFingers.set(`${sId}-${f}`, fingers[idx]);
        });
      } else {
        for (const f of fretsOnStr) {
          highlightedFingers.set(`${sId}-${f}`, fingerInWindow(f, boxMinFret));
        }
      }
    }

    rangeNote =
      stringCount === 5
        ? '2 octavas completas en un bloque (5 cuerdas)'
        : 'Casi 2 octavas por bloque vertical (4 cuerdas)';
  } else {
    // horizontal: 1 or 2 adjacent strings (ideal for grooves, melodic fills & slides)
    let upperString: StringId;
    if (validOverride) {
      anchorString = validOverride.stringId;
      anchorFret = validOverride.fret;
      anchorMidi = validOverride.midi;
      boxMinFret = Math.max(1, anchorFret);
      const idx = activeStringIds.indexOf(anchorString);
      upperString =
        idx >= 0 && idx + 1 < activeStringIds.length
          ? activeStringIds[idx + 1]
          : anchorString;
    } else {
      const pairCandidates: [StringId, StringId][] =
        stringCount === 5
          ? [
              ['E', 'A'],
              ['A', 'D'],
              ['B', 'E'],
            ]
          : [
              ['E', 'A'],
              ['A', 'D'],
              ['D', 'G'],
            ];

      let chosenPair: [StringId, StringId] = pairCandidates[0];
      let bestAnchorFret = 99;
      for (const pair of pairCandidates) {
        const def = ALL_BASS_STRINGS[pair[0]];
        const f = ((rootPitchClass - def.openPitchClass) + 12) % 12;
        if (f <= 5 && f < bestAnchorFret) {
          bestAnchorFret = f;
          chosenPair = pair;
        }
      }

      anchorString = chosenPair[0];
      anchorFret =
        ((rootPitchClass - ALL_BASS_STRINGS[anchorString].openPitchClass) + 12) % 12;
      anchorMidi = ALL_BASS_STRINGS[anchorString].openMidi + anchorFret;
      boxMinFret = Math.max(1, anchorFret);
      upperString = chosenPair[1];
    }

    const halfSplit = Math.ceil(pattern.formulaSemitones.length / 2);

    pattern.formulaSemitones.forEach((semi, idx) => {
      const targetMidi = anchorMidi + semi;
      const preferUpper = idx >= halfSplit;
      const primaryStr = preferUpper ? upperString : anchorString;
      const secondaryStr = preferUpper ? anchorString : upperString;

      let chosenStr = primaryStr;
      let fret = targetMidi - ALL_BASS_STRINGS[primaryStr].openMidi;
      if (fret < 0 || fret > MAX_FRET) {
        chosenStr = secondaryStr;
        fret = targetMidi - ALL_BASS_STRINGS[secondaryStr].openMidi;
      }
      if (fret >= 0 && fret <= MAX_FRET) {
        coordsByMidi.set(targetMidi, { stringId: chosenStr, fret });
        const localIdx = preferUpper ? idx - halfSplit : idx;
        const finger =
          fret === 0 ? '0' : localIdx % 2 === 0 ? '1' : localIdx % 3 === 0 ? '4' : '3';
        highlightedFingers.set(`${chosenStr}-${fret}`, finger);
      }
    });

    rangeNote =
      anchorString === upperString
        ? `Recorrido horizontal en 1 cuerda (${getStringLabel(anchorString, notation)})`
        : `Recorrido horizontal en ${getStringLabel(anchorString, notation)} y ${getStringLabel(upperString, notation)}`;
  }

  // Build playback resolvedSteps strictly honoring the approach coordinates
  const maxPlayableMidi = ALL_BASS_STRINGS.G.openMidi + MAX_FRET;
  const resolvedSteps: ResolvedSequenceNote[] = pattern.sequence.map((ev) => {
    let targetMidi = anchorMidi + ev.semitone;
    while (targetMidi > maxPlayableMidi) {
      targetMidi -= 12;
    }

    const exact = coordsByMidi.get(targetMidi);
    if (exact) {
      return {
        step: ev.step,
        midi: targetMidi,
        stringId: exact.stringId,
        fret: exact.fret,
        semitone: ev.semitone,
        durationSteps: ev.durationSteps,
        velocity: ev.velocity ?? 0.9,
        articulation: ev.articulation ?? 'finger',
      };
    }

    // Fallback to closest playable fret if a sequence note wasn't mapped directly
    let bestStr = anchorString;
    let bestFret = anchorFret;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const sId of activeStringIds) {
      const f = targetMidi - ALL_BASS_STRINGS[sId].openMidi;
      if (f < 0 || f > MAX_FRET) continue;
      const d = Math.abs(f - anchorFret);
      if (d < bestDist) {
        bestDist = d;
        bestStr = sId;
        bestFret = f;
      }
    }

    return {
      step: ev.step,
      midi: targetMidi,
      stringId: bestStr,
      fret: bestFret,
      semitone: ev.semitone,
      durationSteps: ev.durationSteps,
      velocity: ev.velocity ?? 0.9,
      articulation: ev.articulation ?? 'finger',
    };
  });

  // Build readable string-by-string finger summary + fret span
  const summaryParts: string[] = [];
  let minFret = MAX_FRET;
  let maxFret = 0;

  for (const sId of activeStringIds) {
    const entries: { fret: number; finger: string }[] = [];
    for (let f = 0; f <= MAX_FRET; f++) {
      const finger = highlightedFingers.get(`${sId}-${f}`);
      if (finger) {
        entries.push({ fret: f, finger });
        if (f < minFret) minFret = f;
        if (f > maxFret) maxFret = f;
      }
    }
    if (entries.length > 0) {
      const strLabel = getStringLabel(sId, notation);
      summaryParts.push(`${strLabel}: ${entries.map((e) => e.finger).join('-')}`);
    }
  }

  const fingeringSummary =
    summaryParts.length > 0
      ? summaryParts.join(' · ')
      : pattern.recommendedFingering ?? '1-2-4';
  const fretSpanLabel =
    minFret <= maxFret ? `Trastes ${minFret}–${maxFret}` : `Traste ${anchorFret}`;

  return {
    approachId,
    anchorString,
    anchorFret,
    boxMinFret,
    highlightedFingers,
    resolvedSteps,
    fingeringSummary,
    fretSpanLabel,
    rangeNote,
  };
}
