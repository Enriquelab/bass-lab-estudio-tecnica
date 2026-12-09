import {
  ALL_BASS_STRINGS,
  getDegreeLabel,
  getNoteDisplay,
  getStringLabel,
  MAX_FRET,
  NoteNotation,
  StringCount,
  StringId,
} from './musicTheory';
import {
  BassPattern,
  getSuggestedFinger,
  ResolvedSequenceNote,
  SequenceEvent,
} from './patterns';

export type ArpeggioInversionId = 'root' | 'first' | 'second' | 'third';

export interface InversionOption {
  id: ArpeggioInversionId;
  label: string;
  shortLabel: string;
  bassSemitone: number; // original semitone offset from root (0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11)
  bassDegreeLabel: string;
}

export interface RotatedChordTone {
  originalSemitone: number;
  pitchFromRoot: number; // ascending pitch offset from root (0..24+)
  relativeFromBass: number; // pitch offset from inversion bass note (0..24)
  isOctaveRoot: boolean;
  degreeLabel: string;
}

export interface ArpeggioInversionModel {
  inversion: ArpeggioInversionId;
  bassSemitone: number;
  bassPitchClass: number;
  bassNoteLabel: string;
  chordSymbol: string; // e.g., "Do/Mi", "Dom7/Sib", "C/E", "Cm7/Bb"
  formulaDisplay: string; // e.g., "3M · 5J · 8va", "5 · b7 · 8va · 3"
  rotatedTones: RotatedChordTone[];
  sequence: SequenceEvent[];
  totalSteps: number;
  degreeSemitoneByRelative: Map<number, number>;
}

export interface NeckPositionOption {
  id: string; // `${stringId}-${fret}`
  index: number; // 1-based display index
  stringId: StringId;
  stringNumber: number; // 1..5 (1 = G, 2 = D, 3 = A, 4 = E, 5 = B)
  fret: number;
  midi: number;
  label: string; // e.g. "Posición 1 · 3.ª cuerda (La) · Traste 3"
  shortLabel: string; // e.g. "P1 · 3.ª (La) · Tr 3"
}

export const STRING_ORDINAL_NUMBER: Record<StringId, number> = {
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5,
};

const FLAT_LATIN_BY_PC: Record<number, string> = {
  0: 'Do',
  1: 'Reb',
  2: 'Re',
  3: 'Mib',
  4: 'Mi',
  5: 'Fa',
  6: 'Solb',
  7: 'Sol',
  8: 'Lab',
  9: 'La',
  10: 'Sib',
  11: 'Si',
};

const FLAT_ANGLO_BY_PC: Record<number, string> = {
  0: 'C',
  1: 'Db',
  2: 'D',
  3: 'Eb',
  4: 'E',
  5: 'F',
  6: 'Gb',
  7: 'G',
  8: 'Ab',
  9: 'A',
  10: 'Bb',
  11: 'B',
};

const CHORD_SUFFIX_BY_ID: Record<string, string> = {
  'arp-maj': '',
  'arp-min': 'm',
  'arp-dim': 'dim',
  'arp-aug': 'aug',
  'arp-sus4': 'sus4',
  'arp-sus2': 'sus2',
  'arp-maj7': 'Maj7',
  'arp-dom7': '7',
  'arp-m7': 'm7',
  'arp-mmaj7': 'mMaj7',
  'arp-m7b5': 'm7b5',
  'arp-dim7': 'dim7',
  'arp-7sus4': '7sus4',
  'arp-6': '6',
  'arp-m6': 'm6',
  'arp-add9': 'add9',
  'arp-maj9': 'Maj9',
  'arp-dom9': '9',
  'arp-m9': 'm9',
  'arp-7b9': '7(b9)',
  'arp-7sharp9': '7(#9)',
  'arp-m11': 'm11',
  'arp-dom11': '11',
  'arp-maj7sharp11': 'Maj7(#11)',
  'arp-maj13': 'Maj13',
  'arp-dom13': '13',
  'arp-m13': 'm13',
  'arp-7b13': '7(b13)',
};

/**
 * Formats a chord bass note respecting flat enharmonics on minor/diminished intervals
 * (e.g. Dom7/Sib in Latino, Cm7/Bb in Anglosajón).
 */
export function getSlashBassNoteLabel(
  bassPitchClass: number,
  bassSemitoneFromRoot: number,
  notation: NoteNotation
): string {
  const pc = ((bassPitchClass % 12) + 12) % 12;
  const preferFlat =
    bassSemitoneFromRoot === 1 ||
    bassSemitoneFromRoot === 3 ||
    bassSemitoneFromRoot === 6 ||
    bassSemitoneFromRoot === 8 ||
    bassSemitoneFromRoot === 10;

  if (preferFlat) {
    return notation === 'latin' ? FLAT_LATIN_BY_PC[pc] : FLAT_ANGLO_BY_PC[pc];
  }
  return getNoteDisplay(pc, notation).label;
}

export function getChordBaseSymbol(
  pattern: BassPattern,
  rootPitchClass: number,
  notation: NoteNotation
): string {
  const rootLabel = getNoteDisplay(rootPitchClass, notation).label;
  const suffix = CHORD_SUFFIX_BY_ID[pattern.id] ?? '';
  return `${rootLabel}${suffix}`;
}

/**
 * Computes the musically valid inversions for any arpeggio (triads, sus, 6ths, 7ths, 9/11/13).
 */
export function getAvailableInversions(
  pattern: BassPattern,
  notation: NoteNotation
): InversionOption[] {
  const formula = pattern.formulaSemitones;
  const options: InversionOption[] = [
    {
      id: 'root',
      label: 'Estado Fundamental',
      shortLabel: 'Fundamental',
      bassSemitone: 0,
      bassDegreeLabel: getDegreeLabel(0, notation, false, pattern.degreeLabels),
    },
  ];

  if (pattern.category !== 'arpegios') {
    return options;
  }

  // 1st inversion: 3rd (3m/3M) or sus degree (4J / 2M)
  const firstTone = formula.find((s) => s === 3 || s === 4 || s === 5 || s === 2);
  if (firstTone !== undefined) {
    options.push({
      id: 'first',
      label: '1.ª Inversión',
      shortLabel: '1.ª Inv.',
      bassSemitone: firstTone,
      bassDegreeLabel: getDegreeLabel(
        firstTone,
        notation,
        false,
        pattern.degreeLabels
      ),
    });
  }

  // 2nd inversion: 5th (5d / 5J / 5a)
  const secondTone = formula.find((s) => s === 6 || s === 7 || s === 8);
  if (secondTone !== undefined) {
    options.push({
      id: 'second',
      label: '2.ª Inversión',
      shortLabel: '2.ª Inv.',
      bassSemitone: secondTone,
      bassDegreeLabel: getDegreeLabel(
        secondTone,
        notation,
        false,
        pattern.degreeLabels
      ),
    });
  }

  // 3rd inversion: 7th (7m / 7M / 7d) or 6th (6M) — available on 7ths, 6ths, and 9/11/13 extensions
  const thirdTone = formula.find((s) => s === 9 || s === 10 || s === 11);
  if (thirdTone !== undefined) {
    options.push({
      id: 'third',
      label: '3.ª Inversión',
      shortLabel: '3.ª Inv.',
      bassSemitone: thirdTone,
      bassDegreeLabel: getDegreeLabel(
        thirdTone,
        notation,
        false,
        pattern.degreeLabels
      ),
    });
  }

  return options;
}

/**
 * Builds the rotated arpeggio tones, slash-chord symbol, reordered degree formula,
 * and ascending/descending sequence for the requested inversion.
 */
export function buildArpeggioInversionModel(
  pattern: BassPattern,
  rootPitchClass: number,
  requestedInversion: ArpeggioInversionId,
  notation: NoteNotation
): ArpeggioInversionModel {
  const available = getAvailableInversions(pattern, notation);
  const activeOpt =
    available.find((o) => o.id === requestedInversion) ?? available[0];

  const bassSemitone = activeOpt.bassSemitone;
  const bassPitchClass = (rootPitchClass + bassSemitone) % 12;
  const bassNoteLabel = getSlashBassNoteLabel(
    bassPitchClass,
    bassSemitone,
    notation
  );
  const baseSymbol = getChordBaseSymbol(pattern, rootPitchClass, notation);
  const chordSymbol =
    activeOpt.id === 'root' ? baseSymbol : `${baseSymbol}/${bassNoteLabel}`;

  // Rotate chord tones so bassSemitone is the lowest note and tonic/lower degrees move up an octave
  const rotatedTones: RotatedChordTone[] = pattern.formulaSemitones
    .map((orig) => {
      const isOctaveRoot = activeOpt.id !== 'root' && orig === 0;
      let pitchFromRoot = orig;
      if (activeOpt.id !== 'root') {
        if (orig === 0) {
          pitchFromRoot = 12;
        } else if (orig < bassSemitone) {
          pitchFromRoot = orig + 12;
        }
      }
      const relativeFromBass = pitchFromRoot - bassSemitone;
      const degreeLabel = isOctaveRoot
        ? '8va'
        : getDegreeLabel(orig, notation, false, pattern.degreeLabels);
      return {
        originalSemitone: orig,
        pitchFromRoot,
        relativeFromBass,
        isOctaveRoot,
        degreeLabel,
      };
    })
    .sort((a, b) => a.pitchFromRoot - b.pitchFromRoot);

  const formulaDisplay = rotatedTones.map((t) => t.degreeLabel).join(' · ');

  const degreeSemitoneByRelative = new Map<number, number>();
  for (const t of rotatedTones) {
    degreeSemitoneByRelative.set(
      t.relativeFromBass,
      t.isOctaveRoot ? 12 : t.originalSemitone
    );
  }

  // Root position keeps the crafted original pattern sequence;
  // Inversions generate a clean ascending + descending arpeggio sequence locked to the new pitch order
  if (activeOpt.id === 'root') {
    return {
      inversion: 'root',
      bassSemitone: 0,
      bassPitchClass: rootPitchClass,
      bassNoteLabel,
      chordSymbol,
      formulaDisplay,
      rotatedTones,
      sequence: pattern.sequence,
      totalSteps: pattern.totalSteps,
      degreeSemitoneByRelative,
    };
  }

  const asc = rotatedTones.map((t) => t.relativeFromBass);
  // Build clean ascending -> descending melodic cycle
  const desc = asc.slice(0, -1).reverse();
  const fullCycle = [...asc, ...desc];

  const steps: SequenceEvent[] = [];
  const stepStride = 2; // clean eighth notes (matches existing arpeggio feel)
  const targetNotes = fullCycle.length <= 8 ? 8 : fullCycle.length;
  const totalSteps = Math.max(16, Math.ceil((targetNotes * stepStride) / 4) * 4);

  for (let i = 0; i < targetNotes; i++) {
    const semi = fullCycle[i % fullCycle.length];
    steps.push({
      step: i * stepStride,
      semitone: semi,
      durationSteps: stepStride,
      velocity: i === 0 ? 0.96 : i === asc.length - 1 ? 0.92 : 0.84,
      articulation: 'finger',
    });
  }

  return {
    inversion: activeOpt.id,
    bassSemitone,
    bassPitchClass,
    bassNoteLabel,
    chordSymbol,
    formulaDisplay,
    rotatedTones,
    sequence: steps,
    totalSteps,
    degreeSemitoneByRelative,
  };
}

/**
 * Calculates all valid starting positions (frets 0..15) across active bass strings
 * for the given starting pitch class and figure pitch span.
 */
export function computeNeckPositions(
  startPitchClass: number,
  stringCount: StringCount,
  figureSpanSemitones: number,
  notation: NoteNotation,
  allowHighStart = false
): NeckPositionOption[] {
  const activeStrings: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];
  const maxPlayableMidi = ALL_BASS_STRINGS.G.openMidi + MAX_FRET; // 58 (G fret 15)

  // Keep enough upper headroom for at least 1 octave (or the figure's actual span if smaller)
  const requiredHeadroom = allowHighStart
    ? 0
    : Math.min(Math.max(0, figureSpanSemitones), 12);

  const raw: {
    stringId: StringId;
    stringNumber: number;
    fret: number;
    midi: number;
  }[] = [];

  for (const sId of activeStrings) {
    const def = ALL_BASS_STRINGS[sId];
    const baseFret = ((startPitchClass - def.openPitchClass) + 12) % 12;
    const candidateFrets = [baseFret];
    if (baseFret + 12 <= MAX_FRET) {
      candidateFrets.push(baseFret + 12);
    }

    for (const fret of candidateFrets) {
      const midi = def.openMidi + fret;
      if (midi + requiredHeadroom <= maxPlayableMidi) {
        raw.push({
          stringId: sId,
          stringNumber: STRING_ORDINAL_NUMBER[sId],
          fret,
          midi,
        });
      }
    }
  }

  // Fallback: always guarantee at least one position even on extreme edge cases
  if (raw.length === 0) {
    const fallbackStr: StringId = stringCount === 5 ? 'B' : 'E';
    const def = ALL_BASS_STRINGS[fallbackStr];
    const fret = ((startPitchClass - def.openPitchClass) + 12) % 12;
    raw.push({
      stringId: fallbackStr,
      stringNumber: STRING_ORDINAL_NUMBER[fallbackStr],
      fret,
      midi: def.openMidi + fret,
    });
  }

  // Order ergonomically from low frets up the neck (ties broken by lower string first)
  raw.sort((a, b) => {
    if (a.fret !== b.fret) return a.fret - b.fret;
    return b.stringNumber - a.stringNumber;
  });

  return raw.map((item, idx) => {
    const strLabel = getStringLabel(item.stringId, notation);
    const num = idx + 1;
    return {
      id: `${item.stringId}-${item.fret}`,
      index: num,
      stringId: item.stringId,
      stringNumber: item.stringNumber,
      fret: item.fret,
      midi: item.midi,
      label: `Posición ${num} · ${item.stringNumber}.ª cuerda (${strLabel}) · Traste ${item.fret}`,
      shortLabel: `Pos ${num} · ${item.stringNumber}.ª (${strLabel}) · Tr ${item.fret}`,
    };
  });
}

/**
 * Picks the most natural default starting position (comfortable low-mid neck on lower strings).
 */
export function pickDefaultNeckPosition(
  positions: NeckPositionOption[],
  stringCount: StringCount
): NeckPositionOption {
  if (positions.length === 0) {
    return {
      id: 'E-0',
      index: 1,
      stringId: 'E',
      stringNumber: 4,
      fret: 0,
      midi: 28,
      label: 'Posición 1 · 4.ª cuerda · Traste 0',
      shortLabel: 'Pos 1 · 4.ª · Tr 0',
    };
  }

  const preferredStrings: StringId[] =
    stringCount === 5 ? ['E', 'B', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];

  let best = positions[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const pos of positions) {
    const strRank = preferredStrings.indexOf(pos.stringId);
    // Prefer frets 1..7 on E/A/B strings (natural bass home zone)
    let score = strRank * 4 + Math.abs(pos.fret - 4) * 1.1;
    if (pos.fret === 0) score += 0.8;
    if (pos.fret > 9) score += 8;
    if (pos.stringId === 'G') score += 12;
    if (score < bestScore) {
      bestScore = score;
      best = pos;
    }
  }

  return best;
}

/**
 * Resolves any pattern or inverted arpeggio sequence anchored strictly at a specific neck position,
 * returning both the resolved playback steps and a fresh ergonomic fingering summary.
 */
export function resolveSequenceAtAnchor(
  sequence: SequenceEvent[],
  anchor: { stringId: StringId; fret: number },
  stringCount: StringCount,
  notation: NoteNotation,
  needsBackReach = false,
  degreeSemitoneByRelative?: Map<number, number>
): {
  anchorMidi: number;
  anchorString: StringId;
  anchorFret: number;
  boxMinFret: number;
  resolvedSteps: ResolvedSequenceNote[];
  fingeringSummary: string;
  fretSpanLabel: string;
} {
  const activeStringIds: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];
  const anchorString = anchor.stringId;
  const anchorFret = anchor.fret;
  const anchorMidi = ALL_BASS_STRINGS[anchorString].openMidi + anchorFret;
  const minPlayableMidi = ALL_BASS_STRINGS[activeStringIds[0]].openMidi;
  const maxPlayableMidi = ALL_BASS_STRINGS.G.openMidi + MAX_FRET;

  const boxMinFret = Math.max(
    1,
    anchorFret === 0
      ? 1
      : needsBackReach
      ? Math.max(1, anchorFret - 1)
      : anchorFret
  );

  // Deduplicate coordinate choices per MIDI pitch so ascending & descending use the exact same fret!
  const coordByMidi = new Map<number, { stringId: StringId; fret: number }>();
  const realCoords = new Set<string>();
  const anchorStrIdx = activeStringIds.indexOf(anchorString);

  const isGhostEvent = (ev: SequenceEvent) =>
    ev.articulation === 'ghost' || ev.slapCode === 'X';

  // Pass 1: resolve all real pitched notes first so ghost/dead notes never overlap real named notes
  const preliminary: (ResolvedSequenceNote | null)[] = sequence.map((ev) => {
    if (isGhostEvent(ev)) {
      return null;
    }

    const mappedDegreeSemi =
      degreeSemitoneByRelative?.get(ev.semitone) ?? ev.semitone;
    let targetMidi = anchorMidi + ev.semitone;
    while (targetMidi < minPlayableMidi) {
      targetMidi += 12;
    }
    while (targetMidi > maxPlayableMidi) {
      targetMidi -= 12;
    }

    const cached = coordByMidi.get(targetMidi);
    if (cached) {
      realCoords.add(`${cached.stringId}-${cached.fret}`);
      return {
        step: ev.step,
        midi: targetMidi,
        stringId: cached.stringId,
        fret: cached.fret,
        semitone: mappedDegreeSemi,
        durationSteps: ev.durationSteps,
        velocity: ev.velocity ?? 0.9,
        articulation: ev.articulation ?? 'finger',
        noteRole: ev.noteRole,
        slapCode: ev.slapCode,
        chordBarLabel: ev.chordBarLabel,
      };
    }

    const isUpperExtension = mappedDegreeSemi >= 13;
    const isLowerInterval = ev.semitone < 0;
    let bestString: StringId = anchorString;
    let bestFret = anchorFret;
    let bestCost = Number.POSITIVE_INFINITY;

    for (let sIdx = 0; sIdx < activeStringIds.length; sIdx++) {
      const sId = activeStringIds[sIdx];
      const openMidi = ALL_BASS_STRINGS[sId].openMidi;
      const fret = targetMidi - openMidi;
      if (fret < 0 || fret > MAX_FRET) continue;

      let cost = Math.abs(fret - anchorFret);

      // Strongly lock starting note (semitone 0) to the exact chosen anchor string & fret
      if (ev.semitone === 0 && sId === anchorString && fret === anchorFret) {
        cost = -100;
      } else {
        if (fret === 0 && anchorFret <= 3) {
          cost = 0.25;
        } else if (fret >= boxMinFret && fret <= boxMinFret + 3) {
          cost *= 0.6;
        } else if (fret > boxMinFret + 4 && !isUpperExtension) {
          cost += 3.5;
        }

        // For normal ascending figures prefer higher strings in the same neck zone;
        // for deliberate lower-5th drops (e.g. Corito de Júbilo -5), prefer the adjacent lower string at the same fret!
        if (isLowerInterval) {
          if (sIdx === anchorStrIdx - 1 && fret === anchorFret) {
            cost -= 4;
          }
        } else if (sIdx < anchorStrIdx) {
          cost += 6;
        }

        if (isUpperExtension && (sId === 'G' || sId === 'D')) {
          cost -= 1.4;
        }
      }

      if (cost < bestCost) {
        bestCost = cost;
        bestString = sId;
        bestFret = fret;
      }
    }

    coordByMidi.set(targetMidi, { stringId: bestString, fret: bestFret });
    realCoords.add(`${bestString}-${bestFret}`);

    return {
      step: ev.step,
      midi: targetMidi,
      stringId: bestString,
      fret: bestFret,
      semitone: mappedDegreeSemi,
      durationSteps: ev.durationSteps,
      velocity: ev.velocity ?? 0.9,
      articulation: ev.articulation ?? 'finger',
      noteRole: ev.noteRole,
      slapCode: ev.slapCode,
      chordBarLabel: ev.chordBarLabel,
    };
  });

  // Pass 2: place each ghost/dead note (X) right on the exact string & fret of the note being affected
  const resolvedSteps: ResolvedSequenceNote[] = sequence.map((ev, idx) => {
    const existing = preliminary[idx];
    if (existing) return existing;

    let targetMidi = anchorMidi + ev.semitone;
    while (targetMidi < minPlayableMidi) {
      targetMidi += 12;
    }
    while (targetMidi > maxPlayableMidi) {
      targetMidi -= 12;
    }

    const matchedReal = coordByMidi.get(targetMidi);
    let ghostStringId: StringId;
    let ghostFret: number;

    if (matchedReal) {
      ghostStringId = matchedReal.stringId;
      ghostFret = matchedReal.fret;
    } else if (ev.semitone === 0) {
      ghostStringId = anchorString;
      ghostFret = anchorFret;
    } else {
      // Find the closest ergonomic fret for targetMidi in the active neck box
      let bestStr: StringId = anchorString;
      let bestFr = anchorFret;
      let bestCost = Number.POSITIVE_INFINITY;
      for (let sIdx = 0; sIdx < activeStringIds.length; sIdx++) {
        const sId = activeStringIds[sIdx];
        const fret = targetMidi - ALL_BASS_STRINGS[sId].openMidi;
        if (fret < 0 || fret > MAX_FRET) continue;
        let cost = Math.abs(fret - anchorFret);
        if (sIdx < anchorStrIdx) cost += 6;
        if (cost < bestCost) {
          bestCost = cost;
          bestStr = sId;
          bestFr = fret;
        }
      }
      ghostStringId = bestStr;
      ghostFret = bestFr;
    }

    return {
      step: ev.step,
      midi: targetMidi,
      stringId: ghostStringId,
      fret: ghostFret,
      semitone: ev.semitone,
      durationSteps: ev.durationSteps,
      velocity: ev.velocity ?? 0.55,
      articulation: 'ghost',
      noteRole: ev.noteRole,
      slapCode: ev.slapCode ?? 'X',
      ghostAttack: ev.ghostAttack,
      chordBarLabel: ev.chordBarLabel,
    };
  });

  // Compute readable per-string fingering summary & fret span for this specific neck position
  const fretsByStr = new Map<StringId, Set<number>>();
  let minFret = MAX_FRET;
  let maxFret = 0;

  for (const step of resolvedSteps) {
    if (step.articulation === 'ghost' || step.slapCode === 'X') continue;
    if (!fretsByStr.has(step.stringId)) {
      fretsByStr.set(step.stringId, new Set());
    }
    fretsByStr.get(step.stringId)!.add(step.fret);
    if (step.fret < minFret) minFret = step.fret;
    if (step.fret > maxFret) maxFret = step.fret;
  }

  const summaryParts: string[] = [];
  for (const sId of activeStringIds) {
    const fSet = fretsByStr.get(sId);
    if (!fSet || fSet.size === 0) continue;
    const sortedFrets = Array.from(fSet).sort((a, b) => a - b);
    const fingers = sortedFrets.map((f) => getSuggestedFinger(f, boxMinFret));
    summaryParts.push(`${getStringLabel(sId, notation)}: ${fingers.join('-')}`);
  }

  const fingeringSummary =
    summaryParts.length > 0 ? summaryParts.join(' · ') : '1-2-4';
  const fretSpanLabel =
    minFret <= maxFret ? `Trastes ${minFret}–${maxFret}` : `Traste ${anchorFret}`;

  return {
    anchorMidi,
    anchorString,
    anchorFret,
    boxMinFret,
    resolvedSteps,
    fingeringSummary,
    fretSpanLabel,
  };
}
