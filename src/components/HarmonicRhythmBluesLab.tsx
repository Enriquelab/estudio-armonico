import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Flame, Play, Square, Volume2 } from 'lucide-react';
import { ProgressionAccompanimentMode, rhodesEngine } from '../audio/rhodesEngine';
import {
  BluesBarCell,
  BluesVariantId,
  computeBluesLab,
  computeHarmonicRhythmLab,
  getLabKeyRoot,
  MetricPlacementExample,
  StationaryMotionExample,
  SyncopationExample,
} from '../music/harmonicRhythmBlues';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { ColorLegend } from './ColorLegend';
import { PianoKeyboard } from './PianoKeyboard';
import { HarmonicRhythmSection } from './HarmonicRhythmSection';
import { BluesLabSection } from './BluesLabSection';

interface HarmonicRhythmBluesLabProps {
  masterBpm: number;
  onMasterBpmChange: (bpm: number) => void;
}

type LabTabId = 'rhythm' | 'blues';

interface StageDisplay {
  title: string;
  subtitle: string;
  formulaLabel: string;
  notes: VoicedNote[];
}

const NOTE_SWATCH_CLASS: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6] text-white',
  D: 'bg-[#2E7D32] border-[#66BB6A] text-white',
  E: 'bg-[#EAB308] border-[#FEF08A] text-[#111318]',
  F: 'bg-[#EA580C] border-[#FDBA74] text-white',
  G: 'bg-[#DC2626] border-[#FCA5A5] text-white',
  A: 'bg-[#9333EA] border-[#D8B4FE] text-white',
  B: 'bg-[#FF80AB] border-[#FFC1D6] text-[#111318]',
};

const HATCH_CLASS: Record<BaseLetter, string> = {
  C: 'accidental-hatch-dark',
  D: 'accidental-hatch-dark',
  E: 'accidental-hatch-light',
  F: 'accidental-hatch-dark',
  G: 'accidental-hatch-dark',
  A: 'accidental-hatch-dark',
  B: 'accidental-hatch-light',
};

export function HarmonicRhythmBluesLab({
  masterBpm,
  onMasterBpmChange,
}: HarmonicRhythmBluesLabProps) {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<LabTabId>('rhythm');

  // Blues variant & loop state
  const [selectedBluesVariant, setSelectedBluesVariant] = useState<BluesVariantId>('major');
  const [quickChange, setQuickChange] = useState<boolean>(false);
  const [accompanimentMode, setAccompanimentMode] = useState<ProgressionAccompanimentMode>(
    rhodesEngine.getAccompanimentMode()
  );
  const [isLoopPlaying, setIsLoopPlaying] = useState<boolean>(false);
  const [activeLoopBarIndex, setActiveLoopBarIndex] = useState<number | null>(null);

  // Sequence / Syncopation / Keyboard focus state
  const [activeSeqTag, setActiveSeqTag] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [activeEighthSlot, setActiveEighthSlot] = useState<number | null>(null);
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [customStage, setCustomStage] = useState<StageDisplay | null>(null);

  const localTimersRef = useRef<number[]>([]);

  const keyRoot = useMemo(() => getLabKeyRoot(selectedKeyId), [selectedKeyId]);
  const rhythmAnalysis = useMemo(() => computeHarmonicRhythmLab(selectedKeyId), [selectedKeyId]);
  const bluesAnalysis = useMemo(
    () => computeBluesLab(selectedKeyId, quickChange),
    [selectedKeyId, quickChange]
  );

  const activeBluesChart = bluesAnalysis.variants[selectedBluesVariant];

  useEffect(() => {
    const unsub = rhodesEngine.subscribeAccompanimentMode((mode) => {
      setAccompanimentMode(mode);
    });
    return () => {
      unsub();
    };
  }, []);

  const clearLocalTimers = () => {
    for (const id of localTimersRef.current) {
      window.clearTimeout(id);
    }
    localTimersRef.current = [];
  };

  const stopAllPlayback = () => {
    clearLocalTimers();
    rhodesEngine.cancelArpeggio();
    rhodesEngine.stopStyleLoop();
    setIsLoopPlaying(false);
    setActiveLoopBarIndex(null);
    setActiveSeqTag(null);
    setActiveStepIdx(null);
    setActiveEighthSlot(null);
    setArpeggioMidi(null);
  };

  useEffect(() => {
    return () => {
      clearLocalTimers();
      rhodesEngine.cancelArpeggio();
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  // Keep 12-bar Blues loop synced live if user changes key, variant, or Quick Change while playing
  useEffect(() => {
    if (!isLoopPlaying) return;
    rhodesEngine.updateProgressionLoop({
      groovePattern: activeBluesChart.groovePattern,
      measures: activeBluesChart.bars.map((b) => ({
        toneNames: b.notes.map((n) => n.toneName),
      })),
    });
  }, [isLoopPlaying, activeBluesChart]);

  // Unified stage display computed reactively for all 12 keys
  const stageDisplay = useMemo<StageDisplay>(() => {
    if (isLoopPlaying && activeLoopBarIndex !== null && activeBluesChart.bars[activeLoopBarIndex]) {
      const bar = activeBluesChart.bars[activeLoopBarIndex];
      return {
        title: `${bar.symbol} (${bar.roman})`,
        subtitle: `${activeBluesChart.title} · Compás ${bar.barNumber} de 12 · ${bar.roleHint}`,
        formulaLabel: bar.notes.map((n) => n.displayName).join(' – '),
        notes: bar.notes,
      };
    }

    if (customStage) {
      return customStage;
    }

    if (activeTab === 'blues') {
      const firstBar = activeBluesChart.bars[0];
      return {
        title: `${firstBar.symbol} (${firstBar.roman})`,
        subtitle: `${activeBluesChart.title} · ${activeBluesChart.subtitle}`,
        formulaLabel: `Turnaround: ${activeBluesChart.turnaroundLabel}`,
        notes: firstBar.notes,
      };
    }

    const firstStep = rhythmAnalysis.metricExamples[0].steps[0];
    return {
      title: `${firstStep.symbol} (${firstStep.roman})`,
      subtitle: `Ritmo Armónico en ${keyRoot.label} Mayor · ${firstStep.stabilityRole}`,
      formulaLabel: rhythmAnalysis.metricExamples[0].subtitle,
      notes: firstStep.notes,
    };
  }, [
    isLoopPlaying,
    activeLoopBarIndex,
    activeBluesChart,
    customStage,
    activeTab,
    rhythmAnalysis,
    keyRoot.label,
  ]);

  const playChordNotes = (notes: VoicedNote[], durationSec = 1.7) => {
    stopAllPlayback();
    void rhodesEngine.playChordBlock(
      notes.map((n) => n.toneName),
      durationSec
    );
  };

  const arpeggiateNotes = (notes: VoicedNote[]) => {
    stopAllPlayback();
    setActiveSeqTag('stage-arp');
    void rhodesEngine.playArpeggio(
      notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => {
        setArpeggioMidi(null);
        setActiveSeqTag(null);
      }
    );
  };

  const runStepSequence = (
    tag: string,
    steps: StageDisplay[],
    stepMs = 1050
  ) => {
    stopAllPlayback();
    setActiveSeqTag(tag);
    void rhodesEngine.playChordSequence(
      steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      stepMs,
      (idx) => {
        setActiveStepIdx(idx);
        if (idx !== null && steps[idx]) {
          setCustomStage(steps[idx]);
        }
      },
      () => {
        setActiveSeqTag(null);
        setActiveStepIdx(null);
      }
    );
  };

  const handleSelectKey = (nextKeyId: string) => {
    setSelectedKeyId(nextKeyId);
    setCustomStage(null);

    if (isLoopPlaying) {
      // Loop updates seamlessly via useEffect without interrupting groove
      return;
    }

    stopAllPlayback();
    if (activeTab === 'blues') {
      const nextBlues = computeBluesLab(nextKeyId, quickChange);
      const firstBar = nextBlues.variants[selectedBluesVariant].bars[0];
      void rhodesEngine.playChordBlock(
        firstBar.notes.map((n) => n.toneName),
        1.55
      );
    } else {
      const nextRhythm = computeHarmonicRhythmLab(nextKeyId);
      const firstChord = nextRhythm.metricExamples[0].steps[0];
      void rhodesEngine.playChordBlock(
        firstChord.notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleSwitchTab = (nextTab: LabTabId) => {
    stopAllPlayback();
    setCustomStage(null);
    setActiveTab(nextTab);
  };

  // --- Harmonic Rhythm Handlers ---
  const handlePlaySingleChord = (
    title: string,
    subtitle: string,
    formulaLabel: string,
    notes: VoicedNote[]
  ) => {
    setCustomStage({ title, subtitle, formulaLabel, notes });
    playChordNotes(notes, 1.75);
  };

  const handlePlayMetricExample = (example: MetricPlacementExample) => {
    const steps: StageDisplay[] = example.steps.map((s) => ({
      title: `${s.symbol} (${s.roman})`,
      subtitle: `Compás ${s.barNumber} (${s.metricWeight}) · ${s.stabilityRole}`,
      formulaLabel: example.subtitle,
      notes: s.notes,
    }));
    runStepSequence(`metric-${example.id}`, steps, 1150);
  };

  const handlePlaySyncopation = (example: SyncopationExample) => {
    stopAllPlayback();
    const tag = `sync-${example.id}`;
    setActiveSeqTag(tag);

    const effectiveBpm = Math.max(76, Math.min(116, masterBpm));
    const eighthMs = Math.round((60000 / effectiveBpm) / 2);
    const cycles = 2; // Play 2 full 2-bar cycles so the anticipation across the barline is clearly felt

    for (let cycle = 0; cycle < cycles; cycle++) {
      const cycleOffsetSlots = cycle * 16;

      for (let slot = 0; slot < 16; slot++) {
        const delayMs = (cycleOffsetSlots + slot) * eighthMs;
        const attack = example.attacks.find((a) => a.eighthIndex === slot);

        const id = window.setTimeout(() => {
          setActiveEighthSlot(slot);
          if (attack) {
            const durSec = Math.max(0.35, (attack.durationEighths * eighthMs) / 1000 * 0.94);
            setCustomStage({
              title: `${attack.symbol} (${attack.roman})`,
              subtitle: `${example.title} · Ataque en ${attack.beatLabel}`,
              formulaLabel: attack.isSyncopated
                ? 'Síncopa armónica (anticipa el pulso fuerte)'
                : 'Ataque sobre tiempo fuerte',
              notes: attack.notes,
            });
            void rhodesEngine.playChordBlock(
              attack.notes.map((n) => n.toneName),
              durSec
            );
          }
        }, delayMs);
        localTimersRef.current.push(id);
      }
    }

    const endId = window.setTimeout(() => {
      setActiveSeqTag(null);
      setActiveEighthSlot(null);
    }, cycles * 16 * eighthMs + 220);
    localTimersRef.current.push(endId);
  };

  const handlePlayStationary = (example: StationaryMotionExample) => {
    const steps: StageDisplay[] = example.steps.map((st) => ({
      title: `${st.symbol} (${st.roman})`,
      subtitle: `${example.title} · ${st.highlightNote}`,
      formulaLabel: example.methodTag,
      notes: st.notes,
    }));
    runStepSequence(`stat-${example.id}`, steps, 1020);
  };

  // --- Blues Lab Handlers ---
  const handleSelectBluesVariant = (variant: BluesVariantId) => {
    setSelectedBluesVariant(variant);
    setCustomStage(null);
    const nextChart = bluesAnalysis.variants[variant];
    onMasterBpmChange(nextChart.suggestedBpm);

    if (!isLoopPlaying) {
      stopAllPlayback();
      void rhodesEngine.playChordBlock(
        nextChart.bars[0].notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleTogglePlay12Bars = async () => {
    if (isLoopPlaying) {
      stopAllPlayback();
      return;
    }

    stopAllPlayback();
    setCustomStage(null);
    setIsLoopPlaying(true);
    setActiveLoopBarIndex(0);

    await rhodesEngine.startProgressionLoop(
      {
        groovePattern: activeBluesChart.groovePattern,
        measures: activeBluesChart.bars.map((b) => ({
          toneNames: b.notes.map((n) => n.toneName),
        })),
      },
      masterBpm,
      {
        onStep: (barIndex) => {
          setActiveLoopBarIndex(barIndex);
        },
      }
    );
  };

  const handleChangeAccompaniment = (mode: ProgressionAccompanimentMode) => {
    setAccompanimentMode(mode);
    rhodesEngine.setAccompanimentMode(mode);
  };

  const handleSelectBluesBar = (bar: BluesBarCell) => {
    setCustomStage({
      title: `${bar.symbol} (${bar.roman})`,
      subtitle: `${activeBluesChart.title} · Compás ${bar.barNumber} · ${bar.roleHint}`,
      formulaLabel: bar.notes.map((n) => n.displayName).join(' – '),
      notes: bar.notes,
    });
    playChordNotes(bar.notes, 1.7);
  };

  const handlePlayBluesBlock = (blockId: 'planteo' | 'desarrollo' | 'resolucion') => {
    const blockBars = activeBluesChart.bars.filter((b) => b.blockId === blockId);
    const steps: StageDisplay[] = blockBars.map((bar) => ({
      title: `${bar.symbol} (${bar.roman})`,
      subtitle: `${activeBluesChart.title} · Compás ${bar.barNumber} · ${bar.roleHint}`,
      formulaLabel: bar.notes.map((n) => n.displayName).join(' – '),
      notes: bar.notes,
    }));
    runStepSequence(`blues-block-${selectedBluesVariant}-${blockId}`, steps, 1080);
  };

  const handlePlayTurnaround = () => {
    const steps: StageDisplay[] = activeBluesChart.turnaroundSteps.map((st, idx) => ({
      title: `${st.symbol} (${st.roman})`,
      subtitle: `Turnback / Turnaround (c.11–12) · Acorde ${idx + 1} de ${activeBluesChart.turnaroundSteps.length}`,
      formulaLabel: activeBluesChart.turnaroundLabel,
      notes: st.notes,
    }));
    runStepSequence(`blues-turnaround-${selectedBluesVariant}`, steps, 920);
  };

  const handlePlaySignatureSequence = () => {
    const sig = activeBluesChart.signatureSequence;
    if (!sig) return;
    const steps: StageDisplay[] = sig.steps.map((st, idx) => ({
      title: `${st.symbol} (${st.roman})`,
      subtitle: `${sig.title} · Paso ${idx + 1} de ${sig.steps.length}`,
      formulaLabel: sig.steps.map((x) => x.symbol).join(' → '),
      notes: st.notes,
    }));
    runStepSequence(`blues-sig-${selectedBluesVariant}`, steps, 940);
  };

  const handlePlayBluesScale = () => {
    stopAllPlayback();
    setActiveSeqTag('blues-scale-run');
    const scaleNotes = bluesAnalysis.bluesScale.map((t) => t.note);
    setCustomStage({
      title: `Escala de Blues de ${keyRoot.label}`,
      subtitle: 'Fórmula: 1 – b3 – 4 – b5 – 5 – b7 – 8 (Blue Notes resaltadas en dorado)',
      formulaLabel: scaleNotes.map((n) => n.displayName).join(' – '),
      notes: scaleNotes,
    });

    void rhodesEngine.playScaleRun(
      scaleNotes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => {
        setArpeggioMidi(null);
        setActiveSeqTag(null);
      },
      235
    );
  };

  const handlePlayComparison = (mode: 'dom7' | 'blue-notes' | 'dom7sharp9') => {
    if (mode === 'dom7') {
      setCustomStage({
        title: `${bluesAnalysis.tonicDom7.symbol} (I7 · Dominante Base)`,
        subtitle: 'Tríada mayor + b7: base tonal con 3ª mayor brillante',
        formulaLabel: '1 – 3 – 5 – b7',
        notes: bluesAnalysis.tonicDom7.notes,
      });
      playChordNotes(bluesAnalysis.tonicDom7.notes, 1.8);
    } else if (mode === 'blue-notes') {
      setCustomStage({
        title: `Blue Notes de ${keyRoot.label} (b3, b5, b7)`,
        subtitle: 'Inflexiones modales de la Escala de Blues que chocan con la armonía mayor',
        formulaLabel: bluesAnalysis.blueNotesOnly.map((n) => n.displayName).join(' · '),
        notes: bluesAnalysis.blueNotesOnly,
      });
      arpeggiateNotes(bluesAnalysis.blueNotesOnly);
    } else {
      setCustomStage({
        title: `${bluesAnalysis.tonicDom7Sharp9.symbol} (Choque Agridulce 3ª M + #9/b3)`,
        subtitle: bluesAnalysis.clashExplanation,
        formulaLabel: '1 – 3 – 5 – b7 – #9',
        notes: bluesAnalysis.tonicDom7Sharp9.notes,
      });
      playChordNotes(bluesAnalysis.tonicDom7Sharp9.notes, 2.0);
    }
  };

  const isAnythingPlaying = isLoopPlaying || activeSeqTag !== null;

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Encabezado Principal */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5A93B]">
            Enrique Labariega Academy · Gabis · Berklee · Dick Grove
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Ritmo Armónico y Laboratorio del Blues
          </h1>
          <p className="text-sm text-zinc-400 max-w-3xl">
            Domina los pesos métricos, la síncopa armónica y el movimiento en acordes estacionarios,
            y explora el Blues de 12 compases (Mayor, Menor y Jazz), la Escala de Blues, las Blue
            Notes y el choque agridulce I7(#9) en las 12 tonalidades.
          </p>
        </div>

        <div className="text-xs font-mono text-zinc-400 shrink-0">
          Tonalidad activa:{' '}
          <span className="text-[#E5A93B] font-semibold">
            {keyRoot.label} ({keyRoot.spanish})
          </span>
        </div>
      </section>

      {/* SELECTOR GLOBAL DE 12 TONALIDADES */}
      <section
        aria-label="Selector global de 12 tonalidades"
        className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Selector Global de Tonalidad (12 tonalidades)
          </h2>
          <span className="text-xs text-zinc-400">
            Recalcula ritmo armónico, síncopas, blues de 12 compases, Escala de Blues y I7(#9) al
            instante
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {ROOT_OPTIONS.map((root) => {
            const isSelected = root.id === selectedKeyId;
            return (
              <button
                key={root.id}
                type="button"
                onClick={() => handleSelectKey(root.id)}
                aria-pressed={isSelected}
                className={`relative rounded-lg px-2 py-2 border text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isSelected
                    ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] shadow-sm'
                    : 'bg-[#0F1117] border-[#252A38] text-zinc-200 hover:border-[#4A536C] hover:bg-[#171B26]'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                      NOTE_SWATCH_CLASS[root.baseLetter]
                    } ${root.isAccidental ? HATCH_CLASS[root.baseLetter] : ''}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold leading-none">{root.label}</span>
                </div>
                <div
                  className={`text-[10px] mt-1 leading-none ${
                    isSelected ? 'text-[#0B0C10]/80 font-semibold' : 'text-zinc-400'
                  }`}
                >
                  {root.spanish}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ESCENARIO INTERACTIVO DEL PIANO */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {stageDisplay.title}
              </h2>
              <span className="text-xs font-mono text-[#E5A93B]">{stageDisplay.formulaLabel}</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">{stageDisplay.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => playChordNotes(stageDisplay.notes)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
            >
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tocar Acorde</span>
            </button>
            <button
              type="button"
              onClick={() => arpeggiateNotes(stageDisplay.notes)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1E2B] hover:bg-[#23293A] border border-[#2D3448] text-zinc-100 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
            >
              <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
              <span>Arpegiar</span>
            </button>
            {isAnythingPlaying && (
              <button
                type="button"
                onClick={stopAllPlayback}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Detener</span>
              </button>
            )}
          </div>
        </div>

        {/* Notas activas con código de color oficial (B/Si en Rosa Cielo #FF80AB) */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-zinc-500">Notas en teclado:</span>
          {stageDisplay.notes.map((n, idx) => (
            <span
              key={`${n.midi}-${idx}`}
              className="inline-flex items-center gap-1.5 text-zinc-200 font-mono"
            >
              <span
                className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                  n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {n.displayName}
                <span className="text-zinc-500"> ({n.spanishName})</span>
              </span>
              {idx < stageDisplay.notes.length - 1 && (
                <span className="text-zinc-700 select-none" aria-hidden="true">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>

        <PianoKeyboard activeNotes={stageDisplay.notes} arpeggioMidi={arpeggioMidi} />

        <ColorLegend />
      </section>

      {/* NAVEGACIÓN DE LOS 2 MÓDULOS */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-xl bg-[#13151C] border border-[#232734]"
        role="tablist"
        aria-label="Secciones de Ritmo Armónico y Laboratorio del Blues"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'rhythm'}
          onClick={() => handleSwitchTab('rhythm')}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'rhythm'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>1. Ritmo Armónico (Pesos, Síncopa y Estacionarios)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'blues'}
          onClick={() => handleSwitchTab('blues')}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'blues'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>2. Laboratorio del Blues (12 Compases, Blue Notes y I7(#9))</span>
        </button>
      </div>

      {/* CONTENIDO DE LA PESTAÑA ACTIVA */}
      {activeTab === 'rhythm' && (
        <HarmonicRhythmSection
          keyLabel={`${keyRoot.label} Mayor`}
          analysis={rhythmAnalysis}
          activeSeqTag={activeSeqTag}
          activeStepIdx={activeStepIdx}
          activeEighthSlot={activeEighthSlot}
          onPlaySingleChord={handlePlaySingleChord}
          onPlayMetricExample={handlePlayMetricExample}
          onPlaySyncopation={handlePlaySyncopation}
          onPlayStationary={handlePlayStationary}
          onStopPlayback={stopAllPlayback}
        />
      )}

      {activeTab === 'blues' && (
        <BluesLabSection
          keyLabel={keyRoot.label}
          analysis={bluesAnalysis}
          selectedVariant={selectedBluesVariant}
          quickChange={quickChange}
          masterBpm={masterBpm}
          accompanimentMode={accompanimentMode}
          isLoopPlaying={isLoopPlaying}
          activeLoopBarIndex={activeLoopBarIndex}
          activeSeqTag={activeSeqTag}
          activeStepIdx={activeStepIdx}
          onSelectVariant={handleSelectBluesVariant}
          onToggleQuickChange={() => {
            setCustomStage(null);
            setQuickChange((prev) => !prev);
          }}
          onChangeAccompaniment={handleChangeAccompaniment}
          onTogglePlay12Bars={() => {
            void handleTogglePlay12Bars();
          }}
          onSelectBar={handleSelectBluesBar}
          onPlayBlock={handlePlayBluesBlock}
          onPlayTurnaround={handlePlayTurnaround}
          onPlaySignatureSequence={handlePlaySignatureSequence}
          onPlayBluesScale={handlePlayBluesScale}
          onPlayComparison={handlePlayComparison}
          onStopPlayback={stopAllPlayback}
        />
      )}
    </div>
  );
}
