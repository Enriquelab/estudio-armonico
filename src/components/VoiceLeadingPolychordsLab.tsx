import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Play, Square, Volume2, Waypoints } from 'lucide-react';
import { rhodesEngine } from '../audio/rhodesEngine';
import {
  computePolychordsLab,
  computeVoiceLeadingLab,
  getVLKeyRoot,
  PolychordCardBlueprint,
  PolychordPresetId,
} from '../music/voiceLeadingPolychords';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { ColorLegend } from './ColorLegend';
import { PianoKeyboard } from './PianoKeyboard';
import { VoiceLeadingSection } from './VoiceLeadingSection';
import { PolychordsSection } from './PolychordsSection';

type ChapterPart2Tab = 'voice-leading' | 'polychords';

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

export function VoiceLeadingPolychordsLab() {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<ChapterPart2Tab>('voice-leading');
  const [selectedPolychordId, setSelectedPolychordId] =
    useState<PolychordPresetId>('dom-sharp11');

  const [activeSeqTag, setActiveSeqTag] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [focusedStage, setFocusedStage] = useState<StageDisplay | null>(null);
  const [isBlindMode, setIsBlindMode] = useState<boolean>(false);

  const polyQuizTimerRef = useRef<number | null>(null);

  const keyRoot = useMemo(() => getVLKeyRoot(selectedKeyId), [selectedKeyId]);
  const vlAnalysis = useMemo(() => computeVoiceLeadingLab(selectedKeyId), [selectedKeyId]);
  const polyAnalysis = useMemo(() => computePolychordsLab(selectedKeyId), [selectedKeyId]);

  const stopAllPlayback = () => {
    if (polyQuizTimerRef.current !== null) {
      window.clearTimeout(polyQuizTimerRef.current);
      polyQuizTimerRef.current = null;
    }
    rhodesEngine.cancelArpeggio();
    rhodesEngine.stopStyleLoop();
    setActiveSeqTag(null);
    setActiveStepIdx(null);
    setArpeggioMidi(null);
  };

  useEffect(() => {
    return () => {
      if (polyQuizTimerRef.current !== null) {
        window.clearTimeout(polyQuizTimerRef.current);
        polyQuizTimerRef.current = null;
      }
      rhodesEngine.cancelArpeggio();
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  const stageDisplay = useMemo<StageDisplay>(() => {
    if (isBlindMode) {
      return {
        title: `Modo Auditivo Oculto (${keyRoot.label} Mayor)`,
        subtitle:
          'Las notas permanecen ocultas en el teclado hasta que elijas tu respuesta en el ejercicio auditivo.',
        formulaLabel: `Tonalidad activa: ${keyRoot.label} (${keyRoot.spanish})`,
        notes: [],
      };
    }

    if (focusedStage) {
      return focusedStage;
    }

    if (activeTab === 'polychords') {
      const card =
        polyAnalysis.polychords.find((p) => p.id === selectedPolychordId) ??
        polyAnalysis.polychords[0];
      return {
        title: `${card.polychordNotation} → ${card.resultingChordSymbol}`,
        subtitle: `${card.lowerStructureRole} + ${card.upperStructureRole}`,
        formulaLabel: card.romanRatio,
        notes: card.combinedNotes,
      };
    }

    const firstVL = vlAnalysis.voicedSteps[0];
    return {
      title: `${firstVL.symbol} (${firstVL.roman}) — Conducción de Voces`,
      subtitle: `Progresión base en ${keyRoot.label} Mayor: ${vlAnalysis.progressionSymbols}`,
      formulaLabel: vlAnalysis.progressionRoman,
      notes: firstVL.notes,
    };
  }, [
    isBlindMode,
    focusedStage,
    activeTab,
    polyAnalysis,
    selectedPolychordId,
    vlAnalysis,
    keyRoot.label,
    keyRoot.spanish,
  ]);

  const handleSelectKey = (nextKeyId: string) => {
    stopAllPlayback();
    setSelectedKeyId(nextKeyId);
    setFocusedStage(null);
    setIsBlindMode(false);

    if (activeTab === 'polychords') {
      const nextPoly = computePolychordsLab(nextKeyId);
      const card =
        nextPoly.polychords.find((p) => p.id === selectedPolychordId) ?? nextPoly.polychords[0];
      void rhodesEngine.playChordBlock(
        card.combinedNotes.map((n) => n.toneName),
        1.85
      );
    } else {
      const nextVL = computeVoiceLeadingLab(nextKeyId);
      void rhodesEngine.playChordBlock(
        nextVL.voicedSteps[0].notes.map((n) => n.toneName),
        1.65
      );
    }
  };

  const handleSwitchTab = (nextTab: ChapterPart2Tab) => {
    stopAllPlayback();
    setActiveTab(nextTab);
    setFocusedStage(null);
    setIsBlindMode(false);
  };

  // --- Voice Leading Handlers ---
  const handlePlaySingleChord = (
    title: string,
    subtitle: string,
    formula: string,
    notes: VoicedNote[]
  ) => {
    stopAllPlayback();
    setIsBlindMode(false);
    setFocusedStage({ title, subtitle, formulaLabel: formula, notes });
    void rhodesEngine.playChordBlock(
      notes.map((n) => n.toneName),
      1.75
    );
  };

  const handlePlayProgression = (
    tag: string,
    steps: { title: string; subtitle: string; formula: string; notes: VoicedNote[] }[],
    stepMs = 1100
  ) => {
    stopAllPlayback();
    setIsBlindMode(false);
    setActiveSeqTag(tag);

    void rhodesEngine.playChordSequence(
      steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      stepMs,
      (idx) => {
        setActiveStepIdx(idx);
        if (idx !== null && steps[idx]) {
          const st = steps[idx];
          setFocusedStage({
            title: st.title,
            subtitle: st.subtitle,
            formulaLabel: st.formula,
            notes: st.notes,
          });
        }
      },
      () => {
        setActiveSeqTag(null);
        setActiveStepIdx(null);
      }
    );
  };

  const handlePlayVLQuizSequence = (
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean
  ) => {
    stopAllPlayback();
    setIsBlindMode(!revealOnKeyboard);
    setActiveSeqTag('vl-quiz');

    void rhodesEngine.playChordSequence(
      chords.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      1120,
      (idx) => {
        setActiveStepIdx(idx);
        if (revealOnKeyboard && idx !== null && chords[idx]) {
          const ch = chords[idx];
          setFocusedStage({
            title: `${ch.symbol} (${ch.roman})`,
            subtitle: `Ejercicio Auditivo de Enlaces · Paso ${idx + 1} de ${chords.length}`,
            formulaLabel: chords.map((x) => x.symbol).join(' → '),
            notes: ch.notes,
          });
        }
      },
      () => {
        setActiveSeqTag(null);
        setActiveStepIdx(null);
      }
    );
  };

  // --- Polychord Handlers ---
  const handleInspectPolychord = (
    card: PolychordCardBlueprint,
    part: 'lower' | 'upper' | 'combined' | 'arpeggio'
  ) => {
    stopAllPlayback();
    setIsBlindMode(false);
    setSelectedPolychordId(card.id);

    if (part === 'lower') {
      setFocusedStage({
        title: `Estructura Inferior (MI): ${card.lowerStructureSymbol}`,
        subtitle: card.lowerStructureRole,
        formulaLabel: card.polychordNotation,
        notes: card.lowerNotes,
      });
      void rhodesEngine.playChordBlock(
        card.lowerNotes.map((n) => n.toneName),
        1.75
      );
      return;
    }

    if (part === 'upper') {
      setFocusedStage({
        title: `Estructura Superior (MD): ${card.upperStructureSymbol}`,
        subtitle: card.upperStructureRole,
        formulaLabel: card.polychordNotation,
        notes: card.upperNotes,
      });
      void rhodesEngine.playChordBlock(
        card.upperNotes.map((n) => n.toneName),
        1.75
      );
      return;
    }

    setFocusedStage({
      title: `${card.polychordNotation} → ${card.resultingChordSymbol}`,
      subtitle: `Tensiones: ${card.resultingTensionsLabel}`,
      formulaLabel: card.romanRatio,
      notes: card.combinedNotes,
    });

    if (part === 'arpeggio') {
      setActiveSeqTag(`poly-arp-${card.id}`);
      void rhodesEngine.playArpeggio(
        card.combinedNotes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
        (midi) => setArpeggioMidi(midi),
        () => {
          setArpeggioMidi(null);
          setActiveSeqTag(null);
        }
      );
    } else {
      void rhodesEngine.playChordBlock(
        card.combinedNotes.map((n) => n.toneName),
        2.0
      );
    }
  };

  const handlePlayHiddenPolychord = (
    card: PolychordCardBlueprint,
    revealOnKeyboard: boolean
  ) => {
    stopAllPlayback();
    setIsBlindMode(!revealOnKeyboard);
    setActiveSeqTag('poly-quiz');

    if (revealOnKeyboard) {
      setSelectedPolychordId(card.id);
      setFocusedStage({
        title: `${card.polychordNotation} → ${card.resultingChordSymbol}`,
        subtitle: `${card.lowerStructureSymbol} + ${card.upperStructureSymbol} · ${card.resultingTensionsLabel}`,
        formulaLabel: card.romanRatio,
        notes: card.combinedNotes,
      });
    }

    void rhodesEngine.playChordBlock(
      card.combinedNotes.map((n) => n.toneName),
      2.1
    );

    polyQuizTimerRef.current = window.setTimeout(() => {
      polyQuizTimerRef.current = null;
      setActiveSeqTag((current) => (current === 'poly-quiz' ? null : current));
    }, 1800);
  };

  const handlePrepareBlindQuestion = () => {
    stopAllPlayback();
    setFocusedStage(null);
    setIsBlindMode(true);
  };

  const isAnythingPlaying = activeSeqTag !== null;

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Encabezado Principal */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5A93B]">
            Enrique Labariega Academy · Capítulo Avanzado (Parte 2/2)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Conducción de Voces, Aproximaciones y Poliacordes
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Perfecciona el enlace fluido de voces (Voice Leading), notas comunes, acordes
            disminuidos y semidisminuidos de paso, y domina la superposición de estructuras
            superiores (poliacordes) y su conexión con la bitonalidad en las 12 tonalidades.
          </p>
        </div>

        <div className="text-xs font-mono text-zinc-400 shrink-0">
          Tonalidad activa:{' '}
          <span className="text-[#E5A93B] font-semibold">
            {keyRoot.label} Mayor ({keyRoot.spanish})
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
            Recalcula conducción de voces, disminuidos de paso, poliacordes y ejercicios auditivos
            en vivo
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

      {/* ESCENARIO INTERACTIVO DEL PIANO (intacto y conectado en vivo) */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {stageDisplay.title}
              </h2>
              <span className="text-xs font-mono text-[#E5A93B]">{stageDisplay.formulaLabel}</span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {stageDisplay.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stageDisplay.notes.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    stopAllPlayback();
                    void rhodesEngine.playChordBlock(
                      stageDisplay.notes.map((n) => n.toneName),
                      1.85
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Tocar Acorde</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopAllPlayback();
                    setActiveSeqTag('stage-arp');
                    void rhodesEngine.playArpeggio(
                      stageDisplay.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
                      (midi) => setArpeggioMidi(midi),
                      () => {
                        setArpeggioMidi(null);
                        setActiveSeqTag(null);
                      }
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1E2B] hover:bg-[#23293A] border border-[#2D3448] text-zinc-100 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
                  <span>Arpegiar</span>
                </button>
              </>
            )}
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
        {stageDisplay.notes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-zinc-500">Notas en teclado:</span>
            {stageDisplay.notes.map((n, idx) => (
              <span
                key={`vlp-stage-${n.midi}-${idx}`}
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
        )}

        <PianoKeyboard activeNotes={stageDisplay.notes} arpeggioMidi={arpeggioMidi} />

        <ColorLegend />
      </section>

      {/* NAVEGACIÓN DE LAS 2 GRANDES SECCIONES */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-xl bg-[#13151C] border border-[#232734]"
        role="tablist"
        aria-label="Secciones de Voice Leading y Poliacordes"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'voice-leading'}
          onClick={() => handleSwitchTab('voice-leading')}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'voice-leading'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Waypoints className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>1. Conducción de Voces, Disminuidos y Aproximaciones</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'polychords'}
          onClick={() => handleSwitchTab('polychords')}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'polychords'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>2. Poliacordes y Superposición Armónica (Upper Structures)</span>
        </button>
      </div>

      {/* CONTENIDO DE LA PESTAÑA ACTIVA */}
      {activeTab === 'voice-leading' && (
        <VoiceLeadingSection
          analysis={vlAnalysis}
          activeSeqTag={activeSeqTag}
          activeStepIdx={activeStepIdx}
          onPlaySingleChord={handlePlaySingleChord}
          onPlayProgression={handlePlayProgression}
          onPlayQuizSequence={handlePlayVLQuizSequence}
          onPrepareBlindQuestion={handlePrepareBlindQuestion}
          onStopPlayback={stopAllPlayback}
        />
      )}

      {activeTab === 'polychords' && (
        <PolychordsSection
          analysis={polyAnalysis}
          selectedPolychordId={selectedPolychordId}
          activeSeqTag={activeSeqTag}
          onInspectPolychord={handleInspectPolychord}
          onPlayHiddenPolychord={handlePlayHiddenPolychord}
          onPrepareBlindQuestion={handlePrepareBlindQuestion}
          onStopPlayback={stopAllPlayback}
        />
      )}
    </div>
  );
}
