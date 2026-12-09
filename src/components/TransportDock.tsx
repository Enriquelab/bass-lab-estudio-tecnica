import { useMemo } from 'react';
import {
  Drum,
  Minus,
  Play,
  Plus,
  Square,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getCellStartIndices,
  getGroupingSpec,
  getTimeSignatureSpec,
  TimeSignatureId,
} from '../data/meters';
import {
  getNoteDisplay,
  getRootSymbol,
  NoteNotation,
} from '../data/musicTheory';
import { AppTab, BassPattern, getPatternName } from '../data/patterns';

interface TransportDockProps {
  activeTab: AppTab;
  isPlaying: boolean;
  onTogglePlay: () => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  timeSignature: TimeSignatureId;
  accentGroupingId: string;
  drumsEnabled: boolean;
  onToggleDrums: () => void;
  metronomeEnabled: boolean;
  onToggleMetronome: () => void;
  rootPitchClass: number;
  notation: NoteNotation;
  activePattern: BassPattern;
  activeFormula: string;
  activeTitleOverride?: string | null;
}

export function TransportDock({
  activeTab,
  isPlaying,
  onTogglePlay,
  bpm,
  onChangeBpm,
  timeSignature,
  accentGroupingId,
  drumsEnabled,
  onToggleDrums,
  metronomeEnabled,
  onToggleMetronome,
  rootPitchClass,
  notation,
  activePattern,
  activeFormula,
  activeTitleOverride = null,
}: TransportDockProps) {
  const isFreeMode = activeTab === 'diapason';
  const rootDisplay = getNoteDisplay(rootPitchClass, notation);
  const rootSymbol = getRootSymbol(notation);
  const patternTitle = isFreeMode
    ? 'Diapasón Libre'
    : activeTitleOverride ?? getPatternName(activePattern, notation);

  const meter = useMemo(() => getTimeSignatureSpec(timeSignature), [timeSignature]);
  const grouping = useMemo(
    () => getGroupingSpec(timeSignature, accentGroupingId),
    [timeSignature, accentGroupingId]
  );
  const cellStartSet = useMemo(
    () => new Set(getCellStartIndices(grouping.groups)),
    [grouping.groups]
  );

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

  const showGroupingBadge = grouping.groups.length > 1;

  return (
    <aside
      aria-label="Barra fija de transporte y práctica"
      className="fixed bottom-0 left-0 right-0 z-50 max-w-full overflow-x-clip border-t border-[#272A36] bg-[#0B0C10]/95 backdrop-blur-md shadow-[0_-10px_30px_rgba(0,0,0,0.65)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="landscape-transport-inner mx-auto flex max-w-[1360px] items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-6 lg:px-8 py-2 sm:py-2.5">
        {/* Left: Prominent Play / Stop Button + Dynamic Compact Meter/Cell Pulse LEDs */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-pressed={isPlaying}
            className={`inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap touch-manipulation transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
              isPlaying
                ? 'bg-[#F97316] text-[#09090B] ring-1 ring-[#FDE047]/60 shadow-[0_0_18px_rgba(249,115,22,0.4)] hover:bg-[#FB923C]'
                : 'bg-[#191C26] text-white border border-[#F97316]/65 hover:bg-[#F97316] hover:text-[#09090B]'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Detener</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Reproducir</span>
              </>
            )}
          </button>

          {/* Compact Dynamic Meter & Cell-Grouped Pulse LEDs */}
          <div
            aria-hidden="true"
            className="hidden md:flex items-center gap-1.5 rounded-md border border-[#222531] bg-[#0F1117] px-2 py-1"
            title={`${meter.label}${showGroupingBadge ? ` (${grouping.label})` : ''}`}
          >
            <span className="font-mono text-[10px] font-bold text-[#F59E0B] tabular-nums">
              {meter.label}
              {showGroupingBadge && (
                <span className="ml-1 font-normal text-[#7DD3FC]">
                  {grouping.label}
                </span>
              )}
            </span>
            <div className="flex items-center gap-1">
              {visualCells.map((cell, cellIdx) => (
                <div key={cellIdx} className="flex items-center gap-0.5">
                  {cellIdx > 0 && (
                    <span className="mx-0.5 h-2.5 w-px bg-[#2D3242]" />
                  )}
                  {cell.map((pulseIdx) => {
                    const isCellStart = cellStartSet.has(pulseIdx);
                    return (
                      <span
                        key={pulseIdx}
                        data-beat-led={pulseIdx}
                        data-cell-start={isCellStart ? 'true' : 'false'}
                        className={`h-2 w-2 rounded-full ${
                          pulseIdx === 0
                            ? 'bg-[#3B3324]'
                            : isCellStart
                            ? 'bg-[#223444]'
                            : 'bg-[#2A2E3B]'
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center: Compact Active Pattern Summary (Root + Name + BPM) */}
        <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold border border-[#F59E0B]"
              style={{
                backgroundColor: rootDisplay.color.bg,
                color: rootDisplay.color.text,
              }}
              title={`${rootSymbol}: ${rootDisplay.label}`}
            >
              {rootDisplay.label}
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <p className="truncate text-xs sm:text-sm font-bold text-white leading-tight">
                  {patternTitle}
                </p>
                {!isFreeMode && (
                  <span className="hidden lg:inline-block shrink-0 font-mono text-[11px] font-semibold text-[#F59E0B] bg-[#161822] border border-[#252836] rounded px-1.5 py-0.5">
                    {activeFormula}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-[#8C92A4] tabular-nums leading-tight sm:hidden">
                {meter.label} · {bpm} BPM
              </p>
            </div>
          </div>

          {/* Inline BPM Stepper (sm+) */}
          <div className="hidden sm:flex items-center gap-1 rounded-lg border border-[#222531] bg-[#11131A] px-1.5 py-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeBpm(Math.max(50, bpm - 5))}
              aria-label="Reducir 5 BPM"
              className="flex h-6 w-6 items-center justify-center rounded bg-[#1A1D27] text-[#A1A6B4] hover:bg-[#252936] hover:text-white cursor-pointer"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="min-w-[54px] text-center font-mono text-xs font-bold text-white tabular-nums">
              {bpm}{' '}
              <span className="text-[10px] font-normal text-[#7A8090]">BPM</span>
            </span>
            <button
              type="button"
              onClick={() => onChangeBpm(Math.min(180, bpm + 5))}
              aria-label="Aumentar 5 BPM"
              className="flex h-6 w-6 items-center justify-center rounded bg-[#1A1D27] text-[#A1A6B4] hover:bg-[#252936] hover:text-white cursor-pointer"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Right: Quick Drums & Metronome Toggles */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleDrums}
            aria-pressed={drumsEnabled}
            aria-label={drumsEnabled ? 'Silenciar batería' : 'Activar batería'}
            title={drumsEnabled ? 'Batería activa (clic para silenciar)' : 'Activar batería'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
              drumsEnabled
                ? 'border-[#F97316]/55 bg-[#F97316]/15 text-[#FDBA74] hover:bg-[#F97316]/25'
                : 'border-[#262934] bg-[#14161E] text-[#7A8090] hover:text-white hover:border-[#3A3E4E]'
            }`}
          >
            <Drum className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Batería</span>
            {drumsEnabled ? (
              <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMetronome}
            aria-pressed={metronomeEnabled}
            aria-label={
              metronomeEnabled ? 'Silenciar metrónomo' : 'Activar metrónomo'
            }
            title={
              metronomeEnabled
                ? 'Metrónomo activo (clic para silenciar)'
                : 'Activar metrónomo'
            }
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
              metronomeEnabled
                ? 'border-[#F59E0B]/55 bg-[#F59E0B]/15 text-[#FDE047] hover:bg-[#F59E0B]/25'
                : 'border-[#262934] bg-[#14161E] text-[#7A8090] hover:text-white hover:border-[#3A3E4E]'
            }`}
          >
            <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Metrónomo</span>
            {metronomeEnabled ? (
              <Volume2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
