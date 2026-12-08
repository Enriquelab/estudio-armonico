import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GitBranch,
  Info,
  Play,
  RotateCw,
  Square,
} from 'lucide-react';
import {
  CadenceComplexity,
  CIRCLE_POSITIONS,
  CircleChordItem,
  CircleQuality,
  FullHarmonicDegreeChord,
  getCompleteHarmonicField,
  getDiatonicFamily,
  getHarmonicPaths,
  getModeCompassDetail,
  HarmonicFieldScaleType,
  MODE_BRIGHTNESS_ORDER,
} from '../music/circle';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { CircleClassicSvg } from './CircleClassicSvg';
import { ModeCompassSvg } from './ModeCompassSvg';
import { HarmonicPathsSvg, HarmonicPathViewType } from './HarmonicPathsSvg';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';

type CircleStudyView = 'clasico' | 'modos' | 'caminos';

const NOTE_DOT_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
};

const ROOT_BUTTON_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] hover:bg-[#1976D2] text-white border-[#64B5F6]',
  D: 'bg-[#2E7D32] hover:bg-[#388E3C] text-white border-[#66BB6A]',
  E: 'bg-[#EAB308] hover:bg-[#FACC15] text-[#111318] border-[#FEF08A]',
  F: 'bg-[#EA580C] hover:bg-[#F97316] text-white border-[#FDBA74]',
  G: 'bg-[#DC2626] hover:bg-[#EF4444] text-white border-[#FCA5A5]',
  A: 'bg-[#9333EA] hover:bg-[#A855F7] text-white border-[#D8B4FE]',
  B: 'bg-[#FF80AB] hover:bg-[#FF94B8] text-[#111318] border-[#FFC1D6]',
};

const ROOT_BUTTON_SUBTEXT_CLASSES: Record<BaseLetter, string> = {
  C: 'text-white/85',
  D: 'text-white/85',
  E: 'text-[#111318]/80',
  F: 'text-white/85',
  G: 'text-white/85',
  A: 'text-white/85',
  B: 'text-[#111318]/80',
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

export function CircleOfFifths() {
  const [activeView, setActiveView] = useState<CircleStudyView>('clasico');

  // Vista 1: Círculo Clásico + Campo Armónico Completo (7 Grados)
  const [direction, setDirection] = useState<'quintas' | 'cuartas'>('quintas');
  const [selectedIndex, setSelectedIndex] = useState<number>(0); // 0 = Do Mayor / La Menor
  const [selectedQuality, setSelectedQuality] = useState<CircleQuality>('mayor');
  const [harmonicScaleType, setHarmonicScaleType] = useState<HarmonicFieldScaleType>('mayor');
  const [complexity, setComplexity] = useState<CadenceComplexity>('septimas');
  const [selectedFamilyChordId, setSelectedFamilyChordId] = useState<string | null>(null);
  const [selectedHarmonicDegreeIdx, setSelectedHarmonicDegreeIdx] = useState<number | null>(null);
  const [playingCadenceStep, setPlayingCadenceStep] = useState<number | null>(null);

  // Vista 2: Brújula de los 7 Modos
  const [compassRootId, setCompassRootId] = useState<string>('C');
  const [compassScaleId, setCompassScaleId] = useState<string>('lidio');
  const [compassActiveMidi, setCompassActiveMidi] = useState<number | null>(null);
  const [isPlayingCompassScale, setIsPlayingCompassScale] = useState<boolean>(false);

  // Vista 3: Mapa de Caminos Armónicos
  const [pathType, setPathType] = useState<HarmonicPathViewType>('ii-v-i');
  const [pathTargetIndex, setPathTargetIndex] = useState<number>(0); // 0 = Do Mayor
  const [pathActiveStep, setPathActiveStep] = useState<number | null>(null);
  const [pathDominantMode, setPathDominantMode] = useState<'original' | 'substitute' | null>(null);
  const [selectedPathChord, setSelectedPathChord] = useState<CircleChordItem | null>(null);

  // Datos computados por vista
  const selectedPosition = CIRCLE_POSITIONS[selectedIndex];
  const diatonicFamily = useMemo(
    () => getDiatonicFamily(selectedIndex, selectedQuality, complexity),
    [selectedIndex, selectedQuality, complexity]
  );

  const completeHarmonicField = useMemo(
    () => getCompleteHarmonicField(selectedIndex, harmonicScaleType, complexity),
    [selectedIndex, harmonicScaleType, complexity]
  );

  const compassDetail = useMemo(
    () => getModeCompassDetail(compassRootId, compassScaleId),
    [compassRootId, compassScaleId]
  );

  const harmonicPaths = useMemo(() => getHarmonicPaths(pathTargetIndex), [pathTargetIndex]);

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopAllAudio = () => {
    rhodesEngine.cancelArpeggio();
    setPlayingCadenceStep(null);
    setIsPlayingCompassScale(false);
    setCompassActiveMidi(null);
    setPathActiveStep(null);
  };

  const handleSwitchView = (nextView: CircleStudyView) => {
    if (nextView === activeView) return;
    stopAllAudio();
    setActiveView(nextView);
  };

  // --- Manejadores Vista 1 ---
  const handleSelectSector = (index: number, quality: CircleQuality) => {
    stopAllAudio();
    setSelectedIndex(index);
    setSelectedQuality(quality);
    setSelectedFamilyChordId(null);
    setSelectedHarmonicDegreeIdx(null);

    if (quality === 'mayor') {
      setHarmonicScaleType('mayor');
    } else if (harmonicScaleType === 'mayor') {
      setHarmonicScaleType('menor_natural');
    }

    const fam = getDiatonicFamily(index, quality, complexity);
    const tonic = fam.chords[0];
    if (tonic) {
      void rhodesEngine.playChordBlock(
        tonic.notes.map((n) => n.toneName),
        1.5
      );
    }
  };

  const handleSelectHarmonicScaleType = (nextScale: HarmonicFieldScaleType) => {
    stopAllAudio();
    setSelectedFamilyChordId(null);
    setSelectedHarmonicDegreeIdx(0);

    // Mantener la misma tónica (ej. Do Mayor <-> Do Menor) sincronizada con el círculo
    const currentTonicPc =
      selectedQuality === 'mayor'
        ? selectedPosition.majorPitchClass
        : selectedPosition.minorPitchClass;

    let nextIndex = selectedIndex;
    const nextQuality: CircleQuality = nextScale === 'mayor' ? 'mayor' : 'menor';

    if (nextQuality !== selectedQuality) {
      const matched = CIRCLE_POSITIONS.find((p) =>
        nextQuality === 'mayor'
          ? p.majorPitchClass === currentTonicPc
          : p.minorPitchClass === currentTonicPc
      );
      if (matched) {
        nextIndex = matched.index;
      }
      setSelectedIndex(nextIndex);
      setSelectedQuality(nextQuality);
    }

    setHarmonicScaleType(nextScale);
    const nextField = getCompleteHarmonicField(nextIndex, nextScale, complexity);
    if (nextField.chords[0]) {
      void rhodesEngine.playChordBlock(
        nextField.chords[0].notes.map((n) => n.toneName),
        1.5
      );
    }
  };

  const handleHarmonicDegreeClick = (chord: FullHarmonicDegreeChord) => {
    stopAllAudio();
    setSelectedFamilyChordId(null);
    setSelectedHarmonicDegreeIdx(chord.degreeIndex);
    void rhodesEngine.playChordBlock(
      chord.notes.map((n) => n.toneName),
      1.65
    );
  };

  const handleFamilyChordClick = (chord: CircleChordItem) => {
    stopAllAudio();
    setSelectedHarmonicDegreeIdx(null);
    setSelectedFamilyChordId(chord.id);
    void rhodesEngine.playChordBlock(
      chord.notes.map((n) => n.toneName),
      1.6
    );
  };

  const handleToggleCadence = () => {
    if (playingCadenceStep !== null) {
      stopAllAudio();
      return;
    }
    setSelectedFamilyChordId(null);
    setSelectedHarmonicDegreeIdx(null);
    void rhodesEngine.playChordSequence(
      diatonicFamily.cadence.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      920,
      (stepIdx) => setPlayingCadenceStep(stepIdx),
      () => setPlayingCadenceStep(null)
    );
  };

  const activeClassicChord: CircleChordItem =
    playingCadenceStep !== null
      ? diatonicFamily.cadence[playingCadenceStep] ?? diatonicFamily.chords[0]
      : diatonicFamily.chords.find((c) => c.id === selectedFamilyChordId) ??
        diatonicFamily.chords[0];

  const activeFullHarmonicChord: FullHarmonicDegreeChord | null =
    playingCadenceStep === null && selectedHarmonicDegreeIdx !== null
      ? completeHarmonicField.chords[selectedHarmonicDegreeIdx] ?? null
      : null;

  // --- Manejadores Vista 2 ---
  const handleSelectCompassMode = (scaleId: string, autoPlay = true) => {
    stopAllAudio();
    setCompassScaleId(scaleId);
    if (autoPlay) {
      const detail = getModeCompassDetail(compassRootId, scaleId);
      setIsPlayingCompassScale(true);
      void rhodesEngine.playScaleRun(
        detail.computed.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
        (midi) => setCompassActiveMidi(midi),
        () => {
          setIsPlayingCompassScale(false);
          setCompassActiveMidi(null);
        },
        215
      );
    }
  };

  const handleCompassStep = (delta: -1 | 1) => {
    const nextRank = compassDetail.stepInfo.brightnessRank + delta;
    if (nextRank < 0 || nextRank >= MODE_BRIGHTNESS_ORDER.length) return;
    handleSelectCompassMode(MODE_BRIGHTNESS_ORDER[nextRank].scaleId, true);
  };

  const handlePlayCompassScaleToggle = () => {
    if (isPlayingCompassScale) {
      stopAllAudio();
      return;
    }
    setIsPlayingCompassScale(true);
    void rhodesEngine.playScaleRun(
      compassDetail.computed.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setCompassActiveMidi(midi),
      () => {
        setIsPlayingCompassScale(false);
        setCompassActiveMidi(null);
      },
      225
    );
  };

  const handlePlayCompassChord = () => {
    stopAllAudio();
    void rhodesEngine.playChordBlock(
      compassDetail.chordNotes.map((n) => n.toneName),
      1.65
    );
  };

  // --- Manejadores Vista 3 ---
  const handleSelectPathTargetKey = (index: number) => {
    stopAllAudio();
    setPathTargetIndex(index);
    setSelectedPathChord(null);
    setPathDominantMode(null);
    const nextPaths = getHarmonicPaths(index);
    void rhodesEngine.playChordBlock(
      nextPaths.iiVI[2].notes.map((n) => n.toneName),
      1.4
    );
  };

  const handlePlayPathProgression = (mode: 'original' | 'substitute') => {
    stopAllAudio();
    setSelectedPathChord(null);
    setPathDominantMode(mode);
    const chords = mode === 'original' ? harmonicPaths.iiVI : harmonicPaths.tritoneProgression;

    void rhodesEngine.playChordSequence(
      chords.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      1050,
      (stepIdx) => setPathActiveStep(stepIdx),
      () => setPathActiveStep(null)
    );
  };

  const handleAuditionSinglePathChord = (
    chord: CircleChordItem,
    domMode: 'original' | 'substitute' | null = null
  ) => {
    stopAllAudio();
    setPathDominantMode(domMode);
    setSelectedPathChord(chord);
    void rhodesEngine.playChordBlock(
      chord.notes.map((n) => n.toneName),
      1.65
    );
  };

  const activePathChord: CircleChordItem = (() => {
    if (pathActiveStep !== null) {
      const list =
        pathType === 'tritone' && pathDominantMode === 'substitute'
          ? harmonicPaths.tritoneProgression
          : harmonicPaths.iiVI;
      return list[pathActiveStep] ?? list[0];
    }
    if (selectedPathChord) return selectedPathChord;
    if (pathType === 'tritone') {
      return pathDominantMode === 'substitute'
        ? harmonicPaths.dominantSubstitute
        : harmonicPaths.dominantOriginal;
    }
    return harmonicPaths.iiVI[0];
  })();

  // Notas y título sincronizados para el teclado de 3 octavas (siempre visible en las 3 vistas)
  const pianoSync: { title: string; subtitle: string; notes: VoicedNote[]; activeMidi: number | null } =
    (() => {
      if (activeView === 'clasico') {
        if (activeFullHarmonicChord) {
          return {
            title: `${activeFullHarmonicChord.symbol} (${activeFullHarmonicChord.roman})`,
            subtitle: `${completeHarmonicField.tonicSpanish} · ${activeFullHarmonicChord.qualityLabel} · ${activeFullHarmonicChord.formula}`,
            notes: activeFullHarmonicChord.notes,
            activeMidi: null,
          };
        }
        return {
          title: `${activeClassicChord.symbol} (${activeClassicChord.roman})`,
          subtitle: `${activeClassicChord.roleSpanish} · ${activeClassicChord.formula}`,
          notes: activeClassicChord.notes,
          activeMidi: null,
        };
      }
      if (activeView === 'modos') {
        return {
          title: `${compassDetail.computed.rootSpanish} · ${compassDetail.stepInfo.name}`,
          subtitle: `${compassDetail.stepInfo.brightnessLabel} · ${compassDetail.computed.formulaString}`,
          notes: compassDetail.computed.notes,
          activeMidi: compassActiveMidi,
        };
      }
      return {
        title: `${activePathChord.symbol} (${activePathChord.roman})`,
        subtitle: `${activePathChord.roleSpanish} · ${activePathChord.formula}`,
        notes: activePathChord.notes,
        activeMidi: null,
      };
    })();

  return (
    <div className="space-y-7">
      {/* Encabezado del Modo 4 + Selector de 3 Vistas de Estudio */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Círculo de Quintas y Cuartas Interactivo
            </h1>
            <p className="text-sm sm:text-base text-zinc-400">
              Explora tonalidades, armaduras, el brillo de los 7 modos y las rutas armónicas reales sincronizadas con tu piano.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Vistas de estudio del Círculo de Quintas"
          className="grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'clasico'}
            onClick={() => handleSwitchView('clasico')}
            className={`px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex items-start gap-3 ${
              activeView === 'clasico'
                ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
            }`}
          >
            <RotateCw
              className={`w-5 h-5 mt-0.5 shrink-0 ${
                activeView === 'clasico' ? 'text-[#E5A93B]' : 'text-zinc-500'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-base font-bold leading-snug">1. Círculo Clásico</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Quintas, cuartas, relativos menores y armaduras
              </div>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'modos'}
            onClick={() => handleSwitchView('modos')}
            className={`px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex items-start gap-3 ${
              activeView === 'modos'
                ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
            }`}
          >
            <Compass
              className={`w-5 h-5 mt-0.5 shrink-0 ${
                activeView === 'modos' ? 'text-[#E5A93B]' : 'text-zinc-500'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-base font-bold leading-snug">2. Brújula de los 7 Modos</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Ordenados del más brillante (Lidio) al más oscuro (Locrio)
              </div>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'caminos'}
            onClick={() => handleSwitchView('caminos')}
            className={`px-4 py-3.5 rounded-xl border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex items-start gap-3 ${
              activeView === 'caminos'
                ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                : 'bg-[#13151C] hover:bg-[#191D28] border-[#232734] text-zinc-300'
            }`}
          >
            <GitBranch
              className={`w-5 h-5 mt-0.5 shrink-0 ${
                activeView === 'caminos' ? 'text-[#E5A93B]' : 'text-zinc-500'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-base font-bold leading-snug">3. Mapa de Caminos Armónicos</div>
              <div className="text-xs text-zinc-400 mt-0.5">
                Ruta II – V – I por cuartas y Sustitución Tritonal (180°)
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* ==================== VISTA 1: CÍRCULO CLÁSICO ==================== */}
      {activeView === 'clasico' && (
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
          {/* Interruptor prominente Quintas vs Cuartas */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#1F2330]">
            <div
              role="group"
              aria-label="Dirección de lectura del círculo"
              className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#0B0C10] border border-[#252A38] gap-1"
            >
              <button
                type="button"
                onClick={() => setDirection('quintas')}
                aria-pressed={direction === 'quintas'}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  direction === 'quintas'
                    ? 'bg-[#E5A93B] text-[#0B0C10]'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Círculo de Quintas (Horario · Sostenidos #)
              </button>
              <button
                type="button"
                onClick={() => setDirection('cuartas')}
                aria-pressed={direction === 'cuartas'}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  direction === 'cuartas'
                    ? 'bg-[#38BDF8] text-[#0B0C10]'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Círculo de Cuartas (Antihorario · Bemoles b)
              </button>
            </div>

            <p className="text-sm text-zinc-300 max-w-xl leading-relaxed">
              {direction === 'quintas'
                ? 'Hacia la derecha (sentido horario) avanzamos por quintas justas (+5ª) sumando un sostenido (#) en cada paso.'
                : 'Hacia la izquierda (sentido antihorario) avanzamos por cuartas justas (+4ª) sumando bemoles (b): es la dirección natural de resolución del jazz y las canciones populares.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            {/* Escenario SVG de 3 Anillos */}
            <div className="lg:col-span-7 space-y-3">
              <CircleClassicSvg
                direction={direction}
                selectedIndex={selectedIndex}
                selectedQuality={selectedQuality}
                neighborIndices={diatonicFamily.neighborIndices}
                familyChords={diatonicFamily.chords}
                playingChord={
                  playingCadenceStep !== null ? diatonicFamily.cadence[playingCadenceStep] : null
                }
                onSelectSector={handleSelectSector}
              />
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-zinc-400">
                <span>Anillo exterior: Mayores</span>
                <span aria-hidden="true">·</span>
                <span>Anillo medio: Relativos menores</span>
                <span aria-hidden="true">·</span>
                <span>Anillo interior: Alteraciones</span>
              </div>
            </div>

            {/* Panel Lateral Pedagógico */}
            <div className="lg:col-span-5 space-y-5">
              {/* Encabezado de tonalidad y armadura */}
              <div className="space-y-2 pb-4 border-b border-[#1F2330]">
                <div className="flex flex-wrap items-center gap-x-2 text-xs font-mono text-[#E5A93B]">
                  <span>
                    {selectedQuality === 'mayor' ? 'Tonalidad Mayor' : 'Tonalidad Menor'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-zinc-400">
                    Relativo:{' '}
                    {selectedQuality === 'mayor'
                      ? selectedPosition.minorSpanish
                      : selectedPosition.majorSpanish}
                  </span>
                </div>

                <h2 className="text-3xl font-bold text-white tracking-tight">
                  {selectedQuality === 'mayor'
                    ? `${selectedPosition.majorSpanish} (${selectedPosition.majorLabel})`
                    : `${selectedPosition.minorSpanish} (${selectedPosition.minorLabel})`}
                </h2>

                <div className="pt-1 space-y-1">
                  <div className="text-xs font-medium text-zinc-400">Armadura de clave</div>
                  <div className="text-base font-mono font-semibold text-zinc-100">
                    {selectedPosition.accidentalFull}
                  </div>
                </div>
              </div>

              {/* Interruptor Tríadas vs Séptimas + 6 Acordes Vecinos */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-200">
                    Familia diatónica (6 acordes vecinos)
                  </h3>
                  <div
                    role="group"
                    aria-label="Complejidad de los acordes vecinos"
                    className="inline-flex p-0.5 rounded-lg bg-[#0B0C10] border border-[#252A38]"
                  >
                    <button
                      type="button"
                      onClick={() => setComplexity('triadas')}
                      aria-pressed={complexity === 'triadas'}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        complexity === 'triadas'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Tríadas
                    </button>
                    <button
                      type="button"
                      onClick={() => setComplexity('septimas')}
                      aria-pressed={complexity === 'septimas'}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        complexity === 'septimas'
                          ? 'bg-[#E5A93B] text-[#0B0C10]'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Séptimas
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {diatonicFamily.chords.map((chord) => {
                    const isActive = activeClassicChord.id === chord.id;
                    return (
                      <button
                        key={chord.id}
                        type="button"
                        onClick={() => handleFamilyChordClick(chord)}
                        aria-pressed={isActive}
                        className={`p-3 rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
                          isActive
                            ? 'bg-[#1F2536] border-[#E5A93B]'
                            : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734]'
                        }`}
                      >
                        <div className="text-[11px] font-mono text-[#E5A93B] font-semibold">
                          {chord.roman}
                        </div>
                        <div className="text-lg font-bold text-white leading-tight mt-0.5">
                          {chord.symbol}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {chord.roleSpanish}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Botón Reproducir Cadencia */}
              <div className="pt-3 border-t border-[#1F2330] space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>Cadencia principal</span>
                  <span className="font-mono text-zinc-200">{diatonicFamily.cadenceLabel}</span>
                </div>

                <button
                  type="button"
                  onClick={handleToggleCadence}
                  className={`w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg font-semibold text-base transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    playingCadenceStep !== null
                      ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
                  }`}
                >
                  {playingCadenceStep !== null ? (
                    <>
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Detener Cadencia</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                      <span>Escuchar Cadencia ({diatonicFamily.cadenceLabel})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== CAMPO ARMÓNICO COMPLETO (7 GRADOS) ==================== */}
      {activeView === 'clasico' && (
        <section
          aria-label="Campo Armónico Completo de 7 Grados"
          className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-5"
        >
          {/* Encabezado + Selector de Escala + Interruptor 3 notas / 4 notas */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-[#1F2330]">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Campo Armónico Completo (7 Grados)
              </h2>
              <p className="text-sm text-zinc-400">
                <strong className="text-zinc-200">{completeHarmonicField.tonicSpanish}</strong>
                <span aria-hidden="true"> · </span>
                <span>
                  {complexity === 'triadas'
                    ? 'Acordes de 3 notas (Tríadas)'
                    : 'Acordes de 4 notas (Séptimas)'}
                </span>
                <span aria-hidden="true"> · </span>
                <span>Haz clic en cada grado para escucharlo en el piano Rhodes</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Selector de Escala: Mayor, Menor Natural, Menor Armónica */}
              <div
                role="group"
                aria-label="Escala del campo armónico"
                className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#0B0C10] border border-[#252A38] gap-1"
              >
                {(
                  [
                    { id: 'mayor', label: 'Mayor' },
                    { id: 'menor_natural', label: 'Menor Natural' },
                    { id: 'menor_armonica', label: 'Menor Armónica' },
                  ] as const
                ).map((item) => {
                  const isActive = harmonicScaleType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectHarmonicScaleType(item.id)}
                      aria-pressed={isActive}
                      className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isActive
                          ? 'bg-[#1F2536] text-white border border-[#E5A93B]/60'
                          : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Selector rápido: Tríadas (3 notas) vs 4 Partes / Séptimas (4 notas) */}
              <div
                role="group"
                aria-label="Formato de voces del campo armónico"
                className="inline-flex items-center p-1 rounded-xl bg-[#0B0C10] border border-[#252A38] gap-1"
              >
                <button
                  type="button"
                  onClick={() => {
                    setComplexity('triadas');
                    if (selectedHarmonicDegreeIdx !== null) {
                      const updated = getCompleteHarmonicField(
                        selectedIndex,
                        harmonicScaleType,
                        'triadas'
                      ).chords[selectedHarmonicDegreeIdx];
                      if (updated) {
                        void rhodesEngine.playChordBlock(
                          updated.notes.map((n) => n.toneName),
                          1.6
                        );
                      }
                    }
                  }}
                  aria-pressed={complexity === 'triadas'}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    complexity === 'triadas'
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Tríadas (3 notas)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComplexity('septimas');
                    if (selectedHarmonicDegreeIdx !== null) {
                      const updated = getCompleteHarmonicField(
                        selectedIndex,
                        harmonicScaleType,
                        'septimas'
                      ).chords[selectedHarmonicDegreeIdx];
                      if (updated) {
                        void rhodesEngine.playChordBlock(
                          updated.notes.map((n) => n.toneName),
                          1.6
                        );
                      }
                    }
                  }}
                  aria-pressed={complexity === 'septimas'}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    complexity === 'septimas'
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  4 Partes / Séptimas (4 notas)
                </button>
              </div>
            </div>
          </div>

          {/* Cuadrícula Responsiva de los 7 Grados (1 sola fila en escritorio, adaptable en celular) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {completeHarmonicField.chords.map((chord) => {
              const isSelected = activeFullHarmonicChord?.id === chord.id;
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => handleHarmonicDegreeClick(chord)}
                  aria-pressed={isSelected}
                  className={`relative rounded-xl border-2 px-3 py-3.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] flex flex-col justify-between min-h-[104px] ${
                    ROOT_BUTTON_CLASSES[chord.rootBaseLetter]
                  } ${chord.rootIsAccidental ? HATCH_CLASS[chord.rootBaseLetter] : ''} ${
                    isSelected
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#13151C] -translate-y-0.5 shadow-lg'
                      : 'opacity-95 hover:opacity-100 hover:-translate-y-0.5'
                  }`}
                >
                  <div
                    className={`text-xs font-mono font-bold tracking-tight ${
                      ROOT_BUTTON_SUBTEXT_CLASSES[chord.rootBaseLetter]
                    }`}
                  >
                    {chord.roman}
                  </div>

                  <div className="text-lg sm:text-xl font-extrabold tracking-tight leading-tight mt-1 break-words">
                    {chord.symbol}
                  </div>

                  <div
                    className={`text-[11px] font-medium leading-tight mt-1.5 ${
                      ROOT_BUTTON_SUBTEXT_CLASSES[chord.rootBaseLetter]
                    }`}
                  >
                    {chord.qualityLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Nota Pedagógica */}
          <div className="rounded-lg bg-[#0F1117] border border-[#232838] p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1 text-sm leading-relaxed">
              <div className="font-semibold text-white">Nota Pedagógica</div>
              <p className="text-zinc-300">
                El diagrama circular de arriba resalta los <strong className="text-white">6 acordes estables contiguos</strong> de la tonalidad (tónica, subdominante, dominante y sus relativos mayores o menores), porque comparten la misma armadura y se conectan por quintas justas. En cambio, los acordes <strong className="text-white">disminuidos o aumentados</strong> —como el <span className="font-mono text-[#E5A93B]">vii°</span> (<span className="font-mono text-[#E5A93B]">viim7b5</span> / <span className="font-mono text-[#E5A93B]">viidim7</span>), el <span className="font-mono text-[#E5A93B]">ii°</span> o el <span className="font-mono text-[#E5A93B]">III+</span> (<span className="font-mono text-[#E5A93B]">IIIMaj7#5</span>)— no tienen quinta justa y quedan fuera de ese bloque de 6 vecinos, pero aparecen aquí arriba para completar los <strong className="text-white">7 grados reales</strong> de la escala.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ==================== VISTA 2: BRÚJULA DE LOS 7 MODOS ==================== */}
      {activeView === 'modos' && (
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
          {/* Selector de Nota Raíz para comparar todos los modos sobre la misma tónica */}
          <div className="space-y-2.5 pb-5 border-b border-[#1F2330]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-zinc-200">
                Nota raíz de comparación (escucha cómo se oscurece el color sobre la misma nota)
              </h2>
              <span className="text-xs font-mono text-zinc-400">
                Lidio → Jónico → Mixolidio → Dórico → Eólico → Frigio → Locrio
              </span>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
              {ROOT_OPTIONS.map((root) => {
                const isSelected = root.id === compassRootId;
                return (
                  <button
                    key={root.id}
                    type="button"
                    onClick={() => {
                      stopAllAudio();
                      setCompassRootId(root.id);
                    }}
                    aria-pressed={isSelected}
                    className={`py-2 px-1 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                      isSelected
                        ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                        : 'bg-[#0F1117] hover:bg-[#191D28] border-[#232734] text-zinc-200'
                    }`}
                  >
                    <div className="text-sm font-bold leading-none">{root.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        isSelected ? 'text-[#0B0C10]/80 font-medium' : 'text-zinc-500'
                      }`}
                    >
                      {root.spanish}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            {/* Arco Brújula SVG */}
            <div className="lg:col-span-7 space-y-4">
              <ModeCompassSvg
                selectedScaleId={compassScaleId}
                rootLabel={compassDetail.computed.rootLabel}
                onSelectMode={(id) => handleSelectCompassMode(id, true)}
              />

              {/* Controles paso a paso (Más brillante / Más oscuro) */}
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={compassDetail.stepInfo.brightnessRank === 0}
                  onClick={() => handleCompassStep(-1)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#282E3E] bg-[#0F1117] hover:bg-[#181C27] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4 text-[#FACC15]" aria-hidden="true" />
                  <span>Más brillante</span>
                </button>
                <span className="text-xs font-mono text-zinc-400 tabular-nums px-2">
                  Paso {compassDetail.stepInfo.brightnessRank + 1} / 7
                </span>
                <button
                  type="button"
                  disabled={compassDetail.stepInfo.brightnessRank === 6}
                  onClick={() => handleCompassStep(1)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#282E3E] bg-[#0F1117] hover:bg-[#181C27] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium text-zinc-200 transition-colors cursor-pointer"
                >
                  <span>Más oscuro</span>
                  <ArrowRight className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Panel Explicativo del Modo Seleccionado */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2 pb-4 border-b border-[#1F2330]">
                <div className="text-xs font-mono text-[#E5A93B]">
                  {compassDetail.stepInfo.brightnessLabel} · Nota clave:{' '}
                  {compassDetail.stepInfo.characteristicInterval}
                </div>
                <h2 className="text-3xl font-bold text-white tracking-tight">
                  {compassDetail.computed.rootSpanish} · {compassDetail.stepInfo.name}
                </h2>
                <p className="text-base text-zinc-300 leading-relaxed">
                  {compassDetail.stepInfo.signatureSummary}
                </p>
              </div>

              {/* Qué nota bajó por el círculo de cuartas */}
              <div className="rounded-lg bg-[#0F1117] border border-[#232838] p-4 space-y-1.5">
                <div className="text-xs font-mono text-zinc-400">
                  Movimiento por el círculo de cuartas
                </div>
                <div className="text-base font-semibold text-white">
                  {compassDetail.stepInfo.alterationFromPrev}
                </div>
                {compassDetail.loweredNoteDetail ? (
                  <p className="text-sm text-[#38BDF8] font-medium">
                    En {compassDetail.computed.rootSpanish}: {compassDetail.loweredNoteDetail}
                  </p>
                ) : (
                  <p className="text-sm text-[#FACC15]">
                    Empieza aquí en el punto más luminoso y avanza hacia la derecha bajando una nota por paso.
                  </p>
                )}
              </div>

              {/* Botones de reproducción del modo */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePlayCompassScaleToggle}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg font-semibold text-base transition-colors cursor-pointer whitespace-nowrap ${
                    isPlayingCompassScale
                      ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                      : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
                  }`}
                >
                  {isPlayingCompassScale ? (
                    <>
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Detener Escala</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                      <span>Tocar Escala</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handlePlayCompassChord}
                  className="px-4 py-3.5 rounded-lg bg-[#1B1E28] hover:bg-[#232838] border border-[#2E3445] text-sm font-semibold text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Escuchar Acorde
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==================== VISTA 3: MAPA DE CAMINOS ARMÓNICOS ==================== */}
      {activeView === 'caminos' && (
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
          {/* Subselector de Ruta */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#1F2330]">
            <div
              role="group"
              aria-label="Tipo de camino armónico"
              className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#0B0C10] border border-[#252A38] gap-1"
            >
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setPathType('ii-v-i');
                  setPathDominantMode(null);
                  setSelectedPathChord(null);
                }}
                aria-pressed={pathType === 'ii-v-i'}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  pathType === 'ii-v-i'
                    ? 'bg-[#E5A93B] text-[#0B0C10]'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Ruta II – V – I (Movimiento por Cuartas)
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setPathType('tritone');
                  setPathDominantMode('original');
                  setSelectedPathChord(null);
                }}
                aria-pressed={pathType === 'tritone'}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  pathType === 'tritone'
                    ? 'bg-[#38BDF8] text-[#0B0C10]'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Sustitución Tritonal (El Opuesto a 180°)
              </button>
            </div>

            <span className="text-sm text-zinc-400">
              Haz clic en cualquier tonalidad del círculo para cambiar el destino de la ruta
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            {/* Círculo SVG con Flechas de Camino Armónico */}
            <div className="lg:col-span-7">
              <HarmonicPathsSvg
                pathType={pathType}
                pathData={harmonicPaths}
                activeStepIndex={pathActiveStep}
                activeDominantMode={pathDominantMode}
                onSelectTargetKey={handleSelectPathTargetKey}
              />
            </div>

            {/* Panel Interactivo de la Ruta */}
            <div className="lg:col-span-5 space-y-5">
              {pathType === 'ii-v-i' ? (
                <>
                  <div className="space-y-2 pb-4 border-b border-[#1F2330]">
                    <div className="text-xs font-mono text-[#E5A93B]">
                      Progresión reina del Jazz, Góspel y Pop
                    </div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">
                      II – V – I en {harmonicPaths.targetPosition.majorSpanish}
                    </h2>
                    <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                      Cada acorde salta una cuarta justa en sentido antihorario hacia la tónica, creando el efecto gravitacional de resolución más fuerte de la armonía.
                    </p>
                  </div>

                  {/* 3 Pasos Clicables del II - V - I */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {harmonicPaths.iiVI.map((chord, idx) => {
                      const isCurrent =
                        pathActiveStep === idx ||
                        (pathActiveStep === null && activePathChord.id === chord.id);
                      return (
                        <button
                          key={chord.id}
                          type="button"
                          onClick={() => handleAuditionSinglePathChord(chord, null)}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-[#1F2536] border-[#E5A93B]'
                              : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734]'
                          }`}
                        >
                          <div className="text-xs font-mono text-[#E5A93B] font-semibold">
                            Paso {idx + 1} · {chord.roman}
                          </div>
                          <div className="text-xl font-bold text-white mt-1">{chord.symbol}</div>
                          <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                            {chord.roleSpanish}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayPathProgression('original')}
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10] font-semibold text-base transition-colors cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    <span>
                      Reproducir {harmonicPaths.iiVI.map((c) => c.symbol).join(' → ')}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <div className="space-y-2 pb-4 border-b border-[#1F2330]">
                    <div className="text-xs font-mono text-[#38BDF8]">
                      Secreto de Jazz, Góspel y Pentecostal Moderno
                    </div>
                    <h2 className="text-3xl font-bold text-white tracking-tight">
                      {harmonicPaths.dominantOriginal.symbol} ↔{' '}
                      {harmonicPaths.dominantSubstitute.symbol}
                    </h2>
                    <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                      Dos acordes dominantes ubicados exactamente frente a frente a{' '}
                      <strong className="text-white">180°</strong> en el círculo comparten las mismas dos notas de tensión (el tritono) con sus papeles invertidos (3ª y b7ª), permitiendo descender por semitono hacia la tónica.
                    </p>
                  </div>

                  {/* Tritono compartido */}
                  <div className="rounded-lg bg-[#0F1117] border border-[#232838] p-4 space-y-2">
                    <div className="text-xs font-mono text-zinc-400">
                      Tritono compartido por ambos dominantes
                    </div>
                    <div className="flex flex-wrap items-center gap-5">
                      {harmonicPaths.sharedTritoneNotes.map((n, idx) => (
                        <div key={`${n.midi}-${idx}`} className="inline-flex items-center gap-2">
                          <span
                            className={`w-4 h-4 rounded-[4px] border ${NOTE_DOT_CLASSES[n.baseLetter]} ${
                              n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-base font-bold text-white">
                            {n.displayName} ({n.spanishName})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Comparación directa de ambos dominantes */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleAuditionSinglePathChord(harmonicPaths.dominantOriginal, 'original')
                      }
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        pathDominantMode === 'original' && pathActiveStep === null
                          ? 'bg-[#1F2536] border-[#E5A93B]'
                          : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734]'
                      }`}
                    >
                      <div className="text-xs font-mono text-[#E5A93B]">Dominante Original (V7)</div>
                      <div className="text-2xl font-bold text-white mt-0.5">
                        {harmonicPaths.dominantOriginal.symbol}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">Clic para escuchar</div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleAuditionSinglePathChord(harmonicPaths.dominantSubstitute, 'substitute')
                      }
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        pathDominantMode === 'substitute' && pathActiveStep === null
                          ? 'bg-[#162333] border-[#38BDF8]'
                          : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734]'
                      }`}
                    >
                      <div className="text-xs font-mono text-[#38BDF8]">Opuesto 180° (bII7)</div>
                      <div className="text-2xl font-bold text-white mt-0.5">
                        {harmonicPaths.dominantSubstitute.symbol}
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5">Clic para escuchar</div>
                    </button>
                  </div>

                  {/* Comparación A/B en progresión completa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handlePlayPathProgression('original')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#1B1F2B] hover:bg-[#232838] border border-[#E5A93B]/60 text-sm font-semibold text-white transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current text-[#E5A93B]" aria-hidden="true" />
                      <span>
                        Clásico ({harmonicPaths.iiVI.map((c) => c.symbol).join(' → ')})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePlayPathProgression('substitute')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#38BDF8] hover:bg-[#56C9FA] text-[#0B0C10] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>
                        Tritonal ({harmonicPaths.tritoneProgression.map((c) => c.symbol).join(' → ')})
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ==================== PIANO VISUAL DE 3 OCTAVAS (SIEMPRE VISIBLE Y SINCRONIZADO) ==================== */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-xs font-mono text-[#E5A93B]">Sincronizado con el piano</span>
            <h3 className="text-xl font-bold text-white tracking-tight">{pianoSync.title}</h3>
            <span className="text-sm text-zinc-400">{pianoSync.subtitle}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {pianoSync.notes.slice(0, 7).map((note, idx) => (
              <span key={`${note.midi}-${idx}`} className="inline-flex items-center gap-1.5 text-sm">
                <span
                  className={`w-3 h-3 rounded-[3px] border shrink-0 ${NOTE_DOT_CLASSES[note.baseLetter]} ${
                    note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="font-bold text-zinc-100">{note.displayName}</span>
              </span>
            ))}
          </div>
        </div>

        <PianoKeyboard activeNotes={pianoSync.notes} arpeggioMidi={pianoSync.activeMidi} />

        <ColorLegend />
      </section>
    </div>
  );
}
