import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Flame,
  Hand,
  Play,
  RotateCcw,
  Square,
  Timer,
  Wind,
} from 'lucide-react';
import { LabelMode } from '../data/musicTheory';

interface CareStep {
  id: string;
  title: string;
  duration: string;
  detail: string;
}

const WARMUP_STEPS: CareStep[] = [
  {
    id: 'wu-shoulders',
    title: 'Hombros y postura relajada',
    duration: '30 s',
    detail:
      'Haz 6 círculos lentos de hombros hacia atrás, suelta el cuello y deja caer los brazos pesados sin encoger trapecios.',
  },
  {
    id: 'wu-wrists',
    title: 'Movilidad suave de muñecas y antebrazos',
    duration: '40 s',
    detail:
      'Realiza giros lentos y amplios de muñeca en ambos sentidos (8 por lado) y gira suavemente las palmas arriba y abajo.',
  },
  {
    id: 'wu-fingers',
    title: 'Activación de dedos y pulgar',
    duration: '40 s',
    detail:
      'Abre y cierra las manos lentamente sin apretar; toca cada yema (1–4) con el pulgar para activar circulación y control.',
  },
  {
    id: 'wu-frets-5-9',
    title: 'Arranque ligero en trastes cómodos (5 a 9)',
    duration: '2–3 min',
    detail:
      'Toca 1-2-3-4 muy suave entre trastes 5 y 9 (menor separación física) con mínimo esfuerzo antes de pasar a velocidad o slap.',
  },
];

const COOLDOWN_STEPS: CareStep[] = [
  {
    id: 'cd-shake',
    title: 'Descarga suave de brazos y manos',
    duration: '30 s',
    detail:
      'Deja los brazos caer a los lados y sacude suavemente muñecas y dedos durante 20–30 segundos para soltar la carga acumulada.',
  },
  {
    id: 'cd-forearms',
    title: 'Estiramiento suave de antebrazos y muñecas',
    duration: '20 s / lado',
    detail:
      'Extiende un brazo sin bloquear el codo y acompaña la mano hacia arriba y hacia abajo muy despacio; debe sentirse alivio, nunca dolor.',
  },
  {
    id: 'cd-fingers',
    title: 'Relajación de palma, dedos y base del pulgar',
    duration: '30 s',
    detail:
      'Separa los dedos con suavidad sin forzar y realiza un masaje ligero en la almohadilla del pulgar de ambas manos.',
  },
  {
    id: 'cd-breath',
    title: 'Respiración calmada de cierre',
    duration: '45 s',
    detail:
      'Inhala lento por la nariz en 4 tiempos y exhala largo en 6 tiempos soltando mandíbula, hombros y antebrazos.',
  },
];

const SLOW_WARMUP_BPMS = [55, 60, 66];

interface TechniqueCareBlocksProps {
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
  isPlaying: boolean;
  isSlowPulseActive: boolean;
  onStartSlowWarmupPulse: (bpm: number) => void;
  onStartFretWarmup: (bpm: number) => void;
  onStopPlayback: () => void;
  forceExpandSignal?: number;
}

export function TechniqueCareBlocks({
  labelMode,
  onChangeLabelMode,
  isPlaying,
  isSlowPulseActive,
  onStartSlowWarmupPulse,
  onStartFretWarmup,
  onStopPlayback,
  forceExpandSignal = 0,
}: TechniqueCareBlocksProps) {
  // Collapsed by default on mobile (< 768px) so the fretboard and exercise controls appear immediately
  const [expanded, setExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [warmupBpm, setWarmupBpm] = useState<number>(60);
  const [completedIds, setCompletedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (forceExpandSignal > 0) {
      setExpanded(true);
    }
  }, [forceExpandSignal]);

  const toggleStep = (id: string) => {
    setCompletedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetChecklist = (steps: CareStep[]) => {
    setCompletedIds((prev) => {
      const next = { ...prev };
      for (const s of steps) delete next[s.id];
      return next;
    });
  };

  const warmupDoneCount = WARMUP_STEPS.filter((s) => completedIds[s.id]).length;
  const cooldownDoneCount = COOLDOWN_STEPS.filter(
    (s) => completedIds[s.id]
  ).length;

  return (
    <div className="space-y-3">
      {/* Compact Header Strip for Care Blocks + Fretboard Label Quick Toggle */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[#242733] bg-[#111216] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white hover:text-[#FDBA74] transition-colors cursor-pointer"
          >
            <Flame className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>Calentamiento y Enfriamiento del Bajista</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-[#8C92A4]" aria-hidden="true" />
            ) : (
              <ChevronDown
                className="h-4 w-4 text-[#8C92A4]"
                aria-hidden="true"
              />
            )}
          </button>
          <span className="font-mono text-[11px] text-[#8C92A4] tabular-nums">
            Antes: {warmupDoneCount}/{WARMUP_STEPS.length} · Después:{' '}
            {cooldownDoneCount}/{COOLDOWN_STEPS.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeLabelMode('fingering')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              labelMode === 'fingering'
                ? 'border-[#F97316] bg-[#F97316]/20 text-[#FDBA74]'
                : 'border-[#2A2D39] bg-[#161821] text-[#A1A6B4] hover:text-white'
            }`}
          >
            <Hand className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ver dedos (1–4)</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLabelMode('note')}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              labelMode === 'note'
                ? 'border-[#F97316] bg-[#F97316]/20 text-[#FDBA74]'
                : 'border-[#2A2D39] bg-[#161821] text-[#A1A6B4] hover:text-white'
            }`}
          >
            Ver notas
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          {/* ==================== 1. CALENTAMIENTO (ANTES DE TOCAR) ==================== */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#F59E0B]/30 bg-gradient-to-b from-[#17130D] to-[#111216] p-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>1. Calentamiento · Antes de tocar</span>
                  </div>
                  <p className="mt-1 text-xs text-[#C7CCD8] leading-relaxed">
                    Movilidad articular suave (hombros, antebrazos, muñecas y
                    dedos) y arranque ligero en trastes cómodos (5 a 9) antes de
                    subir velocidad o pasar a slap.
                  </p>
                </div>
                {warmupDoneCount > 0 && (
                  <button
                    type="button"
                    onClick={() => resetChecklist(WARMUP_STEPS)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#2C2F3B] bg-[#161820] px-2 py-1 text-[11px] font-medium text-[#9BA1B0] hover:text-white cursor-pointer shrink-0"
                    title="Reiniciar pasos de calentamiento"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reiniciar</span>
                  </button>
                )}
              </div>

              {/* Guided Warm-Up Steps */}
              <ul className="space-y-1.5">
                {WARMUP_STEPS.map((step) => {
                  const done = Boolean(completedIds[step.id]);
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        aria-pressed={done}
                        className={`w-full flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          done
                            ? 'border-[#22C55E]/35 bg-[#101C15]'
                            : 'border-[#232530] bg-[#0D0E13] hover:border-[#F59E0B]/45'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#6F7687]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-bold ${
                                done
                                  ? 'text-[#86EFAC] line-through'
                                  : 'text-white'
                              }`}
                            >
                              {step.title}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-[#F59E0B] shrink-0">
                              {step.duration}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9BA1B0] leading-relaxed">
                            {step.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Slow Metronome Pulse & Fret 5-9 Guided Start */}
            <div className="rounded-lg border border-[#F59E0B]/25 bg-[#0C0D12] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#FDE047]">
                  Pulso lento para arranque gradual:
                </span>
                <div
                  role="group"
                  aria-label="Tempo lento de calentamiento"
                  className="inline-flex items-center gap-1 rounded-md border border-[#262936] bg-[#12141B] p-0.5"
                >
                  {SLOW_WARMUP_BPMS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setWarmupBpm(b)}
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                        warmupBpm === b
                          ? 'bg-[#F59E0B] text-[#09090B]'
                          : 'text-[#9BA1B0] hover:text-white'
                      }`}
                    >
                      {b} BPM
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isPlaying && isSlowPulseActive ? (
                  <button
                    type="button"
                    onClick={onStopPlayback}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/55 bg-[#231F16] px-3 py-2 text-xs font-bold text-[#FDE047] hover:bg-[#2E271A] transition-colors cursor-pointer"
                  >
                    <Square
                      className="h-3.5 w-3.5 fill-current"
                      aria-hidden="true"
                    />
                    <span>Detener pulso lento</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartSlowWarmupPulse(warmupBpm)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-3 py-2 text-xs font-bold text-[#FDE047] hover:bg-[#F59E0B]/25 transition-colors cursor-pointer"
                  >
                    <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pulso / Metrónomo ({warmupBpm} BPM)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onStartFretWarmup(warmupBpm)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-2 text-xs font-bold text-[#09090B] hover:bg-[#FB923C] transition-colors cursor-pointer"
                  title="Carga 1-2-3-4 suave en trastes 5 a 9 con metrónomo lento"
                >
                  <Play
                    className="h-3.5 w-3.5 fill-current"
                    aria-hidden="true"
                  />
                  <span>Arranque lento Tr. 5–9 ({warmupBpm} BPM)</span>
                </button>
              </div>
            </div>
          </div>

          {/* ==================== 2. ENFRIAMIENTO / DESCARGA (DESPUÉS DE TOCAR) ==================== */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#38BDF8]/30 bg-gradient-to-b from-[#0E151C] to-[#111216] p-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                    <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>2. Enfriamiento / Descarga · Después de tocar</span>
                  </div>
                  <p className="mt-1 text-xs text-[#C7CCD8] leading-relaxed">
                    Rutina breve de descarga y estiramiento suave para antebrazos,
                    muñecas y dedos al terminar tu sesión: movimientos lentos, sin
                    forzar ni causar dolor, con respiración calmada.
                  </p>
                </div>
                {cooldownDoneCount > 0 && (
                  <button
                    type="button"
                    onClick={() => resetChecklist(COOLDOWN_STEPS)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#2C2F3B] bg-[#161820] px-2 py-1 text-[11px] font-medium text-[#9BA1B0] hover:text-white cursor-pointer shrink-0"
                    title="Reiniciar pasos de enfriamiento"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reiniciar</span>
                  </button>
                )}
              </div>

              {/* Guided Cool-Down Steps */}
              <ul className="space-y-1.5">
                {COOLDOWN_STEPS.map((step) => {
                  const done = Boolean(completedIds[step.id]);
                  return (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => toggleStep(step.id)}
                        aria-pressed={done}
                        className={`w-full flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          done
                            ? 'border-[#22C55E]/35 bg-[#101C15]'
                            : 'border-[#232530] bg-[#0D0E13] hover:border-[#38BDF8]/45'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#6F7687]"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-bold ${
                                done
                                  ? 'text-[#86EFAC] line-through'
                                  : 'text-white'
                              }`}
                            >
                              {step.title}
                            </span>
                            <span className="font-mono text-[10px] font-semibold text-[#7DD3FC] shrink-0">
                              {step.duration}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9BA1B0] leading-relaxed">
                            {step.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Practical Tension-Detection & Rest Reminder */}
            <div className="rounded-lg border border-[#FB7185]/30 bg-[#181014] p-3 text-xs leading-relaxed">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]"
                  aria-hidden="true"
                />
                <div className="space-y-1 text-[#E5E7EB]">
                  <p className="font-bold text-[#FDA4AF]">
                    Detector de tensión y regla de descanso
                  </p>
                  <p className="text-[11px] text-[#CBD5E1]">
                    Revisa si durante la sesión apareció{' '}
                    <strong className="text-white">
                      muñeca quebrada o forzada
                    </strong>
                    ,{' '}
                    <strong className="text-white">
                      pulgar apretando el mástil
                    </strong>
                    , hombros elevados o{' '}
                    <strong className="text-white">
                      golpe excesivo en mano derecha
                    </strong>{' '}
                    (deja que el amplificador haga el volumen). Si notas fatiga
                    aguda, ardor, hormigueo o molestia,{' '}
                    <strong className="text-[#FDA4AF]">
                      detente de inmediato y descansa
                    </strong>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
