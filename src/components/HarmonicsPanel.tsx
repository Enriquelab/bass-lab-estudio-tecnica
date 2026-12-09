import { memo, useState } from 'react';
import { BookOpen, Diamond, Play, Sparkles } from 'lucide-react';
import {
  ACADEMY_COLORS,
  CHROMATIC_NOTES,
  formatFormulaFromSemitones,
  getNoteDisplay,
  getRootSymbol,
  getRootTerm,
  getStringLabel,
  NoteNotation,
  StringCount,
  StringId,
} from '../data/musicTheory';
import {
  getArtificialHarmonicGuide,
  getNaturalHarmonicAt,
  HARMONIC_CHORDS,
  HARMONIC_NODE_SPECS,
  HarmonicChordDef,
  HarmonicFretNode,
  HarmonicViewMode,
  NATURAL_HARMONIC_FRETS,
  ResolvedHarmonicChord,
} from '../data/harmonics';

type ChordFilter = 'todos' | 'hybrid' | 'natural';

interface HarmonicsPanelProps {
  notation: NoteNotation;
  stringCount: StringCount;
  rootPitchClass: number;
  onSelectRoot: (pc: number) => void;
  harmonicMode: HarmonicViewMode;
  onChangeHarmonicMode: (mode: HarmonicViewMode) => void;
  selectedFretFilter: HarmonicFretNode | 'todos';
  onChangeFretFilter: (fret: HarmonicFretNode | 'todos') => void;
  selectedChord: HarmonicChordDef;
  resolvedChord: ResolvedHarmonicChord;
  onSelectChord: (chord: HarmonicChordDef, autoPlay?: boolean, useSignatureRoot?: boolean) => void;
  onPlayHarmonicMap: () => void;
  onAuditionNode: (stringId: StringId, fret: number, midi: number, isHarmonic: boolean) => void;
}

const NODE_DISPLAY_ORDER: HarmonicFretNode[] = [12, 7, 5, 4, 6];

export const HarmonicsPanel = memo(function HarmonicsPanel({
  notation,
  stringCount,
  rootPitchClass,
  onSelectRoot,
  harmonicMode,
  onChangeHarmonicMode,
  selectedFretFilter,
  onChangeFretFilter,
  selectedChord,
  resolvedChord,
  onSelectChord,
  onPlayHarmonicMap,
  onAuditionNode,
}: HarmonicsPanelProps) {
  const [chordFilter, setChordFilter] = useState<ChordFilter>('todos');

  const rootTerm = getRootTerm(notation);
  const rootSymbol = getRootSymbol(notation);
  const rootDisplay = getNoteDisplay(rootPitchClass, notation);
  const artificialGuide = getArtificialHarmonicGuide(rootPitchClass, notation);

  const visibleStrings: StringId[] =
    stringCount === 5 ? ['G', 'D', 'A', 'E', 'B'] : ['G', 'D', 'A', 'E'];

  const filteredChords =
    chordFilter === 'todos'
      ? HARMONIC_CHORDS
      : HARMONIC_CHORDS.filter((c) => c.voicingKind === chordFilter);

  const activeTip =
    notation === 'latin'
      ? selectedChord.techniqueTip.latin
      : selectedChord.techniqueTip.anglo;

  return (
    <section className="rounded-xl border border-[#22242C] bg-[#111216] p-4 sm:p-5 space-y-5">
      {/* Top Mode Switcher: Mapa de Nodos vs Acordes con Armónicos */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#1E2028] pb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            Mapa de Armónicos Naturales y Acordes con Armónicos
          </h2>
          <p className="mt-1 text-sm text-[#9BA1B0]">
            Nodos naturales en trastes 4, 5, 6, 7 y 12 y acordes híbridos inspirados en{' '}
            <span className="text-[#D1D5DF] font-medium">Barry Sahagian</span> y{' '}
            <span className="text-[#D1D5DF] font-medium">Steve Bailey</span>.
          </p>
        </div>

        <div
          role="group"
          aria-label="Modo de estudio de armónicos"
          className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5 self-start shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeHarmonicMode('mapa')}
            aria-pressed={harmonicMode === 'mapa'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              harmonicMode === 'mapa'
                ? 'bg-[#38BDF8] text-[#09090B]'
                : 'text-[#9BA1B0] hover:text-white'
            }`}
          >
            <Diamond className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Mapa de Nodos</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeHarmonicMode('acordes')}
            aria-pressed={harmonicMode === 'acordes'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              harmonicMode === 'acordes'
                ? 'bg-[#F97316] text-[#09090B]'
                : 'text-[#9BA1B0] hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Acordes con Armónicos</span>
          </button>
        </div>
      </div>

      {/* 1-Line Core Harmonics Technique Reminder */}
      <p className="rounded-lg border border-[#38BDF8]/30 bg-[#38BDF8]/8 px-3.5 py-2 text-xs text-[#BAE6FD] leading-relaxed">
        <span className="font-bold text-[#38BDF8]">Técnica clave:</span> roza
        suavemente la cuerda justo encima de la varilla metálica del traste (sin
        presionar contra la madera) y levanta el dedo en el instante en que
        pulsas.
      </p>

      {/* ==================== MODE 1: MAPA DE NODOS NATURALES ==================== */}
      {harmonicMode === 'mapa' && (
        <div className="space-y-4">
          {/* Quick Fret Node Filter + Audition Button */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="group"
              aria-label="Filtrar nodo de armónico por traste"
              className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeFretFilter('todos')}
                aria-pressed={selectedFretFilter === 'todos'}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                  selectedFretFilter === 'todos'
                    ? 'bg-[#38BDF8] text-[#09090B]'
                    : 'text-[#8C92A4] hover:text-white'
                }`}
              >
                Todos (4, 5, 6, 7, 12)
              </button>
              {NODE_DISPLAY_ORDER.map((fret) => {
                const spec = HARMONIC_NODE_SPECS[fret];
                const active = selectedFretFilter === fret;
                const shortTag =
                  notation === 'latin' ? spec.shortTag.latin : spec.shortTag.anglo;
                return (
                  <button
                    key={fret}
                    type="button"
                    onClick={() => onChangeFretFilter(fret)}
                    aria-pressed={active}
                    className={`px-2.5 py-1.5 font-mono text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#38BDF8] text-[#09090B]'
                        : 'text-[#8C92A4] hover:text-white'
                    }`}
                  >
                    Tr {fret} · {shortTag}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onPlayHarmonicMap}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/60 bg-[#38BDF8]/12 px-3.5 py-1.5 text-xs font-semibold text-[#7DD3FC] hover:bg-[#38BDF8] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Escuchar recorrido de armónicos</span>
            </button>
          </div>

          {/* Interactive Node Matrix (Strings × Frets 4, 5, 6, 7, 12) */}
          <div className="overflow-x-auto rounded-xl border border-[#222531] bg-[#0B0C0F]">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1E2028] bg-[#0E1016]">
                  <th className="py-2.5 px-3 font-mono text-[11px] font-semibold text-[#8C92A4]">
                    Cuerda
                  </th>
                  {NATURAL_HARMONIC_FRETS.map((fret) => {
                    const spec = HARMONIC_NODE_SPECS[fret];
                    const isFocused =
                      selectedFretFilter === 'todos' || selectedFretFilter === fret;
                    return (
                      <th
                        key={fret}
                        className={`py-2.5 px-3 font-mono text-[11px] transition-opacity ${
                          isFocused ? 'opacity-100' : 'opacity-35'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-white font-bold">
                          <span className="inline-block h-2 w-2 rotate-45 bg-[#38BDF8]" />
                          <span>Traste {fret}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] font-normal text-[#7DD3FC]">
                          {notation === 'latin'
                            ? spec.shortTag.latin
                            : spec.shortTag.anglo}{' '}
                          ({spec.divisionLabel})
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1C24]">
                {visibleStrings.map((strId) => {
                  const strLabel = getStringLabel(strId, notation);
                  return (
                    <tr key={strId} className="hover:bg-[#12141B]/60">
                      <td className="py-2.5 px-3 font-mono text-xs font-bold text-white whitespace-nowrap">
                        Cda {strLabel}
                      </td>
                      {NATURAL_HARMONIC_FRETS.map((fret) => {
                        const node = getNaturalHarmonicAt(strId, fret);
                        if (!node) return null;
                        const disp = getNoteDisplay(node.pitchClass, notation);
                        const isFocused =
                          selectedFretFilter === 'todos' || selectedFretFilter === fret;
                        return (
                          <td
                            key={node.coord}
                            className={`py-2 px-3 transition-opacity ${
                              isFocused ? 'opacity-100' : 'opacity-30'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onAuditionNode(strId, fret, node.midi, true)
                              }
                              className="group inline-flex items-center gap-2 rounded-lg border border-[#242836] bg-[#12141C] px-2.5 py-1.5 hover:border-[#38BDF8] hover:bg-[#161B26] transition-colors cursor-pointer"
                              title={`Escuchar armónico natural en cuerda ${strLabel}, traste ${fret}: ${disp.label}${node.octave}`}
                            >
                              <span
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] rotate-45 border border-[#38BDF8]"
                                style={{
                                  backgroundColor: disp.isAccidental
                                    ? disp.color.bgAccidental
                                    : disp.color.bg,
                                }}
                              >
                                <span
                                  className="-rotate-45 font-mono text-[9px] font-bold leading-none"
                                  style={{ color: disp.color.text }}
                                >
                                  ◊
                                </span>
                              </span>
                              <span className="font-mono text-xs font-bold text-white">
                                {disp.label}
                                <span className="text-[10px] font-normal text-[#8C92A4]">
                                  {node.octave}
                                </span>
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 5 Node Placement Explanations */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {NODE_DISPLAY_ORDER.map((fret) => {
              const spec = HARMONIC_NODE_SPECS[fret];
              const isSelected = selectedFretFilter === fret;
              return (
                <button
                  key={fret}
                  type="button"
                  onClick={() =>
                    onChangeFretFilter(isSelected ? 'todos' : fret)
                  }
                  className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#38BDF8] bg-[#0F1824]'
                      : 'border-[#20232E] bg-[#0C0D12] hover:border-[#353A4A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#38BDF8]">
                      Traste {fret}
                    </span>
                    <span className="font-mono text-[10px] text-[#7A8090]">
                      Nodo {spec.divisionLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-white">
                    {notation === 'latin'
                      ? spec.intervalLabel.latin
                      : spec.intervalLabel.anglo}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8C92A4]">
                    {spec.placementNote}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== MODE 2: ACORDES CON ARMÓNICOS ==================== */}
      {harmonicMode === 'acordes' && (
        <div className="space-y-4">
          {/* Unified 12-Note Tonic Selector (highlighting optimal natural-harmonic keys) */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#D1D5DF]">
                Elige la {rootTerm} ({rootSymbol}) del acorde con armónicos
              </span>
              <span className="font-mono text-[#F59E0B]">
                {rootTerm} ({rootSymbol}): {rootDisplay.label}
                {selectedChord.recommendedRoots.includes(rootPitchClass) && (
                  <span className="ml-2 text-[#38BDF8]">
                    · Resonancia natural óptima
                  </span>
                )}
              </span>
            </div>
            <div
              role="group"
              aria-label={`Selector de ${rootTerm} para acordes con armónicos`}
              className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5"
            >
              {CHROMATIC_NOTES.map((note) => {
                const isSelected = rootPitchClass === note.pitchClass;
                const isRecommended = selectedChord.recommendedRoots.includes(
                  note.pitchClass
                );
                const color = ACADEMY_COLORS[note.baseLetter];
                const label = notation === 'latin' ? note.latin : note.anglo;

                return (
                  <button
                    key={note.pitchClass}
                    type="button"
                    onClick={() => onSelectRoot(note.pitchClass)}
                    className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-1.5 transition-all duration-120 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                      isSelected
                        ? 'bg-[#1D202A] text-white border-2 border-[#F59E0B]'
                        : 'bg-[#0C0D11] text-[#A1A6B4] border border-[#20222B] hover:border-[#3A3E4E] hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: note.isAccidental
                          ? color.bgAccidental
                          : color.bg,
                      }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs sm:text-sm font-bold leading-none">
                      {label}
                    </span>
                    {isRecommended && (
                      <span
                        title="Tonalidad ideal para armónicos naturales en este acorde"
                        className="absolute -top-1 -right-1 h-2 w-2 rotate-45 bg-[#38BDF8] border border-[#09090B]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Harmonic Chord Inspector Banner */}
          <div className="rounded-xl border border-[#252834] bg-[#0B0C10] p-4 space-y-3.5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-white">
                    {resolvedChord.chordTitle}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#F59E0B] bg-[#161822] border border-[#262936] rounded px-2 py-0.5">
                    {resolvedChord.formulaDisplay}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${
                      resolvedChord.frettedCount === 0
                        ? 'border-[#38BDF8]/50 bg-[#38BDF8]/12 text-[#7DD3FC]'
                        : 'border-[#F97316]/45 bg-[#F97316]/12 text-[#FDBA74]'
                    }`}
                  >
                    {resolvedChord.frettedCount === 0
                      ? 'Armónicos Naturales Puros'
                      : `Híbrido · ${resolvedChord.frettedCount} pisada${
                          resolvedChord.frettedCount === 1 ? '' : 's'
                        } + ${
                          resolvedChord.naturalHarmonicCount +
                          resolvedChord.artificialCount
                        } armónicos`}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#A1A6B4] leading-relaxed">
                  {selectedChord.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!resolvedChord.isSignatureKey && (
                  <button
                    type="button"
                    onClick={() => onSelectRoot(selectedChord.defaultRoot)}
                    className="rounded-lg border border-[#38BDF8]/45 bg-[#0F1824] px-3 py-1.5 text-xs font-semibold text-[#7DD3FC] hover:bg-[#38BDF8] hover:text-[#09090B] transition-colors cursor-pointer"
                  >
                    Ir a clave natural ({getNoteDisplay(selectedChord.defaultRoot, notation).label})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectChord(selectedChord, true, false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3.5 py-1.5 text-xs font-bold text-[#09090B] hover:bg-[#FB923C] transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Arpegiar acorde</span>
                </button>
              </div>
            </div>

            {/* String-by-String Voice Cards (Fretted vs Natural Harmonic vs Artificial +12) */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {resolvedChord.voices.map((voice) => {
                const disp = getNoteDisplay(voice.pitchClass, notation);
                const strLabel = getStringLabel(voice.stringId, notation);
                const isNatural = voice.kind === 'natural-harmonic';
                const isArtificial = voice.kind === 'artificial-harmonic';

                return (
                  <button
                    key={`${voice.coord}-${voice.kind}`}
                    type="button"
                    onClick={() =>
                      onAuditionNode(
                        voice.stringId,
                        voice.fret,
                        voice.midi,
                        voice.kind !== 'fretted'
                      )
                    }
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                      isNatural
                        ? 'border-[#38BDF8]/45 bg-[#0E1722] hover:border-[#38BDF8]'
                        : isArtificial
                        ? 'border-[#A855F7]/45 bg-[#161022] hover:border-[#A855F7]'
                        : 'border-[#2B2F3C] bg-[#14161E] hover:border-[#F59E0B]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {voice.kind !== 'fretted' ? (
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] rotate-45 border-2"
                          style={{
                            backgroundColor: disp.isAccidental
                              ? disp.color.bgAccidental
                              : disp.color.bg,
                            borderColor: isArtificial ? '#C084FC' : '#38BDF8',
                          }}
                        >
                          <span
                            className="-rotate-45 font-mono text-[10px] font-bold leading-none"
                            style={{ color: disp.color.text }}
                          >
                            {voice.noteLabel}
                          </span>
                        </span>
                      ) : (
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#F59E0B] font-mono text-[10px] font-bold"
                          style={{
                            backgroundColor: disp.isAccidental
                              ? disp.color.bgAccidental
                              : disp.color.bg,
                            color: disp.color.text,
                          }}
                        >
                          {voice.noteLabel}
                        </span>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-white">
                            {voice.degreeLabel}
                          </span>
                          <span className="font-mono text-[11px] text-[#8C92A4]">
                            {voice.noteLabel}
                            {voice.octave}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-[#A1A6B4] truncate">
                          Cda {strLabel} · Tr {voice.fret}
                          {isArtificial && voice.artificialTouchFret
                            ? ` (roza Tr ${voice.artificialTouchFret})`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isNatural
                          ? 'bg-[#38BDF8]/18 text-[#7DD3FC]'
                          : isArtificial
                          ? 'bg-[#A855F7]/20 text-[#D8B4FE]'
                          : 'bg-[#F59E0B]/16 text-[#FDE047]'
                      }`}
                    >
                      {isNatural
                        ? 'Armónico'
                        : isArtificial
                        ? 'Arm. +12'
                        : 'Pisada'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Practical Technique Tip for Active Chord */}
            <div className="rounded-lg border border-[#222532] bg-[#11131A] px-3.5 py-2.5 text-xs text-[#C7CCD8] leading-relaxed">
              <span className="font-semibold text-[#F59E0B]">
                Ejecución ({resolvedChord.fingeringSummary}):{' '}
              </span>
              {activeTip}
            </div>
          </div>

          {/* Filter + Harmonic Chord Cards Grid */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div
              role="group"
              aria-label="Filtrar tipo de acordes con armónicos"
              className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
            >
              {(
                [
                  { id: 'todos', label: 'Todos los acordes' },
                  { id: 'hybrid', label: 'Híbridos (Pisada + Armónicos)' },
                  { id: 'natural', label: 'Armónicos Naturales Puros' },
                ] as { id: ChordFilter; label: string }[]
              ).map((opt) => {
                const active = chordFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChordFilter(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F97316] text-[#09090B]'
                        : 'text-[#8C92A4] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-xs text-[#7A8090] tabular-nums">
              {filteredChords.length} acordes
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {filteredChords.map((chord) => {
              const isSelected = chord.id === selectedChord.id;
              const chordName =
                notation === 'latin' ? chord.latinName : chord.angloName;
              const formula = formatFormulaFromSemitones(
                chord.formulaSemitones,
                notation,
                false,
                chord.degreeLabels
              );
              const sigRootLabel = getNoteDisplay(chord.defaultRoot, notation).label;

              return (
                <div
                  key={chord.id}
                  onClick={() => onSelectChord(chord, false, true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectChord(chord, false, true);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`group flex flex-col justify-between rounded-xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    isSelected
                      ? 'border-[#F97316] bg-[#171922] shadow-[0_0_0_1px_rgba(249,115,22,0.3)]'
                      : 'border-[#20232D] bg-[#0D0E13] hover:border-[#343848] hover:bg-[#12141B]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                          chord.voicingKind === 'natural'
                            ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                            : 'bg-[#F97316]/15 text-[#FDBA74]'
                        }`}
                      >
                        {chord.voicingKind === 'natural'
                          ? 'Armónicos Puros'
                          : 'Híbrido'}
                      </span>
                      <span className="font-mono text-[10px] text-[#7A8090]">
                        Clave ideal: {sigRootLabel}
                      </span>
                    </div>

                    <h4 className="mt-2 text-sm font-bold text-white leading-snug">
                      {chordName}
                    </h4>

                    <p className="mt-1 font-mono text-xs font-semibold text-[#F59E0B]">
                      {formula}
                    </p>

                    <p className="mt-1.5 text-xs text-[#8C92A4] line-clamp-2 leading-relaxed">
                      {chord.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#1D202A] pt-2.5">
                    <span className="font-mono text-[11px] text-[#7A8090] tabular-nums">
                      {chord.defaultBpm} BPM
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectChord(chord, true, true);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[#2C303F] bg-[#151822] px-2.5 py-1 text-[11px] font-semibold text-[#E5E7EB] hover:border-[#F97316] hover:bg-[#F97316] hover:text-[#09090B] transition-colors cursor-pointer"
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
      )}

      {/* ==================== FICHA PEDAGÓGICA PRÁCTICA (SAHAGIAN & BAILEY) ==================== */}
      <div className="rounded-xl border border-[#222532] bg-[#0B0C10] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-white">
            Reglas Prácticas de Armónicos (Barry Sahagian &amp; Steve Bailey)
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Rule 1: Exact Fret Node */}
          <div className="rounded-lg border border-[#1E212D] bg-[#11131B] p-3">
            <p className="text-xs font-bold text-[#38BDF8]">
              1. Toca el traste exacto indicado
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#9BA1B0]">
              A diferencia de las notas pisadas, un armónico natural solo responde sobre su nodo exacto (varilla de los trastes{' '}
              <span className="font-mono text-white">4, 5, 6, 7 o 12</span>). Mover el dedo a otro traste produce un parcial distinto u otra nota completamente diferente.
            </p>
          </div>

          {/* Rule 2: Arpeggiating Wide Harmonic Chords */}
          <div className="rounded-lg border border-[#1E212D] bg-[#11131B] p-3">
            <p className="text-xs font-bold text-[#F59E0B]">
              2. Arpegia cuando no entre en un solo ataque
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#9BA1B0]">
              Si un acorde híbrido (tónica grave pisada + armónicos agudos) resulta abierto para la mano izquierda, pulsa la fundamental primero y arpegia los armónicos superiores dejando que las cuerdas resuenen juntas.
            </p>
          </div>

          {/* Rule 3: Artificial Harmonics (+12 & +17) with Live Root Example */}
          <div className="rounded-lg border border-[#1E212D] bg-[#11131B] p-3">
            <p className="text-xs font-bold text-[#C084FC]">
              3. Armónicos Artificiales (+12 y +17 trastes)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#9BA1B0]">
              Pisa cualquier nota con la mano izquierda y roza la cuerda con la mano derecha a{' '}
              <span className="font-mono text-white">+12 trastes</span> (octava) o{' '}
              <span className="font-mono text-white">+17 trastes</span>{' '}
              {notation === 'latin' ? '(octava + 5J)' : '(octava + 5)'} para llevar armónicos a cualquier tonalidad.
            </p>
            <div className="mt-2 rounded border border-[#28243A] bg-[#151224] px-2.5 py-1.5 font-mono text-[11px] text-[#E9D5FF]">
              Ejemplo en {artificialGuide.rootNoteLabel} (Cda {artificialGuide.stringLabel}, Tr{' '}
              {artificialGuide.frettedFret}): roza Tr{' '}
              <span className="font-bold text-white">{artificialGuide.octaveTouchFret}</span> →{' '}
              {artificialGuide.octaveNoteLabel} · Tr{' '}
              <span className="font-bold text-white">{artificialGuide.fifthTouchFret}</span> →{' '}
              {artificialGuide.fifthNoteLabel}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
