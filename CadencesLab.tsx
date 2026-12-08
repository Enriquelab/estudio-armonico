import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Ear,
  Music2,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { rhodesEngine } from '../audio/rhodesEngine';
import {
  CADENCE_PEDAGOGICAL_PILLARS,
  CadenceCardBlueprint,
  CadenceCategoryId,
  CadenceChordStep,
  CadenceVariantDetail,
  computeCadencesLab,
  getCadenceKeyRoot,
} from '../music/cadencesLab';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { ColorLegend } from './ColorLegend';
import { PianoKeyboard } from './PianoKeyboard';
import { CadenceEarQuiz } from './CadenceEarQuiz';

type CadencesViewTab = 'theory' | 'lab' | 'quiz';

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

export function CadencesLab() {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<CadencesViewTab>('lab');
  const [selectedVariants, setSelectedVariants] = useState<Record<CadenceCategoryId, number>>({
    autentica: 0,
    plagal: 0,
    media: 0,
    rota: 0,
  });

  // Live playback & stage display state
  const [activeSeqTag, setActiveSeqTag] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [focusedStage, setFocusedStage] = useState<StageDisplay | null>(null);
  const [isQuizBlindMode, setIsQuizBlindMode] = useState<boolean>(false);

  const keyRoot = useMemo(() => getCadenceKeyRoot(selectedKeyId), [selectedKeyId]);
  const analysis = useMemo(() => computeCadencesLab(selectedKeyId), [selectedKeyId]);

  const stopAllPlayback = () => {
    rhodesEngine.cancelArpeggio();
    rhodesEngine.stopStyleLoop();
    setActiveSeqTag(null);
    setActiveStepIdx(null);
    setArpeggioMidi(null);
  };

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  const stageDisplay = useMemo<StageDisplay>(() => {
    if (isQuizBlindMode) {
      return {
        title: `Modo Auditivo Oculto (${keyRoot.label} Mayor)`,
        subtitle:
          'Las notas permanecen ocultas mientras respondes el reto auditivo. Al elegir tu respuesta se revelarán aquí en el teclado.',
        formulaLabel: `Tónica de referencia: ${analysis.tonicChord.symbol}`,
        notes: [],
      };
    }

    if (focusedStage) {
      return focusedStage;
    }

    const defaultAuth = analysis.cadences[0].variants[0];
    return {
      title: `${defaultAuth.chords[0].symbol} → ${defaultAuth.chords[1].symbol} (${defaultAuth.romanFormula})`,
      subtitle: `Cadencia Auténtica en ${keyRoot.label} Mayor · Sensible ${analysis.leadingToneNote.displayName} (${analysis.leadingToneNote.spanishName}) → ${analysis.tonicChord.notes[0].displayName}`,
      formulaLabel: defaultAuth.symbolFormula,
      notes: defaultAuth.chords[0].notes,
    };
  }, [isQuizBlindMode, focusedStage, analysis, keyRoot.label]);

  const playSingleChord = (
    chord: CadenceChordStep,
    contextTitle: string,
    mode: 'block' | 'arpeggio'
  ) => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    setFocusedStage({
      title: `${chord.symbol} (${chord.roman})`,
      subtitle: `${contextTitle} · ${chord.functionRole}`,
      formulaLabel: chord.notes.map((n) => `${n.displayName} (${n.spanishName})`).join(' – '),
      notes: chord.notes,
    });

    if (mode === 'arpeggio') {
      setActiveSeqTag(`arp-${chord.symbol}`);
      void rhodesEngine.playArpeggio(
        chord.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
        (midi) => setArpeggioMidi(midi),
        () => {
          setArpeggioMidi(null);
          setActiveSeqTag(null);
        }
      );
    } else {
      void rhodesEngine.playChordBlock(
        chord.notes.map((n) => n.toneName),
        1.8
      );
    }
  };

  const playCadenceVariant = (card: CadenceCardBlueprint, variant: CadenceVariantDetail) => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    const tag = `cad-${variant.variantId}`;
    setActiveSeqTag(tag);

    const steps = variant.chords;
    void rhodesEngine.playChordSequence(
      steps.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      1250,
      (idx) => {
        setActiveStepIdx(idx);
        if (idx !== null && steps[idx]) {
          const ch = steps[idx];
          setFocusedStage({
            title: `${ch.symbol} (${ch.roman})`,
            subtitle: `${card.title} · Paso ${idx + 1} de ${steps.length}: ${ch.functionRole}`,
            formulaLabel: `${variant.symbolFormula} (${variant.romanFormula})`,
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

  const handlePlayHiddenQuizCadence = (
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean
  ) => {
    stopAllPlayback();
    setIsQuizBlindMode(!revealOnKeyboard);
    setActiveSeqTag('quiz-playback');

    void rhodesEngine.playChordSequence(
      chords.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      1150,
      (idx) => {
        setActiveStepIdx(idx);
        if (revealOnKeyboard && idx !== null && chords[idx]) {
          const ch = chords[idx];
          setFocusedStage({
            title: `${ch.symbol} (${ch.roman})`,
            subtitle: `Ejercicio Auditivo en ${keyRoot.label} Mayor · Paso ${idx + 1} de ${chords.length}`,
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

  const handlePrepareBlindQuestion = () => {
    stopAllPlayback();
    setFocusedStage(null);
    setIsQuizBlindMode(true);
  };

  const handleSelectKey = (nextKeyId: string) => {
    stopAllPlayback();
    setSelectedKeyId(nextKeyId);
    setFocusedStage(null);
    if (activeTab !== 'quiz') {
      setIsQuizBlindMode(false);
      const nextAnalysis = computeCadencesLab(nextKeyId);
      const authChords = nextAnalysis.cadences[0].variants[0].chords;
      void rhodesEngine.playChordBlock(
        authChords[1].notes.map((n) => n.toneName),
        1.5
      );
    } else {
      setIsQuizBlindMode(true);
    }
  };

  const handleSwitchTab = (nextTab: CadencesViewTab) => {
    stopAllPlayback();
    setActiveTab(nextTab);
    setIsQuizBlindMode(nextTab === 'quiz');
    if (nextTab !== 'quiz') {
      setFocusedStage(null);
    }
  };

  const isAnythingPlaying = activeSeqTag !== null;

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Encabezado Principal */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5A93B]">
            Enrique Labariega Academy · Capítulo Avanzado (Parte 1/2)
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Cadencias Formales y Resolución Engañosa (Deceptiva)
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed max-w-3xl">
            Domina la puntuación armónica del discurso musical con fundamento en Claudio Gabis,
            Berklee Harmony, Dick Grove y César A. de la Cerda: compara Auténtica, Plagal, Media y
            Rota/Engañosa (incluyendo intercambio modal V7 → bVImaj7) nota por nota y entrena tu
            oído en las 12 tonalidades.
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
            Recalcula cadencias, sensible, tritono, notas comunes y ejercicio auditivo al instante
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
                      1.75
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

        {/* Notas iluminadas con el código oficial de 7 colores (B/Si = #FF80AB) */}
        {stageDisplay.notes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-zinc-500">Notas en teclado:</span>
            {stageDisplay.notes.map((n, idx) => (
              <span
                key={`stage-n-${n.midi}-${idx}`}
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

      {/* NAVEGACIÓN DE LAS 3 SECCIONES DEL CAPÍTULO */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-xl bg-[#13151C] border border-[#232734]"
        role="tablist"
        aria-label="Secciones del Laboratorio de Cadencias Formales"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'lab'}
          onClick={() => handleSwitchTab('lab')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'lab'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Music2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>1. Las 4 Cadencias (Análisis Nota a Nota)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'theory'}
          onClick={() => handleSwitchTab('theory')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'theory'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>2. Puntuación Armónica y Motor del Tritono</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quiz'}
          onClick={() => handleSwitchTab('quiz')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'quiz'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Ear className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>3. Ejercicio Auditivo Interactivo</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: LAS 4 CADENCIAS COMPARADAS CON AUDIO Y ANÁLISIS NOTA POR NOTA  */}
      {/* ===================================================================== */}
      {activeTab === 'lab' && (
        <div className="space-y-6">
          {/* Resumen vivo del Tritono y Sensible en la tonalidad activa */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-2">
            <div className="text-xs font-semibold text-[#E5A93B]">
              Puntuación Armónica Activa · Sensible y Tritono en {keyRoot.label} Mayor
            </div>
            <p className="text-sm text-zinc-200 leading-relaxed">{analysis.tritoneSummary}</p>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Pulsa <strong className="text-zinc-200">Escuchar Cadencia</strong> para oír el enlace
              completo, o explora cada acorde individual en bloque (<strong className="text-zinc-200">Acorde</strong>)
              y nota por nota (<strong className="text-zinc-200">Arpegiar</strong>) observando cómo
              se mueven las voces en el teclado.
            </p>
          </section>

          {/* 4 Tarjetas Completas de Cadencias (sin truncamiento) */}
          <div className="space-y-5">
            {analysis.cadences.map((card) => {
              const variantIdx = selectedVariants[card.id] ?? 0;
              const activeVariant = card.variants[variantIdx] ?? card.variants[0];
              const isCardPlaying = activeSeqTag === `cad-${activeVariant.variantId}`;

              return (
                <article
                  key={card.id}
                  className={`rounded-xl p-5 sm:p-6 border space-y-5 transition-colors ${
                    isCardPlaying
                      ? 'bg-[#171C2A] border-[#E5A93B]'
                      : 'bg-[#13151C] border-[#232734]'
                  }`}
                >
                  {/* Encabezado de la Cadencia */}
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#222634] pb-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-zinc-400">
                        <span className="font-mono font-bold text-[#E5A93B]">
                          {card.orderNumber}.
                        </span>
                        <span className="text-zinc-200 font-semibold">
                          Signo: {card.punctuationName} ({card.punctuationMark})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{card.closureStrength}</span>
                      </div>

                      <h3 className="text-xl font-bold text-white">
                        {card.title} —{' '}
                        <span className="text-[#F5D08A] font-mono">
                          {activeVariant.symbolFormula}
                        </span>
                      </h3>

                      <p className="text-sm text-zinc-200 leading-relaxed">
                        {card.pedagogicalDeepDive}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          isCardPlaying
                            ? stopAllPlayback()
                            : playCadenceVariant(card, activeVariant)
                        }
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          isCardPlaying
                            ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                            : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                        }`}
                      >
                        {isCardPlaying ? (
                          <>
                            <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                            <span>Detener Cadencia</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                            <span>Escuchar Cadencia ({activeVariant.romanFormula})</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Selector de Variantes (para Media y Rota/Engañosa) */}
                  {card.variants.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-400">
                        Comparar variante:
                      </span>
                      <div
                        className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#0F1117] border border-[#252A38]"
                        role="group"
                        aria-label={`Variantes de ${card.title}`}
                      >
                        {card.variants.map((variant, idx) => {
                          const isVarActive = idx === variantIdx;
                          return (
                            <button
                              key={variant.variantId}
                              type="button"
                              onClick={() => {
                                setSelectedVariants((prev) => ({ ...prev, [card.id]: idx }));
                                playCadenceVariant(card, variant);
                              }}
                              aria-pressed={isVarActive}
                              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                                isVarActive
                                  ? 'bg-[#E5A93B] text-[#0B0C10]'
                                  : 'text-zinc-300 hover:text-white hover:bg-[#1B2030]'
                              }`}
                            >
                              {variant.variantLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Acordes de la Cadencia con botones Acorde + Arpegiar y notas a color */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeVariant.chords.map((chord, cIdx) => {
                      const isLit = isCardPlaying && activeStepIdx === cIdx;
                      return (
                        <div
                          key={`${activeVariant.variantId}-ch-${cIdx}`}
                          className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-colors ${
                            isLit
                              ? 'bg-[#211B0F] border-[#E5A93B]'
                              : 'bg-[#0F1117] border-[#222634]'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-baseline justify-between gap-2">
                              <div>
                                <span className="text-xs font-mono text-[#E5A93B]">
                                  Acorde {cIdx + 1} · {chord.roman}
                                </span>
                                <h4 className="text-lg font-bold text-white mt-0.5">
                                  {chord.symbol}
                                </h4>
                              </div>
                              <span className="text-xs text-zinc-400 text-right">
                                {chord.functionRole}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {chord.notes.map((n, nIdx) => (
                                <span
                                  key={`${activeVariant.variantId}-n-${cIdx}-${nIdx}`}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#161A25] border border-[#272D40] text-xs font-mono text-zinc-100"
                                >
                                  <span
                                    className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                                      NOTE_SWATCH_CLASS[n.baseLetter]
                                    } ${n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''}`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {n.displayName} ({n.spanishName})
                                  </span>
                                  <span className="text-[10px] text-zinc-400">[{n.degree}]</span>
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                playSingleChord(chord, `${card.title} (${activeVariant.romanFormula})`, 'block')
                              }
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                              <span>Acorde</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                playSingleChord(chord, `${card.title} (${activeVariant.romanFormula})`, 'arpeggio')
                              }
                              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#141722] hover:bg-[#1E2436] border border-[#262C3E] text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                              <span>Arpegiar</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Análisis Profundo de Efecto Emocional + Notas Comunes */}
                  <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#E5A93B]">
                      Efecto Emocional y Lógica Armónica ({activeVariant.symbolFormula})
                    </div>
                    <p className="text-xs sm:text-sm text-white font-medium leading-relaxed">
                      {activeVariant.emotionalEffect}
                    </p>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      {activeVariant.deepAnalysis}
                    </p>
                    <p className="text-xs sm:text-sm text-[#F5D08A] leading-relaxed">
                      {activeVariant.commonToneSummary}
                    </p>
                  </div>

                  {/* Conducción de Voces Nota por Nota */}
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-bold text-white">
                      Análisis Nota por Nota (Conducción de Voces en {keyRoot.label} Mayor)
                    </h4>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                      {activeVariant.voiceMovements.map((vm, vIdx) => (
                        <div
                          key={`${activeVariant.variantId}-vm-${vIdx}`}
                          className="rounded-lg bg-[#0F1117] border border-[#222634] p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-zinc-200">
                              {vm.voiceLabel}
                            </span>
                            <span className="text-[11px] font-mono text-[#E5A93B]">
                              {vm.motionType}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161924] border border-[#262C3D] text-white">
                              <span
                                className={`w-2.5 h-2.5 rounded-[3px] border ${
                                  NOTE_SWATCH_CLASS[vm.fromNote.baseLetter]
                                } ${vm.fromNote.isAccidental ? HATCH_CLASS[vm.fromNote.baseLetter] : ''}`}
                                aria-hidden="true"
                              />
                              <span>
                                {vm.fromNote.displayName} ({vm.fromNote.spanishName})
                              </span>
                            </span>
                            <ArrowRight
                              className="w-3.5 h-3.5 text-[#E5A93B] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#161924] border border-[#262C3D] text-white">
                              <span
                                className={`w-2.5 h-2.5 rounded-[3px] border ${
                                  NOTE_SWATCH_CLASS[vm.toNote.baseLetter]
                                } ${vm.toNote.isAccidental ? HATCH_CLASS[vm.toNote.baseLetter] : ''}`}
                                aria-hidden="true"
                              />
                              <span>
                                {vm.toNote.displayName} ({vm.toNote.spanishName})
                              </span>
                            </span>
                          </div>

                          <p className="text-xs text-zinc-300 leading-relaxed">{vm.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dónde se escucha en repertorio real */}
                  <div className="text-xs text-zinc-400 pt-2 border-t border-[#1E2230] leading-relaxed">
                    <strong className="text-zinc-200">Dónde se escucha: </strong>
                    {card.musicalExamples}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: EXPLICACIÓN PEDAGÓGICA PROFUNDA Y TABLA COMPARATIVA            */}
      {/* ===================================================================== */}
      {activeTab === 'theory' && (
        <div className="space-y-6">
          {/* 3 Pilares Pedagógicos Profundos */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {CADENCE_PEDAGOGICAL_PILLARS.map((pillar, idx) => (
              <div
                key={`pillar-${idx}`}
                className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-3"
              >
                <div className="text-xs font-mono text-[#E5A93B]">{pillar.sourceLabel}</div>
                <h3 className="text-base font-bold text-white leading-snug">{pillar.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{pillar.body}</p>
              </div>
            ))}
          </section>

          {/* Cuadro Comparativo Interactivo de Puntuación Armónica en la Tonalidad Activa */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#E5A93B]">
                Mapa Comparativo de Puntuación Armónica en {keyRoot.label} Mayor
              </div>
              <h3 className="text-lg font-bold text-white">
                Escucha y Compara las 4 Cadencias Lado a Lado
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Cada fila muestra el signo de puntuación equivalente, la fórmula exacta en{' '}
                {keyRoot.label} Mayor y permite escuchar inmediatamente el efecto narrativo.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#252A38] text-zinc-400">
                    <th className="py-3 pr-4 font-semibold">Cadencia</th>
                    <th className="py-3 pr-4 font-semibold">Puntuación</th>
                    <th className="py-3 pr-4 font-semibold">Acordes en {keyRoot.label}</th>
                    <th className="py-3 pr-4 font-semibold">Sensación y Rol del Tritono</th>
                    <th className="py-3 text-right font-semibold">Audio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2230]">
                  {analysis.cadences.flatMap((card) =>
                    card.variants.map((variant) => {
                      const isRowPlaying = activeSeqTag === `cad-${variant.variantId}`;
                      return (
                        <tr
                          key={`row-${variant.variantId}`}
                          className={isRowPlaying ? 'bg-[#1F1A10]' : 'hover:bg-[#171A24]'}
                        >
                          <td className="py-3.5 pr-4 font-bold text-white align-top">
                            <div>{card.title}</div>
                            <div className="text-xs font-mono font-normal text-[#E5A93B] mt-0.5">
                              {variant.romanFormula}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-zinc-300 align-top">
                            {card.punctuationName} ({card.punctuationMark})
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-white align-top whitespace-nowrap">
                            {variant.symbolFormula}
                          </td>
                          <td className="py-3.5 pr-4 text-zinc-300 leading-relaxed align-top">
                            {variant.emotionalEffect}
                          </td>
                          <td className="py-3.5 text-right align-top">
                            <button
                              type="button"
                              onClick={() =>
                                isRowPlaying
                                  ? stopAllPlayback()
                                  : playCadenceVariant(card, variant)
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                isRowPlaying
                                  ? 'bg-[#7F1D1D] text-white'
                                  : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                              }`}
                            >
                              {isRowPlaying ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                  <span>Detener</span>
                                </>
                              ) : (
                                <>
                                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                                  <span>Escuchar</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: EJERCICIO AUDITIVO DE CADENCIAS                                */}
      {/* ===================================================================== */}
      {activeTab === 'quiz' && (
        <CadenceEarQuiz
          analysis={analysis}
          isPlayingQuiz={activeSeqTag === 'quiz-playback'}
          onPlayHiddenCadence={handlePlayHiddenQuizCadence}
          onPrepareBlindQuestion={handlePrepareBlindQuestion}
          onStopPlayback={stopAllPlayback}
        />
      )}
    </div>
  );
}
