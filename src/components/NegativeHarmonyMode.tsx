import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  Ear,
  FlipHorizontal2,
  GraduationCap,
  Music2,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import {
  getNegativeHarmonyForKey,
  MirrorPair,
  NegativeChordVoicing,
  SongMirrorExampleId,
  SongMirrorMode,
} from '../music/negativeHarmony';
import { BaseLetter, NOTE_COLORS, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { ProgressionRhythmToggle } from './ProgressionRhythmToggle';
import { NegativeHarmonyEarQuizzes } from './NegativeHarmonyEarQuizzes';

interface NegativeHarmonyModeProps {
  masterBpm: number;
  onMasterBpmChange: (nextBpm: number) => void;
}

type NegativeTabId = 'mirror' | 'songs' | 'quizzes';

interface ActiveDisplayState {
  title: string;
  subtitle: string;
  polarityTag: 'Positiva' | 'Híbrida' | 'Negativa' | 'Eje Espejo' | 'Modo Oculto';
  formula: string;
  notes: VoicedNote[];
}

const NOTE_SWATCH_CLASS: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
};

const NOTE_HATCH_CLASS: Record<BaseLetter, string> = {
  C: 'accidental-hatch-dark',
  D: 'accidental-hatch-dark',
  E: 'accidental-hatch-light',
  F: 'accidental-hatch-dark',
  G: 'accidental-hatch-dark',
  A: 'accidental-hatch-dark',
  B: 'accidental-hatch-light',
};

const SONG_MODE_LABELS: Record<SongMirrorMode, { button: string; tag: 'Positiva' | 'Híbrida' | 'Negativa' }> = {
  original: { button: 'Original', tag: 'Positiva' },
  hybrid: { button: 'Mezcla Híbrida', tag: 'Híbrida' },
  negative: { button: '100% Negativa', tag: 'Negativa' },
};

export function NegativeHarmonyMode({
  masterBpm,
  onMasterBpmChange,
}: NegativeHarmonyModeProps) {
  const [selectedRootId, setSelectedRootId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<NegativeTabId>('mirror');

  // Song / progression reharmonization state
  const [selectedSongId, setSelectedSongId] = useState<SongMirrorExampleId>('rueda-pop');
  const [songMirrorMode, setSongMirrorMode] = useState<SongMirrorMode>('hybrid');
  const [isLoopPlaying, setIsLoopPlaying] = useState<boolean>(false);
  const [loopStepIndex, setLoopStepIndex] = useState<number>(0);
  const [currentBeat, setCurrentBeat] = useState<number>(0);

  // Interactive selections & audio playback state
  const [selectedConverterId, setSelectedConverterId] = useState<string | null>('v7-ivm6-negative');
  const [selectedMirrorPairId, setSelectedMirrorPairId] = useState<string | null>('3-b3');
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [activeSequenceTag, setActiveSequenceTag] = useState<string | null>(null);
  const [isQuizBlindMode, setIsQuizBlindMode] = useState<boolean>(false);
  const [customDisplay, setCustomDisplay] = useState<ActiveDisplayState | null>(null);

  const keyData = useMemo(() => getNegativeHarmonyForKey(selectedRootId), [selectedRootId]);

  const activeSongExample = useMemo(() => {
    return (
      keyData.songExamples.find((ex) => ex.id === selectedSongId) ?? keyData.songExamples[0]
    );
  }, [keyData, selectedSongId]);

  const activeSongVersion = activeSongExample.versions[songMirrorMode];
  const originalSongVersion = activeSongExample.versions.original;

  const fallbackDisplay: ActiveDisplayState = useMemo(() => {
    const chord = keyData.gravityComparison.negativeDominantChord;
    return {
      title: `${chord.symbol} (= ${keyData.iiHalfDimSymbol})`,
      subtitle: `${chord.roman} · ${chord.roleLabel}`,
      polarityTag: 'Negativa',
      formula: chord.formula,
      notes: chord.notes,
    };
  }, [keyData]);

  const activeDisplay: ActiveDisplayState = useMemo(() => {
    if (isQuizBlindMode) {
      return {
        title: `Modo Auditivo Oculto (${keyData.root.spanish} Mayor)`,
        subtitle:
          'Las notas permanecen ocultas mientras respondes el reto auditivo. Al elegir tu respuesta se revelarán aquí en el teclado.',
        polarityTag: 'Modo Oculto',
        formula: `Eje espejo: ${keyData.axisLower.displayName} | ${keyData.axisUpper.displayName}`,
        notes: [],
      };
    }

    if (isLoopPlaying) {
      const chord = activeSongVersion.chords[loopStepIndex] ?? activeSongVersion.chords[0];
      const isMirroredBar = activeSongVersion.isMirroredStep[loopStepIndex];
      return {
        title: chord.symbol,
        subtitle: `${activeSongExample.shortTitle} · Compás ${loopStepIndex + 1} · ${chord.roman} (${chord.roleLabel})`,
        polarityTag: isMirroredBar ? 'Negativa' : SONG_MODE_LABELS[songMirrorMode].tag,
        formula: chord.formula,
        notes: chord.notes,
      };
    }

    return customDisplay ?? fallbackDisplay;
  }, [
    isQuizBlindMode,
    keyData,
    isLoopPlaying,
    activeSongVersion,
    loopStepIndex,
    activeSongExample.shortTitle,
    songMirrorMode,
    customDisplay,
    fallbackDisplay,
  ]);

  useEffect(() => {
    return () => {
      rhodesEngine.stopStyleLoop();
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopAllPlayback = () => {
    if (isLoopPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsLoopPlaying(false);
      setCurrentBeat(0);
    }
    rhodesEngine.cancelArpeggio();
    setArpeggioMidi(null);
    setActiveSequenceTag(null);
  };

  const handleRootChange = (nextRootId: string) => {
    if (nextRootId === selectedRootId) return;
    stopAllPlayback();
    setSelectedRootId(nextRootId);
    setLoopStepIndex(0);
    setSelectedMirrorPairId('3-b3');
    setSelectedConverterId('v7-ivm6-negative');
    setIsQuizBlindMode(activeTab === 'quizzes');
    setCustomDisplay(null);
  };

  const handleTabChange = (nextTab: NegativeTabId) => {
    if (nextTab === activeTab) return;
    stopAllPlayback();
    setIsQuizBlindMode(nextTab === 'quizzes');
    if (nextTab === 'quizzes') {
      setCustomDisplay(null);
    }
    setActiveTab(nextTab);
  };

  const playChordVoicing = (
    chord: NegativeChordVoicing,
    tag: 'Positiva' | 'Híbrida' | 'Negativa',
    playStyle: 'block' | 'arpeggio' = 'block',
    converterSelectionId: string | null = null
  ) => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    setSelectedMirrorPairId(null);
    setSelectedConverterId(converterSelectionId);
    setCustomDisplay({
      title: chord.secondarySymbol ? `${chord.symbol} (= ${chord.secondarySymbol})` : chord.symbol,
      subtitle: `${chord.roman} · ${chord.roleLabel}`,
      polarityTag: tag,
      formula: chord.formula,
      notes: chord.notes,
    });

    if (playStyle === 'arpeggio') {
      setActiveSequenceTag(`arp-${chord.symbol}`);
      void rhodesEngine.playArpeggio(
        chord.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
        (midi) => setArpeggioMidi(midi),
        () => {
          setArpeggioMidi(null);
          setActiveSequenceTag(null);
        }
      );
    } else {
      void rhodesEngine.playChordBlock(
        chord.notes.map((n) => n.toneName),
        1.75
      );
    }
  };

  const handleMirrorPairClick = (pair: MirrorPair) => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    setSelectedConverterId(null);
    setSelectedMirrorPairId(pair.id);
    setCustomDisplay({
      title: `${pair.positive.displayName} ↔ ${pair.negative.displayName}`,
      subtitle: `Pareja espejo a ${pair.distanceLabel} del eje (${pair.positive.spanishName} ↔ ${pair.negative.spanishName}) · Grados ${pair.positiveDegree} ↔ ${pair.negativeDegree}`,
      polarityTag: 'Eje Espejo',
      formula: `${pair.distanceLabel} · ${pair.positiveDegree} ↔ ${pair.negativeDegree}`,
      notes: [pair.positive.voiced, pair.negative.voiced],
    });
    void rhodesEngine.playIntervalPair(
      { midi: pair.positive.voiced.midi, toneName: pair.positive.voiced.toneName },
      { midi: pair.negative.voiced.midi, toneName: pair.negative.voiced.toneName },
      (midi) => setArpeggioMidi(midi)
    );
  };

  const handleNotePairPreview = (
    leftNote: VoicedNote,
    rightNote: VoicedNote,
    title: string,
    subtitle: string,
    distanceLabel: string
  ) => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    setSelectedConverterId(null);
    setSelectedMirrorPairId(null);
    setCustomDisplay({
      title,
      subtitle,
      polarityTag: 'Eje Espejo',
      formula: distanceLabel,
      notes: [leftNote, rightNote],
    });
    void rhodesEngine.playIntervalPair(
      { midi: leftNote.midi, toneName: leftNote.toneName },
      { midi: rightNote.midi, toneName: rightNote.toneName },
      (midi) => setArpeggioMidi(midi)
    );
  };

  const handleGravityCadenceDemo = (mode: 'positive' | 'negative' | 'half-dim') => {
    stopAllPlayback();
    setIsQuizBlindMode(false);
    setSelectedMirrorPairId(null);

    const { dominantChord, negativeDominantChord, iiHalfDimChord, tonicChord } =
      keyData.gravityComparison;
    const firstChord =
      mode === 'positive'
        ? dominantChord
        : mode === 'negative'
          ? negativeDominantChord
          : iiHalfDimChord;
    const pairChords = [firstChord, tonicChord];
    const seqTag = `gravity-${mode}`;
    setActiveSequenceTag(seqTag);

    void rhodesEngine.playChordSequence(
      pairChords.map((ch) => ({ toneNames: ch.notes.map((n) => n.toneName) })),
      1150,
      (idx) => {
        if (idx === null) return;
        const ch = pairChords[idx];
        setCustomDisplay({
          title: ch.secondarySymbol ? `${ch.symbol} (= ${ch.secondarySymbol})` : ch.symbol,
          subtitle: `${ch.roman} · ${ch.roleLabel}`,
          polarityTag: mode === 'positive' ? 'Positiva' : 'Negativa',
          formula: ch.formula,
          notes: ch.notes,
        });
      },
      () => {
        setActiveSequenceTag(null);
      }
    );
  };

  const buildLoopMeasures = (chords: NegativeChordVoicing[]) => ({
    groovePattern: 'simple' as const,
    measures: chords.map((ch) => ({
      toneNames: ch.notes.map((n) => n.toneName),
    })),
  });

  const handleToggleSongLoop = async () => {
    if (isLoopPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsLoopPlaying(false);
      setCurrentBeat(0);
      return;
    }

    stopAllPlayback();
    setIsQuizBlindMode(false);
    setSelectedMirrorPairId(null);
    setSelectedConverterId(null);
    setIsLoopPlaying(true);
    setLoopStepIndex(0);
    setCurrentBeat(0);

    await rhodesEngine.startProgressionLoop(buildLoopMeasures(activeSongVersion.chords), masterBpm, {
      onStep: (barIndex, beatIndex) => {
        setLoopStepIndex(barIndex);
        setCurrentBeat(beatIndex);
      },
    });
  };

  const handleSongModeSwitch = (nextMode: SongMirrorMode) => {
    if (nextMode === songMirrorMode) return;
    setSongMirrorMode(nextMode);
    const nextVersion = activeSongExample.versions[nextMode];

    if (isLoopPlaying) {
      rhodesEngine.updateProgressionLoop(buildLoopMeasures(nextVersion.chords));
    } else {
      const idx = Math.min(loopStepIndex, nextVersion.chords.length - 1);
      const chord = nextVersion.chords[idx];
      if (chord) {
        playChordVoicing(chord, SONG_MODE_LABELS[nextMode].tag, 'block', null);
      }
    }
  };

  const handleSelectSongExample = (nextId: SongMirrorExampleId) => {
    if (nextId === selectedSongId) return;
    stopAllPlayback();
    setSelectedSongId(nextId);
    setLoopStepIndex(0);
    const nextEx = keyData.songExamples.find((ex) => ex.id === nextId) ?? keyData.songExamples[0];
    const firstChord = nextEx.versions[songMirrorMode].chords[0];
    if (firstChord) {
      playChordVoicing(firstChord, SONG_MODE_LABELS[songMirrorMode].tag, 'block', null);
    }
  };

  const handlePlayHiddenQuizSequence = (
    tag: string,
    chords: { symbol: string; roman: string; notes: VoicedNote[] }[],
    revealOnKeyboard: boolean,
    stepMs = 1150,
    revealedPolarityTag: 'Positiva' | 'Híbrida' | 'Negativa' = 'Negativa'
  ) => {
    stopAllPlayback();
    setIsQuizBlindMode(!revealOnKeyboard);
    setActiveSequenceTag(tag);

    void rhodesEngine.playChordSequence(
      chords.map((c) => ({ toneNames: c.notes.map((n) => n.toneName) })),
      stepMs,
      (idx) => {
        if (revealOnKeyboard && idx !== null && chords[idx]) {
          const ch = chords[idx];
          setCustomDisplay({
            title: `${ch.symbol} (${ch.roman})`,
            subtitle: `Ejercicio Auditivo en ${keyData.root.spanish} Mayor · Paso ${idx + 1} de ${chords.length}`,
            polarityTag: revealedPolarityTag,
            formula: chords.map((x) => x.symbol).join(' → '),
            notes: ch.notes,
          });
        }
      },
      () => {
        setActiveSequenceTag(null);
      }
    );
  };

  const handlePrepareBlindQuestion = () => {
    stopAllPlayback();
    setCustomDisplay(null);
    setIsQuizBlindMode(true);
  };

  const handleStageReplayBlock = () => {
    if (isQuizBlindMode || activeDisplay.notes.length === 0) return;
    stopAllPlayback();
    void rhodesEngine.playChordBlock(
      activeDisplay.notes.map((n) => n.toneName),
      1.75
    );
  };

  const handleStageReplayArpeggio = () => {
    if (isQuizBlindMode || activeDisplay.notes.length === 0) return;
    stopAllPlayback();
    setActiveSequenceTag('stage-arp');
    void rhodesEngine.playArpeggio(
      activeDisplay.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => {
        setArpeggioMidi(null);
        setActiveSequenceTag(null);
      }
    );
  };

  const { dominantChord, negativeDominantChord, iiHalfDimChord, tonicChord } =
    keyData.gravityComparison;

  // Ordered left-to-right mirror ruler:
  // Left side descending from outer (-5.5) to axis (-0.5), then AXIS, then right side ascending (+0.5) to (+5.5)
  const leftRulerPairs = useMemo(
    () => [...keyData.axisDistancePairs].reverse(),
    [keyData.axisDistancePairs]
  );

  return (
    <div className="space-y-6">
      {/* Cabecera y selector global de las 12 tonalidades */}
      <section className="space-y-5 border-b border-[#1D212C] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A93B]">
              Ernst Levy · Jacob Collier · Espejo Armónico en 12 Tonalidades
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Armonía Negativa
            </h1>
            <p className="text-sm text-zinc-400 max-w-3xl leading-relaxed">
              Comprende paso a paso el eje de simetría, las 6 parejas espejo con su distancia
              exacta en semitonos, la inversión de gravedad de V7 hacia ivm6 / iiø7, la
              re-armonización de canciones completas y dos retos auditivos interactivos.
            </p>
          </div>

          <div className="text-xs font-mono text-zinc-400 shrink-0 space-y-1 md:text-right">
            <div>
              Tonalidad activa:{' '}
              <span className="text-white font-semibold">
                {keyData.root.spanish} Mayor ({keyData.root.label})
              </span>
            </div>
            <div>
              Eje de simetría (3.5 st):{' '}
              <span className="text-[#E5A93B] font-semibold">
                {keyData.axisLower.displayName} ({keyData.axisLower.spanishName}) |{' '}
                {keyData.axisUpper.displayName} ({keyData.axisUpper.spanishName})
              </span>
            </div>
          </div>
        </div>

        {/* Selector Global de las 12 Tonalidades */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span className="font-medium text-zinc-300">
              Selector global de las 12 tonalidades
            </span>
            <span>
              El eje espejo, las 6 parejas, los ejemplos de canciones y los retos auditivos se
              recalculan al instante
            </span>
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-2" role="group" aria-label="Tonalidad">
            {ROOT_OPTIONS.map((option) => {
              const isSelected = option.id === selectedRootId;
              const rootBaseLetter = option.label.charAt(0) as BaseLetter;
              const isAcc = option.label.includes('#') || option.label.includes('b');
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleRootChange(option.id)}
                  aria-pressed={isSelected}
                  className={`py-2 px-1.5 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelected
                      ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                      : 'bg-[#13151C] border-[#232734] text-zinc-200 hover:border-[#3A4154] hover:bg-[#181B25]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className={`w-2 h-2 rounded-[2px] border shrink-0 ${NOTE_SWATCH_CLASS[rootBaseLetter]} ${
                        isAcc ? NOTE_HATCH_CLASS[rootBaseLetter] : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold leading-none">{option.label}</span>
                  </div>
                  <div
                    className={`text-[11px] mt-1 leading-none ${
                      isSelected ? 'text-[#0B0C10]/80 font-medium' : 'text-zinc-400'
                    }`}
                  >
                    {option.spanish}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Piano Rhodes / Acústico Sincronizado en Vivo */}
      <section
        aria-label="Piano interactivo sincronizado de Armonía Negativa"
        className="rounded-2xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-lg sm:text-xl font-bold font-mono text-white">
                {activeDisplay.title}
              </span>
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  activeDisplay.polarityTag === 'Negativa'
                    ? 'text-[#E5A93B]'
                    : activeDisplay.polarityTag === 'Híbrida'
                      ? 'text-violet-300'
                      : activeDisplay.polarityTag === 'Eje Espejo'
                        ? 'text-sky-300'
                        : activeDisplay.polarityTag === 'Modo Oculto'
                          ? 'text-amber-300'
                          : 'text-zinc-300'
                }`}
              >
                {activeDisplay.polarityTag}
              </span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">{activeDisplay.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isQuizBlindMode && activeDisplay.notes.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleStageReplayBlock}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1E2B] hover:bg-[#23283A] border border-[#2E354A] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Acorde</span>
                </button>
                <button
                  type="button"
                  onClick={handleStageReplayArpeggio}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1E2B] hover:bg-[#23283A] border border-[#2E354A] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                >
                  <Music2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Arpegiar</span>
                </button>
              </>
            )}
            {(isLoopPlaying || activeSequenceTag !== null) && (
              <button
                type="button"
                onClick={stopAllPlayback}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                <span>Detener</span>
              </button>
            )}
          </div>
        </div>

        {/* Notas activas con sistema oficial de 7 colores (B/Si = #FF80AB) */}
        {!isQuizBlindMode && activeDisplay.notes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeDisplay.notes.map((note) => (
              <span
                key={`${note.midi}-${note.degree}-${note.displayName}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1117] border border-[#252A38] text-xs"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[note.baseLetter]} ${
                    note.isAccidental ? NOTE_HATCH_CLASS[note.baseLetter] : ''
                  } shrink-0`}
                  aria-hidden="true"
                />
                <span className="font-bold font-mono text-white">{note.displayName}</span>
                <span className="text-zinc-300">{note.spanishName}</span>
                <span className="text-zinc-500 font-mono">({note.degree})</span>
              </span>
            ))}
          </div>
        )}

        <PianoKeyboard activeNotes={activeDisplay.notes} arpeggioMidi={arpeggioMidi} />

        <ColorLegend />
      </section>

      {/* Navegación por 3 Capítulos Didácticos */}
      <nav
        aria-label="Secciones de Armonía Negativa"
        className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'mirror'}
          onClick={() => handleTabChange('mirror')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'mirror'
              ? 'bg-[#221D12] border-[#E5A93B] text-white'
              : 'bg-[#13151C] border-[#232734] text-zinc-300 hover:border-[#3A4154] hover:text-white'
          }`}
        >
          <FlipHorizontal2
            className={`w-4 h-4 shrink-0 ${activeTab === 'mirror' ? 'text-[#E5A93B]' : 'text-zinc-400'}`}
            aria-hidden="true"
          />
          <div>
            <div className="text-xs sm:text-sm font-bold">1. El Espejo Armónico</div>
            <div className="text-[11px] text-zinc-400">Eje de 3.5 st, 6 parejas y conversor</div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'songs'}
          onClick={() => handleTabChange('songs')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'songs'
              ? 'bg-[#221D12] border-[#E5A93B] text-white'
              : 'bg-[#13151C] border-[#232734] text-zinc-300 hover:border-[#3A4154] hover:text-white'
          }`}
        >
          <Compass
            className={`w-4 h-4 shrink-0 ${activeTab === 'songs' ? 'text-[#E5A93B]' : 'text-zinc-400'}`}
            aria-hidden="true"
          />
          <div>
            <div className="text-xs sm:text-sm font-bold">2. Polaridad y Canciones</div>
            <div className="text-[11px] text-zinc-400">V7 vs ivm6/iiø7 y 3 progresiones completas</div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quizzes'}
          onClick={() => handleTabChange('quizzes')}
          className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'quizzes'
              ? 'bg-[#221D12] border-[#E5A93B] text-white'
              : 'bg-[#13151C] border-[#232734] text-zinc-300 hover:border-[#3A4154] hover:text-white'
          }`}
        >
          <Ear
            className={`w-4 h-4 shrink-0 ${activeTab === 'quizzes' ? 'text-[#E5A93B]' : 'text-zinc-400'}`}
            aria-hidden="true"
          />
          <div>
            <div className="text-xs sm:text-sm font-bold">3. Ejercicios Auditivos</div>
            <div className="text-[11px] text-zinc-400">Reto 1 (Polaridad) y Reto 2 (4 compases)</div>
          </div>
        </button>
      </nav>

      {/* ==================== TAB 1: EL ESPEJO ARMÓNICO ==================== */}
      {activeTab === 'mirror' && (
        <div className="space-y-6">
          {/* Explicación Visual y Matemática Sencilla del Eje de Simetría */}
          <section
            aria-label="¿Cómo funciona el Espejo Armónico?"
            className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Explicación Visual y Matemática Sencilla</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                ¿Cómo funciona el Espejo Armónico en {keyData.root.spanish} Mayor?
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-4xl">
                {keyData.axisDescription}
              </p>
            </div>

            {/* 3 Pasos Visuales de la Matemática del Espejo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 1 · El Marco 1 – 5
                </div>
                <h3 className="text-sm font-bold text-white">
                  De {keyData.tonicNote.displayName} ({keyData.tonicNote.spanishName}) a{' '}
                  {keyData.fifthNote.displayName} ({keyData.fifthNote.spanishName}) hay 7 semitonos
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  La tónica (<strong className="text-zinc-200">{keyData.tonicNote.displayName}</strong>) y su quinta justa (
                  <strong className="text-zinc-200">{keyData.fifthNote.displayName}</strong>) son los dos pilares que sostienen toda tonalidad. Al reflejarse, la tónica y la quinta simplemente intercambian lugares.
                </p>
              </article>

              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 2 · El Eje Exacto (3.5 st)
                </div>
                <h3 className="text-sm font-bold text-white">
                  Punto medio entre {keyData.axisLower.displayName} (b3) y{' '}
                  {keyData.axisUpper.displayName} (3)
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  La mitad de 7 semitonos es exactamente <strong className="text-white">3.5 semitonos</strong>. Como es un número con medio tono, el espejo no cae sobre ninguna tecla, sino justo en la línea divisoria entre{' '}
                  <strong className="font-mono text-[#E5A93B]">{keyData.axisLower.displayName}</strong> y{' '}
                  <strong className="font-mono text-[#E5A93B]">{keyData.axisUpper.displayName}</strong>.
                </p>
              </article>

              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 3 · Distancia Igual Opuesta
                </div>
                <h3 className="text-sm font-bold text-white">
                  Lo que sube de un lado baja del otro
                </h3>
                {(() => {
                  const leadPair = keyData.mirrorPairs.find((p) => p.id === '7-b6');
                  return (
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      Dos notas son espejos exactos cuando están a la{' '}
                      <strong className="text-white">misma distancia en semitonos del eje</strong>,
                      pero en sentido opuesto: si una está 4.5 semitonos abajo (
                      <span className="font-mono text-zinc-200">
                        {leadPair?.positive.displayName} ({leadPair?.positive.spanishName})
                      </span>
                      ), su reflejo está 4.5 semitonos arriba (
                      <span className="font-mono text-[#E5A93B]">
                        {leadPair?.negative.displayName} ({leadPair?.negative.spanishName})
                      </span>
                      ).
                    </p>
                  );
                })()}
              </article>
            </div>

            {/* Regla Cromática Visual Simétrica alrededor del Eje */}
            <div className="rounded-xl bg-[#0D0F15] border border-[#232838] p-4 sm:p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Mapa Simétrico de Distancias desde el Eje ({keyData.axisLower.displayName} |{' '}
                    {keyData.axisUpper.displayName})
                  </h3>
                  <p className="text-xs text-zinc-400">
                    A la izquierda desciende cromáticamente (−0.5 a −5.5 st) y a la derecha
                    asciende cromáticamente (+0.5 a +5.5 st). Haz clic en cualquier nota para
                    escuchar su pareja espejo.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto pb-1">
                <div className="min-w-[680px] grid grid-cols-[repeat(6,minmax(0,1fr))_auto_repeat(6,minmax(0,1fr))] items-stretch gap-1.5">
                  {/* Lado izquierdo: -5.5 hasta -0.5 */}
                  {leftRulerPairs.map((pair) => {
                    const isSelected = selectedMirrorPairId === pair.id;
                    return (
                      <button
                        key={`ruler-left-${pair.id}`}
                        type="button"
                        onClick={() => handleMirrorPairClick(pair)}
                        className={`rounded-lg p-2 border text-center transition-colors cursor-pointer space-y-1 ${
                          isSelected
                            ? 'bg-[#221D12] border-[#E5A93B]'
                            : 'bg-[#131620] border-[#242938] hover:border-[#4A536C]'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-zinc-400">
                          −{pair.semitonesFromAxis} st
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className={`w-2.5 h-2.5 rounded-[2px] border shrink-0 ${NOTE_SWATCH_CLASS[pair.leftOfAxis.baseLetter]} ${
                              pair.leftOfAxis.isAccidental
                                ? NOTE_HATCH_CLASS[pair.leftOfAxis.baseLetter]
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-bold font-mono text-white">
                            {pair.leftOfAxis.displayName}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          {pair.leftDegree}
                        </div>
                      </button>
                    );
                  })}

                  {/* Línea Central del Eje */}
                  <div className="px-2 py-1.5 rounded-lg bg-[#292010] border border-[#E5A93B] flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#E5A93B]">
                      EJE
                    </span>
                    <span className="text-[10px] font-mono text-amber-200/90 whitespace-nowrap">
                      3.5 st
                    </span>
                  </div>

                  {/* Lado derecho: +0.5 hasta +5.5 */}
                  {keyData.axisDistancePairs.map((pair) => {
                    const isSelected = selectedMirrorPairId === pair.id;
                    return (
                      <button
                        key={`ruler-right-${pair.id}`}
                        type="button"
                        onClick={() => handleMirrorPairClick(pair)}
                        className={`rounded-lg p-2 border text-center transition-colors cursor-pointer space-y-1 ${
                          isSelected
                            ? 'bg-[#221D12] border-[#E5A93B]'
                            : 'bg-[#131620] border-[#242938] hover:border-[#4A536C]'
                        }`}
                      >
                        <div className="text-[10px] font-mono text-zinc-400">
                          +{pair.semitonesFromAxis} st
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className={`w-2.5 h-2.5 rounded-[2px] border shrink-0 ${NOTE_SWATCH_CLASS[pair.rightOfAxis.baseLetter]} ${
                              pair.rightOfAxis.isAccidental
                                ? NOTE_HATCH_CLASS[pair.rightOfAxis.baseLetter]
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-xs font-bold font-mono text-white">
                            {pair.rightOfAxis.displayName}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          {pair.rightDegree}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                <strong className="text-zinc-200">Comprobación rápida en clase:</strong> elige
                cualquier nota, cuenta cuántos semitonos la separan del eje central y avanza esa
                misma cantidad hacia el lado contrario para obtener su nota espejo.
              </p>
            </div>
          </section>

          {/* Tabla Interactiva de las 6 Parejas Espejo + Conversor Rápido de Acordes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Tabla de las 6 Parejas Espejo */}
            <section
              aria-label="Tabla interactiva de las 6 parejas espejo"
              className="lg:col-span-6 rounded-2xl bg-[#13151C] border border-[#232734] p-5 space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white">
                  Tabla Interactiva de las 6 Parejas Espejo en {keyData.root.spanish} Mayor
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Ordenadas desde el centro del eje (±0.5 st) hacia los extremos (±5.5 st). Pulsa
                  cualquier fila para escuchar la pareja e iluminarla en el teclado.
                </p>
              </div>

              <div className="space-y-2.5">
                {keyData.axisDistancePairs.map((pair) => {
                  const isSelected = selectedMirrorPairId === pair.id;
                  return (
                    <button
                      key={`table-${pair.id}`}
                      type="button"
                      onClick={() => handleMirrorPairClick(pair)}
                      aria-pressed={isSelected}
                      className={`w-full rounded-xl p-3.5 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] space-y-2 ${
                        isSelected
                          ? 'bg-[#1F1C14] border-[#E5A93B]'
                          : 'bg-[#0F1117] border-[#222634] hover:border-[#3A4154] hover:bg-[#151822]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[pair.positive.baseLetter]} ${
                                pair.positive.isAccidental
                                  ? NOTE_HATCH_CLASS[pair.positive.baseLetter]
                                  : ''
                              } shrink-0`}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-bold font-mono text-white">
                              {pair.positive.displayName}
                            </span>
                            <span className="text-xs text-zinc-400">
                              ({pair.positive.spanishName})
                            </span>
                          </span>

                          <ArrowLeftRight
                            className="w-3.5 h-3.5 text-[#E5A93B] shrink-0"
                            aria-hidden="true"
                          />

                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[pair.negative.baseLetter]} ${
                                pair.negative.isAccidental
                                  ? NOTE_HATCH_CLASS[pair.negative.baseLetter]
                                  : ''
                              } shrink-0`}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-bold font-mono text-white">
                              {pair.negative.displayName}
                            </span>
                            <span className="text-xs text-zinc-400">
                              ({pair.negative.spanishName})
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-mono">
                          <span className="text-zinc-400">
                            {pair.positiveDegree} ↔ {pair.negativeDegree}
                          </span>
                          <span className="text-[#E5A93B] font-semibold">{pair.distanceLabel}</span>
                          <Volume2 className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{pair.roleSummary}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Conversor de Acordes Positiva <-> Reflejo Negativo */}
            <section
              aria-label="Conversor de acordes positivo y negativo"
              className="lg:col-span-6 rounded-2xl bg-[#13151C] border border-[#232734] p-5 space-y-4"
            >
              <div className="space-y-1">
                <h2 className="text-base font-bold text-white">
                  Conversor de Acordes: Armonía Positiva ↔ Reflejo Negativo
                </h2>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Al reflejar todas las notas de un acorde por la tabla de la izquierda obtienes
                  automáticamente su acorde negativo exacto. Toca cada lado para comparar.
                </p>
              </div>

              <div className="space-y-3">
                {keyData.conversions.map((pair) => {
                  const posId = `${pair.id}-positive`;
                  const negId = `${pair.id}-negative`;
                  const isPosSelected = selectedConverterId === posId && !isLoopPlaying;
                  const isNegSelected = selectedConverterId === negId && !isLoopPlaying;

                  return (
                    <div
                      key={pair.id}
                      className="rounded-xl bg-[#0D0F15] border border-[#202432] p-3 space-y-2.5"
                    >
                      <div className="text-xs font-semibold text-zinc-300">
                        {pair.functionTitle}
                      </div>

                      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
                        <button
                          type="button"
                          onClick={() => playChordVoicing(pair.positive, 'Positiva', 'block', posId)}
                          aria-pressed={isPosSelected}
                          className={`text-left rounded-lg px-3 py-2.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            isPosSelected
                              ? 'bg-[#1B202E] border-[#E5A93B]'
                              : 'bg-[#131620] border-[#252A3A] hover:border-[#3A4154]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-zinc-400">
                              {pair.positive.roman}
                            </span>
                            <span
                              className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.positive.rootLetter]} ${
                                pair.positive.isRootAccidental
                                  ? NOTE_HATCH_CLASS[pair.positive.rootLetter]
                                  : ''
                              } shrink-0`}
                              title={`Fundamental: ${NOTE_COLORS[pair.positive.rootLetter].spanishName}`}
                              aria-hidden="true"
                            />
                          </div>
                          <div className="text-sm sm:text-base font-bold font-mono text-white mt-0.5">
                            {pair.positive.symbol}
                          </div>
                        </button>

                        <div className="flex items-center justify-center px-1" aria-hidden="true">
                          <ArrowLeftRight className="w-4 h-4 text-[#E5A93B]" />
                        </div>

                        <button
                          type="button"
                          onClick={() => playChordVoicing(pair.negative, 'Negativa', 'block', negId)}
                          aria-pressed={isNegSelected}
                          className={`text-left rounded-lg px-3 py-2.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            isNegSelected
                              ? 'bg-[#211C13] border-[#E5A93B]'
                              : 'bg-[#16151B] border-[#2E2D3C] hover:border-[#E5A93B]/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-[#E5A93B]">
                              {pair.negative.roman}
                            </span>
                            <span
                              className={`w-2.5 h-2.5 rounded-[2px] border ${NOTE_SWATCH_CLASS[pair.negative.rootLetter]} ${
                                pair.negative.isRootAccidental
                                  ? NOTE_HATCH_CLASS[pair.negative.rootLetter]
                                  : ''
                              } shrink-0`}
                              title={`Fundamental: ${NOTE_COLORS[pair.negative.rootLetter].spanishName}`}
                              aria-hidden="true"
                            />
                          </div>
                          <div className="text-sm sm:text-base font-bold font-mono text-white mt-0.5">
                            {pair.negative.symbol}
                          </div>
                        </button>
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {pair.pedagogicalNote}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: POLARIDAD Y CANCIONES COMPLETAS ==================== */}
      {activeTab === 'songs' && (
        <div className="space-y-6">
          {/* Polaridad y Gravedad Invertida (V7 -> Imaj7 vs ivm6 / iiø7 -> Imaj7) */}
          <section
            aria-label="Polaridad y Gravedad Invertida"
            className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Enfoque Ernst Levy y Jacob Collier · Polaridad y Gravedad Invertida</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                {dominantChord.symbol} → {tonicChord.symbol} (V7 → Imaj7) frente a{' '}
                {negativeDominantChord.symbol} / {iiHalfDimChord.symbol} → {tonicChord.symbol} (ivm6
                / iiø7 → Imaj7)
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-4xl">
                {keyData.gravityComparison.leadingToneSummary}
              </p>
            </div>

            {/* Tarjetas Comparativas Lado a Lado con Acorde, Arpegiar y Cadencia */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Tarjeta Positiva: V7 -> Imaj7 */}
              <div className="rounded-xl bg-[#0F1117] border border-[#252B3C] p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-wider">
                      Gravedad Positiva (Ascendente)
                    </div>
                    <h3 className="text-lg font-bold font-mono text-white mt-0.5">
                      {dominantChord.symbol} → {tonicChord.symbol}
                    </h3>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      V7 → Imaj7 · Tritono activo:{' '}
                      <strong className="font-mono text-zinc-200">
                        {keyData.gravityComparison.tritonePositiveLabel}
                      </strong>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  La tensión empuja hacia arriba: la sensible asciende medio tono hacia la tónica
                  mientras la 7ª del dominante cae hacia la 3ª mayor, logrando un cierre brillante y
                  directo.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playChordVoicing(dominantChord, 'Positiva', 'block')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1E2B] hover:bg-[#23293B] border border-[#2F364C] text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-zinc-300" aria-hidden="true" />
                    <span>Acorde ({dominantChord.symbol})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playChordVoicing(dominantChord, 'Positiva', 'arpeggio')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1E2B] hover:bg-[#23293B] border border-[#2F364C] text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Music2 className="w-3.5 h-3.5 text-zinc-300" aria-hidden="true" />
                    <span>Arpegiar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGravityCadenceDemo('positive')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#23293A] hover:bg-[#2D354B] border border-[#445070] text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>
                      Cadencia {dominantChord.symbol} → {tonicChord.symbol}
                    </span>
                  </button>
                </div>
              </div>

              {/* Tarjeta Negativa: ivm6 / iiø7 -> Imaj7 */}
              <div className="rounded-xl bg-[#18150E] border border-[#684E1D] p-4 sm:p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                      Gravedad Negativa (Descendente · Espejo)
                    </div>
                    <h3 className="text-lg font-bold font-mono text-white mt-0.5">
                      {negativeDominantChord.symbol} / {iiHalfDimChord.symbol} →{' '}
                      {tonicChord.symbol}
                    </h3>
                    <div className="text-xs text-zinc-300 mt-0.5">
                      ivm6 (= iiø7 en 1ª inversión) · Tritono espejo:{' '}
                      <strong className="font-mono text-[#F5D08A]">
                        {keyData.gravityComparison.tritoneNegativeLabel}
                      </strong>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                  Exactamente las mismas 4 notas en distinta inversión ({negativeDominantChord.symbol}{' '}
                  y {iiHalfDimChord.symbol} comparten las mismas 4 alturas): la tensión cae con
                  suavidad hacia la 5ª de la tónica, creando un reposo cálido, profundo y
                  cinematográfico.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playChordVoicing(negativeDominantChord, 'Negativa', 'block')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#251E11] hover:bg-[#312716] border border-[#745620] text-xs font-semibold text-[#F5D08A] transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                    <span>Acorde ({negativeDominantChord.symbol})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playChordVoicing(negativeDominantChord, 'Negativa', 'arpeggio')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#251E11] hover:bg-[#312716] border border-[#745620] text-xs font-semibold text-[#F5D08A] transition-colors cursor-pointer"
                  >
                    <Music2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                    <span>Arpegiar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGravityCadenceDemo('negative')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-xs font-bold text-[#0B0C10] transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>
                      Cadencia {negativeDominantChord.symbol} → {tonicChord.symbol}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGravityCadenceDemo('half-dim')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1922] hover:bg-[#252432] border border-[#3B3850] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                    <span>
                      Probar como {iiHalfDimChord.symbol} → {tonicChord.symbol}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Análisis Nota a Nota del Reflejo V7 <-> ivm6 / iiø7 */}
            <div className="space-y-3 pt-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Transformación Nota a Nota: cómo {dominantChord.symbol} se convierte en{' '}
                  {negativeDominantChord.symbol} (= {iiHalfDimChord.symbol})
                </h3>
                <p className="text-xs text-zinc-400">
                  Haz clic en cualquier fila para escuchar el par de notas reflejadas e iluminarlas
                  en el teclado.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {keyData.gravityComparison.noteByNote.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() =>
                      handleNotePairPreview(
                        row.positiveNote.voiced,
                        row.negativeNote.voiced,
                        `${row.positiveNote.displayName} ↔ ${row.negativeNote.displayName}`,
                        `${row.positiveChordRole} se refleja en ${row.negativeChordRole}`,
                        row.distanceLabel
                      )
                    }
                    className="rounded-xl bg-[#0F1117] border border-[#232734] hover:border-[#E5A93B] p-4 text-left transition-colors cursor-pointer space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-white">
                          <span
                            className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[row.positiveNote.baseLetter]} ${
                              row.positiveNote.isAccidental
                                ? NOTE_HATCH_CLASS[row.positiveNote.baseLetter]
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                          {row.positiveNote.displayName} ({row.positiveNote.spanishName})
                        </span>
                        <ArrowLeftRight
                          className="w-3.5 h-3.5 text-[#E5A93B] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#F5D08A]">
                          <span
                            className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[row.negativeNote.baseLetter]} ${
                              row.negativeNote.isAccidental
                                ? NOTE_HATCH_CLASS[row.negativeNote.baseLetter]
                                : ''
                            }`}
                            aria-hidden="true"
                          />
                          {row.negativeNote.displayName} ({row.negativeNote.spanishName})
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#E5A93B]">
                        {row.distanceLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-[#141824] p-2.5 space-y-0.5">
                        <div className="font-semibold text-zinc-200">{row.positiveChordRole}</div>
                        <div className="text-zinc-400 leading-relaxed">{row.positiveResolution}</div>
                      </div>
                      <div className="rounded-lg bg-[#1B1810] p-2.5 space-y-0.5">
                        <div className="font-semibold text-[#F5D08A]">{row.negativeChordRole}</div>
                        <div className="text-zinc-300 leading-relaxed">{row.negativeResolution}</div>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">{row.explanation}</p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* De Dos Acordes a una Canción Completa (3 Ejemplos Reproducibles) */}
          <section
            aria-label="De Dos Acordes a una Canción Completa"
            className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-2 border-b border-[#202431] pb-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Re-armonización Completa y Parcial en {keyData.root.spanish} Mayor</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white">
                De Dos Acordes a una Canción Completa (Original · Híbrida · 100% Negativa)
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-4xl">
                Para aplicar la armonía negativa a una canción entera no hace falta reflejar todos
                los compases a la vez. Puedes pasar la progresión completa por el espejo o usar una{' '}
                <strong className="text-white">Mezcla Híbrida</strong> (estilo Jacob Collier),
                espejando solo el final o la segunda mitad para crear sorpresa emocional sin perder
                el centro tonal. Alterna los tres botones incluso mientras está sonando.
              </p>
            </div>

            {/* Selector de los 3 Ejemplos de Progresión / Canción */}
            <div
              className="grid grid-cols-1 md:grid-cols-3 gap-2.5"
              role="tablist"
              aria-label="Seleccionar ejemplo de canción"
            >
              {keyData.songExamples.map((example) => {
                const isSelected = example.id === selectedSongId;
                return (
                  <button
                    key={example.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectSongExample(example.id)}
                    className={`rounded-xl p-3.5 border text-left transition-colors cursor-pointer space-y-1 ${
                      isSelected
                        ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                        : 'bg-[#0F1117] border-[#232734] text-zinc-300 hover:border-[#3A4154]'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold">{example.title}</div>
                    <div className="text-[11px] text-zinc-400 leading-relaxed">
                      {example.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Switch 3-Vías (Original / Mezcla Híbrida / 100% Negativa) + Controles de Audio */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div
                className="grid grid-cols-3 rounded-xl bg-[#0D0F15] border border-[#272C3B] p-1 gap-1 w-full xl:w-auto"
                role="group"
                aria-label="Elegir versión de la progresión"
              >
                {(['original', 'hybrid', 'negative'] as SongMirrorMode[]).map((modeKey) => {
                  const isActive = songMirrorMode === modeKey;
                  const activeStyle =
                    modeKey === 'original'
                      ? 'bg-[#23293A] text-white border border-[#3E4761]'
                      : modeKey === 'hybrid'
                        ? 'bg-[#2C2042] text-violet-100 border border-violet-400/70'
                        : 'bg-[#E5A93B] text-[#0B0C10] border border-[#E5A93B]';
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => handleSongModeSwitch(modeKey)}
                      aria-pressed={isActive}
                      className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? activeStyle
                          : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                      }`}
                    >
                      {SONG_MODE_LABELS[modeKey].button}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isLoopPlaying && (
                  <div
                    className="flex items-center gap-1 text-xs font-mono text-zinc-400"
                    aria-label={`Pulso ${currentBeat + 1} de 4`}
                  >
                    {[0, 1, 2, 3].map((beat) => (
                      <span
                        key={beat}
                        className={`w-5 h-5 rounded flex items-center justify-center text-[11px] font-bold ${
                          currentBeat === beat
                            ? 'bg-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#1A1E29] text-zinc-500'
                        }`}
                      >
                        {beat + 1}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onMasterBpmChange(activeSongExample.defaultBpm)}
                  disabled={masterBpm === activeSongExample.defaultBpm}
                  className={`px-3 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                    masterBpm === activeSongExample.defaultBpm
                      ? 'bg-[#101218] border-[#222634] text-zinc-500 cursor-default'
                      : 'bg-[#161922] border-[#2B3142] text-zinc-300 hover:text-white'
                  }`}
                >
                  {activeSongExample.defaultBpm} BPM sugerido
                </button>

                <button
                  type="button"
                  onClick={handleToggleSongLoop}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isLoopPlaying
                      ? 'bg-[#2A1B1D] border border-[#991B1B] text-red-100 hover:bg-[#3A2225]'
                      : 'bg-[#E5A93B] text-[#0B0C10] hover:bg-[#F0B94D]'
                  }`}
                >
                  {isLoopPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Detener Ciclo</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Reproducir Progresión</span>
                    </>
                  )}
                </button>

                <ProgressionRhythmToggle compact />
              </div>
            </div>

            {/* Explicación de la versión activa */}
            <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">{activeSongVersion.label}</span>
                <span className="text-xs font-mono text-[#E5A93B]">
                  {activeSongVersion.romanFormula}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {activeSongVersion.explanation}
              </p>
              <p className="text-xs text-[#F5D08A] leading-relaxed pt-1">
                {activeSongExample.pedagogicalTip}
              </p>
            </div>

            {/* Tarjetas de Acordes de la Progresión con Inspección Individual */}
            <div
              className={`grid gap-3 ${
                activeSongVersion.chords.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {activeSongVersion.chords.map((chord, idx) => {
                const origChord = originalSongVersion.chords[idx];
                const isMirrored = activeSongVersion.isMirroredStep[idx];
                const isPlagalTonicArrival = songMirrorMode === 'negative' && !isMirrored;
                const isCurrentStep = isLoopPlaying && loopStepIndex === idx;
                return (
                  <div
                    key={`${activeSongExample.id}-${songMirrorMode}-${idx}-${chord.symbol}`}
                    className={`rounded-xl p-4 border transition-all space-y-3 ${
                      isCurrentStep
                        ? 'bg-[#1D2230] border-[#E5A93B] shadow-[0_0_0_1px_rgba(229,169,59,0.28)]'
                        : isMirrored
                          ? 'bg-[#18150F] border-[#5D461C]'
                          : 'bg-[#0F1117] border-[#232734]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-zinc-400">
                        Compás {idx + 1} ·{' '}
                        <span
                          className={
                            isMirrored
                              ? 'text-[#E5A93B] font-semibold'
                              : isPlagalTonicArrival
                                ? 'text-emerald-300 font-semibold'
                                : 'text-zinc-300'
                          }
                        >
                          {isMirrored
                            ? 'Espejado'
                            : isPlagalTonicArrival
                              ? 'Resolución a I'
                              : 'Original'}
                        </span>
                      </span>
                      <span
                        className={`w-3 h-3 rounded-[3px] border ${NOTE_SWATCH_CLASS[chord.rootLetter]} ${
                          chord.isRootAccidental ? NOTE_HATCH_CLASS[chord.rootLetter] : ''
                        } shrink-0`}
                        aria-hidden="true"
                      />
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg font-bold font-mono text-white">
                          {chord.symbol}
                        </span>
                        <span
                          className={`text-xs font-mono ${
                            isMirrored ? 'text-[#E5A93B]' : 'text-zinc-400'
                          }`}
                        >
                          {chord.roman}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        {chord.roleLabel}
                      </div>
                    </div>

                    {origChord && (
                      <div className="text-[11px] text-zinc-400 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                        <span>
                          {isMirrored
                            ? 'Original era:'
                            : isPlagalTonicArrival
                              ? 'Hogar tonal:'
                              : 'Sin cambio:'}
                        </span>
                        <span className="font-mono text-zinc-200 font-semibold">
                          {origChord.symbol} ({origChord.roman})
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setLoopStepIndex(idx);
                          playChordVoicing(
                            chord,
                            isMirrored ? 'Negativa' : 'Positiva',
                            'block',
                            null
                          );
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A1E2B] hover:bg-[#252B3E] border border-[#2D3448] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                        <span>Acorde</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoopStepIndex(idx);
                          playChordVoicing(
                            chord,
                            isMirrored ? 'Negativa' : 'Positiva',
                            'arpeggio',
                            null
                          );
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A1E2B] hover:bg-[#252B3E] border border-[#2D3448] text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                      >
                        <Music2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                        <span>Arpegiar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Guía Práctica en 3 Pasos */}
          <section
            aria-label="Cómo empezar a practicarlo hoy"
            className="rounded-2xl bg-[#13151C] border border-[#232734] p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="w-5 h-5 text-[#E5A93B] shrink-0" aria-hidden="true" />
                <h2 className="text-base sm:text-lg font-bold text-white">
                  Cómo empezar a aplicarlo hoy en tus canciones (3 pasos rápidos)
                </h2>
              </div>

              <button
                type="button"
                onClick={() => handleGravityCadenceDemo('negative')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#191D28] border border-[#2F3548] text-xs font-medium text-zinc-200 hover:border-[#E5A93B] hover:text-white transition-colors self-start sm:self-auto cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>
                  Probar final cinematográfico:{' '}
                  <strong className="font-mono text-[#E5A93B]">
                    {negativeDominantChord.symbol} → {tonicChord.symbol}
                  </strong>
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 1 · El cambio instantáneo
                </div>
                <h3 className="text-sm font-semibold text-white">
                  Reemplaza {dominantChord.symbol} por {negativeDominantChord.symbol} (o{' '}
                  {iiHalfDimChord.symbol})
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  En cualquier canción en {keyData.root.spanish} Mayor, sustituye el dominante{' '}
                  <span className="font-mono text-zinc-200">{dominantChord.symbol}</span> por{' '}
                  <span className="font-mono text-[#E5A93B]">{negativeDominantChord.symbol}</span>{' '}
                  justo antes de volver a{' '}
                  <span className="font-mono text-zinc-200">{tonicChord.symbol}</span>.
                </p>
              </article>

              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 2 · Mezcla Híbrida
                </div>
                <h3 className="text-sm font-semibold text-white">
                  Espeja solo la segunda mitad del coro
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Conserva la melodía original en tu mano derecha y deja los dos primeros compases
                  en armonía positiva; al reflejar únicamente los compases 3 y 4 creas un giro
                  moderno sin desorientar al oyente.
                </p>
              </article>

              <article className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2">
                <div className="text-xs font-mono font-semibold text-[#E5A93B] uppercase tracking-wider">
                  Paso 3 · Entrena tu oído
                </div>
                <h3 className="text-sm font-semibold text-white">
                  Distingue la gravedad en los Retos 1 y 2
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  Pasa a la pestaña de Ejercicios Auditivos y escucha el semitono descendente b6 → 5
                  frente a la sensible ascendente 7 → 1 hasta reconocer ambos colores al instante en
                  cualquier tonalidad.
                </p>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: EJERCICIOS AUDITIVOS (RETO 1 Y RETO 2) ==================== */}
      {activeTab === 'quizzes' && (
        <NegativeHarmonyEarQuizzes
          keyData={keyData}
          isPlayingQuiz={activeSequenceTag === 'quiz-reto1' || activeSequenceTag === 'quiz-reto2'}
          activeQuizTag={activeSequenceTag}
          onPlayHiddenSequence={handlePlayHiddenQuizSequence}
          onInspectChord={(chord, tag) => playChordVoicing(chord, tag, 'block', null)}
          onInspectMirrorPair={handleMirrorPairClick}
          onPrepareBlindQuestion={handlePrepareBlindQuestion}
          onStopPlayback={stopAllPlayback}
        />
      )}
    </div>
  );
}
