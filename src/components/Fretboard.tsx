import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Diamond, FlipHorizontal2, FlipVertical2 } from 'lucide-react';
import {
  ACADEMY_COLOR_LIST,
  FretboardOrientation,
  getDegreeLabel,
  getIntervalLabel,
  getNoteDisplay,
  getNoteOctave,
  getOrderedStrings,
  getRootSymbol,
  getRootTerm,
  getStringLabel,
  INLAY_FRETS,
  LabelMode,
  MAX_FRET,
  midiToFrequency,
  NoteNotation,
  StringCount,
  StringId,
} from '../data/musicTheory';
import {
  AppTab,
  BassPattern,
  getSuggestedFinger,
  GhostAttackCode,
  ResolvedSequenceNote,
  SlapTechniqueCode,
  WalkingNoteRole,
} from '../data/patterns';
import { NeckPositionOption } from '../data/positionAndInversion';
import { HarmonicVoiceKind, isNaturalHarmonicFret } from '../data/harmonics';
import { TechniqueFretMeta } from '../data/techniqueGym';

export interface FretboardHarmonicMarker {
  coord: string;
  stringId: StringId;
  fret: number;
  midi: number;
  pitchClass: number;
  kind: HarmonicVoiceKind;
  degreeLabel: string;
  fingerLabel: string;
  partial?: number;
  isRoot: boolean;
  artificialTouchFret?: number;
}

export interface FretboardGhostMarker {
  coord: string;
  stringId: StringId;
  fret: number;
  midi: number;
  attack?: GhostAttackCode;
}

export interface PluckFeedback {
  stringId: StringId;
  fret: number;
  midi: number;
  isHarmonic?: boolean;
  isGhost?: boolean;
  timestamp: number;
}

export interface FretboardHandle {
  setActiveNote: (note: ResolvedSequenceNote | null) => void;
}

type MobileFretZone = '0-12' | '0-7' | '5-12' | '8-15';

interface FretboardProps {
  activeTab: AppTab;
  stringCount: StringCount;
  onChangeStringCount: (count: StringCount) => void;
  orientation: FretboardOrientation;
  onToggleOrientation: () => void;
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
  notation: NoteNotation;
  showAllNotes: boolean;
  onToggleShowAllNotes: (showAll: boolean) => void;
  rootPitchClass: number;
  activePattern: BassPattern;
  boxMinFret: number;
  resolvedSteps: ResolvedSequenceNote[];
  scaleApproachFingers?: Map<string, string> | null;
  availablePositions?: NeckPositionOption[];
  activePosition?: NeckPositionOption | null;
  onRelocateAtFret?: (stringId: StringId, fret: number, midi: number) => void;
  inversionStartCoord?: string | null;
  inversionBassLegend?: string | null;
  harmonicViewActive?: boolean;
  harmonicMarkers?: Map<string, FretboardHarmonicMarker> | null;
  harmonicOverlayInFreeMode?: boolean;
  onToggleHarmonicOverlay?: () => void;
  grooveNoteRoleMap?: Map<string, WalkingNoteRole> | null;
  showGhostNotes?: boolean;
  onToggleShowGhostNotes?: () => void;
  hasGhostNotesInPattern?: boolean;
  ghostMarkers?: Map<string, FretboardGhostMarker> | null;
  slapCodeByCoord?: Map<string, SlapTechniqueCode> | null;
  techniqueFretMetaMap?: Map<string, TechniqueFretMeta> | null;
  lastPlucked: PluckFeedback | null;
  onPluckNote: (
    stringId: StringId,
    fret: number,
    midi: number,
    isHarmonic?: boolean,
    isGhost?: boolean
  ) => void;
}

const MOBILE_ZONES: { id: MobileFretZone; label: string; min: number; max: number }[] = [
  { id: '0-12', label: '0–12', min: 0, max: 12 },
  { id: '0-7', label: '0–7', min: 0, max: 7 },
  { id: '5-12', label: '5–12', min: 5, max: 12 },
  { id: '8-15', label: '8–15', min: 8, max: 15 },
];

const FretboardInner = forwardRef<FretboardHandle, FretboardProps>(
  function FretboardInner(
    {
      activeTab,
      stringCount,
      onChangeStringCount,
      orientation,
      onToggleOrientation,
      labelMode,
      onChangeLabelMode,
      notation,
      showAllNotes,
      onToggleShowAllNotes,
      rootPitchClass,
      activePattern,
      boxMinFret,
      resolvedSteps,
      scaleApproachFingers = null,
      availablePositions = [],
      activePosition = null,
      onRelocateAtFret,
      inversionStartCoord = null,
      inversionBassLegend = null,
      harmonicViewActive = false,
      harmonicMarkers = null,
      harmonicOverlayInFreeMode = false,
      onToggleHarmonicOverlay,
      grooveNoteRoleMap = null,
      showGhostNotes = true,
      onToggleShowGhostNotes,
      hasGhostNotesInPattern = false,
      ghostMarkers = null,
      slapCodeByCoord = null,
      techniqueFretMetaMap = null,
      lastPlucked,
      onPluckNote,
    },
    ref
  ) {
    const [mobileZone, setMobileZone] = useState<MobileFretZone>('0-12');
    const [recentPluckKey, setRecentPluckKey] = useState<string | null>(null);
    const [vibratingString, setVibratingString] = useState<StringId | null>(null);
    const [viewportOrient, setViewportOrient] = useState<{
      isMobilePortrait: boolean;
      isMobileLandscape: boolean;
    }>(() => {
      if (typeof window === 'undefined') {
        return { isMobilePortrait: false, isMobileLandscape: false };
      }
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isPortrait = h >= w;
      return {
        isMobilePortrait: w < 768 && isPortrait,
        isMobileLandscape: !isPortrait && w < 1024 && h <= 540,
      };
    });

    useEffect(() => {
      const updateOrient = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const isPortrait = h >= w;
        const nextPortrait = w < 768 && isPortrait;
        const nextLandscape = !isPortrait && w < 1024 && h <= 540;
        setViewportOrient((prev) =>
          prev.isMobilePortrait === nextPortrait &&
          prev.isMobileLandscape === nextLandscape
            ? prev
            : {
                isMobilePortrait: nextPortrait,
                isMobileLandscape: nextLandscape,
              }
        );
      };

      updateOrient();
      window.addEventListener('resize', updateOrient, { passive: true });
      window.addEventListener('orientationchange', updateOrient, { passive: true });
      const mqPortrait = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
      const mqLandscape = window.matchMedia(
        '(orientation: landscape) and (max-height: 540px) and (max-width: 1023px)'
      );
      mqPortrait.addEventListener?.('change', updateOrient);
      mqLandscape.addEventListener?.('change', updateOrient);
      return () => {
        window.removeEventListener('resize', updateOrient);
        window.removeEventListener('orientationchange', updateOrient);
        mqPortrait.removeEventListener?.('change', updateOrient);
        mqLandscape.removeEventListener?.('change', updateOrient);
      };
    }, []);

    const { isMobilePortrait, isMobileLandscape } = viewportOrient;

    const sectionRef = useRef<HTMLElement | null>(null);
    const activeDotNodesRef = useRef<HTMLElement[]>([]);
    const activeStringNodesRef = useRef<HTMLElement[]>([]);
    const liveReadoutContainerRef = useRef<HTMLDivElement | null>(null);
    const dotNodeMapRef = useRef<Map<string, HTMLElement[]>>(new Map());
    const stringNodeMapRef = useRef<Map<string, HTMLElement[]>>(new Map());
    const pluckTimeoutRef = useRef<number | null>(null);
    const vibrateTimeoutRef = useRef<number | null>(null);
    const readoutElsRef = useRef<{
      badge: HTMLElement | null;
      deg: HTMLElement | null;
      pos: HTMLElement | null;
      hz: HTMLElement | null;
      activeWrap: HTMLElement | null;
      idleWrap: HTMLElement | null;
    }>({
      badge: null,
      deg: null,
      pos: null,
      hz: null,
      activeWrap: null,
      idleWrap: null,
    });

    useEffect(() => {
      return () => {
        if (pluckTimeoutRef.current !== null) {
          window.clearTimeout(pluckTimeoutRef.current);
          pluckTimeoutRef.current = null;
        }
        if (vibrateTimeoutRef.current !== null) {
          window.clearTimeout(vibrateTimeoutRef.current);
          vibrateTimeoutRef.current = null;
        }
      };
    }, []);

    const isFreeMode = activeTab === 'diapason';
    const isHarmonicsTab = activeTab === 'armonicos';
    const isTechniqueTab = activeTab === 'tecnica';
    const isArpeggioMode = activeTab === 'arpegios';
    const isIntervalMode =
      activeTab === 'fundamentos' && activePattern.subGroup === 'intervalos';

    const clearImperativeHighlight = useCallback(() => {
      for (const el of activeDotNodesRef.current) {
        el.classList.remove('is-fret-playing', 'is-fret-ghost-playing');
        const fingerBadge = el.querySelector<HTMLElement>(
          '[data-tech-finger-badge]'
        );
        if (fingerBadge && fingerBadge.dataset.defaultFinger) {
          fingerBadge.textContent = fingerBadge.dataset.defaultFinger;
        }
      }
      activeDotNodesRef.current = [];
      for (const el of activeStringNodesRef.current) {
        el.classList.remove('is-string-playing');
      }
      activeStringNodesRef.current = [];
    }, []);

    // Rebuild O(1) DOM node lookup maps whenever fretboard structure changes
    useEffect(() => {
      clearImperativeHighlight();
      const rootEl = sectionRef.current;
      const dotMap = new Map<string, HTMLElement[]>();
      const strMap = new Map<string, HTMLElement[]>();

      if (rootEl) {
        rootEl.querySelectorAll<HTMLElement>('[data-fret-coord]').forEach((el) => {
          const coord = el.dataset.fretCoord;
          if (!coord) return;
          const arr = dotMap.get(coord);
          if (arr) arr.push(el);
          else dotMap.set(coord, [el]);
        });

        rootEl.querySelectorAll<HTMLElement>('[data-string-line]').forEach((el) => {
          const strId = el.dataset.stringLine;
          if (!strId) return;
          const arr = strMap.get(strId);
          if (arr) arr.push(el);
          else strMap.set(strId, [el]);
        });
      }

      dotNodeMapRef.current = dotMap;
      stringNodeMapRef.current = strMap;

      const readout = liveReadoutContainerRef.current;
      if (readout) {
        readoutElsRef.current = {
          badge: readout.querySelector<HTMLElement>('[data-live-badge]'),
          deg: readout.querySelector<HTMLElement>('[data-live-degree]'),
          pos: readout.querySelector<HTMLElement>('[data-live-pos]'),
          hz: readout.querySelector<HTMLElement>('[data-live-hz]'),
          activeWrap: readout.querySelector<HTMLElement>('[data-live-active]'),
          idleWrap: readout.querySelector<HTMLElement>('[data-live-idle]'),
        };
      }
    }, [
      activeTab,
      stringCount,
      orientation,
      rootPitchClass,
      activePattern.id,
      showAllNotes,
      scaleApproachFingers,
      resolvedSteps,
      harmonicViewActive,
      harmonicMarkers,
      showGhostNotes,
      ghostMarkers,
      techniqueFretMetaMap,
      mobileZone,
      isMobilePortrait,
      clearImperativeHighlight,
    ]);

    useImperativeHandle(
      ref,
      () => ({
        setActiveNote(note: ResolvedSequenceNote | null) {
          clearImperativeHighlight();

          if (!note || isFreeMode) {
            const r = readoutElsRef.current;
            if (r.activeWrap && r.idleWrap) {
              r.activeWrap.style.display = 'none';
              r.idleWrap.style.display = 'inline';
            }
            return;
          }

          const coord = `${note.stringId}-${note.fret}`;
          const isGhost =
            note.articulation === 'ghost' || note.slapCode === 'X';

          if (!isGhost || showGhostNotes) {
            const dotNodes =
              dotNodeMapRef.current.get(coord) ??
              Array.from(
                sectionRef.current?.querySelectorAll<HTMLElement>(
                  `[data-fret-coord="${coord}"]`
                ) ?? []
              );
            const activeClass = isGhost
              ? 'is-fret-ghost-playing'
              : 'is-fret-playing';
            for (let i = 0; i < dotNodes.length; i++) {
              dotNodes[i].classList.add(activeClass);
              if (isTechniqueTab && note.fingerNumber) {
                const fingerBadge = dotNodes[i].querySelector<HTMLElement>(
                  '[data-tech-finger-badge]'
                );
                if (fingerBadge) {
                  fingerBadge.textContent = String(note.fingerNumber);
                }
              }
              activeDotNodesRef.current.push(dotNodes[i]);
            }
          }

          const strNodes =
            stringNodeMapRef.current.get(note.stringId) ??
            Array.from(
              sectionRef.current?.querySelectorAll<HTMLElement>(
                `[data-string-line="${note.stringId}"]`
              ) ?? []
            );
          for (let i = 0; i < strNodes.length; i++) {
            strNodes[i].classList.add('is-string-playing');
            activeStringNodesRef.current.push(strNodes[i]);
          }

          // Update cached live readout nodes directly without DOM queries or React re-renders
          const r = readoutElsRef.current;
          if (r.badge) {
            const strLabel = getStringLabel(note.stringId, notation);

            if (r.activeWrap && r.idleWrap && r.activeWrap.style.display !== 'flex') {
              r.activeWrap.style.display = 'flex';
              r.idleWrap.style.display = 'none';
            }

            if (isGhost) {
              r.badge.textContent = 'X';
              r.badge.style.backgroundColor = '#334155';
              r.badge.style.color = '#F8FAFC';
              if (r.deg) {
                r.deg.textContent =
                  note.ghostAttack === 'T'
                    ? 'X · T (Pulgar mute)'
                    : note.ghostAttack === 'P'
                    ? 'X · P (Pop mute)'
                    : 'X (Dead note)';
              }
              if (r.pos) {
                r.pos.textContent = `Cda ${strLabel} / Tr ${note.fret} (Muteo)`;
              }
              if (r.hz) r.hz.textContent = 'Percusiva';
            } else {
              const pc = ((note.midi % 12) + 12) % 12;
              const disp = getNoteDisplay(pc, notation);
              const octave = getNoteOctave(note.midi);
              const semitoneDiff = ((pc - rootPitchClass) + 12) % 12;
              const isOctave = semitoneDiff === 0 && note.semitone === 12;
              const degree = isIntervalMode
                ? getIntervalLabel(semitoneDiff, notation, isOctave)
                : getDegreeLabel(
                    note.semitone,
                    notation,
                    isOctave,
                    activePattern.degreeLabels
                  );
              const hz = midiToFrequency(note.midi).toFixed(1);
              const isHarm = note.articulation === 'harmonic';
              const harmMarker = harmonicMarkers?.get(coord);
              const finalDegree = harmMarker ? harmMarker.degreeLabel : degree;

              r.badge.textContent = `${disp.label}${octave}`;
              r.badge.style.backgroundColor = disp.color.bg;
              r.badge.style.color = disp.color.text;
              const liveRoleTag =
                isTechniqueTab && note.fingerNumber
                  ? `Dedo ${note.fingerNumber}${
                      note.rightHand ? ` · ${note.rightHand}` : ''
                    }${note.techTag ? ` · ${note.techTag}` : ''}`
                  : note.slapCode
                  ? `${finalDegree} · ${note.slapCode}`
                  : note.chordBarLabel
                  ? `${note.chordBarLabel} · ${finalDegree}`
                  : finalDegree;
              if (r.deg) r.deg.textContent = liveRoleTag;
              if (r.pos) {
                const roleSuffix = isHarm
                  ? ' (Arm.)'
                  : note.noteRole === 'chromatic'
                  ? ' (Crom.)'
                  : note.noteRole === 'passing'
                  ? ' (Paso)'
                  : '';
                r.pos.textContent = `Cda ${strLabel} / Tr ${note.fret}${roleSuffix}`;
              }
              if (r.hz) r.hz.textContent = `${hz} Hz`;
            }
          }
        },
      }),
      [
        clearImperativeHighlight,
        isFreeMode,
        isTechniqueTab,
        isIntervalMode,
        notation,
        rootPitchClass,
        activePattern.degreeLabels,
        harmonicMarkers,
        showGhostNotes,
      ]
    );

    const orderedStrings = useMemo(
      () => getOrderedStrings(stringCount, orientation),
      [stringCount, orientation]
    );

    const activeIntervalSet = useMemo(
      () => new Set(activePattern.intervals),
      [activePattern.intervals]
    );

    const guideToneSet = useMemo(
      () => new Set(activePattern.guideToneIntervals ?? []),
      [activePattern.guideToneIntervals]
    );

    const sequenceCoordSet = useMemo(() => {
      const set = new Set<string>();
      if (isFreeMode) return set;
      for (const s of resolvedSteps) {
        if (s.articulation === 'ghost' || s.slapCode === 'X') continue;
        set.add(`${s.stringId}-${s.fret}`);
      }
      return set;
    }, [resolvedSteps, isFreeMode]);

    const otherPositionCoordSet = useMemo(() => {
      const set = new Set<string>();
      if (isFreeMode) return set;
      for (const pos of availablePositions) {
        if (!activePosition || pos.id !== activePosition.id) {
          set.add(pos.id);
        }
      }
      return set;
    }, [availablePositions, activePosition, isFreeMode]);

    const desktopFrets = useMemo(
      () => Array.from({ length: MAX_FRET + 1 }, (_, i) => i),
      []
    );

    const currentMobileZoneObj =
      MOBILE_ZONES.find((z) => z.id === mobileZone) ?? MOBILE_ZONES[0];

    const mobileFrets = useMemo(() => {
      const arr: number[] = [];
      for (let f = currentMobileZoneObj.min; f <= currentMobileZoneObj.max; f++) {
        arr.push(f);
      }
      return arr;
    }, [currentMobileZoneObj]);

    const handleInteractivePluck = (
      e: React.PointerEvent | React.KeyboardEvent,
      stringId: StringId,
      fret: number,
      midi: number,
      isHarmonic = false,
      isGhost = false
    ) => {
      if ('button' in e && e.button !== 0 && e.pointerType === 'mouse') return;
      onPluckNote(stringId, fret, midi, isHarmonic, isGhost);

      // Direct fretboard shortcut: clicking another Tonic (T/R) or valid start anchor relocates the figure
      if (
        !isFreeMode &&
        !isHarmonicsTab &&
        !isTechniqueTab &&
        !isGhost &&
        onRelocateAtFret
      ) {
        const pc = ((midi % 12) + 12) % 12;
        const clickedCoord = `${stringId}-${fret}`;
        const isDifferentTonic =
          pc === rootPitchClass && (!activePosition || clickedCoord !== activePosition.id);
        const isOtherAnchor = otherPositionCoordSet.has(clickedCoord);
        if (isDifferentTonic || isOtherAnchor) {
          onRelocateAtFret(stringId, fret, midi);
        }
      }

      const key = `${stringId}-${fret}`;
      setRecentPluckKey(key);
      setVibratingString(stringId);
      if (pluckTimeoutRef.current !== null) {
        window.clearTimeout(pluckTimeoutRef.current);
      }
      if (vibrateTimeoutRef.current !== null) {
        window.clearTimeout(vibrateTimeoutRef.current);
      }
      pluckTimeoutRef.current = window.setTimeout(() => {
        pluckTimeoutRef.current = null;
        setRecentPluckKey((prev) => (prev === key ? null : prev));
      }, 280);
      vibrateTimeoutRef.current = window.setTimeout(() => {
        vibrateTimeoutRef.current = null;
        setVibratingString((prev) => (prev === stringId ? null : prev));
      }, 240);
    };

    const inspectDetails = useMemo(() => {
      if (!lastPlucked) return null;
      if (lastPlucked.isGhost) {
        const gm = ghostMarkers?.get(`${lastPlucked.stringId}-${lastPlucked.fret}`);
        const degLabel =
          gm?.attack === 'T'
            ? 'X · T (Pulgar mute)'
            : gm?.attack === 'P'
            ? 'X · P (Pop mute)'
            : 'X (Dead note)';
        return {
          noteLabel: 'X',
          octave: null as number | null,
          degree: degLabel,
          hz: 'Percusiva',
          color: { bg: '#334155', text: '#F8FAFC' },
          stringLabel: getStringLabel(lastPlucked.stringId, notation),
          fret: lastPlucked.fret,
          isHarmonic: false,
          isGhost: true,
        };
      }
      const pc = ((lastPlucked.midi % 12) + 12) % 12;
      const disp = getNoteDisplay(pc, notation);
      const octave = getNoteOctave(lastPlucked.midi);
      const semitoneDiff = ((pc - rootPitchClass) + 12) % 12;
      const marker = harmonicMarkers?.get(`${lastPlucked.stringId}-${lastPlucked.fret}`);
      const techMeta = isTechniqueTab
        ? techniqueFretMetaMap?.get(`${lastPlucked.stringId}-${lastPlucked.fret}`)
        : undefined;
      const degree = techMeta
        ? `Dedo ${techMeta.finger}${techMeta.tag ? ` · ${techMeta.tag}` : ''}`
        : marker
        ? marker.degreeLabel
        : isIntervalMode
        ? getIntervalLabel(semitoneDiff, notation, false)
        : getDegreeLabel(
            semitoneDiff,
            notation,
            false,
            isFreeMode ? undefined : activePattern.degreeLabels
          );
      const hz = midiToFrequency(lastPlucked.midi);
      return {
        noteLabel: disp.label,
        octave,
        degree,
        hz: `${hz.toFixed(1)} Hz`,
        color: disp.color,
        stringLabel: getStringLabel(lastPlucked.stringId, notation),
        fret: lastPlucked.fret,
        isHarmonic: Boolean(lastPlucked.isHarmonic),
        isGhost: false,
      };
    }, [
      lastPlucked,
      notation,
      rootPitchClass,
      isFreeMode,
      isTechniqueTab,
      isIntervalMode,
      activePattern.degreeLabels,
      harmonicMarkers,
      techniqueFretMetaMap,
      ghostMarkers,
    ]);

    // Sync manual fret pluck back into the imperative readout DOM after playback stops
    useEffect(() => {
      const r = readoutElsRef.current;
      if (!r.activeWrap || !r.idleWrap) return;
      if (!inspectDetails) {
        r.activeWrap.style.display = 'none';
        r.idleWrap.style.display = 'inline';
        return;
      }
      r.activeWrap.style.display = 'flex';
      r.idleWrap.style.display = 'none';
      if (r.badge) {
        r.badge.textContent = inspectDetails.isGhost
          ? 'X'
          : `${inspectDetails.noteLabel}${inspectDetails.octave ?? ''}`;
        r.badge.style.backgroundColor = inspectDetails.color.bg;
        r.badge.style.color = inspectDetails.color.text;
      }
      if (r.deg) r.deg.textContent = inspectDetails.degree;
      if (r.pos) {
        r.pos.textContent = `Cda ${inspectDetails.stringLabel} / Tr ${inspectDetails.fret}${
          inspectDetails.isHarmonic
            ? ' (Arm.)'
            : inspectDetails.isGhost
            ? ' (Muteo)'
            : ''
        }`;
      }
      if (r.hz) r.hz.textContent = inspectDetails.hz;
    }, [inspectDetails]);

  const topStrStandard = getStringLabel('G', notation);
  const lowStr4 = getStringLabel('E', notation);
  const lowStr5 = getStringLabel('B', notation);
  const lowestActiveStr = stringCount === 5 ? lowStr5 : lowStr4;
  const rootSymbol = getRootSymbol(notation);
  const rootTerm = getRootTerm(notation);

  const verticalOrderedStrings = useMemo(
    () => [...orderedStrings].reverse(),
    [orderedStrings]
  );

  const renderFretCell = (
    bassStr: (typeof orderedStrings)[number],
    fret: number,
    isMobileView: boolean,
    isVertical: boolean
  ) => {
    const strName = getStringLabel(bassStr.id, notation);
    const coordKey = `${bassStr.id}-${fret}`;
    const harmonicMarker = harmonicViewActive
      ? harmonicMarkers?.get(coordKey) ?? null
      : null;
    const isHarmonicDiamond =
      harmonicMarker !== null && harmonicMarker.kind !== 'fretted';
    const isArtificialHarmonic = harmonicMarker?.kind === 'artificial-harmonic';

    const midi = harmonicMarker ? harmonicMarker.midi : bassStr.openMidi + fret;
    const pc = ((midi % 12) + 12) % 12;
    const semitoneDiff = ((pc - rootPitchClass) + 12) % 12;
    const techMeta = isTechniqueTab
      ? techniqueFretMetaMap?.get(coordKey) ?? null
      : null;
    const isRoot = isTechniqueTab
      ? false
      : harmonicMarker
      ? harmonicMarker.isRoot
      : semitoneDiff === 0;
    const inScale = activeIntervalSet.has(semitoneDiff);
    const inSequence = sequenceCoordSet.has(coordKey);
    const isGuideTone = isArpeggioMode && guideToneSet.has(semitoneDiff);

    const hasApproachMap =
      !isFreeMode &&
      !isHarmonicsTab &&
      !isTechniqueTab &&
      Boolean(scaleApproachFingers && scaleApproachFingers.size > 0);
    const approachFinger = scaleApproachFingers?.get(coordKey);
    const inApproach = approachFinger !== undefined;

    // Notes belonging strictly to the active position being studied in all modules
    const inStudyPosition = isHarmonicsTab
      ? harmonicMarker !== null
      : isFreeMode
      ? true
      : hasApproachMap
      ? inApproach || inSequence
      : inSequence;

    const isInversionBass =
      !isFreeMode &&
      !isHarmonicsTab &&
      !isTechniqueTab &&
      inversionStartCoord !== null &&
      coordKey === inversionStartCoord;

    const isRelocatableAnchor =
      !isFreeMode &&
      !isHarmonicsTab &&
      !isTechniqueTab &&
      !inStudyPosition &&
      (otherPositionCoordSet.has(coordKey) || isRoot);

    const isManualPlucked = recentPluckKey === coordKey;

    const ghostMarker =
      !isFreeMode && !isHarmonicsTab && !isTechniqueTab && showGhostNotes
        ? ghostMarkers?.get(coordKey) ?? null
        : null;
    const isGhostCell = ghostMarker !== null && !inStudyPosition;

    // Hide non-position notes by default across all study tabs to avoid visual clutter
    const shouldShowDot = isHarmonicsTab
      ? harmonicMarker !== null || showAllNotes || isManualPlucked
      : isFreeMode ||
        inStudyPosition ||
        isGhostCell ||
        showAllNotes ||
        isManualPlucked;

    const isSecondaryScaleNote =
      !isFreeMode &&
      !isHarmonicsTab &&
      !isTechniqueTab &&
      showAllNotes &&
      !inStudyPosition &&
      !isGhostCell &&
      inScale &&
      !isManualPlucked;

    const isDimmed = isHarmonicsTab
      ? showAllNotes && !harmonicMarker && !isManualPlucked
      : isTechniqueTab
      ? showAllNotes && !inStudyPosition && !isManualPlucked
      : isFreeMode && harmonicOverlayInFreeMode
      ? !harmonicMarker && !isManualPlucked
      : !isFreeMode &&
        showAllNotes &&
        !inStudyPosition &&
        !isGhostCell &&
        !inScale &&
        !isManualPlucked;

    const noteDisp = getNoteDisplay(pc, notation);
    const fingerLabel = techMeta
      ? String(techMeta.finger)
      : harmonicMarker
      ? harmonicMarker.fingerLabel
      : approachFinger ?? getSuggestedFinger(fret, isFreeMode ? 1 : boxMinFret);
    const isInvertedOctaveRoot =
      isArpeggioMode &&
      inversionStartCoord !== null &&
      isRoot &&
      inStudyPosition;
    const degreeLabel = harmonicMarker
      ? harmonicMarker.degreeLabel
      : isIntervalMode
      ? getIntervalLabel(semitoneDiff, notation, false)
      : getDegreeLabel(
          isInvertedOctaveRoot ? 12 : semitoneDiff,
          notation,
          isInvertedOctaveRoot,
          isFreeMode ? undefined : activePattern.degreeLabels
        );

    let circleText = noteDisp.label;
    if (labelMode === 'degree') {
      circleText = degreeLabel;
    } else if (labelMode === 'fingering') {
      circleText = fingerLabel;
    }

    const bgHex = noteDisp.isAccidental
      ? noteDisp.color.bgAccidental
      : noteDisp.color.bg;

    const dotSizePrimary = isVertical
      ? stringCount === 5
        ? 'h-8 w-8 text-[10px]'
        : 'h-9 w-9 text-[11px]'
      : isMobileView
      ? isMobileLandscape
        ? 'h-8 w-8 text-[10px]'
        : 'h-9 w-9 text-[11px]'
      : 'h-9 w-9 xl:h-10 xl:w-10 text-[11px] xl:text-xs';

    const dotSizeSecondary = isVertical
      ? 'h-7 w-7 text-[10px]'
      : isMobileView
      ? 'h-7 w-7 text-[10px]'
      : 'h-7 w-7 xl:h-8 xl:w-8 text-[10px]';

    const ghostSize = isVertical
      ? 'h-8 w-8 text-xs'
      : isMobileView
      ? 'h-8 w-8 text-xs'
      : 'h-8 w-8 xl:h-9 xl:w-9 text-xs xl:text-sm';

    const harmonicSize = isVertical
      ? stringCount === 5
        ? 'h-8 w-8 text-[10px]'
        : 'h-9 w-9 text-[11px]'
      : isMobileView
      ? isMobileLandscape
        ? 'h-8 w-8 text-[10px]'
        : 'h-9 w-9 text-[11px]'
      : 'h-9 w-9 xl:h-10 xl:w-10 text-[11px] xl:text-xs';

    return (
      <button
        key={coordKey}
        type="button"
        onPointerDown={(e) =>
          handleInteractivePluck(
            e,
            bassStr.id,
            fret,
            midi,
            isHarmonicDiamond,
            isGhostCell
          )
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleInteractivePluck(
              e,
              bassStr.id,
              fret,
              midi,
              isHarmonicDiamond,
              isGhostCell
            );
          }
        }}
        title={
          isGhostCell
            ? `Nota fantasma / Dead note (X${
                ghostMarker?.attack === 'T'
                  ? ' · Pulgar T'
                  : ghostMarker?.attack === 'P'
                  ? ' · Pop P'
                  : ' · Muteo'
              }) · Cda ${strName} · Tr ${fret}`
            : isHarmonicDiamond
            ? `${
                isArtificialHarmonic
                  ? `Armónico Artificial (+12 · roza Tr ${harmonicMarker?.artificialTouchFret})`
                  : `Armónico Natural (Tr ${fret})`
              } → ${noteDisp.label}${getNoteOctave(midi)} · ${degreeLabel}`
            : isRelocatableAnchor
            ? `Reubicar posición aquí (${rootTerm} ${noteDisp.label} · Cda ${strName} · Tr ${fret})`
            : undefined
        }
        aria-label={
          isGhostCell
            ? `Cuerda ${strName}, traste ${fret}, nota fantasma muteada X${
                ghostMarker?.attack === 'T'
                  ? ' con pulgar'
                  : ghostMarker?.attack === 'P'
                  ? ' con pop'
                  : ''
              }`
            : `Cuerda ${strName}, traste ${fret}, ${
                isHarmonicDiamond ? 'armónico ' : ''
              }nota ${noteDisp.label}, grado ${degreeLabel}${
                isRelocatableAnchor ? ', clic para reubicar posición aquí' : ''
              }`
        }
        style={isVertical ? undefined : { flex: fret === 0 ? '0.9 1 0%' : '1 1 0%' }}
        className={`group relative z-10 flex items-center justify-center touch-manipulation select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F59E0B] ${
          isVertical ? 'h-full w-full' : 'h-full'
        }`}
      >
        {shouldShowDot ? (
          isGhostCell ? (
            <span
              data-fret-coord={coordKey}
              data-ghost-node="true"
              className={`relative flex items-center justify-center rounded-lg border-2 border-dashed border-[#94A3B8] bg-[#1C202B] font-mono font-black tracking-tight text-[#CBD5E1] shadow-[0_0_0_2px_#09090B] ${ghostSize} ${
                isManualPlucked
                  ? 'is-fret-playing'
                  : 'opacity-95 group-hover:scale-115 group-hover:border-white group-hover:text-white'
              }`}
            >
              X
              {ghostMarker?.attack && ghostMarker.attack !== 'F' && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-0.5 text-[8px] font-black text-[#09090B] border border-[#09090B] ${
                    ghostMarker.attack === 'P' ? 'bg-[#38BDF8]' : 'bg-[#F97316]'
                  }`}
                >
                  {ghostMarker.attack}
                </span>
              )}
            </span>
          ) : isHarmonicDiamond ? (
            <span
              data-fret-coord={coordKey}
              data-harmonic-node="true"
              className={`relative flex items-center justify-center ${harmonicSize} ${
                isManualPlucked
                  ? 'is-fret-playing'
                  : 'opacity-100 group-hover:scale-115'
              }`}
            >
              <span
                aria-hidden="true"
                className="harmonic-diamond pointer-events-none absolute inset-[3px] rotate-45 rounded-[5px] border-2 transition-colors"
                style={{
                  backgroundColor: bgHex,
                  borderColor: isArtificialHarmonic
                    ? '#C084FC'
                    : isRoot
                    ? '#F59E0B'
                    : '#38BDF8',
                  boxShadow: isArtificialHarmonic
                    ? '0 0 0 2px #09090B, 0 0 10px rgba(192,132,252,0.55)'
                    : isRoot
                    ? '0 0 0 2px #09090B, 0 0 10px rgba(245,158,11,0.6)'
                    : '0 0 0 2px #09090B, 0 0 10px rgba(56,189,248,0.5)',
                }}
              />
              <span
                className="harmonic-label relative z-10 font-mono font-bold tracking-tight leading-none"
                style={{ color: noteDisp.color.text }}
              >
                {circleText}
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[8px] font-black text-[#09090B] border border-[#09090B] ${
                  isArtificialHarmonic ? 'bg-[#C084FC]' : 'bg-[#38BDF8]'
                }`}
              >
                {isArtificialHarmonic ? '+12' : '◊'}
              </span>
            </span>
          ) : (
            (() => {
              const walkingRole =
                !isFreeMode && !isHarmonicsTab && inStudyPosition
                  ? grooveNoteRoleMap?.get(coordKey) ?? null
                  : null;
              const isWalkingChordTarget = walkingRole === 'chord-tone';
              const isWalkingPassing = walkingRole === 'passing';
              const isWalkingChromatic = walkingRole === 'chromatic';

              return (
                <span
                  data-fret-coord={coordKey}
                  style={{
                    backgroundColor: bgHex,
                    color: noteDisp.color.text,
                    borderColor: isInversionBass
                      ? '#38BDF8'
                      : isRoot
                      ? '#F59E0B'
                      : isWalkingChromatic
                      ? '#C084FC'
                      : isWalkingPassing
                      ? '#38BDF8'
                      : isWalkingChordTarget
                      ? '#FFFFFF'
                      : isGuideTone && inStudyPosition
                      ? '#FFFFFF'
                      : inStudyPosition && !isFreeMode
                      ? 'rgba(255,255,255,0.45)'
                      : noteDisp.isAccidental
                      ? noteDisp.color.border
                      : 'rgba(255,255,255,0.22)',
                    boxShadow: isInversionBass
                      ? '0 0 0 2px #09090B, 0 0 0 4px #38BDF8'
                      : isRoot && inStudyPosition
                      ? '0 0 0 2px #09090B, 0 0 0 3.5px #F59E0B'
                      : isWalkingChromatic
                      ? '0 0 0 2px #09090B, 0 0 0 3px rgba(192,132,252,0.85)'
                      : isWalkingPassing
                      ? '0 0 0 2px #09090B, 0 0 0 3px rgba(56,189,248,0.85)'
                      : isWalkingChordTarget
                      ? '0 0 0 2px #09090B, 0 0 0 3px rgba(255,255,255,0.85)'
                      : isGuideTone && inStudyPosition
                      ? '0 0 0 2px #09090B, 0 0 0 3px rgba(255,255,255,0.85)'
                      : undefined,
                  }}
                  className={`relative flex items-center justify-center rounded-full font-mono font-bold tracking-tight ${
                    inStudyPosition || isManualPlucked
                      ? dotSizePrimary
                      : dotSizeSecondary
                  } ${
                    isWalkingPassing || isWalkingChromatic
                      ? 'border-2 border-dashed'
                      : 'border'
                  } ${
                    !isWalkingPassing &&
                    !isWalkingChromatic &&
                    noteDisp.isAccidental &&
                    !isRoot &&
                    !isGuideTone &&
                    !isInversionBass
                      ? 'border-dashed'
                      : ''
                  } ${
                    isManualPlucked
                      ? 'is-fret-playing'
                      : isSecondaryScaleNote
                      ? 'opacity-28 group-hover:opacity-90 group-hover:scale-110'
                      : isDimmed
                      ? 'opacity-18 group-hover:opacity-80 group-hover:scale-110'
                      : isWalkingPassing || isWalkingChromatic
                      ? 'opacity-90 group-hover:opacity-100 group-hover:scale-115'
                      : 'opacity-100 group-hover:scale-115'
                  }`}
                >
                  {circleText}
                  {ghostMarker && inStudyPosition && (
                    <span
                      aria-hidden="true"
                      data-ghost-badge
                      className="ghost-corner-badge pointer-events-none absolute -top-2 -left-2 z-20 flex h-[18px] min-w-[18px] items-center justify-center rounded border border-dashed border-[#CBD5E1] bg-[#1C202B] px-0.5 font-mono text-[9px] font-black text-[#E2E8F0] shadow-[0_0_0_1.5px_#09090B] leading-none"
                    >
                      X
                    </span>
                  )}
                  {isRoot && inStudyPosition && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#F59E0B] border border-[#09090B]"
                    />
                  )}
                  {isInversionBass && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#38BDF8] text-[9px] font-black text-[#09090B] border border-[#09090B]"
                    >
                      B
                    </span>
                  )}
                  {(isWalkingPassing || isWalkingChromatic) && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-0.5 text-[8px] font-black text-[#09090B] border border-[#09090B] ${
                        isWalkingChromatic ? 'bg-[#C084FC]' : 'bg-[#38BDF8]'
                      }`}
                    >
                      {isWalkingChromatic ? 'Cr' : 'P'}
                    </span>
                  )}
                  {(() => {
                    const realSlapCode =
                      !isFreeMode && !isHarmonicsTab && inStudyPosition
                        ? slapCodeByCoord?.get(coordKey) ?? null
                        : null;
                    if (!realSlapCode || realSlapCode === 'X') {
                      return null;
                    }
                    const badgeBg =
                      realSlapCode === 'P'
                        ? 'bg-[#38BDF8]'
                        : realSlapCode === 'H'
                        ? 'bg-[#22C55E]'
                        : realSlapCode === 'L'
                        ? 'bg-[#EAB308]'
                        : realSlapCode === 'S'
                        ? 'bg-[#A855F7] text-white'
                        : realSlapCode === 'Tb↓' || realSlapCode === 'Tb↑'
                        ? 'bg-[#FB7185]'
                        : 'bg-[#F97316]';
                    return (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded px-0.5 text-[8px] font-black text-[#09090B] border border-[#09090B] leading-none ${badgeBg}`}
                      >
                        {realSlapCode}
                      </span>
                    );
                  })()}
                  {techMeta && inStudyPosition && labelMode !== 'fingering' && (
                    <span
                      aria-hidden="true"
                      data-tech-finger-badge
                      data-default-finger={String(techMeta.finger)}
                      className="pointer-events-none absolute -top-1.5 -left-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] font-mono text-[9px] font-black text-[#09090B] border border-[#09090B] leading-none"
                    >
                      {techMeta.finger}
                    </span>
                  )}
                  {techMeta?.tag && inStudyPosition && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute -bottom-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded px-0.5 font-mono text-[8px] font-black text-[#09090B] border border-[#09090B] leading-none ${
                        techMeta.tag === 'H'
                          ? 'bg-[#22C55E]'
                          : techMeta.tag === 'P'
                          ? 'bg-[#38BDF8]'
                          : techMeta.tag === 'Ancla'
                          ? 'bg-[#F59E0B]'
                          : 'bg-[#C084FC]'
                      }`}
                    >
                      {techMeta.tag === 'Ancla'
                        ? 'A'
                        : techMeta.tag === 'Sost.'
                        ? 'S'
                        : techMeta.tag}
                    </span>
                  )}
                  {isGuideTone &&
                    !isRoot &&
                    !isInversionBass &&
                    inStudyPosition && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-white border border-[#09090B]"
                      />
                    )}
                </span>
              );
            })()
          )
        ) : isRelocatableAnchor ? (
          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-[#F59E0B]/40 bg-[#F59E0B]/5 font-mono text-[9px] font-bold text-[#F59E0B]/60 transition-all duration-120 group-hover:scale-115 group-hover:border-[#F59E0B] group-hover:bg-[#F59E0B]/20 group-hover:text-[#F59E0B]">
            {isRoot ? rootSymbol : noteDisp.label}
          </span>
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/0 text-[10px] font-mono text-white/0 transition-all duration-120 group-hover:bg-white/10 group-hover:text-white/70">
            {noteDisp.label}
          </span>
        )}
      </button>
    );
  };

  const renderHorizontalFretboardGrid = (frets: number[], isMobileView: boolean) => {
    const isScrollableMobile =
      isMobileView && mobileZone === '0-12' && !isMobileLandscape;

    return (
      <div
        className={`relative rounded-xl border border-[#252730] bg-[#121318] overflow-hidden ${
          isScrollableMobile ? 'overflow-x-auto fretboard-scroll' : ''
        }`}
      >
        <div
          className={isScrollableMobile ? 'min-w-[740px]' : 'w-full'}
          role="region"
          aria-label="Diapasón interactivo de bajo eléctrico"
        >
          {/* Fret Numbers Header */}
          <div className="flex items-center border-b border-[#22242C] bg-[#0D0E12]">
            <div className="w-11 sm:w-14 shrink-0 py-1.5 sm:py-2 text-center font-mono text-[11px] font-semibold text-[#7A8090] border-r border-[#252730]">
              Cda
            </div>
            <div className="flex flex-1">
              {frets.map((fret) => {
                const isMarker = INLAY_FRETS.has(fret);
                const isNut = fret === 0;
                const isHarmonicNodeCol =
                  harmonicViewActive && isNaturalHarmonicFret(fret);
                return (
                  <div
                    key={fret}
                    style={{ flex: isNut ? '0.9 1 0%' : '1 1 0%' }}
                    className={`py-1.5 sm:py-2 text-center font-mono text-[11px] tabular-nums select-none ${
                      isNut
                        ? 'text-[#F59E0B] font-bold border-r-2 border-[#D4AF37]/60 bg-[#171510]'
                        : isHarmonicNodeCol
                        ? 'text-[#38BDF8] font-bold bg-[#38BDF8]/8'
                        : isMarker
                        ? 'text-[#E5E7EB] font-semibold'
                        : 'text-[#6A7080]'
                    }`}
                  >
                    {isNut ? (
                      '0'
                    ) : isHarmonicNodeCol ? (
                      <span className="inline-flex items-center justify-center gap-0.5">
                        <span className="text-[8px]">◊</span>
                        <span>{fret}</span>
                      </span>
                    ) : (
                      fret
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Strings & Fingerboard Surface */}
          <div className="relative bg-gradient-to-b from-[#171514] via-[#1B1816] to-[#141211]">
            {/* Fretwire dividers + Inlay dots layer */}
            <div className="pointer-events-none absolute inset-0 flex">
              <div className="w-11 sm:w-14 shrink-0" />
              <div className="relative flex flex-1">
                {frets.map((fret) => {
                  const isNut = fret === 0;
                  const isSingleInlay =
                    fret === 3 || fret === 5 || fret === 7 || fret === 9 || fret === 15;
                  const isDoubleInlay = fret === 12;

                  return (
                    <div
                      key={`wire-${fret}`}
                      style={{ flex: isNut ? '0.9 1 0%' : '1 1 0%' }}
                      className={`relative h-full ${
                        isNut
                          ? 'bg-[#0F0F13]/85 border-r-[4px] border-[#C9A86A]'
                          : 'border-r border-[#464A57]/80'
                      }`}
                    >
                      {!isNut && (
                        <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-gradient-to-b from-white/10 via-white/25 to-white/10" />
                      )}

                      {isSingleInlay && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="h-3.5 w-3.5 rounded-full bg-[#D4B475]/25 ring-1 ring-[#D4B475]/35" />
                        </div>
                      )}

                      {isDoubleInlay && (
                        <div className="absolute inset-0 flex flex-col items-center justify-evenly py-4">
                          <span className="h-3.5 w-3.5 rounded-full bg-[#D4B475]/32 ring-1 ring-[#D4B475]/45" />
                          <span className="h-3.5 w-3.5 rounded-full bg-[#D4B475]/32 ring-1 ring-[#D4B475]/45" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive String Rows */}
            <div className="relative z-10 flex flex-col">
              {orderedStrings.map((bassStr) => {
                const strName = getStringLabel(bassStr.id, notation);
                const isStrVibrating = vibratingString === bassStr.id;

                return (
                  <div
                    key={bassStr.id}
                    className="landscape-fret-row relative flex items-center h-[58px] sm:h-[64px]"
                  >
                    {/* String Tuning Label Column (strictly follows global notation) */}
                    <div className="w-11 sm:w-14 shrink-0 h-full flex flex-col items-center justify-center border-r border-[#252730] bg-[#0F1014]/95 select-none z-20">
                      <span className="font-mono text-xs sm:text-sm font-bold text-white leading-none">
                        {strName}
                      </span>
                      <span className="font-mono text-[10px] text-[#7A8090] mt-0.5 tabular-nums">
                        {getNoteOctave(bassStr.openMidi)}
                      </span>
                    </div>

                    {/* Metallic String Line */}
                    <div className="relative flex flex-1 h-full items-center">
                      <div
                        data-string-line={bassStr.id}
                        data-string-orientation="horizontal"
                        className={`pointer-events-none absolute left-0 right-0 z-0 ${
                          isStrVibrating ? 'animate-string-pluck is-string-playing' : ''
                        }`}
                        style={{
                          height: `${bassStr.gaugePx}px`,
                          background:
                            'linear-gradient(180deg, #B8BECB 0%, #6D7382 55%, #3C404A 100%)',
                          boxShadow: '0 2px 3px rgba(0,0,0,0.65)',
                        }}
                      />

                      {/* Fret Cells */}
                      {frets.map((fret) =>
                        renderFretCell(bassStr, fret, isMobileView, false)
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Fret Reference Strip */}
          <div className="flex items-center border-t border-[#22242C] bg-[#0D0E12]">
            <div className="w-11 sm:w-14 shrink-0 py-1.5 text-center font-mono text-[10px] text-[#5B606E] border-r border-[#252730]">
              {orientation === 'standard' ? 'Std' : 'Esp'}
            </div>
            <div className="flex flex-1">
              {frets.map((fret) => (
                <div
                  key={`bot-${fret}`}
                  style={{ flex: fret === 0 ? '0.9 1 0%' : '1 1 0%' }}
                  className="py-1.5 flex items-center justify-center"
                >
                  {INLAY_FRETS.has(fret) ? (
                    <span className="font-mono text-[10px] font-semibold text-[#F59E0B]/80 tabular-nums">
                      {fret === 12 ? 'XII' : fret}
                    </span>
                  ) : (
                    <span className="h-1 w-1 rounded-full bg-[#262934]" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderVerticalFretboardGrid = (frets: number[]) => {
    const gridColsClass = stringCount === 5 ? 'grid-cols-5' : 'grid-cols-4';
    const minFretShown = frets[0] ?? 0;
    const maxFretShown = frets[frets.length - 1] ?? 12;

    return (
      <div
        className="relative w-full max-w-full rounded-xl border border-[#252730] bg-[#121318] overflow-hidden"
        role="region"
        aria-label="Diapasón interactivo vertical de bajo eléctrico"
      >
        {/* Top String Headers (distributed horizontally across container width) */}
        <div className="flex items-center border-b border-[#22242C] bg-[#0D0E12]">
          <div className="w-10 shrink-0 py-2 text-center font-mono text-[10px] font-semibold text-[#7A8090] border-r border-[#252730]">
            Tr.
          </div>
          <div className={`grid flex-1 ${gridColsClass}`}>
            {verticalOrderedStrings.map((bassStr) => {
              const strName = getStringLabel(bassStr.id, notation);
              return (
                <div
                  key={`vhdr-${bassStr.id}`}
                  className="flex flex-col items-center justify-center py-2 border-r border-[#1F212B] last:border-r-0 select-none"
                >
                  <span className="font-mono text-xs font-bold text-white leading-none">
                    {strName}
                  </span>
                  <span className="font-mono text-[10px] text-[#7A8090] mt-0.5 tabular-nums">
                    {getNoteOctave(bassStr.openMidi)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable Vertical Fretboard Surface (no horizontal overflow) */}
        <div className="relative max-h-[60vh] overflow-y-auto overflow-x-hidden fretboard-scroll bg-gradient-to-r from-[#171514] via-[#1B1816] to-[#141211]">
          {/* Continuous Vertical Metallic String Lines */}
          <div className="pointer-events-none absolute inset-0 flex z-0">
            <div className="w-10 shrink-0 bg-[#0F1014]/95 border-r border-[#252730]" />
            <div className={`grid flex-1 ${gridColsClass}`}>
              {verticalOrderedStrings.map((bassStr) => {
                const isStrVibrating = vibratingString === bassStr.id;
                return (
                  <div
                    key={`vline-${bassStr.id}`}
                    className="relative flex justify-center h-full"
                  >
                    <div
                      data-string-line={bassStr.id}
                      data-string-orientation="vertical"
                      className={`h-full ${
                        isStrVibrating
                          ? 'animate-string-pluck-vertical is-string-playing'
                          : ''
                      }`}
                      style={{
                        width: `${bassStr.gaugePx}px`,
                        background:
                          'linear-gradient(90deg, #B8BECB 0%, #6D7382 55%, #3C404A 100%)',
                        boxShadow: '2px 0 3px rgba(0,0,0,0.65)',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Staggered Fret Rows along Vertical Axis */}
          <div className="relative z-10 flex flex-col">
            {frets.map((fret) => {
              const isNut = fret === 0;
              const isMarker = INLAY_FRETS.has(fret);
              const isHarmonicNodeRow =
                harmonicViewActive && isNaturalHarmonicFret(fret);
              const isSingleInlay =
                fret === 3 ||
                fret === 5 ||
                fret === 7 ||
                fret === 9 ||
                fret === 15;
              const isDoubleInlay = fret === 12;
              const rowHeightPx = isNut
                ? 50
                : Math.max(48, 60 - Math.floor(fret * 0.8));

              return (
                <div
                  key={`vrow-${fret}`}
                  style={{ height: `${rowHeightPx}px` }}
                  className="relative flex items-stretch"
                >
                  {/* Fret Number Gutter */}
                  <div
                    className={`w-10 shrink-0 flex items-center justify-center border-r border-[#252730] font-mono text-[11px] tabular-nums select-none ${
                      isNut
                        ? 'text-[#F59E0B] font-bold bg-[#171510] border-b-[4px] border-b-[#C9A86A]'
                        : isHarmonicNodeRow
                        ? 'text-[#38BDF8] font-bold bg-[#101822]/90 border-b border-b-[#252730]'
                        : isMarker
                        ? 'text-[#E5E7EB] font-semibold bg-[#0F1014]/95 border-b border-b-[#252730]'
                        : 'text-[#6A7080] bg-[#0F1014]/95 border-b border-b-[#22242C]'
                    }`}
                  >
                    {isNut ? (
                      '0'
                    ) : isHarmonicNodeRow ? (
                      <span className="inline-flex items-center justify-center gap-0.5">
                        <span className="text-[8px]">◊</span>
                        <span>{fret}</span>
                      </span>
                    ) : (
                      fret
                    )}
                  </div>

                  {/* Fret Row Surface: Horizontal Fretwire + Inlays + Interactive Cells */}
                  <div
                    className={`relative flex-1 grid ${gridColsClass} ${
                      isNut
                        ? 'bg-[#0F0F13]/85 border-b-[4px] border-[#C9A86A]'
                        : 'border-b border-[#464A57]/80'
                    }`}
                  >
                    {!isNut && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-white/10 via-white/25 to-white/10"
                      />
                    )}

                    {isSingleInlay && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
                      >
                        <span className="h-3 w-3 rounded-full bg-[#D4B475]/25 ring-1 ring-[#D4B475]/35" />
                      </div>
                    )}

                    {isDoubleInlay && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-evenly px-6 z-0"
                      >
                        <span className="h-3 w-3 rounded-full bg-[#D4B475]/32 ring-1 ring-[#D4B475]/45" />
                        <span className="h-3 w-3 rounded-full bg-[#D4B475]/32 ring-1 ring-[#D4B475]/45" />
                      </div>
                    )}

                    {verticalOrderedStrings.map((bassStr) =>
                      renderFretCell(bassStr, fret, true, true)
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Vertical Diagram Status Strip */}
        <div className="flex items-center justify-between gap-2 border-t border-[#22242C] bg-[#0D0E12] px-3 py-1.5 font-mono text-[10px] text-[#7A8090]">
          <span>
            {orientation === 'standard'
              ? `Estándar (${lowestActiveStr} → ${topStrStandard})`
              : `Espejo (${topStrStandard} → ${lowestActiveStr})`}
          </span>
          <span className="tabular-nums text-[#A1A6B4]">
            Trastes {minFretShown}–{maxFretShown}
            {frets.length > 9 ? ' · desliza ↓' : ''}
          </span>
        </div>
      </div>
    );
  };

    return (
      <section ref={sectionRef} id="diapason" className="scroll-mt-20">
      {/* Fretboard Toolbar */}
      <div className="landscape-fret-toolbar mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#22242C] bg-[#111216] p-3">
        {/* Left: 4/5 Strings & Orientation */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Número de cuerdas"
            className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            <button
              type="button"
              onClick={() => onChangeStringCount(4)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                stringCount === 4
                  ? 'bg-[#F97316] text-[#09090B]'
                  : 'text-[#A1A6B4] hover:text-white'
              }`}
            >
              4 cuerdas ({lowStr4}–{topStrStandard})
            </button>
            <button
              type="button"
              onClick={() => onChangeStringCount(5)}
              className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                stringCount === 5
                  ? 'bg-[#F97316] text-[#09090B]'
                  : 'text-[#A1A6B4] hover:text-white'
              }`}
            >
              5 cuerdas ({lowStr5}–{topStrStandard})
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleOrientation}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A2D39] bg-[#171920] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#E5E7EB] whitespace-nowrap transition-colors hover:border-[#F97316]/60 hover:text-white cursor-pointer"
            title="Alternar entre vista estándar y vista espejo del bajista"
          >
            {isMobilePortrait ? (
              <FlipHorizontal2 className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            ) : (
              <FlipVertical2 className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            )}
            <span>
              {isMobilePortrait
                ? orientation === 'standard'
                  ? `Estándar (${lowestActiveStr}→${topStrStandard})`
                  : `Espejo (${topStrStandard}→${lowestActiveStr})`
                : orientation === 'standard'
                ? `Vista Estándar (${topStrStandard} arriba)`
                : `Vista Espejo (${lowestActiveStr} arriba)`}
            </span>
          </button>
        </div>

        {/* Right: Label Mode & Pattern Visibility */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Etiquetas en los trastes"
            className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {(
              [
                { id: 'note', label: 'Notas' },
                { id: 'degree', label: 'Grados' },
                { id: 'fingering', label: 'Digitación' },
              ] as { id: LabelMode; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeLabelMode(item.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  labelMode === item.id
                    ? 'bg-[#262936] text-white'
                    : 'text-[#8C92A4] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isFreeMode && onToggleHarmonicOverlay && (
            <button
              type="button"
              onClick={onToggleHarmonicOverlay}
              aria-pressed={harmonicOverlayInFreeMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                harmonicOverlayInFreeMode
                  ? 'border-[#38BDF8] bg-[#38BDF8]/18 text-[#7DD3FC]'
                  : 'border-[#2A2D39] bg-[#171920] text-[#C7CCD8] hover:border-[#38BDF8]/60 hover:text-white'
              }`}
              title="Mostrar nodos de armónicos naturales (trastes 4, 5, 6, 7 y 12) sobre el diapasón"
            >
              <Diamond className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>Mapa Armónicos</span>
            </button>
          )}

          {(activeTab === 'grooves' || activeTab === 'exponentes') &&
            hasGhostNotesInPattern &&
            onToggleShowGhostNotes && (
              <button
                type="button"
                onClick={onToggleShowGhostNotes}
                aria-pressed={showGhostNotes}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  showGhostNotes
                    ? 'border-[#94A3B8] bg-[#334155]/45 text-white'
                    : 'border-[#2A2D39] bg-[#171920] text-[#8C92A4] hover:border-[#94A3B8]/60 hover:text-white'
                }`}
                title="Mostrar u ocultar las notas fantasmas (X / dead notes) en el mástil"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-dashed border-[#94A3B8] bg-[#1C202B] font-mono text-[10px] font-black text-[#E2E8F0]">
                  X
                </span>
                <span>
                  {showGhostNotes ? 'Notas fantasmas: Sí' : 'Notas fantasmas: No'}
                </span>
              </button>
            )}

          {!isFreeMode && (
            <div
              role="group"
              aria-label="Visibilidad de notas en el diapasón"
              className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
            >
              <button
                type="button"
                onClick={() => onToggleShowAllNotes(false)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  !showAllNotes
                    ? 'bg-[#262936] text-white'
                    : 'text-[#8C92A4] hover:text-white'
                }`}
              >
                {isHarmonicsTab
                  ? 'Solo armónicos'
                  : isTechniqueTab
                  ? 'Solo rutina'
                  : 'Solo posición'}
              </button>
              <button
                type="button"
                onClick={() => onToggleShowAllNotes(true)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  showAllNotes
                    ? 'bg-[#262936] text-white'
                    : 'text-[#8C92A4] hover:text-white'
                }`}
              >
                Todo el mástil
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Zone Quick Selector */}
      <div className="mb-2.5 flex items-center justify-between gap-2 lg:hidden">
        <span className="text-xs font-medium text-[#8C92A4]">
          {isMobilePortrait ? 'Rango vertical' : 'Zona del mástil'}
        </span>
        <div
          role="group"
          aria-label="Selector rápido de zona de trastes para móvil"
          className="inline-flex items-center rounded-lg border border-[#262934] bg-[#111216] p-0.5"
        >
          {MOBILE_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setMobileZone(z.id)}
              className={`px-2.5 py-1.5 font-mono text-xs font-semibold rounded-md whitespace-nowrap tabular-nums transition-colors cursor-pointer ${
                mobileZone === z.id
                  ? 'bg-[#F97316] text-[#09090B]'
                  : 'text-[#9BA1B0] hover:text-white'
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Full 0-15 Fretboard */}
      <div className="hidden lg:block">
        {renderHorizontalFretboardGrid(desktopFrets, false)}
      </div>

      {/* Mobile / Tablet Adaptive Ergonomic Fretboard (Vertical in Portrait, Horizontal in Landscape) */}
      <div className="block lg:hidden">
        {isMobilePortrait
          ? renderVerticalFretboardGrid(mobileFrets)
          : renderHorizontalFretboardGrid(mobileFrets, true)}
      </div>

      {/* Bottom Legend + Live Note Inspector */}
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#20222A] bg-[#0F1014] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs">
          <span className="font-semibold text-[#9BA1B0] whitespace-nowrap">
            7 colores:
          </span>
          {ACADEMY_COLOR_LIST.map((c) => (
            <span
              key={c.letter}
              className="inline-flex items-center gap-1.5 text-[#D1D5DF] whitespace-nowrap"
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/20"
                style={{ backgroundColor: c.bg }}
                aria-hidden="true"
              />
              <span className="font-mono font-semibold text-white">
                {notation === 'latin' ? c.latinName : c.angloName}
              </span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-[#F59E0B] whitespace-nowrap">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-[#F59E0B] bg-transparent"
              aria-hidden="true"
            />
            <span className="font-medium">
              {rootTerm} ({rootSymbol})
            </span>
          </span>
          {isArpeggioMode && inversionBassLegend && (
            <span className="inline-flex items-center gap-1.5 text-[#38BDF8] whitespace-nowrap">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-[#38BDF8] bg-[#38BDF8]/25"
                aria-hidden="true"
              />
              <span className="font-semibold">
                Bajo inversión ({inversionBassLegend})
              </span>
            </span>
          )}
          {isArpeggioMode && (
            <span className="inline-flex items-center gap-1.5 text-[#E5E7EB] whitespace-nowrap">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-white bg-transparent"
                aria-hidden="true"
              />
              <span className="font-medium">Notas guía</span>
            </span>
          )}
          {harmonicViewActive && (
            <>
              <span className="inline-flex items-center gap-1.5 text-[#7DD3FC] whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rotate-45 rounded-[2px] shrink-0 border-2 border-[#38BDF8] bg-[#38BDF8]/30"
                  aria-hidden="true"
                />
                <span className="font-semibold">Armónico (tr. 4, 5, 6, 7, 12)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#D1D5DF] whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/60 bg-white/15"
                  aria-hidden="true"
                />
                <span className="font-medium">Nota pisada</span>
              </span>
            </>
          )}
          {grooveNoteRoleMap && grooveNoteRoleMap.size > 0 && (
            <>
              <span className="inline-flex items-center gap-1.5 text-white whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-white bg-transparent"
                  aria-hidden="true"
                />
                <span className="font-semibold">Tono del acorde</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#7DD3FC] whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/20"
                  aria-hidden="true"
                />
                <span className="font-medium">Paso diatónico (P)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#D8B4FE] whitespace-nowrap">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 border-2 border-dashed border-[#C084FC] bg-[#C084FC]/20"
                  aria-hidden="true"
                />
                <span className="font-medium">Cromática (Cr)</span>
              </span>
            </>
          )}
          {hasGhostNotesInPattern && (
            <span className="inline-flex items-center gap-1.5 text-[#CBD5E1] whitespace-nowrap">
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded border border-dashed border-[#94A3B8] bg-[#1C202B] font-mono text-[9px] font-black text-[#E2E8F0] shrink-0"
                aria-hidden="true"
              >
                X
              </span>
              <span className="font-semibold">
                Nota fantasma / Dead note (muteada)
              </span>
            </span>
          )}
          {isTechniqueTab && (
            <span className="inline-flex items-center gap-1.5 text-[#FDBA74] whitespace-nowrap">
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] font-mono text-[9px] font-black text-[#09090B] shrink-0"
                aria-hidden="true"
              >
                1
              </span>
              <span className="font-semibold">
                Dedos mano izq. (1–4) · H/P Ligados · A Ancla · S Sostener
              </span>
            </span>
          )}
        </div>

        {/* Live Note Readout (updated directly via ref during playback for 0ms React overhead) */}
        <div
          ref={liveReadoutContainerRef}
          className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#A1A6B4] shrink-0"
        >
          <div
            data-live-active
            style={{ display: inspectDetails ? 'flex' : 'none' }}
            className="items-center gap-2"
          >
            <span
              data-live-badge
              className="inline-flex h-5 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
              style={{
                backgroundColor: inspectDetails?.color.bg ?? '#F97316',
                color: inspectDetails?.color.text ?? '#09090B',
              }}
            >
              {inspectDetails
                ? inspectDetails.isGhost
                  ? 'X'
                  : `${inspectDetails.noteLabel}${inspectDetails.octave ?? ''}`
                : ''}
            </span>
            <span data-live-degree className="text-[#F59E0B] font-semibold">
              {inspectDetails?.degree ?? ''}
            </span>
            <span aria-hidden="true" className="text-[#4A4F5D]">
              ·
            </span>
            <span data-live-pos>
              {inspectDetails
                ? `Cda ${inspectDetails.stringLabel} / Tr ${inspectDetails.fret}${
                    inspectDetails.isHarmonic
                      ? ' (Arm.)'
                      : inspectDetails.isGhost
                      ? ' (Muteo)'
                      : ''
                  }`
                : ''}
            </span>
            <span aria-hidden="true" className="text-[#4A4F5D]">
              ·
            </span>
            <span data-live-hz>
              {inspectDetails ? inspectDetails.hz : ''}
            </span>
          </div>
          <span
            data-live-idle
            style={{ display: inspectDetails ? 'none' : 'inline' }}
            className="font-sans text-[#7A8090]"
          >
            Toca cualquier traste para escuchar el bajo
          </span>
        </div>
      </div>
    </section>
  );
  }
);

export const Fretboard = memo(FretboardInner);
