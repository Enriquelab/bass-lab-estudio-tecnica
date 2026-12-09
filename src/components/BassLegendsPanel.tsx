import { Award, Disc3, Eye, EyeOff, Hand, Headphones, MapPin, Play } from 'lucide-react';
import {
  BASS_LEGENDS,
  BassLegendDef,
  formatLegendChordContext,
  getLegendListeningFocus,
} from '../data/bassLegends';
import {
  formatFormulaFromSemitones,
  getNoteDisplay,
  getRootSymbol,
  getRootTerm,
  getStringLabel,
  NoteNotation,
} from '../data/musicTheory';
import { ResolvedSequenceNote } from '../data/patterns';
import { NeckPositionOption } from '../data/positionAndInversion';

interface BassLegendsPanelProps {
  notation: NoteNotation;
  rootPitchClass: number;
  onSelectRoot: (pc: number) => void;
  selectedLegend: BassLegendDef;
  onSelectLegend: (
    legend: BassLegendDef,
    autoPlay?: boolean,
    useDefaultRoot?: boolean
  ) => void;
  availablePositions: NeckPositionOption[];
  activePosition: NeckPositionOption | null;
  onSelectPosition: (posId: string) => void;
  resolvedSteps: ResolvedSequenceNote[];
  showGhostNotes: boolean;
  onToggleShowGhostNotes: () => void;
}

const ROOT_PITCH_CLASSES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const TONE_LABELS: Record<string, string> = {
  precision: 'Precision',
  jazz: 'Jazz',
  slap: 'Slap',
  fretless: 'Fretless',
};

export function BassLegendsPanel({
  notation,
  rootPitchClass,
  onSelectRoot,
  selectedLegend,
  onSelectLegend,
  availablePositions,
  activePosition,
  onSelectPosition,
  resolvedSteps,
  showGhostNotes,
  onToggleShowGhostNotes,
}: BassLegendsPanelProps) {
  const rootTerm = getRootTerm(notation);
  const rootSymbol = getRootSymbol(notation);

  const activeChordContext = formatLegendChordContext(
    selectedLegend,
    rootPitchClass,
    notation
  );
  const activeFormula = formatFormulaFromSemitones(
    selectedLegend.pattern.formulaSemitones,
    notation,
    false,
    selectedLegend.pattern.degreeLabels
  );

  const visibleSteps = showGhostNotes
    ? resolvedSteps
    : resolvedSteps.filter(
        (s) => s.articulation !== 'ghost' && s.slapCode !== 'X'
      );

  return (
    <section
      aria-label="Grandes Bajistas y Exponentes del Bajo Eléctrico"
      className="space-y-4"
    >
      {/* Active Exponente Focus Strip + Transposition & Synchronized Sequence */}
      <div className="rounded-xl border border-[#262936] bg-[#111216] p-4 space-y-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded border border-[#F97316]/35 bg-[#F97316]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FDBA74]">
                <Award className="h-3 w-3" aria-hidden="true" />
                {selectedLegend.specialty}
              </span>
              <span className="rounded border border-[#2A2D39] bg-[#171922] px-2 py-0.5 text-[11px] text-[#9BA1B0]">
                {selectedLegend.eraTag}
              </span>
              <span className="rounded border border-[#2A2D39] bg-[#171922] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#F59E0B]">
                {activeChordContext}
              </span>
              <span className="rounded border border-[#2A2D39] bg-[#171922] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1]">
                {selectedLegend.pattern.defaultBpm} BPM ·{' '}
                {TONE_LABELS[selectedLegend.pattern.recommendedTone] ?? 'Jazz'}
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-bold text-white">
              {selectedLegend.name} —{' '}
              <span className="text-[#FDBA74]">
                {selectedLegend.patternTitle}
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#C7CCD8] leading-relaxed">
              {selectedLegend.keyContribution}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectLegend(selectedLegend, false, true)}
              className="rounded-lg border border-[#2B2F3D] bg-[#171922] px-3 py-2 text-xs font-semibold text-[#D1D5DF] hover:border-[#F59E0B]/60 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              title="Cargar en la tonalidad original sugerida de esta idea"
            >
              Tono original (
              {getNoteDisplay(selectedLegend.pattern.defaultRoot, notation).label}
              )
            </button>
            <button
              type="button"
              onClick={() => onSelectLegend(selectedLegend, true, false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3.5 py-2 text-xs font-bold text-[#09090B] hover:bg-[#FB923C] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Reproducir idea</span>
            </button>
          </div>
        </div>

        {/* Listening Focus & Right-Hand Placement */}
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#20232E] bg-[#0C0D12] px-3.5 py-2.5 text-xs text-[#C7CCD8]">
            <div className="flex items-start gap-2">
              <Headphones
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                <span className="font-semibold text-[#FDE047]">
                  Clave de interpretación:{' '}
                </span>
                {getLegendListeningFocus(selectedLegend, notation)}
              </p>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#F59E0B]">
              Fórmula: {activeFormula}
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-[#20232E] bg-[#0C0D12] px-3.5 py-2.5 text-xs text-[#C7CCD8]">
            <Hand
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              <span className="font-semibold text-[#7DD3FC]">
                Mano derecha y timbre:{' '}
              </span>
              {selectedLegend.rightHandPlacement}
            </p>
          </div>
        </div>

        {/* Compact Root (12 Notes) + Neck Position Selector */}
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          <div className="lg:col-span-7 flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA1B0]">
              {rootTerm} ({rootSymbol}) — Transponer idea
            </span>
            <div
              role="group"
              aria-label="Seleccionar tónica para la idea del exponente"
              className="grid grid-cols-6 sm:grid-cols-12 gap-1 rounded-lg border border-[#242733] bg-[#0B0C0F] p-1"
            >
              {ROOT_PITCH_CLASSES.map((pc) => {
                const disp = getNoteDisplay(pc, notation);
                const active = pc === rootPitchClass;
                return (
                  <button
                    key={pc}
                    type="button"
                    onClick={() => onSelectRoot(pc)}
                    aria-pressed={active}
                    className={`rounded-md py-1.5 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? 'ring-2 ring-white/90 shadow-sm'
                        : 'bg-[#14161E] text-[#CBD5E1] hover:bg-[#1E212D] hover:text-white'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: disp.color.bg,
                            color: disp.color.text,
                          }
                        : undefined
                    }
                  >
                    {disp.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#9BA1B0]">
              <MapPin className="h-3 w-3 text-[#F97316]" aria-hidden="true" />
              Ubicación en el mástil
            </span>
            <div className="flex flex-wrap gap-1 rounded-lg border border-[#242733] bg-[#0B0C0F] p-1">
              {availablePositions.map((pos) => {
                const active = activePosition?.id === pos.id;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => onSelectPosition(pos.id)}
                    aria-pressed={active}
                    className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#F97316] text-[#09090B]'
                        : 'bg-[#14161E] text-[#A1A6B4] hover:bg-[#1E212D] hover:text-white'
                    }`}
                  >
                    {pos.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Synchronized Sequence Strip */}
        <div className="space-y-1.5 border-t border-[#1E2028] pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#D1D5DF]">
              Secuencia sincronizada en el diapasón
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleShowGhostNotes}
                aria-pressed={showGhostNotes}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  showGhostNotes
                    ? 'border-[#94A3B8]/50 bg-[#1E2330] text-[#E2E8F0]'
                    : 'border-[#262936] bg-[#101218] text-[#8C92A4] hover:text-white'
                }`}
                title="Mostrar u ocultar las notas fantasmas (X) en el diapasón y la secuencia"
              >
                {showGhostNotes ? (
                  <Eye className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                )}
                <span>Fantasmas X: {showGhostNotes ? 'Visibles' : 'Ocultas'}</span>
              </button>
              <span className="font-mono text-[11px] text-[#7A8090] tabular-nums">
                {visibleSteps.length} ataques ·{' '}
                {activePosition?.shortLabel ?? 'Posición activa'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {visibleSteps.map((s, idx) => {
              const isGhost = s.articulation === 'ghost' || s.slapCode === 'X';
              const pc = ((s.midi % 12) + 12) % 12;
              const disp = getNoteDisplay(pc, notation);
              const strLbl = getStringLabel(s.stringId, notation);
              return (
                <div
                  key={`${s.step}-${idx}`}
                  data-seq-step={s.step}
                  data-seq-ghost={isGhost ? 'true' : undefined}
                  className="flex items-center gap-1.5 rounded-lg border border-[#242733] bg-[#0D0E14] px-2 py-1.5 transition-transform"
                >
                  {isGhost ? (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded border border-dashed border-[#94A3B8] bg-[#1C202B] px-1 font-mono text-[10px] font-black text-[#E2E8F0]">
                      X
                    </span>
                  ) : (
                    <span
                      className="flex h-5 min-w-6 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold"
                      style={{
                        backgroundColor: disp.color.bg,
                        color: disp.color.text,
                      }}
                    >
                      {disp.label}
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-[#8C92A4] tabular-nums">
                    {strLbl}·{s.fret}
                  </span>
                  {s.slapCode && s.slapCode !== 'X' && (
                    <span className="rounded bg-[#F97316]/20 border border-[#F97316]/40 px-1 py-0.5 font-mono text-[9px] font-black text-[#FDBA74] leading-none">
                      {s.slapCode}
                    </span>
                  )}
                  {isGhost && s.ghostAttack && s.ghostAttack !== 'F' && (
                    <span className="rounded bg-[#334155] px-1 py-0.5 font-mono text-[9px] font-bold text-[#E2E8F0] leading-none">
                      {s.ghostAttack}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Cards Grid: 7 Iconic Bassists */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-white">
              Grandes Bajistas y Exponentes ({BASS_LEGENDS.length})
            </h3>
          </div>
          <p className="text-xs text-[#8C92A4]">
            Haz clic en cualquier referente para cargar o reproducir su idea en
            el mástil
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {BASS_LEGENDS.map((legend) => {
            const isSelected = legend.id === selectedLegend.id;
            const cardChord = formatLegendChordContext(
              legend,
              isSelected ? rootPitchClass : legend.pattern.defaultRoot,
              notation
            );
            const cardFormula = formatFormulaFromSemitones(
              legend.pattern.formulaSemitones,
              notation,
              false,
              legend.pattern.degreeLabels
            );

            return (
              <div
                key={legend.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                  isSelected
                    ? 'border-[#F97316] bg-[#181410]'
                    : 'border-[#22242C] bg-[#111216] hover:border-[#343846]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white leading-tight">
                        {legend.name}
                      </h4>
                      <p className="mt-0.5 text-[11px] font-semibold text-[#F97316]">
                        {legend.specialty}
                      </p>
                    </div>
                    <span className="rounded border border-[#262936] bg-[#161820] px-1.5 py-0.5 font-mono text-[10px] text-[#9BA1B0] whitespace-nowrap shrink-0 tabular-nums">
                      {legend.pattern.defaultBpm} BPM
                    </span>
                  </div>

                  <p className="text-xs text-[#A1A6B4] leading-relaxed">
                    {legend.keyContribution}
                  </p>

                  <p className="text-[11px] text-[#94A3B8] leading-snug">
                    <span className="font-semibold text-[#7DD3FC]">
                      Mano der.:
                    </span>{' '}
                    {legend.rightHandPlacement}
                  </p>

                  {/* Illustrative Pattern Summary */}
                  <div className="rounded-lg border border-[#1E212C] bg-[#0C0D12] px-2.5 py-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#E5E7EB] truncate">
                        {legend.patternTitle}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px]">
                      <span className="font-semibold text-[#F59E0B]">
                        {cardChord}
                      </span>
                      <span className="text-[#4B5060]">·</span>
                      <span className="text-[#9BA1B0]">{cardFormula}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#1E2028] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectLegend(legend, false, true)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F97316]/20 text-[#FDBA74] border border-[#F97316]/40'
                        : 'bg-[#181A22] text-[#D1D5DF] hover:bg-[#232632] hover:text-white'
                    }`}
                  >
                    {isSelected ? 'Activo en mástil' : 'Cargar idea'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectLegend(legend, true, true)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#1B1E28] border border-[#2C3040] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-[#F97316] hover:bg-[#F97316] hover:text-[#09090B] transition-colors cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Escuchar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
