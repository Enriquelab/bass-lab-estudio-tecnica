import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Drum,
  Minus,
  Music2,
  Play,
  Plus,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RhythmicSubdivision } from '../audio/audioEngine';
import {
  DRUM_VARIATIONS,
  DrumVariationId,
  getAmalgamationBassTips,
  getCellStartIndices,
  getGroupingSpec,
  getTimeSignatureSpec,
  TIME_SIGNATURES,
  TimeSignatureId,
} from '../data/meters';
import { AppTab, BassToneId, DrumStyleId } from '../data/patterns';

interface RhythmConsoleProps {
  activeTab: AppTab;
  onSwitchToFreeMode?: () => void;
  drumStyle: DrumStyleId;
  isPlaying: boolean;
  onTogglePlay: () => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  timeSignature: TimeSignatureId;
  onChangeTimeSignature: (ts: TimeSignatureId) => void;
  accentGroupingId: string;
  onChangeAccentGrouping: (groupingId: string) => void;
  drumVariation: DrumVariationId;
  onChangeDrumVariation: (variation: DrumVariationId) => void;
  bassEnabled: boolean;
  onToggleBass: () => void;
  bassVolume: number;
  onChangeBassVolume: (v: number) => void;
  bassTone: BassToneId;
  onChangeBassTone: (t: BassToneId) => void;
  drumsEnabled: boolean;
  onToggleDrums: () => void;
  drumsVolume: number;
  onChangeDrumsVolume: (v: number) => void;
  drumSubdivision: RhythmicSubdivision;
  onChangeDrumSubdivision: (sub: RhythmicSubdivision) => void;
  metronomeEnabled: boolean;
  onToggleMetronome: () => void;
  metronomeVolume: number;
  onChangeMetronomeVolume: (v: number) => void;
  metronomeSubdivision: RhythmicSubdivision;
  onChangeMetronomeSubdivision: (sub: RhythmicSubdivision) => void;
}

const DRUM_SUBDIVISIONS: {
  id: RhythmicSubdivision;
  label: string;
  hint: string;
}[] = [
  { id: 'quarters', label: 'Negras', hint: 'Pulso base en el ride / hi-hat' },
  { id: 'eighths', label: 'Corcheas', hint: 'Subdivisión en corcheas continuas' },
  { id: 'sixteenths', label: 'Semicorcheas', hint: 'Subdivisión en 16avos con acentos funk/soul' },
  { id: 'triplets', label: 'Shuffle', hint: 'Subdivisión ternaria / shuffle en hi-hat' },
];

const METRO_SUBDIVISIONS: {
  id: RhythmicSubdivision;
  label: string;
  hint: string;
}[] = [
  { id: 'quarters', label: 'Pulso', hint: 'Clic en cada pulso del compás' },
  { id: 'eighths', label: 'Corcheas', hint: 'Subdivisión binaria entre pulsos' },
  { id: 'sixteenths', label: '16avos', hint: 'Cuatro subdivisiones por pulso (1·e·y·a)' },
  { id: 'triplets', label: 'Tresillos', hint: 'Tres subdivisiones por pulso (shuffle / blues)' },
];

const TONE_OPTIONS: { id: BassToneId; label: string }[] = [
  { id: 'precision', label: 'Precision' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'slap', label: 'Slap' },
  { id: 'fretless', label: 'Fretless' },
];

const DRUM_STYLE_LABELS: Record<DrumStyleId, string> = {
  rock: 'Rock (Backbeat 2 y 4)',
  funk: 'Funk (Síncopa en 16avos)',
  motown: 'Motown (4/4 pocket continuo)',
  reggae: 'Reggae (One-Drop en tiempo 3)',
  latino: 'Latino (Tumbao: & del 2 y 4)',
  blues: 'Blues (Shuffle ternario)',
  fusion: 'Fusion (Ride sincopado)',
};

export function RhythmConsole({
  activeTab,
  onSwitchToFreeMode,
  drumStyle,
  isPlaying,
  onTogglePlay,
  bpm,
  onChangeBpm,
  timeSignature,
  onChangeTimeSignature,
  accentGroupingId,
  onChangeAccentGrouping,
  drumVariation,
  onChangeDrumVariation,
  bassEnabled,
  onToggleBass,
  bassVolume,
  onChangeBassVolume,
  bassTone,
  onChangeBassTone,
  drumsEnabled,
  onToggleDrums,
  drumsVolume,
  onChangeDrumsVolume,
  drumSubdivision,
  onChangeDrumSubdivision,
  metronomeEnabled,
  onToggleMetronome,
  metronomeVolume,
  onChangeMetronomeVolume,
  metronomeSubdivision,
  onChangeMetronomeSubdivision,
}: RhythmConsoleProps) {
  const tapTimesRef = useRef<number[]>([]);
  const isFreeMode = activeTab === 'diapason';

  const meter = useMemo(() => getTimeSignatureSpec(timeSignature), [timeSignature]);
  const grouping = useMemo(
    () => getGroupingSpec(timeSignature, accentGroupingId),
    [timeSignature, accentGroupingId]
  );
  const cellStartSet = useMemo(
    () => new Set(getCellStartIndices(grouping.groups)),
    [grouping.groups]
  );
  const bassTips = useMemo(
    () => getAmalgamationBassTips(meter, grouping),
    [meter, grouping]
  );

  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Automatically reveal the bass application guide when switching to an odd/amalgamation meter
  useEffect(() => {
    if (meter.category === 'amalgama') {
      setShowGuide(true);
    }
  }, [meter.category, meter.id]);

  // Build visual cells of pulse indices according to grouping.groups (e.g. [3,2,2] -> [[0,1,2],[3,4],[5,6]])
  const visualCells = useMemo(() => {
    const cells: number[][] = [];
    let cursor = 0;
    for (const size of grouping.groups) {
      const cell: number[] = [];
      for (let i = 0; i < size && cursor < meter.numerator; i++) {
        cell.push(cursor);
        cursor += 1;
      }
      if (cell.length > 0) {
        cells.push(cell);
      }
    }
    return cells;
  }, [grouping.groups, meter.numerator]);

  const standardMeters = useMemo(
    () => TIME_SIGNATURES.filter((m) => m.category !== 'amalgama'),
    []
  );
  const amalgamationMeters = useMemo(
    () => TIME_SIGNATURES.filter((m) => m.category === 'amalgama'),
    []
  );

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2000);
    recent.push(now);
    tapTimesRef.current = recent.slice(-5);

    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) {
        sum += recent[i] - recent[i - 1];
      }
      const avgMs = sum / (recent.length - 1);
      const calculatedBpm = Math.round(60000 / avgMs);
      onChangeBpm(Math.max(50, Math.min(180, calculatedBpm)));
    }
  };

  const activeDrumMeta =
    DRUM_SUBDIVISIONS.find((s) => s.id === drumSubdivision) ?? DRUM_SUBDIVISIONS[1];
  const activeVariationMeta =
    DRUM_VARIATIONS.find((v) => v.id === drumVariation) ?? DRUM_VARIATIONS[0];
  const activeMetroMeta =
    METRO_SUBDIVISIONS.find((s) => s.id === metronomeSubdivision) ??
    METRO_SUBDIVISIONS[0];

  const hasSubCells = grouping.groups.length > 1;
  const cellStartsDisplay = Array.from(cellStartSet)
    .map((idx) => idx + 1)
    .join(' · ');

  return (
    <section
      aria-label="Controles de práctica: reproducción, compás, tempo, batería y metrónomo"
      className="rounded-xl border border-[#22242C] bg-[#111216] p-3.5 sm:p-4"
    >
      {/* Row 1: Compact Transport + Dynamic Meter/Cell Pulse Bar + BPM */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
              isPlaying
                ? 'bg-[#232630] text-[#F59E0B] border border-[#F59E0B]/50 hover:bg-[#2B2E3B]'
                : 'bg-[#F97316] text-[#09090B] hover:bg-[#FB923C]'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Detener</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{isFreeMode ? 'Iniciar ritmo' : 'Escuchar patrón'}</span>
              </>
            )}
          </button>

          {/* Dynamic Pulse & Cell Accent Bar */}
          <div
            aria-label={`Pulso del compás ${meter.label} agrupado en ${grouping.label}`}
            className="flex flex-wrap items-center gap-1 rounded-lg border border-[#22242C] bg-[#0B0C0F] px-2 py-1.5"
          >
            <span className="mr-1 font-mono text-[11px] font-bold text-[#F59E0B] tabular-nums">
              {meter.label}
            </span>
            {visualCells.map((cell, cellIdx) => (
              <div key={cellIdx} className="flex items-center gap-1">
                {cellIdx > 0 && (
                  <span
                    aria-hidden="true"
                    className="mx-0.5 h-4 w-px bg-[#2C3140]"
                  />
                )}
                {cell.map((pulseIdx) => {
                  const isDownbeat = pulseIdx === 0;
                  const isCellStart = cellStartSet.has(pulseIdx);
                  return (
                    <span
                      key={pulseIdx}
                      data-beat-led={pulseIdx}
                      data-cell-start={isCellStart ? 'true' : 'false'}
                      title={
                        isDownbeat
                          ? 'Pulso 1 (tiempo fuerte)'
                          : isCellStart
                          ? `Pulso ${pulseIdx + 1} (inicio de célula)`
                          : `Pulso ${pulseIdx + 1}`
                      }
                      className={`relative flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold tabular-nums bg-[#171920] ${
                        isDownbeat
                          ? 'text-[#F59E0B] border border-[#F59E0B]/40'
                          : isCellStart
                          ? 'text-[#7DD3FC] border border-[#38BDF8]/40'
                          : 'text-[#5F6575] border border-transparent'
                      }`}
                    >
                      {pulseIdx + 1}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Compact Global BPM Control */}
        <div className="flex items-center gap-2 rounded-lg border border-[#22242C] bg-[#0B0C0F] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => onChangeBpm(Math.max(50, bpm - 5))}
            aria-label="Reducir 5 BPM"
            className="flex h-7 w-7 items-center justify-center rounded bg-[#181A22] text-[#B8BECB] hover:bg-[#242733] hover:text-white cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <div className="w-14 text-center">
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {bpm}
            </span>
            <span className="ml-1 font-mono text-[10px] text-[#7A8090]">BPM</span>
          </div>

          <button
            type="button"
            onClick={() => onChangeBpm(Math.min(180, bpm + 5))}
            aria-label="Aumentar 5 BPM"
            className="flex h-7 w-7 items-center justify-center rounded bg-[#181A22] text-[#B8BECB] hover:bg-[#242733] hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={50}
            max={180}
            value={bpm}
            onChange={(e) => onChangeBpm(Number(e.target.value))}
            aria-label="Ajustar BPM"
            className="studio-slider hidden sm:block w-24 md:w-32"
          />

          <button
            type="button"
            onClick={handleTapTempo}
            className="rounded border border-[#2C303D] bg-[#161820] px-2 py-1 text-xs font-semibold text-[#D1D5DF] hover:border-[#F97316]/60 hover:text-white whitespace-nowrap cursor-pointer"
          >
            Tap
          </button>
        </div>
      </div>

      {/* Row 1.5: Compás, Agrupación de Acentos y Guía Práctica de Amalgamas */}
      <div className="mt-3 border-t border-[#1E2028] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Meter Selector: Estándar / Compuesto + Amalgama */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C92A4]">
                Compás
              </span>
              <div
                role="group"
                aria-label="Selector de compás estándar y de amalgama"
                className="flex flex-wrap items-center gap-0.5 rounded-md border border-[#222531] bg-[#0B0C0F] p-0.5"
              >
                {standardMeters.map((m) => {
                  const active = m.id === meter.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeTimeSignature(m.id)}
                      aria-pressed={active}
                      className={`rounded px-2 py-1 font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B] ${
                        active
                          ? 'bg-[#F59E0B] text-[#09090B]'
                          : 'text-[#9BA1B2] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}

                <span
                  aria-hidden="true"
                  className="mx-1 h-4 w-px bg-[#272B38]"
                />

                {amalgamationMeters.map((m) => {
                  const active = m.id === meter.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeTimeSignature(m.id)}
                      aria-pressed={active}
                      title={`Compás de amalgama ${m.label}`}
                      className={`rounded px-2 py-1 font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                        active
                          ? 'bg-[#38BDF8] text-[#09090B]'
                          : 'text-[#7DD3FC]/80 hover:bg-[#161923] hover:text-[#BAE6FD]'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Grouping / Accent Cells Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C92A4]">
                Acentos
              </span>
              <div
                role="group"
                aria-label="Agrupación de pulsos y células"
                className="flex items-center gap-0.5 rounded-md border border-[#222531] bg-[#0B0C0F] p-0.5"
              >
                {meter.groupings.map((g) => {
                  const active = g.id === grouping.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onChangeAccentGrouping(g.id)}
                      aria-pressed={active}
                      title={g.feelHint}
                      className={`rounded px-2 py-1 font-mono text-xs font-semibold tabular-nums whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                        active
                          ? 'bg-[#1D2432] text-[#7DD3FC] border border-[#38BDF8]/45'
                          : 'border border-transparent text-[#8C92A4] hover:text-white'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Toggle Quick Application Guide */}
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            aria-expanded={showGuide}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              showGuide
                ? 'border-[#38BDF8]/45 bg-[#38BDF8]/10 text-[#BAE6FD]'
                : 'border-[#252836] bg-[#0D0F14] text-[#A1A6B4] hover:border-[#3A3F52] hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Aplicación en el bajo</span>
            {showGuide ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Active Meter Feel Summary Line */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8C92A4]">
          <p className="leading-snug">
            <span className="font-mono font-semibold text-[#D1D5DF]">
              {meter.label} ({grouping.label}):
            </span>{' '}
            {grouping.feelHint}
          </p>
          {hasSubCells && (
            <span className="font-mono text-[11px] text-[#7DD3FC] tabular-nums">
              Inicios de célula: pulsos {cellStartsDisplay}
            </span>
          )}
        </div>

        {/* Polymeter Notice when Amalgamation Meter is Combined with a 4/4 Pattern Tab */}
        {meter.category === 'amalgama' && !isFreeMode && (
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#38BDF8]/35 bg-[#38BDF8]/8 px-3 py-2 text-[11px] leading-relaxed text-[#BAE6FD]">
            <p>
              <span className="font-bold text-[#38BDF8]">Polimetría activa:</span>{' '}
              estás superponiendo un patrón en 4/4 sobre un compás de{' '}
              <span className="font-mono font-bold text-white">{meter.label}</span>.
              Para practicar la amalgama pura sin cruce métrico, cambia a{' '}
              <span className="font-semibold text-white">Diapasón Libre</span> o
              silencia el bajo y usa solo Metrónomo + Batería.
            </p>
            {onSwitchToFreeMode && (
              <button
                type="button"
                onClick={onSwitchToFreeMode}
                className="self-start sm:self-center shrink-0 rounded-md border border-[#38BDF8]/50 bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-[#7DD3FC] hover:bg-[#38BDF8] hover:text-[#09090B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Ir a Diapasón Libre
              </button>
            )}
          </div>
        )}

        {/* Collapsible Practical Application Guide for Odd Meters & Amalgamations */}
        {showGuide && (
          <div className="mt-3 rounded-lg border border-[#1F2533] bg-[#0B0D12] p-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1F2B] pb-2">
              <p className="text-xs font-bold text-[#E5E7EB]">
                Cómo aplicar {meter.label} ({grouping.label}) en el bajo eléctrico
              </p>
              <span className="text-[11px] text-[#9BA1B2]">
                {meter.bassQuickTip}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {bassTips.map((tip) => (
                <div
                  key={tip.title}
                  className="rounded-md border border-[#1C202B] bg-[#101218] p-2.5"
                >
                  <p className="text-xs font-semibold text-[#F59E0B] leading-snug">
                    {tip.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#B4BAC8]">
                    {tip.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Row 2: Independent Drums, Metronome & Bass Channels */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-12 border-t border-[#1E2028] pt-3">
        {/* Independent Drums + 3 Drum Variations + 4-Way Subdivision */}
        <div className="lg:col-span-5 flex flex-col gap-2 rounded-lg border border-[#1E2028] bg-[#0C0D11] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Drum className="h-3.5 w-3.5 text-[#F97316] shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={onToggleDrums}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  drumsEnabled
                    ? 'bg-[#F97316]/15 text-[#FDBA74] border border-[#F97316]/40'
                    : 'bg-[#191B23] text-[#7A8090] border border-[#282B36] hover:text-white'
                }`}
              >
                {drumsEnabled ? (
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                )}
                <span>Batería</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(drumsVolume * 100)}
                onChange={(e) => onChangeDrumsVolume(Number(e.target.value) / 100)}
                aria-label="Volumen de la batería"
                className="studio-slider w-20 sm:w-24"
              />
              <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#8C92A4]">
                {Math.round(drumsVolume * 100)}%
              </span>
            </div>
          </div>

          {/* 3 Practical Drum Variations for Meters & Amalgamations */}
          <div
            role="group"
            aria-label="Variación de acompañamiento de batería"
            className="grid grid-cols-3 gap-1 rounded-md bg-[#12141B] p-0.5 border border-[#222531]"
          >
            {DRUM_VARIATIONS.map((variant) => {
              const active = drumVariation === variant.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => onChangeDrumVariation(variant.id)}
                  title={variant.description}
                  aria-pressed={active}
                  className={`rounded px-1.5 py-1 text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#38BDF8] ${
                    active
                      ? 'bg-[#262B3A] text-[#FDBA74] border border-[#F97316]/45'
                      : 'border border-transparent text-[#8C92A4] hover:text-white'
                  }`}
                >
                  {variant.shortLabel}
                </button>
              );
            })}
          </div>

          {/* 4-Way Hi-Hat / Ride Subdivision */}
          <div
            role="group"
            aria-label="Subdivisión rítmica de la batería"
            className="grid grid-cols-4 gap-1 rounded-md bg-[#12141B] p-0.5 border border-[#222531]"
          >
            {DRUM_SUBDIVISIONS.map((sub) => {
              const active = drumSubdivision === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onChangeDrumSubdivision(sub.id)}
                  title={sub.hint}
                  aria-pressed={active}
                  className={`rounded px-1.5 py-1.5 text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F97316] ${
                    active
                      ? 'bg-[#F97316] text-[#09090B]'
                      : 'text-[#8C92A4] hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] leading-snug text-[#8C92A4]">
            {meter.id === '4/4' ? (
              <>
                <span className="font-semibold text-[#FDBA74]">
                  Patrón 4/4 · {DRUM_STYLE_LABELS[drumStyle]}
                </span>{' '}
                <span className="text-[#6B7280]">
                  · {activeVariationMeta.shortLabel} ({activeDrumMeta.label})
                </span>
              </>
            ) : (
              <>
                <span className="font-semibold text-[#D1D5DF]">
                  {activeVariationMeta.label}:
                </span>{' '}
                {activeVariationMeta.description}{' '}
                <span className="text-[#6B7280]">({activeDrumMeta.label})</span>
              </>
            )}
          </p>
        </div>

        {/* Independent Metronome + 4-Way Subdivision */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-2 rounded-lg border border-[#1E2028] bg-[#0C0D11] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={onToggleMetronome}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  metronomeEnabled
                    ? 'bg-[#F59E0B]/15 text-[#FDE047] border border-[#F59E0B]/40'
                    : 'bg-[#191B23] text-[#7A8090] border border-[#282B36] hover:text-white'
                }`}
              >
                {metronomeEnabled ? (
                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3 w-3" aria-hidden="true" />
                )}
                <span>Metrónomo</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(metronomeVolume * 100)}
                onChange={(e) => onChangeMetronomeVolume(Number(e.target.value) / 100)}
                aria-label="Volumen del metrónomo"
                className="studio-slider w-16 sm:w-20"
              />
              <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#8C92A4]">
                {Math.round(metronomeVolume * 100)}%
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Subdivisión rítmica del metrónomo"
            className="grid grid-cols-4 gap-1 rounded-md bg-[#12141B] p-0.5 border border-[#222531]"
          >
            {METRO_SUBDIVISIONS.map((sub) => {
              const active = metronomeSubdivision === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onChangeMetronomeSubdivision(sub.id)}
                  title={sub.hint}
                  aria-pressed={active}
                  className={`rounded px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B] ${
                    active
                      ? 'bg-[#F59E0B] text-[#09090B]'
                      : 'text-[#8C92A4] hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] leading-snug text-[#7A8090]">
            {activeMetroMeta.hint}
            {hasSubCells
              ? ` · Acento agudo en 1 y medio en células (${cellStartsDisplay}).`
              : ` · Acento en pulso 1 de ${meter.label}.`}
          </p>
        </div>

        {/* Bass Volume & Tone */}
        <div className="lg:col-span-3 flex flex-col justify-between gap-2 rounded-lg border border-[#1E2028] bg-[#0C0D11] p-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Music2 className="h-3.5 w-3.5 text-[#F97316] shrink-0" aria-hidden="true" />
              {isFreeMode ? (
                <span className="text-xs font-semibold text-[#D1D5DF] whitespace-nowrap">
                  Bajo
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onToggleBass}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    bassEnabled
                      ? 'bg-[#F97316]/15 text-[#FDBA74] border border-[#F97316]/40'
                      : 'bg-[#191B23] text-[#7A8090] border border-[#282B36] hover:text-white'
                  }`}
                >
                  {bassEnabled ? (
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>Bajo</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(bassVolume * 100)}
                onChange={(e) => onChangeBassVolume(Number(e.target.value) / 100)}
                aria-label="Volumen del bajo eléctrico"
                className="studio-slider w-16"
              />
              <span className="w-8 text-right font-mono text-[11px] tabular-nums text-[#8C92A4]">
                {Math.round(bassVolume * 100)}%
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Timbre del bajo eléctrico"
            className="grid grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1 rounded-md bg-[#12141B] p-0.5 border border-[#222531]"
          >
            {TONE_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeBassTone(t.id)}
                aria-pressed={bassTone === t.id}
                className={`rounded px-1 py-1.5 text-[11px] font-semibold whitespace-nowrap truncate transition-colors cursor-pointer ${
                  bassTone === t.id
                    ? 'bg-[#262936] text-[#F59E0B]'
                    : 'text-[#8C92A4] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-[#7A8090] truncate">
            Timbre: {TONE_OPTIONS.find((t) => t.id === bassTone)?.label ?? 'Precision'}
          </p>
        </div>
      </div>
    </section>
  );
}
