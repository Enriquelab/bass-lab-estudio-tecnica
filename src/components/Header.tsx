import { memo } from 'react';
import { Home, Mic } from 'lucide-react';
import { NoteNotation } from '../data/musicTheory';
import { AppTab } from '../data/patterns';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  notation: NoteNotation;
  onChangeNotation: (n: NoteNotation) => void;
  onOpenWelcome: () => void;
  onOpenTuner: () => void;
}

export const APP_TABS: { id: AppTab; label: string; shortLabel: string }[] = [
  { id: 'diapason', label: 'Diapasón Libre', shortLabel: 'Diapasón' },
  { id: 'fundamentos', label: 'Fundamentos e Intervalos', shortLabel: 'Fundamentos' },
  { id: 'escalas', label: 'Escalas', shortLabel: 'Escalas' },
  { id: 'arpegios', label: 'Arpegios', shortLabel: 'Arpegios' },
  { id: 'grooves', label: 'Grooves', shortLabel: 'Grooves' },
  { id: 'armonicos', label: 'Armónicos', shortLabel: 'Armónicos' },
  { id: 'tecnica', label: 'Gimnasio Técnico', shortLabel: 'Técnica' },
  { id: 'exponentes', label: 'Grandes Bajistas', shortLabel: 'Exponentes' },
];

export const Header = memo(function Header({
  activeTab,
  onSelectTab,
  notation,
  onChangeNotation,
  onOpenWelcome,
  onOpenTuner,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#22242C] bg-[#09090B]/95 backdrop-blur-md">
      <div className="landscape-header-bar mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Logo + Wordmark (clickable to open welcome screen) */}
        <button
          type="button"
          onClick={onOpenWelcome}
          title="Abrir pantalla de bienvenida"
          aria-label="Bass Lab — Abrir pantalla de bienvenida"
          className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded-lg pr-0.5"
        >
          <img
            src="/assets/aistudio/Gemini_Generated_Image_4a6770c6.jpeg"
            alt="Logo Sala de Máquinas · Enrique Labariega Academy"
            className="h-8 w-8 rounded-lg border border-[#2A2D39] bg-[#111216] object-contain shadow-sm shrink-0 transition-transform group-hover:scale-105"
          />
          <span className="font-display text-sm sm:text-base lg:text-lg font-bold tracking-tight text-white group-hover:text-[#F97316] transition-colors">
            Bass Lab
          </span>
        </button>

        {/* Zone 2: Modular Topic Tabs (Desktop) */}
        <nav
          aria-label="Módulos de estudio"
          className="hidden md:flex items-center gap-2.5 lg:gap-3.5"
        >
          {APP_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-4 text-xs lg:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:text-[#F97316] ${
                  isActive ? 'text-white' : 'text-[#8C92A4] hover:text-[#D1D5DF]'
                }`}
              >
                <span className="hidden 2xl:inline">{tab.label}</span>
                <span className="2xl:hidden">{tab.shortLabel}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F97316]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Afinador + Discreet Welcome Trigger + Global Notation Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTuner}
            aria-label="Abrir afinador de bajo eléctrico"
            title="Afinador para bajo eléctrico (4 y 5 cuerdas)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#F97316]/45 bg-[#191512] px-2.5 text-xs font-semibold text-[#FDBA74] hover:border-[#F97316] hover:bg-[#F97316]/18 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
          >
            <Mic className="h-3.5 w-3.5 shrink-0 text-[#F97316]" aria-hidden="true" />
            <span>Afinador</span>
          </button>

          <button
            type="button"
            onClick={onOpenWelcome}
            aria-label="Abrir pantalla de bienvenida"
            title="Pantalla de bienvenida (ideal para clase o presentación)"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#262934] bg-[#111217] px-2 text-xs font-medium text-[#9BA1B0] hover:border-[#3A3F4E] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316]"
          >
            <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden 2xl:inline">Inicio</span>
          </button>

          <div
            role="group"
            aria-label="Sistema de notación global"
            className="inline-flex items-center rounded-lg border border-[#2A2D39] bg-[#111217] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeNotation('latin')}
              aria-pressed={notation === 'latin'}
              className={`px-2 xl:px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                notation === 'latin'
                  ? 'bg-[#F97316] text-[#09090B]'
                  : 'text-[#9BA1B0] hover:text-white'
              }`}
            >
              <span className="hidden xl:inline">Latino (Do)</span>
              <span className="xl:hidden">Do·Re</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeNotation('anglo')}
              aria-pressed={notation === 'anglo'}
              className={`px-2 xl:px-2.5 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                notation === 'anglo'
                  ? 'bg-[#F97316] text-[#09090B]'
                  : 'text-[#9BA1B0] hover:text-white'
              }`}
            >
              <span className="hidden xl:inline">Anglosajón (C)</span>
              <span className="xl:hidden">C·D</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
});
