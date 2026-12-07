import {
  ArrowRight,
  Award,
  BookOpen,
  Compass,
  Disc3,
  FlipHorizontal2,
  ListMusic,
  Music2,
} from 'lucide-react';
import type { ComponentType } from 'react';

export type StudioModuleId =
  | 'explorer'
  | 'styles'
  | 'scales'
  | 'circle'
  | 'songbook'
  | 'composers'
  | 'negative';

export interface StudioModuleCard {
  id: StudioModuleId;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

export const STUDIO_MODULES: StudioModuleCard[] = [
  {
    id: 'explorer',
    title: 'Acordes',
    description: 'Constructor interactivo, inversiones y cifrado con piano visual.',
    icon: Music2,
  },
  {
    id: 'styles',
    title: 'Estilos',
    description: 'Progresiones características por género (Jazz, Pop, Blues, Bolero y más).',
    icon: Disc3,
  },
  {
    id: 'scales',
    title: 'Escalas y Modos',
    description:
      'Tabla Maestra de Armonización, Modos Griegos, Jazz Avanzado, Pentatónicas y Simétricas.',
    icon: ListMusic,
  },
  {
    id: 'circle',
    title: 'Círculo de Quintas',
    description: 'Relación de tonalidades y Campo Armónico completo de 7 grados.',
    icon: Compass,
  },
  {
    id: 'songbook',
    title: 'Cancionero Armónico',
    description: 'Progresiones clásicas y boleros transponibles a las 12 tonalidades.',
    icon: BookOpen,
  },
  {
    id: 'composers',
    title: 'Compositores',
    description: 'Análisis armónico interactivo de 12 maestros de la música.',
    icon: Award,
  },
  {
    id: 'negative',
    title: 'Armonía Negativa',
    description: 'Eje espejo, conversor positivo/negativo y práctica paso a paso.',
    icon: FlipHorizontal2,
  },
];

interface MainMenuHubProps {
  onSelectModule: (moduleId: StudioModuleId) => void;
}

export function MainMenuHub({ onSelectModule }: MainMenuHubProps) {
  return (
    <div className="space-y-8">
      {/* Encabezado del Hub */}
      <section className="space-y-2 border-b border-[#1D212C] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E5A93B]">
          Enrique Labariega Academy · Hub de Módulos
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Menú Principal
        </h1>
        <p className="text-sm sm:text-[15px] text-zinc-400 max-w-2xl">
          Elige un módulo de estudio para explorar armonía, escalas, progresiones y análisis
          musical en el piano Rhodes interactivo.
        </p>
      </section>

      {/* Cuadrícula de 7 Módulos (3 col PC, 2 tablet, 1 celular) */}
      <section aria-label="Módulos del estudio">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {STUDIO_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onSelectModule(mod.id)}
                className="group text-left rounded-2xl bg-[#13151C] border border-[#232734] hover:border-[#E5A93B] hover:bg-[#171A24] p-5 sm:p-6 transition-all flex flex-col justify-between gap-5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#0F1117] border border-[#252A38] group-hover:border-[#E5A93B]/60 flex items-center justify-center text-[#E5A93B] transition-colors shrink-0">
                      <Icon className="w-5 h-5" aria-hidden={true} />
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-zinc-500 group-hover:text-[#E5A93B] group-hover:translate-x-0.5 transition-all shrink-0"
                      aria-hidden={true}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-lg font-bold text-white tracking-tight group-hover:text-[#F8D283] transition-colors">
                      {mod.title}
                    </h2>
                    <p className="text-sm text-zinc-400 leading-relaxed">{mod.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
