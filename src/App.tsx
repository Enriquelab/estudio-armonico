import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Volume2, VolumeX } from 'lucide-react';
import { ChordExplorer } from './components/ChordExplorer';
import { StyleMixer } from './components/StyleMixer';
import { ScalePresetRequest, ScalesFactory } from './components/ScalesFactory';
import { CircleOfFifths } from './components/CircleOfFifths';
import { SongbookMode } from './components/SongbookMode';
import { WelcomeScreen } from './components/WelcomeScreen';
import { rhodesEngine } from './audio/rhodesEngine';

type AppMode = 'explorer' | 'styles' | 'scales' | 'circle' | 'songbook';

const MIN_MASTER_BPM = 45;
const MAX_MASTER_BPM = 180;
const QUICK_BPM_PRESETS = [68, 92, 112, 126];

export default function App() {
  const [hasEnteredStudio, setHasEnteredStudio] = useState<boolean>(false);
  const [mode, setMode] = useState<AppMode>('explorer');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [masterBpm, setMasterBpm] = useState<number>(98);
  const [isBpmMenuOpen, setIsBpmMenuOpen] = useState<boolean>(false);
  const [scaleJumpRequest, setScaleJumpRequest] = useState<ScalePresetRequest | null>(null);
  const bpmPopoverRef = useRef<HTMLDivElement | null>(null);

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
    <div className="min-h-screen bg-[#0B0C10] text-[#F3F4F6] flex flex-col">
      {/* Barra superior responsiva de 3 zonas */}
      <header className="sticky top-0 z-40 bg-[#0B0C10]/95 backdrop-blur-md border-b border-[#1D212C]">
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zona 1: Marca */}
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              handleModeSwitch('explorer');
            }}
            className="text-base sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Estudio Armónico
          </a>

          {/* Zona 2: 5 Pestañas de Navegación */}
          <nav
            aria-label="Modos de estudio"
            className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm lg:text-[15px] font-medium overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => handleModeSwitch('explorer')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'explorer'
                  ? 'border-[#E5A93B] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Acordes
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('styles')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'styles'
                  ? 'border-[#E5A93B] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Estilos
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('scales')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'scales'
                  ? 'border-[#E5A93B] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Escalas y Modos
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('circle')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'circle'
                  ? 'border-[#E5A93B] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Círculo de Quintas
            </button>

            <button
              type="button"
              onClick={() => handleModeSwitch('songbook')}
              className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'songbook'
                  ? 'border-[#E5A93B] text-white'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Cancionero Armónico
            </button>
          </nav>

          {/* Zona 3: Control Maestro de BPM + Audio */}
          <div className="flex items-center gap-2 shrink-0">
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
                  className="px-2 py-2 text-zinc-300 hover:text-white hover:bg-[#1E2332] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsBpmMenuOpen((open) => !open)}
                  aria-expanded={isBpmMenuOpen}
                  title="Ajustar velocidad maestra (BPM)"
                  className="px-2 py-1.5 text-xs sm:text-sm font-mono font-semibold text-white hover:text-[#E5A93B] transition-colors whitespace-nowrap tabular-nums cursor-pointer"
                >
                  {masterBpm} <span className="text-[11px] text-zinc-400 font-normal">BPM</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMasterBpmChange(masterBpm + 2)}
                  aria-label="Aumentar BPM maestro"
                  className="px-2 py-2 text-zinc-300 hover:text-white hover:bg-[#1E2332] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {isBpmMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-[#13151C] border border-[#2A3040] shadow-2xl p-4 space-y-3 z-50">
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
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isMuted
                  ? 'bg-[#26181A] border-[#7F1D1D] text-red-200 hover:bg-[#331D20]'
                  : 'bg-[#161922] border-[#282D3C] text-zinc-200 hover:bg-[#1E222E]'
              }`}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden xl:inline">Silenciado</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
                  <span className="hidden xl:inline">Piano Eléctrico</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main
        id="inicio"
        className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-9"
      >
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
      </main>

      {/* Pie de página */}
      <footer className="border-t border-[#1A1D26] mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-zinc-500">
          <span>
            Haz clic directamente en cualquier tecla del piano para escucharla de forma individual.
          </span>
          <span>Sintetizador polifónico de piano eléctrico Rhodes · 3 octavas (Do3 – Si5)</span>
        </div>
      </footer>
    </div>
  );
}

