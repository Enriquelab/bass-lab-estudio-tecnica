import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Dumbbell,
  Gauge,
  Minus,
  Play,
  Plus,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { RhythmicSubdivision } from '../audio/audioEngine';
import {
  DIFFICULTY_FILTER_OPTIONS,
  DIFFICULTY_META,
  DifficultyFilter,
  getTechniqueDifficulty,
} from '../data/difficultyLevels';
import { TechniqueCareBlocks } from './TechniqueCareBlocks';
import {
  ALL_BASS_STRINGS,
  getNoteDisplay,
  getStringLabel,
  LabelMode,
  NoteNotation,
  StringCount,
} from '../data/musicTheory';
import {
  getTechniqueCategorySubtitle,
  getTechniqueFingeringLabel,
  getTechniqueShortTitle,
  ResolvedTechniqueExercise,
  TECHNIQUE_CATEGORIES,
  TECHNIQUE_EXERCISES,
  TechniqueCategoryId,
  TechniqueDirection,
  TechniqueExerciseDef,
} from '../data/techniqueGym';

interface TechniqueGymPanelProps {
  notation: NoteNotation;
  stringCount: StringCount;
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
  selectedExercise: TechniqueExerciseDef;
  resolvedExercise: ResolvedTechniqueExercise;
  startFret: number;
  onChangeStartFret: (fret: number) => void;
  direction: TechniqueDirection;
  onChangeDirection: (dir: TechniqueDirection) => void;
  subdivision: RhythmicSubdivision;
  onChangeSubdivision: (sub: RhythmicSubdivision) => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  isPlaying: boolean;
  isSlowPulseActive: boolean;
  onStartSlowWarmupPulse: (bpm: number) => void;
  onStartFretWarmup: (bpm: number) => void;
  onStopPlayback: () => void;
  onSelectExercise: (ex: TechniqueExerciseDef, autoPlay?: boolean) => void;
}

const DIRECTION_OPTIONS: {
  id: TechniqueDirection;
  label: string;
  shortHint: string;
}[] = [
  { id: 'asc', label: 'Ascendente', shortHint: 'De grave a agudo' },
  { id: 'desc', label: 'Descendente', shortHint: 'De agudo a grave' },
  { id: 'ida-vuelta', label: 'Ida y vuelta', shortHint: 'Sube y baja continuo' },
  {
    id: 'cromatico-mas-1',
    label: 'Cromático +1 traste',
    shortHint: 'Ejecuta el bloque y sube +1 semitono por el mástil',
  },
];

const SUBDIVISION_OPTIONS: {
  id: RhythmicSubdivision;
  label: string;
  shortHint: string;
}[] = [
  { id: 'quarters', label: 'Negras', shortHint: '1 nota por pulso' },
  { id: 'eighths', label: 'Corcheas', shortHint: '2 notas por pulso (1 y 2 y)' },
  { id: 'triplets', label: 'Tresillos', shortHint: '3 notas exactas por pulso (0, 1/3, 2/3)' },
  {
    id: 'sixteenths',
    label: 'Semicorcheas',
    shortHint: '4 notas por pulso (1 e y a)',
  },
];

const SUBDIVISION_LABEL_MAP: Record<RhythmicSubdivision, string> = {
  quarters: 'Negras',
  eighths: 'Corcheas',
  triplets: 'Tresillos',
  sixteenths: 'Semicorcheas',
};

const START_FRETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function TechniqueGymPanel({
  notation,
  stringCount,
  labelMode,
  onChangeLabelMode,
  selectedExercise,
  resolvedExercise,
  startFret,
  onChangeStartFret,
  direction,
  onChangeDirection,
  subdivision,
  onChangeSubdivision,
  bpm,
  onChangeBpm,
  isPlaying,
  isSlowPulseActive,
  onStartSlowWarmupPulse,
  onStartFretWarmup,
  onStopPlayback,
  onSelectExercise,
}: TechniqueGymPanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    TechniqueCategoryId | 'todos'
  >('todos');
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [showGuidedRoutine, setShowGuidedRoutine] = useState(false);
  const [activeRoutineStep, setActiveRoutineStep] = useState<number | null>(
    null
  );
  const [completedRoutineSteps, setCompletedRoutineSteps] = useState<
    Record<number, boolean>
  >({});
  const [careExpandSignal, setCareExpandSignal] = useState(0);

  const lowestStringId = stringCount === 5 ? 'B' : 'E';
  const lowestStringOpenMidi = ALL_BASS_STRINGS[lowestStringId].openMidi;
  const lowestStringLabel = getStringLabel(lowestStringId, notation);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredExercises = useMemo(() => {
    return TECHNIQUE_EXERCISES.filter((ex) => {
      const matchesCat =
        selectedCategory === 'todos' || ex.category === selectedCategory;
      if (!matchesCat) return false;
      if (
        difficultyFilter !== 'todos' &&
        getTechniqueDifficulty(ex) !== difficultyFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = `${ex.code} ${ex.title} ${ex.shortTitle} ${ex.fingeringLabel} ${ex.sectionTag} ${ex.technicalGoal}`.toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [selectedCategory, difficultyFilter, normalizedQuery]);

  const exercisesByCategory = useMemo(() => {
    return TECHNIQUE_CATEGORIES.map((cat) => ({
      category: cat,
      items: TECHNIQUE_EXERCISES.filter((ex) => ex.category === cat.id),
    }));
  }, []);

  const routineExercises = useMemo(() => {
    const ex1 =
      TECHNIQUE_EXERCISES.find((e) => e.id === 'bf-1234') ??
      TECHNIQUE_EXERCISES[0];
    const ex2 =
      TECHNIQUE_EXERCISES.find((e) => e.id === 'bf-ancla-1-fijo') ??
      TECHNIQUE_EXERCISES[1] ??
      TECHNIQUE_EXERCISES[0];
    return { ex1, ex2 };
  }, []);

  const runRoutineStep = (stepIdx: number) => {
    setShowGuidedRoutine(true);
    setActiveRoutineStep(stepIdx);
    setCompletedRoutineSteps((prev) => ({ ...prev, [stepIdx]: true }));

    if (stepIdx === 0) {
      // 1. Calentamiento (2 min)
      setCareExpandSignal((n) => n + 1);
      onStartFretWarmup(60);
    } else if (stepIdx === 1) {
      // 2. Ejercicio 1: Calistenia 4 dedos (3 min)
      onChangeStartFret(5);
      onChangeDirection('ida-vuelta');
      onChangeSubdivision('eighths');
      onSelectExercise(routineExercises.ex1, true);
    } else if (stepIdx === 2) {
      // 3. Ejercicio 2: Independencia con dedo anclado (3 min)
      onChangeStartFret(5);
      onChangeDirection('asc');
      onChangeSubdivision('eighths');
      onSelectExercise(routineExercises.ex2, true);
    } else if (stepIdx === 3) {
      // 4. Enfriamiento y descarga (2 min)
      onStopPlayback();
      setCareExpandSignal((n) => n + 1);
    }
  };

  const routineCompletedCount = Object.values(completedRoutineSteps).filter(
    Boolean
  ).length;

  const activeCategoryMeta =
    TECHNIQUE_CATEGORIES.find((c) => c.id === selectedExercise.category) ??
    TECHNIQUE_CATEGORIES[0];

  const getTagBadgeClass = (tag?: string) => {
    switch (tag) {
      case 'H':
        return 'bg-[#22C55E]/20 text-[#86EFAC] border-[#22C55E]/40';
      case 'P':
        return 'bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/40';
      case 'Ancla':
        return 'bg-[#F59E0B]/20 text-[#FDE047] border-[#F59E0B]/40';
      case 'Sost.':
        return 'bg-[#C084FC]/20 text-[#E9D5FF] border-[#C084FC]/40';
      default:
        return 'bg-[#232632] text-[#CBD5E1] border-[#343849]';
    }
  };

  return (
    <section
      aria-label="Gimnasio de Técnica y Calistenia en el Bajo Eléctrico"
      className="space-y-4"
    >
      {/* Dedicated Warm-Up (Before Playing) & Cool-Down / Discharge (After Playing) Blocks */}
      <TechniqueCareBlocks
        labelMode={labelMode}
        onChangeLabelMode={onChangeLabelMode}
        isPlaying={isPlaying}
        isSlowPulseActive={isSlowPulseActive}
        onStartSlowWarmupPulse={onStartSlowWarmupPulse}
        onStartFretWarmup={onStartFretWarmup}
        onStopPlayback={onStopPlayback}
        forceExpandSignal={careExpandSignal}
      />

      {/* Quick 10-Minute Guided Routine Banner & Interactive 4-Step Flow */}
      <div className="rounded-xl border border-[#F59E0B]/30 bg-[#13120F] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white">
                  Rutina guiada de 10 minutos
                </h2>
                {routineCompletedCount > 0 && (
                  <span className="rounded border border-[#10B981]/40 bg-[#10B981]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#6EE7B7] tabular-nums">
                    {routineCompletedCount}/4 pasos
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#A1A6B4]">
                Calentamiento (2 min) → 2 ejercicios técnicos (6 min) → Enfriamiento y descarga (2 min).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => runRoutineStep(activeRoutineStep === null ? 0 : Math.min(3, activeRoutineStep + 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-bold text-[#09090B] hover:bg-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>
                {activeRoutineStep === null
                  ? 'Iniciar rutina 10 min'
                  : activeRoutineStep < 3
                  ? `Siguiente paso (${activeRoutineStep + 2}/4)`
                  : 'Reiniciar en paso 1'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowGuidedRoutine((v) => !v)}
              aria-expanded={showGuidedRoutine}
              className="rounded-lg border border-[#2B2E3B] bg-[#171922] px-2.5 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {showGuidedRoutine ? 'Ocultar pasos' : 'Ver 4 pasos'}
            </button>
          </div>
        </div>

        {showGuidedRoutine && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 border-t border-[#242119] pt-3">
            {[
              {
                idx: 0,
                time: '2 min',
                title: '1. Calentamiento',
                detail: 'Pulso lento 60 BPM en trastes 5–9 sin tensión.',
                action: 'Activar 60 BPM',
              },
              {
                idx: 1,
                time: '3 min',
                title: '2. Calistenia 1-2-3-4',
                detail: 'Coordinación 4 dedos ida y vuelta en corcheas.',
                action: 'Tocar 1-2-3-4',
              },
              {
                idx: 2,
                time: '3 min',
                title: '3. Independencia',
                detail: 'Dedo 1 anclado para fortalecer control sin rigidez.',
                action: 'Tocar Anclaje',
              },
              {
                idx: 3,
                time: '2 min',
                title: '4. Enfriamiento',
                detail: 'Detén el audio, estira suave y respira largo.',
                action: 'Abrir descarga',
              },
            ].map((step) => {
              const isCurrent = activeRoutineStep === step.idx;
              const isDone = Boolean(completedRoutineSteps[step.idx]);
              return (
                <button
                  key={step.idx}
                  type="button"
                  onClick={() => runRoutineStep(step.idx)}
                  className={`flex flex-col justify-between gap-2 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border-[#F59E0B] bg-[#F59E0B]/12'
                      : isDone
                      ? 'border-[#10B981]/35 bg-[#0D1411]'
                      : 'border-[#242733] bg-[#0B0C10] hover:border-[#3A3E4E]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">
                        {step.title}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[#F59E0B]">
                        {isDone && (
                          <CheckCircle2
                            className="h-3 w-3 text-[#10B981]"
                            aria-hidden="true"
                          />
                        )}
                        {step.time}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#A1A6B4]">
                      {step.detail}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#FDBA74]">
                    → {step.action}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Practical Controls: Direction (4), Subdivision (4), BPM, Starting Fret (1-12) */}
      <div className="rounded-xl border border-[#22242C] bg-[#111216] p-3.5 sm:p-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Direction Control (4 modes) */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA1B0]">
                Dirección del recorrido
              </span>
              <span className="font-mono text-[11px] text-[#7A8090]">
                {stringCount} cuerdas
              </span>
            </div>
            <div
              role="group"
              aria-label="Dirección del ejercicio técnico"
              className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg border border-[#242733] bg-[#0B0C0F] p-1"
            >
              {DIRECTION_OPTIONS.map((opt) => {
                const active = direction === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeDirection(opt.id)}
                    aria-pressed={active}
                    title={opt.shortHint}
                    className={`flex items-center justify-center gap-1 rounded-md px-2 py-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#F97316] text-[#09090B]'
                        : 'text-[#9BA1B0] hover:bg-[#171922] hover:text-white'
                    }`}
                  >
                    {opt.id === 'asc' && (
                      <ArrowUp className="h-3 w-3 shrink-0" />
                    )}
                    {opt.id === 'desc' && (
                      <ArrowDown className="h-3 w-3 shrink-0" />
                    )}
                    {opt.id === 'ida-vuelta' && (
                      <ArrowUpDown className="h-3 w-3 shrink-0" />
                    )}
                    {opt.id === 'cromatico-mas-1' && (
                      <TrendingUp className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">
                      {opt.id === 'cromatico-mas-1' ? 'Crom. +1' : opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subdivision Control (4 modes) */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA1B0]">
                Subdivisión rítmica
              </span>
              <span className="font-mono text-[11px] text-[#7A8090]">
                Sincronizada
              </span>
            </div>
            <div
              role="group"
              aria-label="Subdivisión del ejercicio técnico"
              className="grid grid-cols-4 gap-1 rounded-lg border border-[#242733] bg-[#0B0C0F] p-1"
            >
              {SUBDIVISION_OPTIONS.map((opt) => {
                const active = subdivision === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSubdivision(opt.id)}
                    aria-pressed={active}
                    title={opt.shortHint}
                    className={`rounded-md px-1.5 py-2 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#F59E0B] text-[#09090B]'
                        : 'text-[#9BA1B0] hover:bg-[#171922] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* BPM Quick Control */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA1B0]">
                Tempo (BPM)
              </span>
              <button
                type="button"
                onClick={() => onChangeBpm(selectedExercise.defaultBpm)}
                className="font-mono text-[11px] font-semibold text-[#F59E0B] hover:text-[#FDE047] transition-colors cursor-pointer"
                title="Restablecer al BPM sugerido de este ejercicio"
              >
                Sugerido: {selectedExercise.defaultBpm}
              </button>
            </div>
            <div className="flex items-center justify-between gap-1.5 rounded-lg border border-[#242733] bg-[#0B0C0F] px-2 py-1.5">
              <button
                type="button"
                onClick={() => onChangeBpm(Math.max(45, bpm - 5))}
                aria-label="Bajar 5 BPM"
                className="flex h-7 w-7 items-center justify-center rounded bg-[#181A22] text-[#CBD5E1] hover:bg-[#242734] hover:text-white cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-sm font-bold text-white tabular-nums">
                {bpm}{' '}
                <span className="text-[10px] font-normal text-[#7A8090]">
                  BPM
                </span>
              </span>
              <button
                type="button"
                onClick={() => onChangeBpm(Math.min(180, bpm + 5))}
                aria-label="Subir 5 BPM"
                className="flex h-7 w-7 items-center justify-center rounded bg-[#181A22] text-[#CBD5E1] hover:bg-[#242734] hover:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Starting Fret Selector (1..12) */}
        <div className="flex flex-col gap-2 border-t border-[#1E2028] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#9BA1B0]">
              Traste inicial (1–12)
            </span>
            <span className="font-mono text-[11px] text-[#D1D5DF]">
              Partida en cuerda {lowestStringLabel} · Traste {startFret} (
              {
                getNoteDisplay((lowestStringOpenMidi + startFret) % 12, notation)
                  .label
              }
              ) · {resolvedExercise.fretSpanLabel}
            </span>
          </div>
          <div
            role="group"
            aria-label="Traste inicial del ejercicio (1 a 12)"
            className="grid grid-cols-6 sm:grid-cols-12 gap-1 rounded-lg border border-[#242733] bg-[#0B0C0F] p-1"
          >
            {START_FRETS.map((fret) => {
              const active = startFret === fret;
              const pc = (lowestStringOpenMidi + fret) % 12;
              const noteDisp = getNoteDisplay(pc, notation);
              return (
                <button
                  key={fret}
                  type="button"
                  onClick={() => onChangeStartFret(fret)}
                  aria-pressed={active}
                  title={`Traste ${fret} (${noteDisp.label} en cuerda ${lowestStringLabel})`}
                  className={`flex flex-col items-center justify-center rounded-md py-1.5 font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F97316] text-[#09090B] font-bold shadow-[0_0_12px_rgba(249,115,22,0.35)]'
                      : 'bg-[#14161E] text-[#D1D5DF] hover:bg-[#1E212D] hover:text-white'
                  }`}
                >
                  <span className="text-xs font-bold leading-none tabular-nums">
                    {fret}
                  </span>
                  <span
                    className={`mt-0.5 text-[9px] leading-none ${
                      active ? 'text-[#09090B]/80 font-bold' : 'text-[#7A8090]'
                    }`}
                  >
                    {noteDisp.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Exercise Detail Card + Objective + Slow/Relaxed Tip + Synchronized Step Strip */}
      <div className="rounded-xl border border-[#262936] bg-[#111216] p-4 space-y-3.5">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded border border-[#2E3240] bg-[#171923] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                {selectedExercise.code}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[#F97316]/35 bg-[#F97316]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FDBA74]">
                <Dumbbell className="h-3 w-3" aria-hidden="true" />
                {activeCategoryMeta.shortLabel}
              </span>
              <span className="rounded border border-[#2A2D39] bg-[#171922] px-2 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
                {selectedExercise.sectionTag}
              </span>
              <span className="rounded border border-[#2A2D39] bg-[#171922] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F59E0B]">
                Digitación: {getTechniqueFingeringLabel(selectedExercise, notation)}
              </span>
              {(() => {
                const diffMeta = DIFFICULTY_META[getTechniqueDifficulty(selectedExercise)];
                return (
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${diffMeta.badgeClass}`}
                  >
                    Nivel: {diffMeta.label}
                  </span>
                );
              })()}
              {selectedExercise.sustainNotes && (
                <span className="rounded border border-[#C084FC]/40 bg-[#C084FC]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#E9D5FF]">
                  Dejar sonar / Sostener
                </span>
              )}
              {selectedExercise.showRightHand && (
                <span className="rounded border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#7DD3FC]">
                  Mano der.: i – m alternado
                </span>
              )}
            </div>

            <h2 className="text-base sm:text-lg font-bold text-white">
              {selectedExercise.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onChangeBpm(selectedExercise.defaultBpm);
                onChangeSubdivision(selectedExercise.recommendedSubdivision);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B2F3D] bg-[#171922] px-3 py-2 text-xs font-semibold text-[#E5E7EB] hover:border-[#F59E0B]/60 hover:text-white transition-colors cursor-pointer"
              title="Aplicar tempo y subdivisión recomendados para este ejercicio"
            >
              <Gauge
                className="h-3.5 w-3.5 text-[#F59E0B]"
                aria-hidden="true"
              />
              <span>
                {selectedExercise.defaultBpm} BPM ·{' '}
                {SUBDIVISION_LABEL_MAP[selectedExercise.recommendedSubdivision]}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectExercise(selectedExercise, true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-bold text-[#09090B] hover:bg-[#FB923C] transition-colors cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Practicar ahora</span>
            </button>
          </div>
        </div>

        {/* Technical Goal + Slow/Relaxed Practice Recommendation */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="rounded-lg border border-[#20232E] bg-[#0C0D12] px-3.5 py-2.5 text-xs text-[#D1D5DF] leading-relaxed">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#F97316]">
              <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Objetivo técnico</span>
            </div>
            <p>{selectedExercise.technicalGoal}</p>
          </div>

          <div className="rounded-lg border border-[#20232E] bg-[#0C0D12] px-3.5 py-2.5 text-xs text-[#D1D5DF] leading-relaxed">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-[#F59E0B]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Práctica lenta y relajada</span>
            </div>
            <p>{selectedExercise.practiceTip}</p>
          </div>
        </div>

        {/* Synchronized Step-by-Step Fingering Strip */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#D1D5DF]">
              Secuencia sincronizada (Dedo 1–4
              {selectedExercise.showRightHand ? ' · Mano derecha i/m' : ''} +
              Nota en mástil)
            </span>
            <span className="font-mono text-[11px] text-[#7A8090] tabular-nums">
              {resolvedExercise.resolvedSteps.length} notas ·{' '}
              {resolvedExercise.startPositionLabel} ·{' '}
              {resolvedExercise.fretSpanLabel}
            </span>
          </div>

          <div className="max-h-44 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
            {resolvedExercise.resolvedSteps.map((s, idx) => {
              const pc = ((s.midi % 12) + 12) % 12;
              const disp = getNoteDisplay(pc, notation);
              const strLbl = getStringLabel(s.stringId, notation);
              return (
                <div
                  key={`${s.step}-${idx}`}
                  data-seq-step={s.step}
                  className="flex items-center gap-1.5 rounded-lg border border-[#242733] bg-[#0D0E14] px-2 py-1.5 transition-transform"
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded bg-[#F97316] font-mono text-[11px] font-black text-[#09090B]"
                    title={`Dedo ${s.fingerNumber ?? 1} (mano izquierda)`}
                  >
                    {s.fingerNumber ?? 1}
                  </span>
                  {s.rightHand && (
                    <span
                      className={`flex h-5 w-4 items-center justify-center rounded font-mono text-[10px] font-bold border ${
                        s.rightHand === 'i'
                          ? 'border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#7DD3FC]'
                          : 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FDE047]'
                      }`}
                      title={
                        s.rightHand === 'i'
                          ? 'Mano derecha: Índice (i) / Púa ↓'
                          : 'Mano derecha: Medio (m) / Púa ↑'
                      }
                    >
                      {s.rightHand}
                    </span>
                  )}
                  <span
                    className="flex h-5 min-w-6 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold"
                    style={{
                      backgroundColor: disp.color.bg,
                      color: disp.color.text,
                    }}
                  >
                    {disp.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#8C92A4] tabular-nums">
                    {strLbl}·{s.fret}
                  </span>
                  {s.techTag && (
                    <span
                      className={`rounded border px-1 py-0.5 font-mono text-[9px] font-bold leading-none ${getTagBadgeClass(
                        s.techTag
                      )}`}
                    >
                      {s.techTag}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Catalog Navigation: Search + Quick Dropdown Selector + 6 Block Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between rounded-xl border border-[#22242C] bg-[#111216] p-3">
          {/* Search input */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8090]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar ejercicio, digitación (ej. 1-3-2-4, Araña, ancla, cuartas, 16avos)..."
              aria-label="Buscar ejercicios técnicos"
              className="w-full rounded-lg border border-[#262936] bg-[#0B0C0F] py-2 pl-9 pr-8 text-xs sm:text-sm text-white placeholder-[#6D7384] focus:border-[#F97316] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C92A4] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Direct Exercise Quick Selector */}
          <div className="flex items-center gap-2 md:w-[340px] shrink-0">
            <label
              htmlFor="tech-exercise-select"
              className="text-xs font-semibold text-[#9BA1B0] whitespace-nowrap"
            >
              Salto rápido:
            </label>
            <select
              id="tech-exercise-select"
              value={selectedExercise.id}
              onChange={(e) => {
                const found = TECHNIQUE_EXERCISES.find(
                  (ex) => ex.id === e.target.value
                );
                if (found) onSelectExercise(found, false);
              }}
              className="w-full min-w-0 rounded-lg border border-[#262936] bg-[#0B0C0F] px-2.5 py-2 text-xs text-white focus:border-[#F97316] focus:outline-none cursor-pointer"
            >
              {exercisesByCategory.map(({ category, items }) => (
                <optgroup key={category.id} label={category.label}>
                  {items.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.code} · {getTechniqueShortTitle(ex, notation)} ({getTechniqueFingeringLabel(ex, notation)})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>

        {/* 6 Gym Block Filter Buttons */}
        <div
          role="tablist"
          aria-label="Bloques del Gimnasio de Técnica"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'todos'}
            onClick={() => setSelectedCategory('todos')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === 'todos'
                ? 'border-[#F97316] bg-[#F97316] text-[#09090B]'
                : 'border-[#252834] bg-[#111216] text-[#A1A6B4] hover:border-[#3A3F50] hover:text-white'
            }`}
          >
            Todos ({TECHNIQUE_EXERCISES.length})
          </button>
          {TECHNIQUE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            const count = TECHNIQUE_EXERCISES.filter(
              (ex) => ex.category === cat.id
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#F97316] bg-[#F97316] text-[#09090B]'
                    : 'border-[#252834] bg-[#111216] text-[#A1A6B4] hover:border-[#3A3F50] hover:text-white'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Difficulty Level Quick Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Filtrar ejercicios técnicos por nivel sugerido"
            className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {DIFFICULTY_FILTER_OPTIONS.map((opt) => {
              const active = difficultyFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDifficultyFilter(opt.id)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#252936] text-[#F59E0B] border border-[#F59E0B]/40'
                      : 'border border-transparent text-[#8C92A4] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Count Info */}
        <div className="flex items-center justify-between text-xs text-[#8C92A4]">
          <span>
            Mostrando{' '}
            <strong className="text-white">{filteredExercises.length}</strong> de{' '}
            {TECHNIQUE_EXERCISES.length} rutinas técnicas
            {selectedCategory !== 'todos' && (() => {
              const catMeta = TECHNIQUE_CATEGORIES.find(
                (c) => c.id === selectedCategory
              );
              return catMeta ? (
                <span>
                  {' '}
                  · {getTechniqueCategorySubtitle(catMeta, notation)}
                </span>
              ) : null;
            })()}
          </span>
          {normalizedQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#F97316] hover:underline cursor-pointer"
            >
              Ver todos
            </button>
          )}
        </div>

        {/* Exercise Catalog Grid */}
        {filteredExercises.length === 0 ? (
          <div className="rounded-xl border border-[#22242C] bg-[#111216] p-6 text-center text-sm text-[#9BA1B0]">
            No se encontraron ejercicios con “{searchQuery}”. Prueba buscando una
            permutación (ej. <span className="font-mono text-white">1-4-2-3</span>
            ), <span className="text-white">Araña</span>,{' '}
            <span className="text-white">ancla</span> o{' '}
            <span className="text-white">cuartas</span>.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {filteredExercises.map((ex) => {
              const isSelected = ex.id === selectedExercise.id;
              const exDiff = DIFFICULTY_META[getTechniqueDifficulty(ex)];
              return (
                <div
                  key={ex.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#F97316] bg-[#181410]'
                      : 'border-[#22242C] bg-[#111216] hover:border-[#343846]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="rounded bg-[#1B1E28] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#E5E7EB] shrink-0">
                          {ex.code}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold shrink-0 ${exDiff.badgeClass}`}
                        >
                          {exDiff.label}
                        </span>
                        <span className="truncate text-[11px] font-semibold text-[#F97316]">
                          {ex.sectionTag}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-[#9BA1B0] whitespace-nowrap tabular-nums shrink-0">
                        {ex.defaultBpm} BPM ·{' '}
                        {SUBDIVISION_LABEL_MAP[ex.recommendedSubdivision]}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectExercise(ex, false)}
                      className="text-left w-full cursor-pointer focus-visible:outline-none"
                    >
                      <h3 className="text-sm font-bold text-white leading-snug">
                        {ex.title}
                      </h3>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#F59E0B]">
                        {getTechniqueFingeringLabel(ex, notation)}
                      </p>
                      <p className="mt-1.5 text-xs text-[#A1A6B4] leading-relaxed">
                        {ex.technicalGoal}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#1E2028] pt-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectExercise(ex, false)}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#F97316]/20 text-[#FDBA74] border border-[#F97316]/40'
                          : 'bg-[#181A22] text-[#D1D5DF] hover:bg-[#232632] hover:text-white'
                      }`}
                    >
                      {isSelected ? 'Activa en mástil' : 'Cargar rutina'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectExercise(ex, true)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#1B1E28] border border-[#2C3040] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-[#F97316] hover:bg-[#F97316] hover:text-[#09090B] transition-colors cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                      <span>Tocar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
