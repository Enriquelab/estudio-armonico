import { useEffect, useState } from 'react';
import { Drum, Music, Volume2 } from 'lucide-react';
import { ProgressionAccompanimentMode, rhodesEngine } from '../audio/rhodesEngine';
import {
  metronomeEngine,
  MetronomeSubdivision,
  MetronomeTimeSignatureId,
} from '../audio/metronomeEngine';

interface ProgressionRhythmToggleProps {
  compact?: boolean;
}

const OPTIONS: {
  id: ProgressionAccompanimentMode;
  label: string;
  icon: 'chords' | 'click' | 'drums';
}[] = [
  { id: 'chords-only', label: 'Solo Acordes', icon: 'chords' },
  { id: 'click', label: '+ Click', icon: 'click' },
  { id: 'drums', label: '+ Batería', icon: 'drums' },
];

export function ProgressionRhythmToggle({ compact = false }: ProgressionRhythmToggleProps) {
  const [mode, setMode] = useState<ProgressionAccompanimentMode>(() =>
    rhodesEngine.getAccompanimentMode()
  );
  const [meterInfo, setMeterInfo] = useState<{
    timeSignature: MetronomeTimeSignatureId;
    subdivision: MetronomeSubdivision;
  }>(() => ({
    timeSignature: metronomeEngine.getTimeSignature(),
    subdivision: metronomeEngine.getSubdivision(),
  }));

  useEffect(() => {
    const unsubMode = rhodesEngine.subscribeAccompanimentMode((nextMode) => {
      setMode(nextMode);
    });
    const unsubMeter = metronomeEngine.subscribeConfig((cfg) => {
      setMeterInfo(cfg);
    });
    return () => {
      unsubMode();
      unsubMeter();
    };
  }, []);

  const handleSelect = (nextMode: ProgressionAccompanimentMode) => {
    setMode(nextMode);
    rhodesEngine.setAccompanimentMode(nextMode);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div
        className="inline-flex items-center p-1 rounded-lg bg-[#0F1117] border border-[#262B3A]"
        role="group"
        aria-label="Acompañamiento rítmico de la progresión"
      >
        {OPTIONS.map((opt) => {
          const isActive = mode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.id)}
              aria-pressed={isActive}
              title={
                opt.id === 'chords-only'
                  ? 'Reproducir solo los acordes del piano'
                  : `Sincronizado con el Metrónomo (${meterInfo.timeSignature} · ${
                      meterInfo.subdivision === 'corcheas' ? 'Corcheas' : 'Negras'
                    })`
              }
              className={`inline-flex items-center gap-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-xs sm:text-sm'
              } ${
                isActive
                  ? 'bg-[#E5A93B] text-[#0B0C10]'
                  : 'text-zinc-300 hover:text-white hover:bg-[#1A1E2B]'
              }`}
            >
              {opt.icon === 'chords' && (
                <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              {opt.icon === 'click' && (
                <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              {opt.icon === 'drums' && (
                <Drum className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {mode !== 'chords-only' && (
        <span className="text-[11px] font-mono text-zinc-400 whitespace-nowrap tabular-nums">
          {meterInfo.timeSignature} · {meterInfo.subdivision === 'corcheas' ? 'Corcheas' : 'Negras'}
        </span>
      )}
    </div>
  );
}
