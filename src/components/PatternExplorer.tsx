import { memo, useState } from 'react';
import { Hand, Play } from 'lucide-react';
import {
  ACADEMY_COLORS,
  CHROMATIC_NOTES,
  formatFormulaFromSemitones,
  getDegreeLabel,
  getIntervalLabel,
  getNoteDisplay,
  getRootSymbol,
  getRootTerm,
  getStringLabel,
  LabelMode,
  NoteNotation,
  StringCount,
} from '../data/musicTheory';
import {
  AppTab,
  BASS_PATTERNS,
  BassPattern,
  getBassTip,
  getPatternName,
  ResolvedSequenceNote,
  WalkingLevelId,
} from '../data/patterns';
import { SLAP_ARTICULATION_LEGEND } from '../data/walkingAndSlap';
import {
  getScaleApproachMeta,
  SCALE_APPROACHES,
  ScaleApproachId,
  ScaleApproachResolution,
} from '../data/scaleApproaches';
import {
  ArpeggioInversionId,
  ArpeggioInversionModel,
  getSlashBassNoteLabel,
  InversionOption,
  NeckPositionOption,
} from '../data/positionAndInversion';
import {
  DIFFICULTY_FILTER_OPTIONS,
  DIFFICULTY_META,
  DifficultyFilter,
  getPatternDifficulty,
} from '../data/difficultyLevels';

const ROMAN_DEGREE_OFFSETS: Record<string, number> = {
  I: 0,
  II: 2,
  III: 4,
  IV: 5,
  V: 7,
  VI: 9,
  VII: 11,
};

function transposeRomanChordToken(
  token: string,
  rootPitchClass: number,
  notation: NoteNotation
): string {
  const match = token.trim().match(/^([#b]?)(VII|VI|IV|III|II|I|V)(.*)$/);
  if (!match) return token;
  const [, accidental, roman, rawSuffix] = match;
  const baseOffset = ROMAN_DEGREE_OFFSETS[roman] ?? 0;
  const accOffset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  const pc = (((rootPitchClass + baseOffset + accOffset) % 12) + 12) % 12;
  const noteLabel = getNoteDisplay(pc, notation).label;
  const suffix =
    notation === 'latin'
      ? rawSuffix.replace(/^maj7/i, 'Maj7')
      : rawSuffix.replace(/^maj7/i, 'maj7');
  return `${noteLabel}${suffix}`;
}

function formatWalkingChordLabel(
  chordBarLabel: string,
  rootPitchClass: number,
  notation: NoteNotation
): string {
  return chordBarLabel
    .split(' → ')
    .map((tok) => transposeRomanChordToken(tok, rootPitchClass, notation))
    .join(' → ');
}

type FundamentalsFilter = 'todos' | 'intervalos' | 'patrones';
type ScaleFilter =
  | 'todas'
  | 'modos-mayores'
  | 'menor-armonica'
  | 'menor-melodica'
  | 'napolitanas'
  | 'pentatonicas-exoticas';
type ArpeggioFilter = 'todos' | 'triadas' | 'septimas' | 'extensiones';
type GrooveFilter =
  | 'todos'
  | 'coritos-jubilo'
  | 'gospel-cromatico'
  | 'worship-moderno'
  | 'afrobeat-bachata'
  | 'regional-tumbado'
  | 'nu-disco-house'
  | 'jazz-walking'
  | 'funk'
  | 'rock-pop'
  | 'blues'
  | 'soul-rnb'
  | 'reggae-dub'
  | 'latino-tumbado';

const SUBDIVISION_LABELS: Record<string, string> = {
  quarters: 'Negras',
  eighths: 'Corcheas',
  sixteenths: 'Semicorcheas',
  triplets: 'Tresillos / Shuffle',
};

interface PatternExplorerProps {
  activeTab: AppTab;
  stringCount: StringCount;
  rootPitchClass: number;
  onSelectRoot: (pc: number) => void;
  notation: NoteNotation;
  activePattern: BassPattern;
  onSelectPattern: (pattern: BassPattern, autoPlay?: boolean) => void;
  showAllNotes: boolean;
  onToggleShowAllNotes: (showAll: boolean) => void;
  labelMode: LabelMode;
  onChangeLabelMode: (mode: LabelMode) => void;
  scaleApproach: ScaleApproachId;
  onChangeScaleApproach: (approach: ScaleApproachId) => void;
  scaleApproachResolution: ScaleApproachResolution | null;
  availablePositions: NeckPositionOption[];
  activePosition: NeckPositionOption | null;
  onSelectPosition: (positionId: string) => void;
  activeFingeringSummary: string;
  activeFretSpanLabel: string;
  availableInversions: InversionOption[];
  arpeggioInversion: ArpeggioInversionId;
  onChangeArpeggioInversion: (inv: ArpeggioInversionId) => void;
  inversionModel: ArpeggioInversionModel | null;
  walkingLevel: WalkingLevelId;
  onChangeWalkingLevel: (level: WalkingLevelId) => void;
  resolvedSteps: ResolvedSequenceNote[];
  showGhostNotes: boolean;
  onToggleShowGhostNotes: () => void;
}

export const PatternExplorer = memo(function PatternExplorer({
  activeTab,
  stringCount,
  rootPitchClass,
  onSelectRoot,
  notation,
  activePattern,
  onSelectPattern,
  labelMode,
  onChangeLabelMode,
  scaleApproach,
  onChangeScaleApproach,
  scaleApproachResolution,
  availablePositions,
  activePosition,
  onSelectPosition,
  activeFingeringSummary,
  activeFretSpanLabel,
  availableInversions,
  arpeggioInversion,
  onChangeArpeggioInversion,
  inversionModel,
  walkingLevel,
  onChangeWalkingLevel,
  resolvedSteps,
  showGhostNotes,
  onToggleShowGhostNotes,
}: PatternExplorerProps) {
  const [fundamentalsFilter, setFundamentalsFilter] =
    useState<FundamentalsFilter>('todos');
  const [scaleFilter, setScaleFilter] = useState<ScaleFilter>('todas');
  const [scaleDifficulty, setScaleDifficulty] =
    useState<DifficultyFilter>('todos');
  const [arpeggioFilter, setArpeggioFilter] =
    useState<ArpeggioFilter>('todos');
  const [grooveFilter, setGrooveFilter] = useState<GrooveFilter>('todos');
  const [grooveDifficulty, setGrooveDifficulty] =
    useState<DifficultyFilter>('todos');

  const rootTerm = getRootTerm(notation);
  const rootSymbol = getRootSymbol(notation);
  const rootDisplay = getNoteDisplay(rootPitchClass, notation);

  const renderRootSelector = (heading: string) => (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-[#D1D5DF]">{heading}</span>
        <span className="font-mono text-[#F59E0B]">
          {rootTerm} ({rootSymbol}): {rootDisplay.label}
        </span>
      </div>
      <div
        role="group"
        aria-label={`Selector de ${rootTerm}`}
        className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5"
      >
        {CHROMATIC_NOTES.map((note) => {
          const isSelected = rootPitchClass === note.pitchClass;
          const color = ACADEMY_COLORS[note.baseLetter];
          const label = notation === 'latin' ? note.latin : note.anglo;

          return (
            <button
              key={note.pitchClass}
              type="button"
              onClick={() => onSelectRoot(note.pitchClass)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-1.5 transition-all duration-120 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                isSelected
                  ? 'bg-[#1D202A] text-white border-2 border-[#F59E0B]'
                  : 'bg-[#0C0D11] text-[#A1A6B4] border border-[#20222B] hover:border-[#3A3E4E] hover:text-white'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: note.isAccidental ? color.bgAccidental : color.bg,
                }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs sm:text-sm font-bold leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  // ==================== TAB 1: DIAPASÓN LIBRE ====================
  if (activeTab === 'diapason') {
    return (
      <section className="rounded-xl border border-[#22242C] bg-[#111216] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              Diapasón Libre
            </h2>
            <p className="mt-1 text-sm text-[#9BA1B0]">
              Explora libremente todo el mástil de 4 o 5 cuerdas. Cambia el centro tonal de referencia abajo cuando visualices grados ({rootSymbol}) en el diapasón.
            </p>
          </div>
        </div>

        {renderRootSelector(`Nota de referencia (${rootTerm} · ${rootSymbol})`)}
      </section>
    );
  }

  // ==================== TABS 2, 3, 4: FUNDAMENTOS / ESCALAS / ARPEGIOS ====================
  const allPatternsForTab = BASS_PATTERNS.filter((p) => p.category === activeTab);
  const patternsForTab =
    activeTab === 'fundamentos' && fundamentalsFilter !== 'todos'
      ? allPatternsForTab.filter((p) => p.subGroup === fundamentalsFilter)
      : activeTab === 'escalas'
      ? allPatternsForTab.filter((p) => {
          const matchesCat =
            scaleFilter === 'todas' || p.subGroup === scaleFilter;
          const matchesLevel =
            scaleDifficulty === 'todos' ||
            getPatternDifficulty(p) === scaleDifficulty;
          return matchesCat && matchesLevel;
        })
      : activeTab === 'arpegios' && arpeggioFilter !== 'todos'
      ? allPatternsForTab.filter((p) => p.subGroup === arpeggioFilter)
      : activeTab === 'grooves'
      ? allPatternsForTab.filter((p) => {
          const matchesCat =
            grooveFilter === 'todos' || p.subGroup === grooveFilter;
          const matchesLevel =
            grooveDifficulty === 'todos' ||
            getPatternDifficulty(p) === grooveDifficulty;
          return matchesCat && matchesLevel;
        })
      : allPatternsForTab;

  const isActiveInterval = activePattern.subGroup === 'intervalos';
  const isInvertedArpeggio =
    activeTab === 'arpegios' &&
    inversionModel !== null &&
    inversionModel.inversion !== 'root';

  const activeFormula =
    activeTab === 'arpegios' && inversionModel
      ? inversionModel.formulaDisplay
      : formatFormulaFromSemitones(
          activePattern.formulaSemitones,
          notation,
          isActiveInterval,
          activePattern.degreeLabels
        );
  const activeBassTip = getBassTip(activePattern, notation);

  // Actual resolved note + degree chips strictly obeying active notation & arpeggio inversion rotation
  const resolvedNoteLabels =
    activeTab === 'arpegios' && inversionModel
      ? inversionModel.rotatedTones.map((tone, idx) => {
          const interval = ((tone.originalSemitone % 12) + 12) % 12;
          const pc = (rootPitchClass + interval) % 12;
          const noteDisp = getNoteDisplay(pc, notation);
          const displayLabel =
            idx === 0 && isInvertedArpeggio
              ? inversionModel.bassNoteLabel
              : noteDisp.label;
          return {
            key: `inv-${tone.originalSemitone}-${idx}`,
            semitone: tone.originalSemitone,
            interval,
            isOctave: tone.isOctaveRoot,
            isInversionStart: idx === 0 && isInvertedArpeggio,
            degree: tone.degreeLabel,
            note: { ...noteDisp, label: displayLabel },
          };
        })
      : activePattern.formulaSemitones.map((semitone, idx) => {
          const isOctave = semitone === 12;
          const interval = ((semitone % 12) + 12) % 12;
          const pc = (rootPitchClass + interval) % 12;
          return {
            key: `${semitone}-${idx}`,
            semitone,
            interval,
            isOctave,
            isInversionStart: false,
            degree: isActiveInterval
              ? getIntervalLabel(semitone, notation, isOctave)
              : getDegreeLabel(
                  semitone,
                  notation,
                  isOctave,
                  activePattern.degreeLabels
                ),
            note: getNoteDisplay(pc, notation),
          };
        });

  const guideToneItems = (activePattern.guideToneIntervals ?? []).map((interval) => {
    const pc = (rootPitchClass + interval) % 12;
    return {
      interval,
      degree: getDegreeLabel(interval, notation, false, activePattern.degreeLabels),
      note: getNoteDisplay(pc, notation),
    };
  });

  const sectionHeader =
    activeTab === 'fundamentos'
      ? {
          title: 'Fundamentos e Intervalos',
          subtitle:
            'Elige la tonalidad y practica los patrones esenciales de acompañamiento del bajo eléctrico.',
        }
      : activeTab === 'escalas'
      ? {
          title: 'Escalas de Bajo Eléctrico',
          subtitle:
            'Selecciona la tonalidad y visualiza la fórmula de grados y las posiciones completas en el diapasón.',
        }
      : activeTab === 'arpegios'
      ? {
          title: 'Arpegios y Notas Guía',
          subtitle:
            'Domina la estructura de cada acorde, identifica sus notas guía y aplica la digitación recomendada.',
        }
      : {
          title: 'Grooves por Género',
          subtitle:
            'Practica líneas reales de acompañamiento —desde Coritos pentecostales hasta Funk, Blues y Tumbao— trasladables a cualquier tonalidad y posición del mástil.',
        };

  return (
    <section className="rounded-xl border border-[#22242C] bg-[#111216] p-4 sm:p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            {sectionHeader.title}
          </h2>
          <p className="mt-1 text-sm text-[#9BA1B0]">{sectionHeader.subtitle}</p>
        </div>
      </div>

      {/* Beginner Guidance Strip for Escalas */}
      {activeTab === 'escalas' && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#10B981]/30 bg-[#10B981]/8 px-3.5 py-2.5 text-xs text-[#D1FAE5]">
          <p className="leading-relaxed">
            <span className="font-bold text-[#6EE7B7]">
              Ruta sugerida para principiantes:
            </span>{' '}
            empieza por{' '}
            <strong className="text-white">Escala Mayor</strong> y{' '}
            <strong className="text-white">Pentatónica Menor</strong> usando el{' '}
            <strong className="text-white">Enfoque: Dedo 2</strong> para mantener la mano compacta y sin estiramientos bruscos.
          </p>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const maj = BASS_PATTERNS.find((p) => p.id === 'scale-major');
                onChangeScaleApproach('finger-2');
                if (maj) onSelectPattern(maj, false);
              }}
              className="rounded-md border border-[#10B981]/45 bg-[#0C1914] px-2.5 py-1 text-[11px] font-semibold text-[#6EE7B7] hover:bg-[#10B981] hover:text-[#052E16] transition-colors cursor-pointer whitespace-nowrap"
            >
              Escala Mayor (Dedo 2)
            </button>
            <button
              type="button"
              onClick={() => {
                const pentMin = BASS_PATTERNS.find((p) => p.id === 'scale-pent-min');
                onChangeScaleApproach('finger-2');
                if (pentMin) onSelectPattern(pentMin, false);
              }}
              className="rounded-md border border-[#10B981]/45 bg-[#0C1914] px-2.5 py-1 text-[11px] font-semibold text-[#6EE7B7] hover:bg-[#10B981] hover:text-[#052E16] transition-colors cursor-pointer whitespace-nowrap"
            >
              Pentatónica Menor (Dedo 2)
            </button>
          </div>
        </div>
      )}

      {/* Unified Root Selector */}
      {renderRootSelector(`Seleccionar ${rootTerm} (${rootSymbol})`)}

      {/* Active Pattern Formula, Notes & Guide Tones Readout */}
      <div className="rounded-lg border border-[#222530] bg-[#0C0D11] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#8C92A4]">
              <span className="font-semibold text-white text-sm">
                {activeTab === 'arpegios' && inversionModel
                  ? `${inversionModel.chordSymbol} · ${getPatternName(activePattern, notation)}`
                  : activeTab === 'fundamentos' || activeTab === 'grooves'
                  ? `${rootDisplay.label} · ${getPatternName(activePattern, notation)}`
                  : `${rootDisplay.label} ${getPatternName(activePattern, notation)}`}
              </span>
              {activeTab === 'grooves' && activePattern.genreLabel && (
                <span className="rounded bg-[#F97316]/15 border border-[#F97316]/40 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FDBA74]">
                  {activePattern.genreLabel}
                </span>
              )}
              {activeTab === 'grooves' && activePattern.recommendedSubdivision && (
                <span className="rounded bg-[#161822] border border-[#2A2E3B] px-2 py-0.5 font-mono text-[11px] text-[#D1D5DF]">
                  {activePattern.defaultBpm} BPM ·{' '}
                  {SUBDIVISION_LABELS[activePattern.recommendedSubdivision]}
                </span>
              )}
              {isInvertedArpeggio && (
                <span className="rounded bg-[#38BDF8]/15 border border-[#38BDF8]/40 px-2 py-0.5 font-mono text-[11px] font-bold text-[#38BDF8]">
                  {availableInversions.find((i) => i.id === arpeggioInversion)?.label}
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#F59E0B] font-semibold">
                {activeFormula}
              </span>
            </div>

            {/* Individual Note-to-Degree mapping strictly following active notation & inversion */}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              {resolvedNoteLabels.map(
                ({ key, interval, isOctave, isInversionStart, degree, note }) => {
                  const isRootToken = interval === 0 && !isOctave;
                  const isGuide =
                    activeTab === 'arpegios' &&
                    !isOctave &&
                    (activePattern.guideToneIntervals ?? []).includes(interval);
                  return (
                    <div
                      key={key}
                      className="inline-flex items-center gap-1.5 font-mono text-xs"
                    >
                      <span
                        className="inline-flex h-5 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: note.isAccidental
                            ? note.color.bgAccidental
                            : note.color.bg,
                          color: note.color.text,
                          boxShadow: isInversionStart
                            ? '0 0 0 2px #38BDF8'
                            : isRootToken || isOctave
                            ? '0 0 0 1.5px #F59E0B'
                            : isGuide
                            ? '0 0 0 1.5px #FFFFFF'
                            : undefined,
                        }}
                      >
                        {note.label}
                      </span>
                      <span
                        className={
                          isInversionStart
                            ? 'text-[#38BDF8] font-bold'
                            : isRootToken || isOctave
                            ? 'text-[#F59E0B] font-bold'
                            : isGuide
                            ? 'text-white font-semibold'
                            : 'text-[#8C92A4]'
                        }
                      >
                        {degree}
                      </span>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          {/* Right side: Guide Tones & Recommended Fingering */}
          <div className="flex flex-wrap items-center gap-4 border-t border-[#1E2028] pt-3 lg:border-t-0 lg:pt-0">
            {activeTab === 'arpegios' && guideToneItems.length > 0 && (
              <div className="text-xs">
                <span className="block text-[#7E8494]">Notas guía</span>
                <span className="font-mono font-semibold text-white">
                  {guideToneItems
                    .map((g) => `${g.degree} (${g.note.label})`)
                    .join(' · ')}
                </span>
              </div>
            )}

            {activeFingeringSummary && (
              <div className="text-xs">
                <span className="block text-[#7E8494]">Digitación sugerida</span>
                <span className="font-mono font-semibold text-[#FDBA74]">
                  {activeFingeringSummary}
                </span>
              </div>
            )}

            {(activeTab === 'arpegios' ||
              activeTab === 'escalas' ||
              activeTab === 'grooves') && (
              <button
                type="button"
                onClick={() =>
                  onChangeLabelMode(labelMode === 'fingering' ? 'degree' : 'fingering')
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  labelMode === 'fingering'
                    ? 'bg-[#F97316] text-[#09090B]'
                    : 'bg-[#181A22] text-[#E5E7EB] border border-[#2C303D] hover:border-[#F97316]/60'
                }`}
              >
                <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {labelMode === 'fingering'
                    ? 'Viendo digitación'
                    : 'Ver digitación en mástil'}
                </span>
              </button>
            )}
          </div>
        </div>

        {(activeTab === 'arpegios' || activeTab === 'grooves') && activeBassTip && (
          <p className="mt-3 border-t border-[#1E2028] pt-2.5 text-xs text-[#C5CAD6] leading-relaxed">
            <span className="font-semibold text-[#F59E0B]">
              {activeTab === 'grooves' ? 'Técnica y amarre: ' : 'En acompañamiento: '}
            </span>
            {activeBassTip}
          </p>
        )}
      </div>

      {/* Dedicated Arpeggio Inversion Selector (Arpegios only) */}
      {activeTab === 'arpegios' && inversionModel && availableInversions.length > 1 && (
        <div className="rounded-xl border border-[#242733] bg-[#0D0E13] p-4 space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Inversión del arpegio
              </h3>
              <p className="text-xs text-[#8C92A4]">
                Rota el orden de las notas para practicar el arpegio desde su 3.ª, 5.ª o 7.ª/6.ª en el bajo.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="rounded bg-[#161822] border border-[#38BDF8]/40 px-2.5 py-1 text-sm font-bold text-[#38BDF8]">
                {inversionModel.chordSymbol}
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Selector de inversión del arpegio"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {availableInversions.map((inv) => {
              const active = inversionModel.inversion === inv.id;
              const bassPc = (rootPitchClass + inv.bassSemitone) % 12;
              const bassLabel = getSlashBassNoteLabel(
                bassPc,
                inv.bassSemitone,
                notation
              );
              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => onChangeArpeggioInversion(inv.id)}
                  aria-pressed={active}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? inv.id === 'root'
                        ? 'border-[#F97316] bg-[#F97316]/15 text-white'
                        : 'border-[#38BDF8] bg-[#38BDF8]/15 text-white'
                      : 'border-[#232632] bg-[#11131A] text-[#A1A6B4] hover:border-[#3A3E4E] hover:text-white'
                  }`}
                >
                  <span className="block text-xs font-bold leading-snug">
                    {inv.label}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] text-[#9BA1B0]">
                    Bajo: {inv.bassDegreeLabel} ({bassLabel})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Unified Neck Position / Location Selector (Intervalos, Escalas, Arpegios) */}
      {availablePositions.length > 0 && (
        <div className="rounded-xl border border-[#242733] bg-[#0D0E13] p-4 space-y-3">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Ubicación / Posición en el mástil
              </h3>
              <p className="text-xs text-[#8C92A4]">
                Elige dónde arrancar en el diapasón o haz clic directamente sobre otra {rootTerm} ({rootSymbol}) en las cuerdas.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#9BA1B0]">
              <span className="rounded bg-[#161822] border border-[#262936] px-2 py-0.5 text-[#F59E0B] font-semibold">
                {activeFretSpanLabel}
              </span>
              <span>
                {availablePositions.length}{' '}
                {availablePositions.length === 1 ? 'ubicación' : 'ubicaciones'}
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label="Ubicaciones disponibles en el mástil"
            className="flex flex-wrap gap-2"
          >
            {availablePositions.map((pos) => {
              const isSelectedPos = activePosition?.id === pos.id;
              return (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onSelectPosition(pos.id)}
                  aria-pressed={isSelectedPos}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isSelectedPos
                      ? 'border-[#F97316] bg-[#F97316]/18 text-white font-semibold'
                      : 'border-[#232632] bg-[#11131A] text-[#A1A6B4] hover:border-[#3A3E4E] hover:text-white'
                  }`}
                >
                  {pos.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Progressive 3-Level Walking Bass Curriculum (Bob Magnusson) */}
      {activeTab === 'grooves' &&
        activePattern.walkingLevels &&
        activePattern.walkingLevels.length > 0 &&
        (() => {
          const activeSpec =
            activePattern.walkingLevels.find((w) => w.level === walkingLevel) ??
            activePattern.walkingLevels[0];

          // Group 4 quarter-note beats per bar for clear harmonic reading + real transposed chords
          const bars: {
            barNum: number;
            chordLabel: string;
            realChordLabel: string;
            beats: typeof activeSpec.sequence;
          }[] = [];
          for (let i = 0; i < activeSpec.sequence.length; i += 4) {
            const chunk = activeSpec.sequence.slice(i, i + 4);
            const uniqueChords = Array.from(
              new Set(chunk.map((e) => e.chordBarLabel).filter(Boolean))
            ) as string[];
            const romanCombined =
              uniqueChords.join(' → ') || `C${Math.floor(i / 4) + 1}`;
            const realCombined =
              uniqueChords.length > 0
                ? formatWalkingChordLabel(romanCombined, rootPitchClass, notation)
                : romanCombined;
            bars.push({
              barNum: Math.floor(i / 4) + 1,
              chordLabel: romanCombined,
              realChordLabel: realCombined,
              beats: chunk,
            });
          }

          // Build clean progression summary tokens (e.g. IIm7 · V7 · Imaj7 · VI7 => Rem7 · Sol7 · DoMaj7 · La7)
          const uniqueProgressionChords: { roman: string; real: string }[] = [];
          for (const ev of activeSpec.sequence) {
            if (!ev.chordBarLabel) continue;
            const prev = uniqueProgressionChords[uniqueProgressionChords.length - 1];
            if (!prev || prev.roman !== ev.chordBarLabel) {
              uniqueProgressionChords.push({
                roman: ev.chordBarLabel,
                real: transposeRomanChordToken(
                  ev.chordBarLabel,
                  rootPitchClass,
                  notation
                ),
              });
            }
          }

          return (
            <div className="rounded-xl border border-[#242733] bg-[#0D0E13] p-4 space-y-3.5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Walking Bass Progresivo (3 Niveles · Bob Magnusson)
                  </h3>
                  <p className="text-xs text-[#8C92A4]">
                    Alterna entre Tonos del acorde, Diatónico (Local vs. Expreso) y Cromático (Approach &amp; Surround).
                  </p>
                </div>
                <span className="font-mono text-xs text-[#F59E0B] font-semibold">
                  {bars.length} compases · {activeSpec.sequence.length} negras
                </span>
              </div>

              {/* Transposed Real Chords Summary Strip (synchronized with active root & Latino/Anglo) */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#F59E0B]/25 bg-[#13120F] px-3 py-2 text-xs">
                <span className="font-semibold text-[#F59E0B] mr-1">
                  Acordes en {rootDisplay.label}:
                </span>
                {uniqueProgressionChords.map((ch, idx) => (
                  <span
                    key={`${ch.roman}-${idx}`}
                    className="inline-flex items-center gap-1 font-mono"
                  >
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#4B5060] mr-0.5">
                        ·
                      </span>
                    )}
                    <span className="font-bold text-white">{ch.real}</span>
                    <span className="text-[10px] text-[#8C92A4]">({ch.roman})</span>
                  </span>
                ))}
              </div>

              {/* 3-Level Selector */}
              <div
                role="group"
                aria-label="Niveles progresivos de Walking Bass"
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {activePattern.walkingLevels.map((lvl) => {
                  const isActive = lvl.level === activeSpec.level;
                  return (
                    <button
                      key={lvl.level}
                      type="button"
                      onClick={() => onChangeWalkingLevel(lvl.level)}
                      aria-pressed={isActive}
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#F97316] bg-[#F97316]/16 text-white'
                          : 'border-[#232632] bg-[#11131A] text-[#A1A6B4] hover:border-[#3A3E4E] hover:text-white'
                      }`}
                    >
                      <span className="block font-mono text-xs font-bold text-[#F59E0B]">
                        {lvl.shortTitle}
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold leading-snug">
                        {lvl.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Level Explanation */}
              <div className="rounded-lg border border-[#222531] bg-[#12141C] px-3.5 py-2.5 text-xs leading-relaxed text-[#C5CAD6]">
                <span className="font-semibold text-[#F97316]">
                  {activeSpec.title}:{' '}
                </span>
                {activeSpec.explanation}
              </div>

              {/* Bar-by-Bar Target vs Passing vs Chromatic Chart */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#D1D5DF]">
                    Mapa de compases en {rootDisplay.label} (acorde real + grado romano):
                  </span>
                  <div className="flex flex-wrap items-center gap-3 font-mono">
                    <span className="inline-flex items-center gap-1.5 text-white">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-white/20" />
                      Tono del acorde
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#7DD3FC]">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-[#38BDF8] bg-[#38BDF8]/20" />
                      Paso diatónico (P)
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#D8B4FE]">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-[#C084FC] bg-[#C084FC]/20" />
                      Cromática (Cr)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {bars.map((bar) => (
                    <div
                      key={bar.barNum}
                      className="rounded-lg border border-[#1F222E] bg-[#0B0C10] p-2.5"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-1 font-mono text-[11px]">
                        <span className="text-[#7A8090] shrink-0">C.{bar.barNum}</span>
                        <span className="flex items-center gap-1.5 truncate">
                          <span className="font-bold text-white">
                            {bar.realChordLabel}
                          </span>
                          <span className="text-[10px] font-semibold text-[#F59E0B]">
                            {bar.chordLabel}
                          </span>
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {bar.beats.map((ev, beatIdx) => {
                          const pc =
                            (((rootPitchClass + ev.semitone) % 12) + 12) % 12;
                          const noteDisp = getNoteDisplay(pc, notation);
                          const isChr = ev.noteRole === 'chromatic';
                          const isPass = ev.noteRole === 'passing';
                          return (
                            <div
                              key={`${bar.barNum}-${beatIdx}`}
                              className={`flex flex-col items-center justify-center rounded-md px-1 py-1 text-center font-mono ${
                                isChr
                                  ? 'border border-dashed border-[#C084FC]/70 bg-[#C084FC]/12 text-[#E9D5FF]'
                                  : isPass
                                  ? 'border border-dashed border-[#38BDF8]/70 bg-[#38BDF8]/12 text-[#BAE6FD]'
                                  : 'border border-white/25 bg-[#161923] text-white'
                              }`}
                            >
                              <span className="text-[11px] font-bold leading-none">
                                {noteDisp.label}
                              </span>
                              <span className="mt-0.5 text-[9px] leading-none opacity-80">
                                {isChr ? 'Cr' : isPass ? 'P' : 'Ac'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Funk / Slap Sequence Strip with Real Notes + Ghost/Dead Notes (X) & Articulations */}
      {activeTab === 'grooves' &&
        (activePattern.hasSlapArticulations || activePattern.subGroup === 'funk') &&
        (() => {
          const hasGhosts = activePattern.sequence.some(
            (ev) => ev.articulation === 'ghost' || ev.slapCode === 'X'
          );
          const resolvedByStep = new Map<number, ResolvedSequenceNote>();
          for (const rs of resolvedSteps) {
            resolvedByStep.set(rs.step, rs);
          }

          return (
            <div className="rounded-xl border border-[#242733] bg-[#0D0E13] p-4 space-y-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {activePattern.hasSlapArticulations
                      ? 'Secuencia Funk / Slap paso a paso (Notas Reales + Fantasmas X)'
                      : 'Secuencia Funk Percusivo paso a paso (Notas Reales + Fantasmas X)'}
                  </h3>
                  <p className="text-xs text-[#8C92A4]">
                    Orden completo del compás en {rootDisplay.label} combinando notas afinadas y golpes percusivos muteados (X), iluminados en tiempo real al reproducir.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {hasGhosts && (
                    <button
                      type="button"
                      onClick={onToggleShowGhostNotes}
                      aria-pressed={showGhostNotes}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        showGhostNotes
                          ? 'border-[#94A3B8] bg-[#334155]/45 text-white'
                          : 'border-[#2A2D39] bg-[#15171F] text-[#8C92A4] hover:border-[#94A3B8]/60 hover:text-white'
                      }`}
                    >
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-dashed border-[#94A3B8] bg-[#1C202B] font-mono text-[10px] font-black text-[#E2E8F0]">
                        X
                      </span>
                      <span>
                        {showGhostNotes ? 'Ocultar X en mástil' : 'Mostrar X en mástil'}
                      </span>
                    </button>
                  )}
                  <span className="font-mono text-xs text-[#F97316] font-semibold">
                    {activePattern.sequence.length} ataques · 16avos
                  </span>
                </div>
              </div>

              {/* Step-by-Step Real Notes + Ghost Notes (X) Sequence Strip */}
              <div className="flex flex-wrap gap-1.5">
                {activePattern.sequence.map((ev, idx) => {
                  const resolved = resolvedByStep.get(ev.step);
                  const isDead =
                    ev.articulation === 'ghost' || ev.slapCode === 'X';
                  const pc = (((rootPitchClass + ev.semitone) % 12) + 12) % 12;
                  const noteDisp = getNoteDisplay(pc, notation);
                  const degree = getDegreeLabel(
                    ev.semitone,
                    notation,
                    ev.semitone === 12,
                    activePattern.degreeLabels
                  );
                  const code = isDead
                    ? ev.ghostAttack === 'T'
                      ? 'X·T'
                      : ev.ghostAttack === 'P'
                      ? 'X·P'
                      : 'X'
                    : ev.slapCode ?? (activePattern.hasSlapArticulations ? 'T' : 'Dedo');
                  const legendMeta = SLAP_ARTICULATION_LEGEND.find(
                    (l) => l.code === (isDead ? 'X' : ev.slapCode)
                  );
                  const beatNum = Math.floor(ev.step / 4) + 1;
                  const subNames = ['', 'e', 'y', 'a'];
                  const beatLabel = `${beatNum}${subNames[ev.step % 4]}`;
                  const posTag = resolved
                    ? `${getStringLabel(resolved.stringId, notation)}·${resolved.fret}`
                    : '';

                  return (
                    <div
                      key={`${ev.step}-${idx}`}
                      data-seq-step={ev.step}
                      data-seq-ghost={isDead ? 'true' : 'false'}
                      className={`flex flex-col items-center rounded-lg px-2 py-2 min-w-[62px] transition-colors ${
                        isDead
                          ? 'border border-dashed border-[#64748B]/75 bg-[#12151E]'
                          : 'border border-[#232634] bg-[#0B0C10]'
                      }`}
                    >
                      <span className="font-mono text-[9px] text-[#7A8090] tabular-nums">
                        {beatLabel}
                      </span>
                      <span
                        className={`mt-1 inline-flex items-center justify-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-black leading-none ${
                          isDead
                            ? ev.ghostAttack === 'P'
                              ? 'border-[#38BDF8]/50 bg-[#334155]/60 text-[#BAE6FD]'
                              : ev.ghostAttack === 'T'
                              ? 'border-[#F97316]/50 bg-[#334155]/60 text-[#FDBA74]'
                              : 'border-[#64748B]/60 bg-[#334155]/50 text-[#CBD5E1]'
                            : legendMeta?.colorClass ??
                              'border-[#3A3E4E] bg-[#1A1D27] text-[#D1D5DF]'
                        }`}
                      >
                        {code}
                      </span>

                      {isDead ? (
                        <span className="mt-1.5 inline-flex h-5 min-w-6 items-center justify-center rounded border border-dashed border-[#94A3B8] bg-[#1C202B] px-1.5 font-mono text-[11px] font-black text-[#E2E8F0] leading-none">
                          X
                        </span>
                      ) : (
                        <span
                          className="mt-1.5 inline-flex h-5 min-w-6 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold leading-none"
                          style={{
                            backgroundColor: noteDisp.isAccidental
                              ? noteDisp.color.bgAccidental
                              : noteDisp.color.bg,
                            color: noteDisp.color.text,
                          }}
                        >
                          {noteDisp.label}
                        </span>
                      )}

                      <span className="mt-1 font-mono text-[9px] text-[#A1A6B4] leading-none">
                        {isDead ? 'Mute' : degree}
                      </span>
                      {posTag && (
                        <span className="mt-0.5 font-mono text-[9px] text-[#6B7280] leading-none tabular-nums">
                          {posTag}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Concise Left/Right Hand Muting Explanation for Ghost Notes (X) */}
              {hasGhosts && (
                <div className="rounded-lg border border-[#2A3040] bg-[#12151E] px-3.5 py-2.5 text-xs leading-relaxed text-[#CBD5E1]">
                  <span className="font-bold text-white">
                    Cómo lograr Notas Fantasmas (X) limpias sin mover de traste:{' '}
                  </span>
                  <span className="text-[#94A3B8]">Mano izquierda</span> — sin salir del traste que estás tocando, relaja la presión y apoya suavemente los dedos sobre la cuerda (sin pisarla contra el metal para evitar armónicos).{' '}
                  <span className="text-[#94A3B8]">Mano derecha</span> — dispara el golpe seco de pulgar (<span className="font-mono font-bold text-[#FDBA74]">X·T</span>), el jalón corto (<span className="font-mono font-bold text-[#7DD3FC]">X·P</span>) o dedos alternados; al sonar, la <span className="font-mono font-bold text-white">X</span> de ese traste brilla y crece de forma independiente sin agrandar la nota real.
                </div>
              )}

              {/* Concise Slap Articulation Legend (shown on Slap patterns) */}
              {activePattern.hasSlapArticulations && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 pt-1 border-t border-[#1D202B]">
                  {SLAP_ARTICULATION_LEGEND.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-start gap-2 rounded-lg border border-[#1E212C] bg-[#11131A] p-2"
                    >
                      <span
                        className={`inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded border px-1 font-mono text-[11px] font-black ${item.colorClass}`}
                      >
                        {item.code}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-white leading-tight">
                            {item.name}
                          </span>
                          <span className="font-mono text-[9px] text-[#7A8090]">
                            ({item.hand})
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] leading-snug text-[#8C92A4]">
                          {item.hint}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

      {/* Scale Approach / Fretboard Fingering Selector (Escalas only) */}
      {activeTab === 'escalas' && (() => {
        const activeApproachMeta = getScaleApproachMeta(scaleApproach);
        const closedApproaches = SCALE_APPROACHES.filter((a) => a.group === 'cerradas');
        const extendedApproaches = SCALE_APPROACHES.filter((a) => a.group === 'extendidas');
        const lowBLabel = getStringLabel('B', notation);
        const deepRootsSample =
          notation === 'latin' ? 'Do, Re o Mi' : 'C, D o E';

        return (
          <div className="rounded-xl border border-[#242733] bg-[#0D0E13] p-4 space-y-3.5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Enfoque y Digitación en el mástil
                </h3>
                <p className="text-xs text-[#8C92A4]">
                  Elige cómo abordar la escala sobre el diapasón para actualizar posiciones y dedos sugeridos.
                </p>
              </div>
              {scaleApproachResolution && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#9BA1B0]">
                  <span className="rounded bg-[#161822] border border-[#262936] px-2 py-0.5 text-[#F59E0B] font-semibold">
                    {scaleApproachResolution.fretSpanLabel}
                  </span>
                  <span>{scaleApproachResolution.rangeNote}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {/* Group 1: Digitaciones cerradas (bloque de 4 trastes) */}
              <div className="rounded-lg border border-[#1E202A] bg-[#0A0B0F] p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA1B0]">
                  Digitaciones cerradas · por octava (bloque de 4 trastes)
                </p>
                <div
                  role="group"
                  aria-label="Digitaciones cerradas por octava"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1.5"
                >
                  {closedApproaches.map((app) => {
                    const active = scaleApproach === app.id;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => onChangeScaleApproach(app.id)}
                        aria-pressed={active}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/15 text-white'
                            : 'border-[#232632] bg-[#11131A] text-[#A1A6B4] hover:border-[#3A3E4E] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-snug">
                          {app.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#7E8494] leading-tight">
                          {app.tagline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group 2: Formas extendidas en el mástil */}
              <div className="rounded-lg border border-[#1E202A] bg-[#0A0B0F] p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BA1B0]">
                  Formas extendidas en el mástil
                </p>
                <div
                  role="group"
                  aria-label="Formas extendidas en el mástil"
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1.5"
                >
                  {extendedApproaches.map((app) => {
                    const active = scaleApproach === app.id;
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => onChangeScaleApproach(app.id)}
                        aria-pressed={active}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#F97316] bg-[#F97316]/15 text-white'
                            : 'border-[#232632] bg-[#11131A] text-[#A1A6B4] hover:border-[#3A3E4E] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-snug">
                          {app.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#7E8494] leading-tight">
                          {app.tagline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pedagogical Explanation of Active Approach */}
            <div className="rounded-lg border border-[#222531] bg-[#12141C] px-3.5 py-2.5 text-xs leading-relaxed text-[#C5CAD6]">
              <span className="font-semibold text-[#F97316]">
                Cuándo usar {activeApproachMeta.label}:{' '}
              </span>
              {activeApproachMeta.whenToUse}
            </div>

            {/* 5-String Advantage Indicator (visible only when 5-string bass is active) */}
            {stringCount === 5 && (
              <div className="rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#FDE68A]">
                <span className="font-bold text-[#F59E0B]">
                  Ventaja en 5 cuerdas ({lowBLabel} grave):{' '}
                </span>
                los patrones cerrados de la 4.ª cuerda se trasladan exactamente igual a la 5.ª cuerda ({lowBLabel}) para tocar registros profundos como {deepRootsSample} con comodidad, y los bloques verticales alcanzan 2 octavas completas sin cambiar de traste.
              </div>
            )}
          </div>
        );
      })()}

      {/* Discrete Quick Filter for Fundamentos e Intervalos */}
      {activeTab === 'fundamentos' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            role="group"
            aria-label="Filtrar intervalos o patrones base"
            className="inline-flex items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'intervalos', label: 'Intervalos' },
                { id: 'patrones', label: 'Patrones base' },
              ] as { id: FundamentalsFilter; label: string }[]
            ).map((opt) => {
              const active = fundamentalsFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFundamentalsFilter(opt.id)}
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

          <span className="text-xs font-mono text-[#7A8090] tabular-nums">
            {patternsForTab.length}{' '}
            {patternsForTab.length === 1 ? 'elemento' : 'elementos'}
          </span>
        </div>
      )}

      {/* Discrete Quick Filter + Difficulty Route for Escalas */}
      {activeTab === 'escalas' && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filtrar categoría de escalas"
              className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
            >
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'modos-mayores', label: 'Modos Mayores' },
                  { id: 'menor-armonica', label: 'Menor Armónica' },
                  { id: 'menor-melodica', label: 'Menor Melódica' },
                  { id: 'napolitanas', label: 'Napolitanas' },
                  {
                    id: 'pentatonicas-exoticas',
                    label: 'Pentatónicas y Exóticas',
                  },
                ] as { id: ScaleFilter; label: string }[]
              ).map((opt) => {
                const active = scaleFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScaleFilter(opt.id)}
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

            <span className="text-xs font-mono text-[#7A8090] tabular-nums">
              {patternsForTab.length}{' '}
              {patternsForTab.length === 1 ? 'escala' : 'escalas'}
            </span>
          </div>

          <div
            role="group"
            aria-label="Filtrar escalas por nivel sugerido"
            className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {DIFFICULTY_FILTER_OPTIONS.map((opt) => {
              const active = scaleDifficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScaleDifficulty(opt.id)}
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
      )}

      {/* Discrete Quick Filter for Arpegios */}
      {activeTab === 'arpegios' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            role="group"
            aria-label="Filtrar categoría de arpegios"
            className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'triadas', label: 'Triadas y Sus' },
                { id: 'septimas', label: 'Séptimas' },
                { id: 'extensiones', label: 'Extensiones (9, 11, 13)' },
              ] as { id: ArpeggioFilter; label: string }[]
            ).map((opt) => {
              const active = arpeggioFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setArpeggioFilter(opt.id)}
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

          <span className="text-xs font-mono text-[#7A8090] tabular-nums">
            {patternsForTab.length}{' '}
            {patternsForTab.length === 1 ? 'arpegio' : 'arpegios'}
          </span>
        </div>
      )}

      {/* Genre Filter Bar + Difficulty Route for Grooves */}
      {activeTab === 'grooves' && (
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Filtrar género musical de grooves"
              className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
            >
              {(
                [
                  { id: 'todos', label: 'Todos' },
                  { id: 'coritos-jubilo', label: 'Coritos / Júbilo' },
                  { id: 'gospel-cromatico', label: 'Gospel (Cromático)' },
                  { id: 'worship-moderno', label: 'Worship Moderno / Arena' },
                  { id: 'afrobeat-bachata', label: 'Afrobeat & Bachata Worship' },
                  { id: 'regional-tumbado', label: 'Regional Mexicano / Tumbado' },
                  { id: 'nu-disco-house', label: 'Nu-Disco / House Latino' },
                  { id: 'jazz-walking', label: 'Jazz / Walking Bass' },
                  { id: 'funk', label: 'Funk / Slap' },
                  { id: 'rock-pop', label: 'Rock / Pop' },
                  { id: 'blues', label: 'Blues' },
                  { id: 'soul-rnb', label: 'Soul / R&B' },
                  { id: 'reggae-dub', label: 'Reggae / Dub' },
                  { id: 'latino-tumbado', label: 'Latino / Tumbado' },
                ] as { id: GrooveFilter; label: string }[]
              ).map((opt) => {
                const active = grooveFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGrooveFilter(opt.id)}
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

            <span className="text-xs font-mono text-[#7A8090] tabular-nums">
              {patternsForTab.length}{' '}
              {patternsForTab.length === 1 ? 'groove' : 'grooves'}
            </span>
          </div>

          <div
            role="group"
            aria-label="Filtrar grooves por nivel sugerido"
            className="inline-flex flex-wrap items-center rounded-lg border border-[#262934] bg-[#0B0C0F] p-0.5"
          >
            {DIFFICULTY_FILTER_OPTIONS.map((opt) => {
              const active = grooveDifficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGrooveDifficulty(opt.id)}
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
      )}

      {/* Pattern / Interval / Scale / Arpeggio / Groove Selection Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {patternsForTab.map((pattern) => {
          const isSelected = pattern.id === activePattern.id;
          const isIntervalItem = pattern.subGroup === 'intervalos';
          const isGrooveItem = pattern.category === 'grooves';
          const pName = getPatternName(pattern, notation);
          const pFormula = formatFormulaFromSemitones(
            pattern.formulaSemitones,
            notation,
            isIntervalItem,
            pattern.degreeLabels
          );
          const pBassTip = getBassTip(pattern, notation);

          // For interval cards, compute the resulting target note from the selected tonic
          const targetSemitone =
            isIntervalItem && pattern.formulaSemitones.length >= 2
              ? pattern.formulaSemitones[1]
              : null;
          const targetNote =
            targetSemitone !== null
              ? getNoteDisplay((rootPitchClass + targetSemitone) % 12, notation)
              : null;

          const isScaleItem = pattern.category === 'escalas';
          const showDifficultyBadge = isScaleItem || isGrooveItem;
          const difficultyMeta = DIFFICULTY_META[getPatternDifficulty(pattern)];

          return (
            <div
              key={pattern.id}
              className={`flex flex-col justify-between rounded-xl border p-4 transition-colors duration-150 ${
                isSelected
                  ? 'border-[#F97316] bg-[#181614]'
                  : 'border-[#22242C] bg-[#0D0E12] hover:border-[#363A47]'
              }`}
            >
              <div>
                {(isGrooveItem && pattern.genreLabel) ? (
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#F97316]">
                        {pattern.genreLabel}
                      </span>
                      <span
                        className={`rounded border px-1.5 py-0.5 font-sans text-[10px] font-semibold ${difficultyMeta.badgeClass}`}
                      >
                        {difficultyMeta.label}
                      </span>
                    </div>
                    <span className="text-[#8C92A4] tabular-nums">
                      {pattern.defaultBpm} BPM
                      {pattern.recommendedSubdivision
                        ? ` · ${SUBDIVISION_LABELS[pattern.recommendedSubdivision]}`
                        : ''}
                    </span>
                  </div>
                ) : showDifficultyBadge ? (
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${difficultyMeta.badgeClass}`}
                    >
                      {difficultyMeta.label}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectPattern(pattern, false)}
                    className="text-left focus-visible:outline-none focus-visible:underline cursor-pointer"
                  >
                    <h3 className="text-base font-bold text-white leading-snug">
                      {activeTab === 'fundamentos' || activeTab === 'grooves'
                        ? pName
                        : `${rootDisplay.label} ${pName}`}
                    </h3>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectPattern(pattern, true)}
                    aria-label={`Escuchar ${pName}`}
                    title="Cargar y escuchar"
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#F97316] text-[#09090B]'
                        : 'bg-[#191B23] text-[#D1D5DF] hover:bg-[#F97316] hover:text-[#09090B]'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Formula + Resulting Note (for Intervals) / BPM */}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-[#9BA1B0] tabular-nums">
                  <span className="text-[#F59E0B] font-semibold">{pFormula}</span>
                  {targetNote && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 text-[#E5E7EB]">
                        <span>{rootDisplay.label}</span>
                        <span aria-hidden="true" className="text-[#6E7484]">
                          →
                        </span>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: targetNote.isAccidental
                              ? targetNote.color.bgAccidental
                              : targetNote.color.bg,
                          }}
                          aria-hidden="true"
                        />
                        <span className="font-bold text-white">
                          {targetNote.label}
                          {targetSemitone === 12 ? ' (8va)' : ''}
                        </span>
                      </span>
                    </>
                  )}
                  {!targetNote && !isGrooveItem && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {pattern.octaveSpan
                          ? `${pattern.octaveSpan} ${pattern.octaveSpan === 1 ? 'octava' : 'octavas'}`
                          : `${pattern.defaultBpm} BPM`}
                      </span>
                    </>
                  )}
                </div>

                <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-[#A1A6B4]">
                  {pattern.description}
                </p>

                {pBassTip && (
                  <p className="mt-2 rounded-md border border-[#222531] bg-[#12141B] px-2.5 py-2 text-[11px] leading-relaxed text-[#C5CAD6]">
                    {pBassTip}
                  </p>
                )}
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-[#1E2028] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectPattern(pattern, false)}
                  className={`text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-[#F97316]'
                      : 'text-[#C5CAD6] hover:text-[#F97316]'
                  }`}
                >
                  {isSelected ? 'Activo en diapasón' : 'Mostrar en diapasón'}
                </button>
                {pattern.recommendedFingering && (
                  <span className="font-mono text-[11px] text-[#7A8090] truncate">
                    Dedos: {pattern.recommendedFingering}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});
