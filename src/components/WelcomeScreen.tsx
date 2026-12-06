import { useState } from 'react';
import { ArrowRight, Music2 } from 'lucide-react';

interface WelcomeScreenProps {
  onEnterStudio: () => Promise<void> | void;
}

const LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image_4a6770c6.jpeg';

const STUDIO_COLOR_BAR = [
  '#1565C0', // Do
  '#2E7D32', // Re
  '#EAB308', // Mi
  '#EA580C', // Fa
  '#DC2626', // Sol
  '#9333EA', // La
  '#FF80AB', // Si
];

export function WelcomeScreen({ onEnterStudio }: WelcomeScreenProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [isEntering, setIsEntering] = useState(false);

  const handleEnter = async () => {
    if (isEntering) return;
    setIsEntering(true);
    try {
      await onEnterStudio();
    } finally {
      setIsEntering(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F3F4F6] flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden">
      {/* Iluminación ambiental muy sutil estilo consola de estudio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(229,169,59,0.11),transparent_58%)]"
      />

      <main className="relative z-10 w-full max-w-xl flex flex-col items-center text-center space-y-7">
        {/* Logotipo superior central */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[28px] bg-[radial-gradient(circle,rgba(229,169,59,0.22)_0%,transparent_72%)] blur-xl"
          />
          <div className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-2xl overflow-hidden bg-[#101218] border border-[#E5A93B]/35 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            {!logoFailed ? (
              <img
                src={LOGO_SRC}
                alt="Logotipo de Enrique Labariega Academy — Sala de Máquinas"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover select-none"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#13151C] text-[#E5A93B] p-4">
                <Music2 className="w-12 h-12" aria-hidden="true" />
                <span className="text-xs font-mono tracking-wider text-zinc-300">
                  ENRIQUE LABARIEGA ACADEMY
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Identidad y bienvenida */}
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            ENRIQUE LABARIEGA ACADEMY
          </h1>

          <p className="text-base sm:text-lg font-semibold text-[#E5A93B] text-balance">
            Estudio Armónico — Explorador de Acordes y Piano Rhodes
          </p>

          {/* Firma visual minimalista con los 7 colores exactos de las notas */}
          <div
            aria-hidden="true"
            className="mx-auto flex items-center justify-center gap-1 pt-1"
          >
            {STUDIO_COLOR_BAR.map((hex) => (
              <span
                key={hex}
                className="h-[3px] w-5 rounded-full"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <p className="max-w-md text-sm sm:text-base text-zinc-300 leading-relaxed">
          Bienvenido a tu estudio interactivo de armonía. Explora acordes, escalas,
          estilos musicales, el círculo de quintas y éxitos mundiales escuchando cada
          nota en tiempo real con nuestro piano eléctrico Rhodes.
        </p>

        {/* Botón principal para iniciar el audio y entrar */}
        <div className="pt-1 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => void handleEnter()}
            disabled={isEntering}
            className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl bg-[#E5A93B] hover:bg-[#F0B94E] active:scale-[0.99] disabled:opacity-75 text-[#0B0C10] font-bold text-base sm:text-lg shadow-[0_14px_34px_rgba(229,169,59,0.28)] transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A93B]"
          >
            <span>{isEntering ? 'Iniciando estudio...' : 'Entrar al Estudio'}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>

          <span className="text-xs text-zinc-500">
            Al entrar se activa automáticamente el motor de audio del piano eléctrico
          </span>
        </div>
      </main>
    </div>
  );
}
