import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Menu, Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import { ChordExplorer } from './components/ChordExplorer';
import { StyleMixer } from './components/StyleMixer';
import { ScalePresetRequest, ScalesFactory } from './components/ScalesFactory';
import { CircleOfFifths } from './components/CircleOfFifths';
import { SongbookMode } from './components/SongbookMode';
import { ComposersMode } from './components/ComposersMode';
import { NegativeHarmonyMode } from './components/NegativeHarmonyMode';
import { MainMenuHub, STUDIO_MODULES, StudioModuleId } from './components/MainMenuHub';
import { WelcomeScreen } from './components/WelcomeScreen';
import { rhodesEngine } from './audio/rhodesEngine';

type AppMode = 'hub' | StudioModuleId;

const MIN_MASTER_BPM = 45;
const MAX_MASTER_BPM = 180;
const QUICK_BPM_PRESETS = [68, 92, 112, 126];

export default function App() {
  const [hasEnteredStudio, setHasEnteredStudio] = useState<boolean>(false);
  const [mode, setMode] = useState<AppMode>('hub');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [masterBpm, setMasterBpm] = useState<number>(98);
  const [isBpmMenuOpen, setIsBpmMenuOpen] = useState<boolean>(false);
  const [scaleJumpRequest, setScaleJumpRequest] = useState<ScalePresetRequest | null>(null);
  const bpmPopoverRef = useRef<HTMLDivElement | null>(null);

  const activeModuleMeta =
    mode === 'hub' ? null : STUDIO_MODULES.find((item) => item.id === mode) ?? null;

  useEffect(() => {
    if (!isBpmMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (bpmPopoverRef.current && !bpmPopoverRef.current.contains(event.target as Node)) {
        setIsBpmMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isBpmMenuOpen]);

  const handleEnterStudio = async () => {
    try {
      await rhodesEngine.initializeAudio();
    } catch {
      // Allow entering the studio even if the browser restricts autoplay until next interaction
    }
    setMode('hub');
    setHasEnteredStudio(true);
  };

  const handleMasterBpmChange = (nextBpm: number) => {
    const clamped = Math.max(MIN_MASTER_BPM, Math.min(MAX_MASTER_BPM, Math.round(nextBpm)));
    setMasterBpm(clamped);
    rhodesEngine.updateLoopBpm(clamped);
  };

  const handleModeSwitch = (nextMode: AppMode) => {
    if (nextMode === mode) return;
    rhodesEngine.stopStyleLoop();
    rhodesEngine.cancelArpeggio();
    setMode(nextMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRecommendedScale = (rootId: string, scaleId: string) => {
    rhodesEngine.stopStyleLoop();
    rhodesEngine.cancelArpeggio();
    setScaleJumpRequest({ rootId, scaleId, requestId: Date.now() });
    setMode('scales');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    rhodesEngine.setMuted(nextMuted);
  };

  if (!hasEnteredStudio) {
    return <WelcomeScreen onEnterStudio={handleEnterStudio} />;
  }

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F3F4F6] flex flex-col overflow-x-clip">
      {/* Barra superior limpia y responsiva */}
      <header className="sticky top-0 z-40 bg-[#0B0C10]/95 backdrop-blur-md border-b border-[#1D212C]">
        <div className="studio-header-bar max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Izquierda: Marca + Botón Menú + Módulo actual */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <a
              href="#inicio"
              onClick={(e) => {
                e.preventDefault();
                handleModeSwitch('hub');
              }}
              className="text-sm sm:text-lg lg:text-xl font-bold tracking-tight text-white hover:text-[#F5D08A] transition-colors whitespace-nowrap shrink-0"
            >
              Estudio Armónico
            </a>

            <button
              type="button"
              onClick={() => handleModeSwitch('hub')}
              aria-label={mode === 'hub' ? 'Menú Principal' : 'Volver al Menú Principal'}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                mode === 'hub'
                  ? 'bg-[#1A1D28] border border-[#E5A93B]/60 text-[#F5D08A]'
                  : 'bg-[#E5A93B] text-[#0B0C10] hover:bg-[#F0B94D]'
              }`}
            >
              {mode === 'hub' ? (
                <>
                  <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                  <span>Menú</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                  <span>Menú</span>
                </>
              )}
            </button>

            {activeModuleMeta && (
              <div className="studio-inline-module-title hidden md:flex items-center gap-2.5 min-w-0">
                <span className="text-zinc-600 select-none" aria-hidden="true">
                  /
                </span>
                <span className="text-sm font-medium text-zinc-200 truncate">
                  {activeModuleMeta.title}
                </span>
              </div>
            )}
          </div>

          {/* Derecha: Control Maestro de BPM + Piano Eléctrico */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div ref={bpmPopoverRef} className="relative">
              <div
                className="inline-flex items-center rounded-lg bg-[#161922] border border-[#282D3C] overflow-hidden"
                role="group"
                aria-label="Control maestro de BPM"
              >
                <button
                  type="button"
                  onClick={() => handleMasterBpmChange(masterBpm - 2)}
                  aria-label="Reducir BPM maestro"
                  className="px-1.5 sm:px-2 py-2 text-zinc-300 hover:text-white hover:bg-[#1E2332] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsBpmMenuOpen((open) => !open)}
                  aria-expanded={isBpmMenuOpen}
                  title="Ajustar velocidad maestra (BPM)"
                  className="px-1.5 sm:px-2.5 py-1.5 text-xs sm:text-sm font-mono font-semibold text-white hover:text-[#E5A93B] transition-colors whitespace-nowrap tabular-nums cursor-pointer"
                >
                  {masterBpm}{' '}
                  <span className="hidden sm:inline text-[11px] text-zinc-400 font-normal">
                    BPM
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMasterBpmChange(masterBpm + 2)}
                  aria-label="Aumentar BPM maestro"
                  className="px-1.5 sm:px-2 py-2 text-zinc-300 hover:text-white hover:bg-[#1E2332] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {isBpmMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-[#13151C] border border-[#2A3040] shadow-2xl p-4 space-y-3 z-50">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="master-bpm-slider"
                      className="text-xs font-semibold text-zinc-300"
                    >
                      Tempo Maestro
                    </label>
                    <span className="text-sm font-mono font-bold text-[#E5A93B] tabular-nums">
                      {masterBpm} BPM
                    </span>
                  </div>
                  <input
                    id="master-bpm-slider"
                    type="range"
                    min={MIN_MASTER_BPM}
                    max={MAX_MASTER_BPM}
                    value={masterBpm}
                    onChange={(e) => handleMasterBpmChange(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                  <div className="flex items-center justify-between gap-1.5 pt-1">
                    {QUICK_BPM_PRESETS.map((presetBpm) => (
                      <button
                        key={presetBpm}
                        type="button"
                        onClick={() => handleMasterBpmChange(presetBpm)}
                        className={`flex-1 py-1.5 rounded-md text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                          masterBpm === presetBpm
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                            : 'bg-[#0F1117] border-[#252A38] text-zinc-300 hover:text-white'
                        }`}
                      >
                        {presetBpm}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-pressed={isMuted}
              aria-label={isMuted ? 'Activar sonido del piano' : 'Silenciar piano eléctrico'}
              className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isMuted
                  ? 'bg-[#26181A] border-[#7F1D1D] text-red-200 hover:bg-[#331D20]'
                  : 'bg-[#161922] border-[#282D3C] text-zinc-200 hover:bg-[#1E222E]'
              }`}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Silenciado</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#E5A93B] shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Piano Eléctrico</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Sub-barra discreta en celular para mostrar el módulo activo sin amontonar el encabezado */}
        {activeModuleMeta && (
          <div className="studio-mobile-subbar md:hidden border-t border-[#1A1E28] bg-[#0D0F14] px-3 py-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-zinc-400">Módulo actual:</span>
            <span className="font-semibold text-[#F5D08A] truncate">{activeModuleMeta.title}</span>
          </div>
        )}
      </header>

      {/* Contenido Principal */}
      <main
        id="inicio"
        className="studio-main-container flex-1 max-w-[1280px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 md:py-9"
      >
        {mode === 'hub' && <MainMenuHub onSelectModule={(moduleId) => handleModeSwitch(moduleId)} />}
        {mode === 'explorer' && <ChordExplorer />}
        {mode === 'styles' && (
          <StyleMixer
            onOpenRecommendedScale={handleOpenRecommendedScale}
            masterBpm={masterBpm}
            onMasterBpmChange={handleMasterBpmChange}
          />
        )}
        {mode === 'scales' && <ScalesFactory externalSelection={scaleJumpRequest} />}
        {mode === 'circle' && <CircleOfFifths />}
        {mode === 'songbook' && (
          <SongbookMode masterBpm={masterBpm} onMasterBpmChange={handleMasterBpmChange} />
        )}
        {mode === 'composers' && (
          <ComposersMode
            masterBpm={masterBpm}
            onMasterBpmChange={handleMasterBpmChange}
            onOpenNegativeHarmony={() => handleModeSwitch('negative')}
          />
        )}
        {mode === 'negative' && (
          <NegativeHarmonyMode masterBpm={masterBpm} onMasterBpmChange={handleMasterBpmChange} />
        )}
      </main>

      {/* Pie de página */}
      <footer className="studio-footer border-t border-[#1A1D26] mt-12">
        <div className="studio-footer-inner max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-zinc-500">
          <span>
            Haz clic directamente en cualquier tecla del piano para escucharla de forma individual.
          </span>
          <span>Sintetizador polifónico de piano eléctrico Rhodes · 3 octavas (Do3 – Si5)</span>
        </div>
      </footer>
    </div>
  );
}

