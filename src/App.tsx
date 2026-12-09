import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  bassAudioEngine,
  RhythmicSubdivision,
  ScheduledVisualEvent,
} from './audio/audioEngine';
import {
  Fretboard,
  FretboardGhostMarker,
  FretboardHandle,
  FretboardHarmonicMarker,
  PluckFeedback,
} from './components/Fretboard';
import { BassLegendsPanel } from './components/BassLegendsPanel';
import { HarmonicsPanel } from './components/HarmonicsPanel';
import { APP_TABS, Header } from './components/Header';
import { PatternExplorer } from './components/PatternExplorer';
import { RhythmConsole } from './components/RhythmConsole';
import { TechniqueGymPanel } from './components/TechniqueGymPanel';
import { TransportDock } from './components/TransportDock';
import { WelcomeScreen } from './components/WelcomeScreen';
import { BassTunerModal } from './components/BassTunerModal';
import {
  formatFormulaFromSemitones,
  FretboardOrientation,
  getNoteDisplay,
  getRootSymbol,
  getRootTerm,
  LabelMode,
  NoteNotation,
  StringCount,
  StringId,
} from './data/musicTheory';
import {
  AppTab,
  BASS_PATTERNS,
  BassPattern,
  BassToneId,
  DrumStyleId,
  getPatternName,
  PatternCategory,
  ResolvedSequenceNote,
  SlapTechniqueCode,
  WalkingLevelId,
  WalkingNoteRole,
} from './data/patterns';
import {
  resolveScaleApproach,
  ScaleApproachId,
} from './data/scaleApproaches';
import {
  ArpeggioInversionId,
  buildArpeggioInversionModel,
  computeNeckPositions,
  getAvailableInversions,
  pickDefaultNeckPosition,
  resolveSequenceAtAnchor,
} from './data/positionAndInversion';
import {
  buildNaturalHarmonicMapSequence,
  getAllNaturalHarmonicNodes,
  HARMONIC_CHORDS,
  HarmonicChordDef,
  HarmonicFretNode,
  HarmonicViewMode,
  resolveHarmonicChord,
} from './data/harmonics';
import {
  getTechniqueFingeringLabel,
  getTechniqueShortTitle,
  resolveTechniqueExercise,
  TECHNIQUE_EXERCISES,
  TechniqueDirection,
  TechniqueExerciseDef,
} from './data/techniqueGym';
import { BASS_LEGENDS, BassLegendDef } from './data/bassLegends';
import {
  DrumVariationId,
  getTimeSignatureSpec,
  TimeSignatureId,
} from './data/meters';

const STORAGE_KEY = 'estudio_armonico_bass_prefs_v2';

interface SavedPrefs {
  stringCount?: StringCount;
  orientation?: FretboardOrientation;
  labelMode?: LabelMode;
  notation?: NoteNotation;
  showAllNotes?: boolean;
  hasSeenWelcome?: boolean;
}

function loadPrefs(): SavedPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedPrefs;
  } catch {
    return {};
  }
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);

  // Welcome / Start screen (persisted once seen; re-openable anytime from top bar)
  const [showWelcome, setShowWelcome] = useState<boolean>(
    !initialPrefs.hasSeenWelcome
  );
  const [hasEnteredApp, setHasEnteredApp] = useState<boolean>(
    Boolean(initialPrefs.hasSeenWelcome)
  );
  // GuitarTuna-style Bass Tuner modal (releases microphone automatically when closed)
  const [showTuner, setShowTuner] = useState<boolean>(false);

  // Global unified notation (Latino / Español by default)
  const [notation, setNotation] = useState<NoteNotation>(
    initialPrefs.notation === 'anglo' ? 'anglo' : 'latin'
  );

  // Modular Tabs
  const [activeTab, setActiveTab] = useState<AppTab>('diapason');

  // Fretboard setup state
  const [stringCount, setStringCount] = useState<StringCount>(
    initialPrefs.stringCount === 5 ? 5 : 4
  );
  const [orientation, setOrientation] = useState<FretboardOrientation>(
    initialPrefs.orientation === 'mirror' ? 'mirror' : 'standard'
  );
  const [labelMode, setLabelMode] = useState<LabelMode>(
    initialPrefs.labelMode ?? 'note'
  );
  const [showAllNotes, setShowAllNotes] = useState<boolean>(
    initialPrefs.showAllNotes ?? false
  );

  // Remember selected pattern per study module
  const [selectedPatternByCat, setSelectedPatternByCat] = useState<
    Record<PatternCategory, string>
  >({
    fundamentos: 'fund-r58',
    escalas: 'scale-major',
    arpegios: 'arp-m7',
    grooves: 'groove-corito-jubilo',
  });

  const [rootPitchClass, setRootPitchClass] = useState<number>(9); // La / A default
  const [scaleApproach, setScaleApproach] = useState<ScaleApproachId>('finger-2');
  const [arpeggioInversion, setArpeggioInversion] =
    useState<ArpeggioInversionId>('root');
  const [selectedPositionId, setSelectedPositionId] = useState<string | null>(
    null
  );
  const [walkingLevel, setWalkingLevel] = useState<WalkingLevelId>(1);
  const [showGhostNotes, setShowGhostNotes] = useState<boolean>(true);

  // Harmonics Map & Harmonic Chords state (Sahagian & Bailey)
  const [harmonicMode, setHarmonicMode] = useState<HarmonicViewMode>('mapa');
  const [harmonicFretFilter, setHarmonicFretFilter] = useState<
    HarmonicFretNode | 'todos'
  >('todos');
  const [selectedHarmonicChordId, setSelectedHarmonicChordId] =
    useState<string>('harm-maj9');
  const [harmonicOverlayInFreeMode, setHarmonicOverlayInFreeMode] =
    useState<boolean>(false);

  // Technique / Calisthenics Gym state (Bass Fitness & Patitucci)
  const [selectedTechId, setSelectedTechId] = useState<string>('bf-1234');
  const [techStartFret, setTechStartFret] = useState<number>(5);
  const [techDirection, setTechDirection] =
    useState<TechniqueDirection>('ida-vuelta');
  const [techSubdivision, setTechSubdivision] =
    useState<RhythmicSubdivision>('eighths');

  // Bass Legends / Exponentes state
  const [selectedLegendId, setSelectedLegendId] =
    useState<string>('legend-jamerson');

  // Practice controls state (same audio engine intact)
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState<number>(96);
  const [bassEnabled, setBassEnabled] = useState(true);
  const [bassVolume, setBassVolume] = useState(0.86);
  const [bassTone, setBassTone] = useState<BassToneId>('precision');
  const [drumsEnabled, setDrumsEnabled] = useState(true);
  const [drumsVolume, setDrumsVolume] = useState(0.62);
  const [drumStyle, setDrumStyle] = useState<DrumStyleId>('rock');
  const [drumSubdivision, setDrumSubdivision] =
    useState<RhythmicSubdivision>('eighths');
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [metronomeVolume, setMetronomeVolume] = useState(0.55);
  const [metronomeSubdivision, setMetronomeSubdivision] =
    useState<RhythmicSubdivision>('quarters');
  const [timeSignature, setTimeSignature] = useState<TimeSignatureId>('4/4');
  const [accentGroupingId, setAccentGroupingId] = useState<string>('4');
  const [drumVariation, setDrumVariation] =
    useState<DrumVariationId>('cell-accent');

  // Live playback visual sync (100% imperative via DOM refs in rAF — ZERO React re-renders during playback!)
  const [lastPlucked, setLastPlucked] = useState<PluckFeedback | null>(null);

  const fretboardRef = useRef<FretboardHandle | null>(null);
  const scheduledEventsRef = useRef<ScheduledVisualEvent[]>([]);
  const skipNextSelectionFlushRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);
  const activeVisualRef = useRef<{
    beat: number;
    noteKey: string | null;
    noteEndTime: number;
  }>({
    beat: -1,
    noteKey: null,
    noteEndTime: 0,
  });

  const applyBeatLedDOM = useCallback((activeBeat: number) => {
    const leds = document.querySelectorAll<HTMLElement>('[data-beat-led]');
    for (let i = 0; i < leds.length; i++) {
      const el = leds[i];
      const b = Number(el.dataset.beatLed);
      el.classList.remove(
        'is-beat-active',
        'is-beat-active-cell',
        'is-beat-active-downbeat'
      );
      if (b === activeBeat) {
        if (b === 0) {
          el.classList.add('is-beat-active-downbeat');
        } else if (el.dataset.cellStart === 'true') {
          el.classList.add('is-beat-active-cell');
        } else {
          el.classList.add('is-beat-active');
        }
      }
    }
  }, []);

  const activeSeqNodesRef = useRef<HTMLElement[]>([]);

  const applyActiveSeqStepDOM = useCallback((step: number) => {
    for (let i = 0; i < activeSeqNodesRef.current.length; i++) {
      activeSeqNodesRef.current[i].classList.remove(
        'is-seq-step-playing',
        'is-seq-ghost-playing'
      );
    }
    activeSeqNodesRef.current = [];
    if (step < 0) return;

    const nodes = document.querySelectorAll<HTMLElement>(
      `[data-seq-step="${step}"]`
    );
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const isGhost = el.dataset.seqGhost === 'true';
      el.classList.add(isGhost ? 'is-seq-ghost-playing' : 'is-seq-step-playing');
      activeSeqNodesRef.current.push(el);
    }
  }, []);

  const clearVisualSyncQueue = useCallback(
    (resetBeat = false) => {
      scheduledEventsRef.current = [];
      activeVisualRef.current.noteKey = null;
      activeVisualRef.current.noteEndTime = 0;
      fretboardRef.current?.setActiveNote(null);
      applyActiveSeqStepDOM(-1);
      if (resetBeat) {
        activeVisualRef.current.beat = -1;
        applyBeatLedDOM(-1);
      }
    },
    [applyBeatLedDOM, applyActiveSeqStepDOM]
  );

  const handleChangeTimeSignature = useCallback(
    (nextTs: TimeSignatureId) => {
      const spec = getTimeSignatureSpec(nextTs);
      setTimeSignature(nextTs);
      setAccentGroupingId(spec.defaultGroupingId);
      clearVisualSyncQueue(true);
      bassAudioEngine.updateConfig({
        timeSignature: nextTs,
        accentGroupingId: spec.defaultGroupingId,
      });
    },
    [clearVisualSyncQueue]
  );

  const handleChangeAccentGrouping = useCallback((nextGroupingId: string) => {
    setAccentGroupingId(nextGroupingId);
    bassAudioEngine.updateConfig({ accentGroupingId: nextGroupingId });
  }, []);

  const handleChangeDrumVariation = useCallback(
    (nextVariation: DrumVariationId) => {
      setDrumVariation(nextVariation);
      bassAudioEngine.updateConfig({ drumVariation: nextVariation });
    },
    []
  );

  const selectedLegend = useMemo(
    () =>
      BASS_LEGENDS.find((l) => l.id === selectedLegendId) ?? BASS_LEGENDS[0],
    [selectedLegendId]
  );

  const activeCategory: PatternCategory =
    activeTab === 'diapason' ||
    activeTab === 'armonicos' ||
    activeTab === 'tecnica' ||
    activeTab === 'exponentes'
      ? 'fundamentos'
      : activeTab;

  const activePattern = useMemo(() => {
    if (activeTab === 'exponentes') {
      return selectedLegend.pattern;
    }
    const id = selectedPatternByCat[activeCategory];
    return (
      BASS_PATTERNS.find((p) => p.id === id) ??
      BASS_PATTERNS.find((p) => p.category === activeCategory) ??
      BASS_PATTERNS[0]
    );
  }, [activeTab, selectedLegend, selectedPatternByCat, activeCategory]);

  // Keep 4/4 drum pocket synchronized when switching tabs or patterns
  useEffect(() => {
    if (
      activeTab === 'diapason' ||
      activeTab === 'tecnica' ||
      activeTab === 'armonicos'
    ) {
      setDrumStyle('rock');
    } else {
      setDrumStyle(activePattern.drumStyle);
    }
  }, [activeTab, activePattern.drumStyle]);

  const availableInversions = useMemo(
    () =>
      activeTab === 'arpegios'
        ? getAvailableInversions(activePattern, notation)
        : [],
    [activeTab, activePattern, notation]
  );

  const inversionModel = useMemo(
    () =>
      activeTab === 'arpegios'
        ? buildArpeggioInversionModel(
            activePattern,
            rootPitchClass,
            arpeggioInversion,
            notation
          )
        : null,
    [activeTab, activePattern, rootPitchClass, arpeggioInversion, notation]
  );

  const startPitchClass =
    activeTab === 'arpegios' && inversionModel
      ? inversionModel.bassPitchClass
      : rootPitchClass;

  const figureSpanSemitones = useMemo(() => {
    if (activeTab === 'arpegios' && inversionModel) {
      return Math.max(
        0,
        ...inversionModel.rotatedTones.map((t) => t.relativeFromBass)
      );
    }
    if (activeTab === 'escalas') {
      return 12;
    }
    return Math.max(0, ...activePattern.formulaSemitones);
  }, [activeTab, activePattern, inversionModel]);

  const availablePositions = useMemo(() => {
    if (
      activeTab === 'diapason' ||
      activeTab === 'armonicos' ||
      activeTab === 'tecnica'
    )
      return [];
    const allowHighStart =
      activeTab === 'escalas' && scaleApproach === 'blocks-7modes';
    return computeNeckPositions(
      startPitchClass,
      stringCount,
      figureSpanSemitones,
      notation,
      allowHighStart
    );
  }, [
    activeTab,
    startPitchClass,
    stringCount,
    figureSpanSemitones,
    notation,
    scaleApproach,
  ]);

  const activePosition = useMemo(() => {
    if (availablePositions.length === 0) return null;
    if (selectedPositionId) {
      const exact = availablePositions.find((p) => p.id === selectedPositionId);
      if (exact) return exact;
    }
    return pickDefaultNeckPosition(availablePositions, stringCount);
  }, [availablePositions, selectedPositionId, stringCount]);

  const scaleApproachResolution = useMemo(
    () =>
      activeTab === 'escalas'
        ? resolveScaleApproach(
            activePattern,
            rootPitchClass,
            stringCount,
            scaleApproach,
            notation,
            activePosition
              ? { stringId: activePosition.stringId, fret: activePosition.fret }
              : null
          )
        : null,
    [
      activeTab,
      activePattern,
      rootPitchClass,
      stringCount,
      scaleApproach,
      notation,
      activePosition,
    ]
  );

  const activeWalkingSpec = useMemo(() => {
    if (activeTab !== 'grooves' || !activePattern.walkingLevels) return null;
    return (
      activePattern.walkingLevels.find((w) => w.level === walkingLevel) ??
      activePattern.walkingLevels[0]
    );
  }, [activeTab, activePattern, walkingLevel]);

  const anchorPatternResolution = useMemo(() => {
    if (activeTab === 'escalas' || !activePosition) return null;
    const seq =
      activeTab === 'arpegios' && inversionModel
        ? inversionModel.sequence
        : activeWalkingSpec
        ? activeWalkingSpec.sequence
        : activePattern.sequence;
    const needsBackReach =
      activePattern.intervals.includes(4) || activePattern.intervals.includes(9);
    return resolveSequenceAtAnchor(
      seq,
      { stringId: activePosition.stringId, fret: activePosition.fret },
      stringCount,
      notation,
      needsBackReach,
      activeTab === 'arpegios' && inversionModel
        ? inversionModel.degreeSemitoneByRelative
        : undefined
    );
  }, [
    activeTab,
    activePattern,
    activePosition,
    stringCount,
    notation,
    inversionModel,
    activeWalkingSpec,
  ]);

  const selectedHarmonicChord = useMemo(
    () =>
      HARMONIC_CHORDS.find((c) => c.id === selectedHarmonicChordId) ??
      HARMONIC_CHORDS[0],
    [selectedHarmonicChordId]
  );

  const resolvedHarmonicChord = useMemo(
    () =>
      resolveHarmonicChord(
        selectedHarmonicChord,
        rootPitchClass,
        stringCount,
        notation
      ),
    [selectedHarmonicChord, rootPitchClass, stringCount, notation]
  );

  const harmonicMapSequence = useMemo(
    () =>
      buildNaturalHarmonicMapSequence(
        stringCount,
        harmonicFretFilter,
        rootPitchClass
      ),
    [stringCount, harmonicFretFilter, rootPitchClass]
  );

  const harmonicViewActive =
    activeTab === 'armonicos' ||
    (activeTab === 'diapason' && harmonicOverlayInFreeMode);

  const harmonicMarkers = useMemo(() => {
    if (!harmonicViewActive) return null;
    const map = new Map<string, FretboardHarmonicMarker>();

    if (activeTab === 'armonicos' && harmonicMode === 'acordes') {
      for (const v of resolvedHarmonicChord.voices) {
        map.set(v.coord, {
          coord: v.coord,
          stringId: v.stringId,
          fret: v.fret,
          midi: v.midi,
          pitchClass: v.pitchClass,
          kind: v.kind,
          degreeLabel: v.degreeLabel,
          fingerLabel: v.fingerLabel,
          partial: v.partial,
          isRoot: v.semitone === 0,
          artificialTouchFret: v.artificialTouchFret,
        });
      }
      return map;
    }

    // Natural Harmonics Node Map (trastes 4, 5, 6, 7, 12)
    const nodes = getAllNaturalHarmonicNodes(
      stringCount,
      activeTab === 'armonicos' ? harmonicFretFilter : 'todos'
    );
    for (const node of nodes) {
      const shortTag =
        notation === 'latin'
          ? node.spec.shortTag.latin
          : node.spec.shortTag.anglo;
      map.set(node.coord, {
        coord: node.coord,
        stringId: node.stringId,
        fret: node.fret,
        midi: node.midi,
        pitchClass: node.pitchClass,
        kind: 'natural-harmonic',
        degreeLabel: shortTag,
        fingerLabel: `◊${node.fret}`,
        partial: node.partial,
        isRoot: node.pitchClass === rootPitchClass,
      });
    }
    return map;
  }, [
    harmonicViewActive,
    activeTab,
    harmonicMode,
    resolvedHarmonicChord,
    stringCount,
    harmonicFretFilter,
    notation,
    rootPitchClass,
  ]);

  const selectedTechExercise = useMemo(
    () =>
      TECHNIQUE_EXERCISES.find((ex) => ex.id === selectedTechId) ??
      TECHNIQUE_EXERCISES[0],
    [selectedTechId]
  );

  const resolvedTechnique = useMemo(
    () =>
      resolveTechniqueExercise(
        selectedTechExercise,
        techStartFret,
        techDirection,
        techSubdivision,
        stringCount,
        notation
      ),
    [
      selectedTechExercise,
      techStartFret,
      techDirection,
      techSubdivision,
      stringCount,
      notation,
    ]
  );

  const effectiveBoxMinFret =
    activeTab === 'tecnica'
      ? resolvedTechnique.boxMinFret
      : scaleApproachResolution
      ? scaleApproachResolution.boxMinFret
      : anchorPatternResolution?.boxMinFret ?? 1;

  const effectiveResolvedSteps =
    activeTab === 'tecnica'
      ? resolvedTechnique.resolvedSteps
      : activeTab === 'armonicos'
      ? harmonicMode === 'acordes'
        ? resolvedHarmonicChord.resolvedSteps
        : harmonicMapSequence.resolvedSteps
      : scaleApproachResolution
      ? scaleApproachResolution.resolvedSteps
      : anchorPatternResolution?.resolvedSteps ?? [];

  const grooveNoteRoleMap = useMemo(() => {
    if (activeTab !== 'grooves' || !activeWalkingSpec) return null;
    const map = new Map<string, WalkingNoteRole>();
    for (const s of effectiveResolvedSteps) {
      if (!s.noteRole) continue;
      const coord = `${s.stringId}-${s.fret}`;
      const existing = map.get(coord);
      // Chord targets take visual priority if a pitch acts as both target & passing across bars
      if (!existing || s.noteRole === 'chord-tone') {
        map.set(coord, s.noteRole);
      }
    }
    return map;
  }, [activeTab, activeWalkingSpec, effectiveResolvedSteps]);

  const { hasGhostNotesInPattern, ghostMarkers, slapCodeByCoord } = useMemo(() => {
    if (activeTab !== 'grooves' && activeTab !== 'exponentes') {
      return {
        hasGhostNotesInPattern: false,
        ghostMarkers: null as Map<string, FretboardGhostMarker> | null,
        slapCodeByCoord: null as Map<string, SlapTechniqueCode> | null,
      };
    }

    const gMap = new Map<string, FretboardGhostMarker>();
    const sMap = new Map<string, SlapTechniqueCode>();

    for (const s of effectiveResolvedSteps) {
      const coord = `${s.stringId}-${s.fret}`;
      const isGhost = s.articulation === 'ghost' || s.slapCode === 'X';
      if (isGhost) {
        if (!gMap.has(coord)) {
          gMap.set(coord, {
            coord,
            stringId: s.stringId,
            fret: s.fret,
            midi: s.midi,
            attack: s.ghostAttack,
          });
        }
      } else if (s.slapCode && !sMap.has(coord)) {
        sMap.set(coord, s.slapCode);
      }
    }

    return {
      hasGhostNotesInPattern: gMap.size > 0,
      ghostMarkers: gMap.size > 0 ? gMap : null,
      slapCodeByCoord: sMap.size > 0 ? sMap : null,
    };
  }, [activeTab, effectiveResolvedSteps]);

  const effectiveTotalSteps =
    activeTab === 'tecnica'
      ? resolvedTechnique.totalSteps
      : activeTab === 'armonicos'
      ? harmonicMode === 'acordes'
        ? resolvedHarmonicChord.totalSteps
        : harmonicMapSequence.totalSteps
      : activeTab === 'arpegios' && inversionModel
      ? inversionModel.totalSteps
      : activePattern.totalSteps;

  const activeFingeringSummary = scaleApproachResolution
    ? scaleApproachResolution.fingeringSummary
    : anchorPatternResolution?.fingeringSummary ??
      activePattern.recommendedFingering ??
      '1-2-4';

  const activeFretSpanLabel = scaleApproachResolution
    ? scaleApproachResolution.fretSpanLabel
    : anchorPatternResolution?.fretSpanLabel ??
      (activePosition ? `Traste ${activePosition.fret}` : 'Trastes 0–12');

  // Persist user preferences
  useEffect(() => {
    try {
      const data: SavedPrefs = {
        stringCount,
        orientation,
        labelMode,
        notation,
        showAllNotes,
        hasSeenWelcome: hasEnteredApp,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [stringCount, orientation, labelMode, notation, showAllNotes, hasEnteredApp]);

  // Global synchronous AudioContext warm-up on first gesture (mobile reliability)
  useEffect(() => {
    const unlockAudio = () => {
      bassAudioEngine.ensureContextSync();
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Push live updates into the intact audio engine
  const effectiveBassSequenceEnabled = activeTab !== 'diapason' && bassEnabled;

  useEffect(() => {
    bassAudioEngine.updateConfig({
      bpm,
      bassEnabled: effectiveBassSequenceEnabled,
      drumsEnabled,
      metronomeEnabled,
      bassVolume,
      drumsVolume,
      metronomeVolume,
      drumStyle,
      drumSubdivision,
      metronomeSubdivision,
      timeSignature,
      accentGroupingId,
      drumVariation,
      bassTone,
      swingAmount:
        activeTab === 'tecnica'
          ? resolvedTechnique.swingAmount
          : activeTab === 'diapason' || activeTab === 'armonicos'
          ? 0
          : activePattern.swingAmount ?? 0,
      totalSteps: effectiveTotalSteps,
      sequence: effectiveResolvedSteps,
    });
  }, [
    bpm,
    effectiveBassSequenceEnabled,
    drumsEnabled,
    metronomeEnabled,
    bassVolume,
    drumsVolume,
    metronomeVolume,
    drumStyle,
    drumSubdivision,
    metronomeSubdivision,
    timeSignature,
    accentGroupingId,
    drumVariation,
    bassTone,
    activeTab,
    activePattern,
    resolvedTechnique.swingAmount,
    effectiveTotalSteps,
    effectiveResolvedSteps,
  ]);

  // Register exact audio-timestamped visual event queue listener
  useEffect(() => {
    bassAudioEngine.setVisualScheduleListener((event) => {
      const queue = scheduledEventsRef.current;
      queue.push(event);
      if (queue.length > 64) {
        queue.splice(0, queue.length - 64);
      }
    });
    return () => {
      bassAudioEngine.stop();
      bassAudioEngine.setVisualScheduleListener(null);
      scheduledEventsRef.current = [];
    };
  }, []);

  // Stop/Start imperative rAF loop synchronously with audio engine (zero React mount/render delay)
  const stopVisualLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const startVisualLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    // Compensate full browser paint + GPU compositor + OS VSync/scanout latency (~62ms)
    // so the fret illuminates right ON the acoustic attack rather than trailing behind it.
    const VISUAL_LEAD_SEC = 0.062;

    const tick = () => {
      if (!bassAudioEngine.getIsPlaying()) {
        rafIdRef.current = null;
        return;
      }

      const displayNow = bassAudioEngine.getCurrentTime() + VISUAL_LEAD_SEC;
      const queue = scheduledEventsRef.current;
      const state = activeVisualRef.current;

      let beatChanged = false;
      let nextBeat = state.beat;
      let noteChanged = false;
      let nextNote: ResolvedSequenceNote | null = null;
      let hasNewDueNote = false;

      let consumed = 0;
      while (consumed < queue.length && queue[consumed].time <= displayNow) {
        const ev = queue[consumed];
        if (ev.beat !== nextBeat) {
          nextBeat = ev.beat;
          beatChanged = true;
        }
        if (ev.activeNote) {
          hasNewDueNote = true;
          nextNote = ev.activeNote;
          state.noteEndTime = ev.endTime;
        }
        consumed += 1;
      }

      if (consumed > 0) {
        queue.splice(0, consumed);
      }

      if (hasNewDueNote && nextNote) {
        const nextKey = `${nextNote.step}-${nextNote.stringId}-${nextNote.fret}-${state.noteEndTime.toFixed(3)}`;
        if (nextKey !== state.noteKey) {
          state.noteKey = nextKey;
          noteChanged = true;
        }
      } else if (state.noteKey !== null && displayNow >= state.noteEndTime) {
        state.noteKey = null;
        nextNote = null;
        noteChanged = true;
      }

      // Direct O(1) DOM updates (<0.05ms, ZERO React re-renders during playback!)
      if (noteChanged) {
        fretboardRef.current?.setActiveNote(nextNote);
        applyActiveSeqStepDOM(nextNote ? nextNote.step : -1);
      }
      if (beatChanged) {
        state.beat = nextBeat;
        applyBeatLedDOM(nextBeat);
      }

      rafIdRef.current = window.requestAnimationFrame(tick);
    };

    rafIdRef.current = window.requestAnimationFrame(tick);
  }, [applyBeatLedDOM, applyActiveSeqStepDOM]);

  // Clean up rAF loop on unmount
  useEffect(() => {
    return () => {
      stopVisualLoop();
    };
  }, [stopVisualLoop]);

  // Clean cut on selection change (pattern, root, tab, string count, scale approach, position, or inversion)
  useEffect(() => {
    if (skipNextSelectionFlushRef.current) {
      skipNextSelectionFlushRef.current = false;
      return;
    }
    clearVisualSyncQueue(false);
    if (bassAudioEngine.getIsPlaying()) {
      bassAudioEngine.clearActiveBassVoices(false);
    }
  }, [
    activeTab,
    activePattern.id,
    rootPitchClass,
    stringCount,
    scaleApproach,
    activePosition?.id,
    arpeggioInversion,
    walkingLevel,
    harmonicMode,
    harmonicFretFilter,
    selectedHarmonicChordId,
    selectedTechId,
    techStartFret,
    techDirection,
    techSubdivision,
    clearVisualSyncQueue,
  ]);

  const handleSelectTab = useCallback(
    (tab: AppTab) => {
      clearVisualSyncQueue(false);
      setActiveTab(tab);
    },
    [clearVisualSyncQueue]
  );

  const handleStopPlayback = useCallback(() => {
    bassAudioEngine.stop();
    stopVisualLoop();
    setIsPlaying(false);
    clearVisualSyncQueue(true);
  }, [stopVisualLoop, clearVisualSyncQueue]);

  const handleOpenWelcome = useCallback(() => {
    setShowWelcome(true);
  }, []);

  const handleOpenTuner = useCallback(() => {
    // Stop active practice playback so drums/metronome/bass never bleed into the tuner mic
    if (bassAudioEngine.getIsPlaying()) {
      handleStopPlayback();
    }
    setShowTuner(true);
  }, [handleStopPlayback]);

  const handleCloseTuner = useCallback(() => {
    setShowTuner(false);
  }, []);

  const handleEnterFromWelcome = useCallback(
    (targetTab?: AppTab) => {
      bassAudioEngine.ensureContextSync();
      if (targetTab && targetTab !== activeTab) {
        clearVisualSyncQueue(false);
        setActiveTab(targetTab);
      }
      setHasEnteredApp(true);
      setShowWelcome(false);
    },
    [activeTab, clearVisualSyncQueue]
  );

  const handleToggleOrientation = useCallback(() => {
    setOrientation((prev) => (prev === 'standard' ? 'mirror' : 'standard'));
  }, []);

  const handlePluckNote = useCallback(
    (
      stringId: StringId,
      fret: number,
      midi: number,
      isHarmonic = false,
      isGhost = false
    ) => {
      bassAudioEngine.playBassNoteSync(midi, {
        durationSec: isGhost ? 0.08 : isHarmonic ? 1.35 : 0.9,
        velocity: isGhost ? 0.65 : 0.92,
        tone: isHarmonic ? 'jazz' : bassTone,
        articulation: isGhost
          ? 'ghost'
          : isHarmonic
          ? 'harmonic'
          : bassTone === 'slap'
          ? 'slap'
          : 'finger',
        stringKey: `manual-${stringId}`,
      });
      setLastPlucked({
        stringId,
        fret,
        midi,
        isHarmonic,
        isGhost,
        timestamp: Date.now(),
      });
    },
    [bassTone]
  );

  const handleSelectHarmonicChord = useCallback(
    (chord: HarmonicChordDef, autoPlay = false, useSignatureRoot = false) => {
      clearVisualSyncQueue(false);
      setHarmonicMode('acordes');
      setSelectedHarmonicChordId(chord.id);
      const targetRoot = useSignatureRoot ? chord.defaultRoot : rootPitchClass;
      if (useSignatureRoot) {
        setRootPitchClass(chord.defaultRoot);
      }
      setBpm(chord.defaultBpm);
      setBassTone('jazz');

      if (autoPlay) {
        skipNextSelectionFlushRef.current = true;
        const resolved = resolveHarmonicChord(
          chord,
          targetRoot,
          stringCount,
          notation
        );
        setBassEnabled(true);
        bassAudioEngine.updateConfig({
          bpm: chord.defaultBpm,
          bassEnabled: true,
          bassTone: 'jazz',
          swingAmount: 0,
          totalSteps: resolved.totalSteps,
          sequence: resolved.resolvedSteps,
        });
        if (bassAudioEngine.getIsPlaying()) {
          bassAudioEngine.clearActiveBassVoices(true);
        } else {
          bassAudioEngine.start();
          startVisualLoop();
          setIsPlaying(true);
        }
      }
    },
    [
      clearVisualSyncQueue,
      rootPitchClass,
      stringCount,
      notation,
      startVisualLoop,
    ]
  );

  const handlePlayHarmonicMap = useCallback(() => {
    clearVisualSyncQueue(false);
    skipNextSelectionFlushRef.current = true;
    const seq = buildNaturalHarmonicMapSequence(
      stringCount,
      harmonicFretFilter,
      rootPitchClass
    );
    const mapBpm = 84;
    setBpm(mapBpm);
    setBassTone('jazz');
    setBassEnabled(true);
    bassAudioEngine.updateConfig({
      bpm: mapBpm,
      bassEnabled: true,
      bassTone: 'jazz',
      swingAmount: 0,
      totalSteps: seq.totalSteps,
      sequence: seq.resolvedSteps,
    });
    if (bassAudioEngine.getIsPlaying()) {
      bassAudioEngine.clearActiveBassVoices(true);
    } else {
      bassAudioEngine.start();
      startVisualLoop();
      setIsPlaying(true);
    }
  }, [
    clearVisualSyncQueue,
    stringCount,
    harmonicFretFilter,
    rootPitchClass,
    startVisualLoop,
  ]);

  const handleChangeTechSubdivision = useCallback(
    (sub: RhythmicSubdivision) => {
      setTechSubdivision(sub);
      setDrumSubdivision(sub);
      setMetronomeSubdivision(sub);
    },
    []
  );

  const handleSelectTechniqueExercise = useCallback(
    (exercise: TechniqueExerciseDef, autoPlay = false) => {
      clearVisualSyncQueue(false);
      setSelectedTechId(exercise.id);
      setBpm(exercise.defaultBpm);
      setBassTone('precision');
      setTechSubdivision(exercise.recommendedSubdivision);
      setDrumSubdivision(exercise.recommendedSubdivision);
      setMetronomeSubdivision(exercise.recommendedSubdivision);

      if (autoPlay) {
        skipNextSelectionFlushRef.current = true;
        const resolved = resolveTechniqueExercise(
          exercise,
          techStartFret,
          techDirection,
          exercise.recommendedSubdivision,
          stringCount,
          notation
        );
        setBassEnabled(true);
        bassAudioEngine.updateConfig({
          bpm: exercise.defaultBpm,
          bassEnabled: true,
          bassTone: 'precision',
          drumSubdivision: exercise.recommendedSubdivision,
          metronomeSubdivision: exercise.recommendedSubdivision,
          swingAmount: resolved.swingAmount,
          totalSteps: resolved.totalSteps,
          sequence: resolved.resolvedSteps,
        });
        if (bassAudioEngine.getIsPlaying()) {
          bassAudioEngine.clearActiveBassVoices(true);
        } else {
          bassAudioEngine.start();
          startVisualLoop();
          setIsPlaying(true);
        }
      }
    },
    [
      clearVisualSyncQueue,
      techStartFret,
      techDirection,
      stringCount,
      notation,
      startVisualLoop,
    ]
  );

  const handleStartSlowWarmupPulse = useCallback(
    (pulseBpm: number) => {
      clearVisualSyncQueue(true);
      setBpm(pulseBpm);
      setBassEnabled(false);
      setDrumsEnabled(false);
      setMetronomeEnabled(true);
      setMetronomeSubdivision('quarters');
      bassAudioEngine.updateConfig({
        bpm: pulseBpm,
        bassEnabled: false,
        drumsEnabled: false,
        metronomeEnabled: true,
        metronomeSubdivision: 'quarters',
        swingAmount: 0,
      });
      if (bassAudioEngine.getIsPlaying()) {
        bassAudioEngine.clearActiveBassVoices(true);
      } else {
        bassAudioEngine.start();
        startVisualLoop();
        setIsPlaying(true);
      }
    },
    [clearVisualSyncQueue, startVisualLoop]
  );

  const handleStartFretWarmup = useCallback(
    (warmupBpm: number) => {
      const baseEx =
        TECHNIQUE_EXERCISES.find((ex) => ex.id === 'bf-1234') ??
        TECHNIQUE_EXERCISES[0];
      clearVisualSyncQueue(false);
      skipNextSelectionFlushRef.current = true;
      setSelectedTechId(baseEx.id);
      setTechStartFret(5);
      setTechDirection('cromatico-mas-1');
      setTechSubdivision('eighths');
      setBpm(warmupBpm);
      setBassTone('precision');
      setBassEnabled(true);
      setDrumsEnabled(false);
      setMetronomeEnabled(true);
      setMetronomeSubdivision('quarters');

      const resolved = resolveTechniqueExercise(
        baseEx,
        5,
        'cromatico-mas-1',
        'eighths',
        stringCount,
        notation
      );
      bassAudioEngine.updateConfig({
        bpm: warmupBpm,
        bassEnabled: true,
        drumsEnabled: false,
        metronomeEnabled: true,
        metronomeSubdivision: 'quarters',
        bassTone: 'precision',
        swingAmount: 0,
        totalSteps: resolved.totalSteps,
        sequence: resolved.resolvedSteps,
      });
      if (bassAudioEngine.getIsPlaying()) {
        bassAudioEngine.clearActiveBassVoices(true);
      } else {
        bassAudioEngine.start();
        startVisualLoop();
        setIsPlaying(true);
      }
    },
    [clearVisualSyncQueue, stringCount, notation, startVisualLoop]
  );

  const handleSelectLegend = useCallback(
    (legend: BassLegendDef, autoPlay = false, useDefaultRoot = false) => {
      clearVisualSyncQueue(false);
      setSelectedLegendId(legend.id);
      const targetRoot = useDefaultRoot
        ? legend.pattern.defaultRoot
        : rootPitchClass;
      if (useDefaultRoot) {
        setRootPitchClass(legend.pattern.defaultRoot);
      }
      setDrumStyle(legend.pattern.drumStyle);
      setBassTone(legend.pattern.recommendedTone);
      setBpm(legend.pattern.defaultBpm);
      if (legend.pattern.recommendedSubdivision) {
        setDrumSubdivision(legend.pattern.recommendedSubdivision);
        setMetronomeSubdivision(legend.pattern.recommendedSubdivision);
      }

      if (autoPlay) {
        skipNextSelectionFlushRef.current = true;
        const span = Math.max(0, ...legend.pattern.formulaSemitones);
        const posList = computeNeckPositions(
          targetRoot,
          stringCount,
          span,
          notation
        );
        const pos =
          (!useDefaultRoot
            ? posList.find((p) => p.id === selectedPositionId)
            : undefined) ?? pickDefaultNeckPosition(posList, stringCount);
        const needsBackReach =
          legend.pattern.intervals.includes(4) ||
          legend.pattern.intervals.includes(9);
        const nextSteps = resolveSequenceAtAnchor(
          legend.pattern.sequence,
          { stringId: pos.stringId, fret: pos.fret },
          stringCount,
          notation,
          needsBackReach
        ).resolvedSteps;

        setBassEnabled(true);
        bassAudioEngine.updateConfig({
          bpm: legend.pattern.defaultBpm,
          bassEnabled: true,
          drumStyle: legend.pattern.drumStyle,
          drumSubdivision:
            legend.pattern.recommendedSubdivision ?? drumSubdivision,
          metronomeSubdivision:
            legend.pattern.recommendedSubdivision ?? metronomeSubdivision,
          bassTone: legend.pattern.recommendedTone,
          swingAmount: legend.pattern.swingAmount ?? 0,
          totalSteps: legend.pattern.totalSteps,
          sequence: nextSteps,
        });
        if (bassAudioEngine.getIsPlaying()) {
          bassAudioEngine.clearActiveBassVoices(true);
        } else {
          bassAudioEngine.start();
          startVisualLoop();
          setIsPlaying(true);
        }
      }
    },
    [
      clearVisualSyncQueue,
      rootPitchClass,
      stringCount,
      notation,
      selectedPositionId,
      drumSubdivision,
      metronomeSubdivision,
      startVisualLoop,
    ]
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      bassAudioEngine.stop();
      stopVisualLoop();
      setIsPlaying(false);
      clearVisualSyncQueue(true);
    } else {
      clearVisualSyncQueue(true);
      if (activeTab === 'diapason') {
        // In Free Fretboard mode, ensure drums or metronome is enabled to keep steady rhythm
        if (!drumsEnabled && !metronomeEnabled) {
          setMetronomeEnabled(true);
          bassAudioEngine.updateConfig({ metronomeEnabled: true });
        }
      } else if (!bassEnabled && !drumsEnabled && !metronomeEnabled) {
        setBassEnabled(true);
        bassAudioEngine.updateConfig({ bassEnabled: true });
      }
      bassAudioEngine.start();
      startVisualLoop();
      setIsPlaying(true);
    }
  }, [
    isPlaying,
    activeTab,
    bassEnabled,
    drumsEnabled,
    metronomeEnabled,
    clearVisualSyncQueue,
    startVisualLoop,
    stopVisualLoop,
  ]);

  const handleRelocateAtFret = useCallback(
    (stringId: StringId, fret: number, midi: number) => {
      if (availablePositions.length === 0) return;
      const clickedId = `${stringId}-${fret}`;
      const directMatch = availablePositions.find((p) => p.id === clickedId);
      if (directMatch) {
        setSelectedPositionId(directMatch.id);
        return;
      }

      // If an arpeggio inversion is active and the user clicks another Tonic (T/R),
      // relocate to the closest valid inversion position around that clicked Tonic.
      const bassOffset =
        activeTab === 'arpegios' && inversionModel
          ? inversionModel.bassSemitone
          : 0;
      const targetBassMidi = midi - (12 - bassOffset);
      let closest = availablePositions[0];
      let bestDist = Number.POSITIVE_INFINITY;
      for (const pos of availablePositions) {
        const dist =
          Math.abs(pos.fret - fret) * 2 + Math.abs(pos.midi - targetBassMidi);
        if (dist < bestDist) {
          bestDist = dist;
          closest = pos;
        }
      }
      setSelectedPositionId(closest.id);
    },
    [availablePositions, activeTab, inversionModel]
  );

  const handleSelectPattern = useCallback(
    (pattern: BassPattern, autoPlay = false) => {
      clearVisualSyncQueue(false);
      setSelectedPatternByCat((prev) => ({
        ...prev,
        [pattern.category]: pattern.id,
      }));
      setDrumStyle(pattern.drumStyle);
      setBassTone(pattern.recommendedTone);
      setBpm(pattern.defaultBpm);

      if (pattern.recommendedSubdivision) {
        setDrumSubdivision(pattern.recommendedSubdivision);
        setMetronomeSubdivision(pattern.recommendedSubdivision);
      }

      // Reset inversion if the newly selected arpeggio doesn't support the current one
      let effectiveInv: ArpeggioInversionId = arpeggioInversion;
      if (pattern.category === 'arpegios') {
        const nextInvs = getAvailableInversions(pattern, notation);
        if (!nextInvs.some((i) => i.id === arpeggioInversion)) {
          effectiveInv = 'root';
          setArpeggioInversion('root');
        }
      }

      if (autoPlay) {
        skipNextSelectionFlushRef.current = true;
        let nextSteps: ResolvedSequenceNote[];
        let nextTotalSteps = pattern.totalSteps;

        if (pattern.category === 'escalas') {
          const posList = computeNeckPositions(
            rootPitchClass,
            stringCount,
            12,
            notation,
            scaleApproach === 'blocks-7modes'
          );
          const pos =
            posList.find((p) => p.id === selectedPositionId) ??
            pickDefaultNeckPosition(posList, stringCount);
          nextSteps = resolveScaleApproach(
            pattern,
            rootPitchClass,
            stringCount,
            scaleApproach,
            notation,
            { stringId: pos.stringId, fret: pos.fret }
          ).resolvedSteps;
        } else if (pattern.category === 'arpegios') {
          const nextModel = buildArpeggioInversionModel(
            pattern,
            rootPitchClass,
            effectiveInv,
            notation
          );
          const span = Math.max(
            0,
            ...nextModel.rotatedTones.map((t) => t.relativeFromBass)
          );
          const posList = computeNeckPositions(
            nextModel.bassPitchClass,
            stringCount,
            span,
            notation
          );
          const pos =
            posList.find((p) => p.id === selectedPositionId) ??
            pickDefaultNeckPosition(posList, stringCount);
          const needsBackReach =
            pattern.intervals.includes(4) || pattern.intervals.includes(9);
          nextSteps = resolveSequenceAtAnchor(
            nextModel.sequence,
            { stringId: pos.stringId, fret: pos.fret },
            stringCount,
            notation,
            needsBackReach,
            nextModel.degreeSemitoneByRelative
          ).resolvedSteps;
          nextTotalSteps = nextModel.totalSteps;
        } else {
          const walkingSpec = pattern.walkingLevels
            ? pattern.walkingLevels.find((w) => w.level === walkingLevel) ??
              pattern.walkingLevels[0]
            : null;
          const seqToResolve = walkingSpec
            ? walkingSpec.sequence
            : pattern.sequence;
          const span = Math.max(0, ...pattern.formulaSemitones);
          const posList = computeNeckPositions(
            rootPitchClass,
            stringCount,
            span,
            notation
          );
          const pos =
            posList.find((p) => p.id === selectedPositionId) ??
            pickDefaultNeckPosition(posList, stringCount);
          const needsBackReach =
            pattern.intervals.includes(4) || pattern.intervals.includes(9);
          nextSteps = resolveSequenceAtAnchor(
            seqToResolve,
            { stringId: pos.stringId, fret: pos.fret },
            stringCount,
            notation,
            needsBackReach
          ).resolvedSteps;
        }

        setBassEnabled(true);
        bassAudioEngine.updateConfig({
          bpm: pattern.defaultBpm,
          bassEnabled: true,
          drumStyle: pattern.drumStyle,
          drumSubdivision: pattern.recommendedSubdivision ?? drumSubdivision,
          metronomeSubdivision:
            pattern.recommendedSubdivision ?? metronomeSubdivision,
          bassTone: pattern.recommendedTone,
          swingAmount: pattern.swingAmount ?? 0,
          totalSteps: nextTotalSteps,
          sequence: nextSteps,
        });
        if (bassAudioEngine.getIsPlaying()) {
          bassAudioEngine.clearActiveBassVoices(true);
        } else {
          bassAudioEngine.start();
          startVisualLoop();
          setIsPlaying(true);
        }
      }
    },
    [
      rootPitchClass,
      stringCount,
      scaleApproach,
      notation,
      arpeggioInversion,
      walkingLevel,
      selectedPositionId,
      drumSubdivision,
      metronomeSubdivision,
      clearVisualSyncQueue,
      startVisualLoop,
    ]
  );

  const rootDisplay = getNoteDisplay(rootPitchClass, notation);
  const rootTerm = getRootTerm(notation);
  const rootSymbol = getRootSymbol(notation);
  const activeFormula =
    activeTab === 'tecnica'
      ? `${getTechniqueFingeringLabel(selectedTechExercise, notation)} · ${resolvedTechnique.fretSpanLabel}`
      : activeTab === 'armonicos'
      ? harmonicMode === 'acordes'
        ? resolvedHarmonicChord.formulaDisplay
        : harmonicFretFilter === 'todos'
        ? 'Trastes 4 · 5 · 6 · 7 · 12'
        : `Nodo Traste ${harmonicFretFilter}`
      : activeTab === 'arpegios' && inversionModel
      ? inversionModel.formulaDisplay
      : formatFormulaFromSemitones(
          activePattern.formulaSemitones,
          notation,
          activePattern.subGroup === 'intervalos',
          activePattern.degreeLabels
        );

  const activeArpTitleOverride =
    activeTab === 'tecnica'
      ? getTechniqueShortTitle(selectedTechExercise, notation)
      : activeTab === 'armonicos'
      ? harmonicMode === 'acordes'
        ? resolvedHarmonicChord.chordTitle
        : 'Mapa de Armónicos Naturales'
      : activeTab === 'arpegios' &&
        inversionModel &&
        inversionModel.inversion !== 'root'
      ? inversionModel.chordSymbol
      : null;

  const inversionStartCoord =
    activeTab === 'arpegios' &&
    inversionModel &&
    inversionModel.inversion !== 'root' &&
    activePosition
      ? activePosition.id
      : null;

  const inversionBassLegend =
    activeTab === 'arpegios' &&
    inversionModel &&
    inversionModel.inversion !== 'root'
      ? `${inversionModel.rotatedTones[0]?.degreeLabel ?? ''} · ${inversionModel.bassNoteLabel}`
      : null;

  return (
    <div className="landscape-app-pb min-h-screen w-full max-w-full overflow-x-clip bg-[#09090B] text-[#F4F4F6] flex flex-col pb-24">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        notation={notation}
        onChangeNotation={setNotation}
        onOpenWelcome={handleOpenWelcome}
        onOpenTuner={handleOpenTuner}
      />

      <main className="landscape-main-shell mx-auto w-full max-w-[1360px] flex-1 px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 space-y-4 sm:space-y-5">
        {/* Mobile Topic Tabs Bar (in normal flow to respect mobile sticky height budget) */}
        <nav
          aria-label="Módulos de estudio en móvil"
          className="flex flex-wrap gap-1 rounded-xl border border-[#22242C] bg-[#111216] p-1 md:hidden"
        >
          {APP_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex-1 min-w-[23%] rounded-lg px-1.5 py-2 text-[11px] font-semibold text-center whitespace-nowrap truncate transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#F97316] text-[#09090B]'
                    : 'text-[#9BA1B0] hover:text-white'
                }`}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </nav>

        {/* Compact Studio Context Header */}
        <section className="landscape-context-banner flex flex-col gap-2 md:flex-row md:items-end md:justify-between border-b border-[#1E2028] pb-4">
          <div>
            <p className="landscape-context-kicker text-xs font-semibold tracking-wide text-[#F97316]">
              Enrique Labariega Academy · Sala de Máquinas
            </p>
            <h1 className="landscape-context-title mt-1 text-xl sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
              {activeTab === 'diapason' && 'Diapasón Libre de Bajo Eléctrico'}
              {activeTab === 'fundamentos' && 'Fundamentos e Intervalos en el Bajo'}
              {activeTab === 'escalas' && 'Escalas y Modos en el Diapasón'}
              {activeTab === 'arpegios' && 'Arpegios, Acordes y Notas Guía'}
              {activeTab === 'grooves' && 'Grooves y Acompañamiento por Género'}
              {activeTab === 'armonicos' &&
                'Armónicos Naturales y Acordes con Armónicos'}
              {activeTab === 'tecnica' &&
                'Gimnasio de Técnica y Calistenia en el Bajo'}
              {activeTab === 'exponentes' &&
                'Grandes Bajistas y Exponentes del Bajo'}
            </h1>
          </div>

          {/* Unified Current Study Context Summary */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#9BA1B0] tabular-nums shrink-0">
            {activeTab === 'tecnica' ? (
              <span className="text-white font-semibold">
                {resolvedTechnique.startPositionLabel}
              </span>
            ) : (
              <span className="text-white font-semibold">
                {rootTerm} ({rootSymbol}): {rootDisplay.label}
              </span>
            )}
            {activeTab !== 'diapason' && (
              <>
                <span aria-hidden="true" className="text-[#4A4F5D]">
                  ·
                </span>
                <span className="text-[#F59E0B]">
                  {activeArpTitleOverride ?? getPatternName(activePattern, notation)}
                </span>
                <span aria-hidden="true" className="text-[#4A4F5D]">
                  ·
                </span>
                <span>{activeFormula}</span>
                {activePosition && (
                  <>
                    <span aria-hidden="true" className="text-[#4A4F5D]">
                      ·
                    </span>
                    <span className="text-[#D1D5DF]">{activePosition.shortLabel}</span>
                  </>
                )}
              </>
            )}
          </div>
        </section>

        {/* Central Shared Interactive Fretboard */}
        <Fretboard
          ref={fretboardRef}
          activeTab={activeTab}
          stringCount={stringCount}
          onChangeStringCount={setStringCount}
          orientation={orientation}
          onToggleOrientation={handleToggleOrientation}
          labelMode={labelMode}
          onChangeLabelMode={setLabelMode}
          notation={notation}
          showAllNotes={showAllNotes}
          onToggleShowAllNotes={setShowAllNotes}
          rootPitchClass={rootPitchClass}
          activePattern={activePattern}
          boxMinFret={effectiveBoxMinFret}
          resolvedSteps={effectiveResolvedSteps}
          scaleApproachFingers={scaleApproachResolution?.highlightedFingers ?? null}
          availablePositions={availablePositions}
          activePosition={activePosition}
          onRelocateAtFret={handleRelocateAtFret}
          inversionStartCoord={inversionStartCoord}
          inversionBassLegend={inversionBassLegend}
          harmonicViewActive={harmonicViewActive}
          harmonicMarkers={harmonicMarkers}
          harmonicOverlayInFreeMode={harmonicOverlayInFreeMode}
          onToggleHarmonicOverlay={() =>
            setHarmonicOverlayInFreeMode((prev) => !prev)
          }
          grooveNoteRoleMap={grooveNoteRoleMap}
          showGhostNotes={showGhostNotes}
          onToggleShowGhostNotes={() => setShowGhostNotes((prev) => !prev)}
          hasGhostNotesInPattern={hasGhostNotesInPattern}
          ghostMarkers={ghostMarkers}
          slapCodeByCoord={slapCodeByCoord}
          techniqueFretMetaMap={
            activeTab === 'tecnica' ? resolvedTechnique.fretMetaMap : null
          }
          lastPlucked={lastPlucked}
          onPluckNote={handlePluckNote}
        />

        {/* Compact Practice Controls Bar */}
        <RhythmConsole
          activeTab={activeTab}
          onSwitchToFreeMode={() => handleSelectTab('diapason')}
          drumStyle={drumStyle}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          bpm={bpm}
          onChangeBpm={setBpm}
          timeSignature={timeSignature}
          onChangeTimeSignature={handleChangeTimeSignature}
          accentGroupingId={accentGroupingId}
          onChangeAccentGrouping={handleChangeAccentGrouping}
          drumVariation={drumVariation}
          onChangeDrumVariation={handleChangeDrumVariation}
          bassEnabled={bassEnabled}
          onToggleBass={() => setBassEnabled((v) => !v)}
          bassVolume={bassVolume}
          onChangeBassVolume={setBassVolume}
          bassTone={bassTone}
          onChangeBassTone={setBassTone}
          drumsEnabled={drumsEnabled}
          onToggleDrums={() => setDrumsEnabled((v) => !v)}
          drumsVolume={drumsVolume}
          onChangeDrumsVolume={setDrumsVolume}
          drumSubdivision={drumSubdivision}
          onChangeDrumSubdivision={(sub) => {
            setDrumSubdivision(sub);
            bassAudioEngine.updateConfig({ drumSubdivision: sub });
          }}
          metronomeEnabled={metronomeEnabled}
          onToggleMetronome={() => setMetronomeEnabled((v) => !v)}
          metronomeVolume={metronomeVolume}
          onChangeMetronomeVolume={setMetronomeVolume}
          metronomeSubdivision={metronomeSubdivision}
          onChangeMetronomeSubdivision={(sub) => {
            setMetronomeSubdivision(sub);
            bassAudioEngine.updateConfig({ metronomeSubdivision: sub });
          }}
        />

        {/* Contextual Topic Module Deck */}
        {activeTab === 'exponentes' ? (
          <BassLegendsPanel
            notation={notation}
            rootPitchClass={rootPitchClass}
            onSelectRoot={setRootPitchClass}
            selectedLegend={selectedLegend}
            onSelectLegend={handleSelectLegend}
            availablePositions={availablePositions}
            activePosition={activePosition}
            onSelectPosition={setSelectedPositionId}
            resolvedSteps={effectiveResolvedSteps}
            showGhostNotes={showGhostNotes}
            onToggleShowGhostNotes={() => setShowGhostNotes((prev) => !prev)}
          />
        ) : activeTab === 'tecnica' ? (
          <TechniqueGymPanel
            notation={notation}
            stringCount={stringCount}
            labelMode={labelMode}
            onChangeLabelMode={setLabelMode}
            selectedExercise={selectedTechExercise}
            resolvedExercise={resolvedTechnique}
            startFret={techStartFret}
            onChangeStartFret={setTechStartFret}
            direction={techDirection}
            onChangeDirection={setTechDirection}
            subdivision={techSubdivision}
            onChangeSubdivision={handleChangeTechSubdivision}
            bpm={bpm}
            onChangeBpm={setBpm}
            isPlaying={isPlaying}
            isSlowPulseActive={
              isPlaying && metronomeEnabled && !bassEnabled && !drumsEnabled
            }
            onStartSlowWarmupPulse={handleStartSlowWarmupPulse}
            onStartFretWarmup={handleStartFretWarmup}
            onStopPlayback={handleStopPlayback}
            onSelectExercise={handleSelectTechniqueExercise}
          />
        ) : activeTab === 'armonicos' ? (
          <HarmonicsPanel
            notation={notation}
            stringCount={stringCount}
            rootPitchClass={rootPitchClass}
            onSelectRoot={setRootPitchClass}
            harmonicMode={harmonicMode}
            onChangeHarmonicMode={setHarmonicMode}
            selectedFretFilter={harmonicFretFilter}
            onChangeFretFilter={setHarmonicFretFilter}
            selectedChord={selectedHarmonicChord}
            resolvedChord={resolvedHarmonicChord}
            onSelectChord={handleSelectHarmonicChord}
            onPlayHarmonicMap={handlePlayHarmonicMap}
            onAuditionNode={handlePluckNote}
          />
        ) : (
          <PatternExplorer
            activeTab={activeTab}
            stringCount={stringCount}
            rootPitchClass={rootPitchClass}
            onSelectRoot={setRootPitchClass}
            notation={notation}
            activePattern={activePattern}
            onSelectPattern={handleSelectPattern}
            showAllNotes={showAllNotes}
            onToggleShowAllNotes={setShowAllNotes}
            labelMode={labelMode}
            onChangeLabelMode={setLabelMode}
            scaleApproach={scaleApproach}
            onChangeScaleApproach={setScaleApproach}
            scaleApproachResolution={scaleApproachResolution}
            availablePositions={availablePositions}
            activePosition={activePosition}
            onSelectPosition={setSelectedPositionId}
            activeFingeringSummary={activeFingeringSummary}
            activeFretSpanLabel={activeFretSpanLabel}
            availableInversions={availableInversions}
            arpeggioInversion={arpeggioInversion}
            onChangeArpeggioInversion={setArpeggioInversion}
            inversionModel={inversionModel}
            walkingLevel={walkingLevel}
            onChangeWalkingLevel={setWalkingLevel}
            resolvedSteps={effectiveResolvedSteps}
            showGhostNotes={showGhostNotes}
            onToggleShowGhostNotes={() => setShowGhostNotes((prev) => !prev)}
          />
        )}
      </main>

      <footer className="mt-6 border-t border-[#1C1E26] bg-[#0B0C0F]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-1.5 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 text-xs text-[#7A8090]">
          <p className="font-medium text-[#A1A6B4]">
            Bass Lab - Estudio &amp; Técnica · Enrique Labariega Academy
          </p>
          <p>
            Laboratorio pedagógico de bajo eléctrico · Notación {notation === 'latin' ? 'Latina (Do–Si)' : 'Anglosajona (C–B)'}
          </p>
        </div>
      </footer>

      <TransportDock
        activeTab={activeTab}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        bpm={bpm}
        onChangeBpm={setBpm}
        timeSignature={timeSignature}
        accentGroupingId={accentGroupingId}
        drumsEnabled={drumsEnabled}
        onToggleDrums={() => setDrumsEnabled((v) => !v)}
        metronomeEnabled={metronomeEnabled}
        onToggleMetronome={() => setMetronomeEnabled((v) => !v)}
        rootPitchClass={rootPitchClass}
        notation={notation}
        activePattern={activePattern}
        activeFormula={activeFormula}
        activeTitleOverride={activeArpTitleOverride}
      />

      {showWelcome && (
        <WelcomeScreen
          notation={notation}
          onChangeNotation={setNotation}
          stringCount={stringCount}
          onChangeStringCount={setStringCount}
          hasEnteredBefore={hasEnteredApp}
          onEnter={handleEnterFromWelcome}
        />
      )}

      {showTuner && (
        <BassTunerModal
          notation={notation}
          stringCount={stringCount}
          onChangeStringCount={setStringCount}
          onClose={handleCloseTuner}
        />
      )}
    </div>
  );
}
