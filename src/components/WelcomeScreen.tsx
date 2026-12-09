import { memo, useCallback, useEffect, useState } from 'react';
import { ArrowRight, Volume2, X } from 'lucide-react';
import { bassAudioEngine } from '../audio/audioEngine';
import {
  ACADEMY_COLOR_LIST,
  ALL_BASS_STRINGS,
  getNoteDisplay,
  getStringLabel,
  NoteNotation,
  StringCount,
  StringId,
} from '../data/musicTheory';
import { AppTab } from '../data/patterns';

interface WelcomeScreenProps {
  notation: NoteNotation;
  onChangeNotation: (n: NoteNotation) => void;
  stringCount: StringCount;
  onChangeStringCount: (c: StringCount) => void;
  hasEnteredBefore: boolean;
  onEnter: (targetTab?: AppTab) => void;
}

const PREVIEW_FRETS = [0, 1, 2, 3, 4, 5] as const;

// Highlight a musical A-minor / C-major harmonic slice across frets 0-5
// so the 7 pedagogical colors and Latino/Anglo labels shine immediately.
const PREVIEW_HIGHLIGHT_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);

const MODULE_SHORTCUTS: {
  id: AppTab;
  title: string;
  summary: string;
}[] = [
  {
    id: 'diapason',
    title: 'Diapasón Libre',
    summary: 'Exploración de notas, colores y vista estándar o espejo.',
  },
  {
    id: 'fundamentos',
    title: 'Fundamentos e Intervalos',
    summary: 'Distancias armónicas, octavas y ubicación de tónicas.',
  },
  {
    id: 'escalas',
    title: 'Escalas y Modos',
    summary: 'Digitaciones, enfoques y bloques modales en todo el mástil.',
  },
  {
    id: 'arpegios',
    title: 'Arpegios e Inversiones',
    summary: 'Tríadas, cuatríadas, extensiones y rotaciones de bajo.',
  },
  {
    id: 'grooves',
    title: 'Grooves por Género',
    summary: 'Walking Bass por niveles, Funk, Slap con notas fantasmas X y más.',
  },
  {
    id: 'armonicos',
    title: 'Armónicos',
    summary: 'Mapa de nodos naturales y acordes con armónicos.',
  },
  {
    id: 'tecnica',
    title: 'Gimnasio Técnico',
    summary: '60 rutinas de digitación, calentamiento y enfriamiento.',
  },
  {
    id: 'exponentes',
    title: 'Grandes Bajistas',
    summary: 'Estilos, recursos clave y patrones icónicos reproducibles.',
  },
];

export const WelcomeScreen = memo(function WelcomeScreen({
  notation,
  onChangeNotation,
  stringCount,
  onChangeStringCount,
  hasEnteredBefore,
  onEnter,
}: WelcomeScreenProps) {
  const [lastPreviewNote, setLastPreviewNote] = useState<string | null>(null);

  // Lock background page scroll while WelcomeScreen overlay is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Allow pressing Escape to return cleanly when reopened mid-practice
  useEffect(() => {
    if (!hasEnteredBefore) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEnter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasEnteredBefore, onEnter]);

  const previewStrings: StringId[] =
    stringCount === 5 ? ['G', 'D', 'A', 'E', 'B'] : ['G', 'D', 'A', 'E'];

  const handleAuditionPreviewNote = useCallback(
    (stringId: StringId, fret: number, midi: number, label: string) => {
      bassAudioEngine.ensureContextSync();
      bassAudioEngine.playBassNoteSync(midi, {
        durationSec: 0.75,
        velocity: 0.85,
        tone: 'precision',
        articulation: 'finger',
        stringKey: `welcome-${stringId}`,
      });
      const strName = getStringLabel(stringId, notation);
      setLastPreviewNote(`${label} · Cuerda ${strName}, Traste ${fret}`);
    },
    [notation]
  );

  const tuning4Label = notation === 'latin' ? 'Mi · La · Re · Sol' : 'E · A · D · G';
  const tuning5Label =
    notation === 'latin' ? 'Si · Mi · La · Re · Sol' : 'B · E · A · D · G';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-main-title"
      className="fixed inset-0 z-[60] overflow-y-auto bg-[#09090B] text-[#F4F4F6]"
    >
      {/* Subtle top warm studio glow (non-intrusive, dark-studio restraint) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_60%_50%_at_50%_-15%,rgba(249,115,22,0.14),transparent)]"
      />

      <div className="relative mx-auto flex min-h-full w-full max-w-[1200px] flex-col justify-between px-5 py-7 sm:px-8 sm:py-10 lg:py-12">
        {/* Top Identity Row */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1C1E26] pb-5">
          <div className="flex items-center gap-3">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" aria-hidden="true" />
            <span className="font-display text-xs sm:text-[13px] font-semibold uppercase tracking-[0.22em] text-[#E4E6EC]">
              ENRIQUE LABARIEGA ACADEMY
            </span>
          </div>

          <div className="flex items-center gap-5">
            {/* Compact 7 pedagogical colors reference */}
            <div
              className="hidden md:flex items-center gap-2.5 text-xs font-mono text-[#9BA1B0]"
              aria-label="Código de 7 colores pedagógicos"
            >
              {ACADEMY_COLOR_LIST.map((c) => (
                <span key={c.letter} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.bg }}
                    aria-hidden="true"
                  />
                  <span>{notation === 'latin' ? c.latinName : c.angloName}</span>
                </span>
              ))}
            </div>

            {hasEnteredBefore && (
              <button
                type="button"
                onClick={() => onEnter()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2D39] bg-[#111216] px-3 py-1.5 text-xs font-medium text-[#D1D5DF] hover:border-[#3E4354] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Volver al estudio</span>
              </button>
            )}
          </div>
        </header>

        {/* Centered Hero Identity with Logo above Title */}
        <div className="my-auto py-7 sm:py-9 space-y-8">
          <div className="flex flex-col items-center text-center">
            <div className="h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40 rounded-2xl border border-[#2A2D39] bg-[#0D0E12] p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.65),0_0_24px_rgba(249,115,22,0.14)]">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_4a6770c6.jpeg"
                alt="Logotipo Sala de Máquinas · Enrique Labariega Academy"
                className="h-full w-full rounded-xl object-contain"
              />
            </div>

            <p className="mt-5 text-xs font-mono uppercase tracking-[0.18em] text-[#F97316]">
              ENRIQUE LABARIEGA ACADEMY · Estudio Interactivo de Bajo Eléctrico
            </p>

            <h1
              id="welcome-main-title"
              className="mt-2.5 font-display text-[clamp(2rem,4.2vw,3.35rem)] font-bold leading-[1.06] tracking-[-0.025em] text-white [text-wrap:balance]"
            >
              Bass Lab - Estudio &amp; Técnica
            </h1>

            <p className="mt-3.5 max-w-[62ch] text-sm sm:text-base leading-relaxed text-[#A1A6B4]">
              Diapasón interactivo, escalas, arpegios e inversiones, armónicos,
              grooves por género y gimnasio técnico sincronizados en tiempo real.
            </p>

            {/* Dominant Primary CTA */}
            <div className="mt-6 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => onEnter()}
                className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-xl bg-[#F97316] px-8 py-3 text-base font-bold text-[#09090B] shadow-[0_8px_28px_rgba(249,115,22,0.28)] hover:bg-[#FB923C] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] focus-visible:ring-[#F97316]"
              >
                <span>Comenzar a practicar</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <p className="text-xs text-[#8C92A4]">
                Audio sincronizado · Batería y metrónomo · Notas fantasmas X
              </p>
            </div>
          </div>

          {/* Two-Column Quick Setup + Live Interactive Fretboard Preview */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
            {/* Left Column: Quick Pre-Entry Configuration */}
            <div className="lg:col-span-6 rounded-2xl border border-[#22242C] bg-[#111216] p-4 sm:p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#1D1F27]">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D1D5DF]">
                    Configuración rápida
                  </span>
                  <span className="text-xs text-[#7A8090]">
                    Opcional · modificable en cualquier momento
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Notation Quick Selector */}
                  <div>
                    <span className="block text-xs font-medium text-[#9BA1B0] mb-2">
                      Sistema de notación
                    </span>
                    <div
                      role="group"
                      aria-label="Elegir sistema de notación"
                      className="grid grid-cols-2 gap-1 rounded-xl border border-[#262934] bg-[#0B0C0F] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeNotation('latin')}
                        aria-pressed={notation === 'latin'}
                        className={`rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                          notation === 'latin'
                            ? 'bg-[#F97316] text-[#09090B]'
                            : 'text-[#B4B9C6] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-tight">
                          Latino
                        </span>
                        <span
                          className={`block text-[11px] font-mono mt-0.5 ${
                            notation === 'latin'
                              ? 'text-[#1F1206]/85'
                              : 'text-[#7A8090]'
                          }`}
                        >
                          Do, Re, Mi...
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onChangeNotation('anglo')}
                        aria-pressed={notation === 'anglo'}
                        className={`rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                          notation === 'anglo'
                            ? 'bg-[#F97316] text-[#09090B]'
                            : 'text-[#B4B9C6] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-tight">
                          Anglosajón
                        </span>
                        <span
                          className={`block text-[11px] font-mono mt-0.5 ${
                            notation === 'anglo'
                              ? 'text-[#1F1206]/85'
                              : 'text-[#7A8090]'
                          }`}
                        >
                          C, D, E...
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Instrument Quick Selector (4 vs 5 Strings) */}
                  <div>
                    <span className="block text-xs font-medium text-[#9BA1B0] mb-2">
                      Instrumento
                    </span>
                    <div
                      role="group"
                      aria-label="Elegir instrumento de 4 o 5 cuerdas"
                      className="grid grid-cols-2 gap-1 rounded-xl border border-[#262934] bg-[#0B0C0F] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => onChangeStringCount(4)}
                        aria-pressed={stringCount === 4}
                        className={`rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                          stringCount === 4
                            ? 'bg-[#F97316] text-[#09090B]'
                            : 'text-[#B4B9C6] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-tight">
                          4 cuerdas
                        </span>
                        <span
                          className={`block text-[11px] font-mono mt-0.5 truncate ${
                            stringCount === 4
                              ? 'text-[#1F1206]/85'
                              : 'text-[#7A8090]'
                          }`}
                        >
                          {tuning4Label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onChangeStringCount(5)}
                        aria-pressed={stringCount === 5}
                        className={`rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                          stringCount === 5
                            ? 'bg-[#F97316] text-[#09090B]'
                            : 'text-[#B4B9C6] hover:text-white'
                        }`}
                      >
                        <span className="block text-xs font-bold leading-tight">
                          5 cuerdas
                        </span>
                        <span
                          className={`block text-[11px] font-mono mt-0.5 truncate ${
                            stringCount === 5
                              ? 'text-[#1F1206]/85'
                              : 'text-[#7A8090]'
                          }`}
                        >
                          {tuning5Label}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#1D1F27] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8C92A4]">
                <span>7 colores pedagógicos · Vista estándar y espejo</span>
                <span className="font-mono text-[11px] text-[#D1D5DF]">
                  {stringCount} cuerdas · {notation === 'latin' ? 'Latino' : 'Anglosajón'}
                </span>
              </div>
            </div>

            {/* Right Column: Live Interactive Fretboard Preview */}
            <div className="lg:col-span-6 rounded-2xl border border-[#22242C] bg-[#111216] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#1D1F27]">
                <div>
                  <p className="text-xs font-semibold text-white">
                    Vista previa del mástil · {stringCount} cuerdas
                  </p>
                  <p className="text-[11px] text-[#8C92A4] mt-0.5">
                    Pulsa cualquier nota para escuchar el timbre del bajo
                  </p>
                </div>
                <span className="font-mono text-[11px] text-[#F59E0B] tabular-nums shrink-0">
                  {notation === 'latin' ? 'Do – Si' : 'C – B'}
                </span>
              </div>

              {/* Interactive Miniature Bass Neck (Frets 0–5) */}
              <div className="mt-4 overflow-hidden rounded-xl border border-[#242731] bg-[#0B0C0F] px-3 py-3">
                {/* Fret Numbers */}
                <div className="grid grid-cols-[40px_repeat(5,1fr)] items-center pb-2 text-center font-mono text-[10px] text-[#6E7485] tabular-nums">
                  <span>Al aire</span>
                  {PREVIEW_FRETS.slice(1).map((f) => (
                    <span
                      key={f}
                      className={f === 3 || f === 5 ? 'text-[#A1A6B4] font-semibold' : ''}
                    >
                      T{f}
                    </span>
                  ))}
                </div>

                {/* Strings */}
                <div className="space-y-2">
                  {previewStrings.map((strId) => {
                    const str = ALL_BASS_STRINGS[strId];
                    const openLabel = getStringLabel(strId, notation);
                    return (
                      <div
                        key={strId}
                        className="relative grid grid-cols-[40px_repeat(5,1fr)] items-center"
                      >
                        {/* Metallic bass string line */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2 bg-gradient-to-r from-[#525866] via-[#7C8394] to-[#4B505E] opacity-70"
                          style={{ height: `${Math.max(1.5, str.gaugePx * 0.72)}px` }}
                        />

                        {PREVIEW_FRETS.map((fret) => {
                          const midi = str.openMidi + fret;
                          const pc = (str.openPitchClass + fret) % 12;
                          const display = getNoteDisplay(pc, notation);
                          const isHighlighted = PREVIEW_HIGHLIGHT_PCS.has(pc);
                          const isOpen = fret === 0;

                          return (
                            <div
                              key={fret}
                              className={`relative z-10 flex items-center justify-center py-0.5 ${
                                isOpen
                                  ? 'border-r-2 border-[#C8CCD6]/65 pr-1'
                                  : 'border-r border-[#262934] last:border-r-0'
                              }`}
                            >
                              {isHighlighted ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAuditionPreviewNote(
                                      strId,
                                      fret,
                                      midi,
                                      display.label
                                    )
                                  }
                                  title={`${display.label} (${openLabel}, traste ${fret})`}
                                  className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-[10px] font-bold transition-transform hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                                  style={{
                                    backgroundColor: display.color.bg,
                                    color: display.color.text,
                                    boxShadow: isOpen
                                      ? `0 0 0 1.5px ${display.color.border}`
                                      : undefined,
                                  }}
                                >
                                  {display.label}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAuditionPreviewNote(
                                      strId,
                                      fret,
                                      midi,
                                      display.label
                                    )
                                  }
                                  title={`${display.label} (${openLabel}, traste ${fret})`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#171920]/90 font-mono text-[9px] text-[#7A8090] hover:bg-[#232632] hover:text-white transition-colors cursor-pointer"
                                >
                                  {display.label}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Audition Feedback Footer */}
              <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#9BA1B0]">
                <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                  <Volume2
                    className="h-3.5 w-3.5 text-[#F97316] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate font-mono text-[11px]">
                    {lastPreviewNote ?? 'Código de 7 colores listo para tocar'}
                  </span>
                </span>
                <span className="font-mono text-[11px] text-[#7A8090] shrink-0">
                  4/5 cuerdas
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Unboxed Module Quick-Access Index */}
        <section
          aria-label="Acceso directo a módulos de estudio"
          className="border-t border-[#1C1E26] pt-6"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9BA1B0]">
              Acceso directo a módulos
            </h2>
            <span className="text-xs text-[#6E7485]">
              Elige un área o entra al diapasón principal
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            {MODULE_SHORTCUTS.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => onEnter(mod.id)}
                className="group text-left py-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded"
              >
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#E4E6EC] group-hover:text-[#F97316] transition-colors">
                  {mod.title}
                  <ArrowRight
                    className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-1 block text-xs leading-snug text-[#7E8596] group-hover:text-[#A1A6B4] transition-colors">
                  {mod.summary}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
});
