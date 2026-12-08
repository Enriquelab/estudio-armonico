import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  GitCompareArrows,
  Play,
  Sliders,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import {
  computeChromaticEnharmony,
  computeIntervalsFromRoot,
  computeMajorCriticalPoints,
  computeMomentaryScaleExamples,
  IntervalId,
  MomentaryScaleId,
} from '../music/harmonyFoundations';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';

interface ScalesChromaticIntervalsTabProps {
  rootId: string;
  onRootChange: (nextRootId: string) => void;
}

type StageFocus =
  | { kind: 'scale'; variant: 'chromatic' | 'major' }
  | { kind: 'semitone'; semitone: number }
  | { kind: 'enharmonic'; pairId: string; side: 'primary' | 'alt' }
  | { kind: 'interval'; intervalId: IntervalId; inverted: boolean }
  | { kind: 'critical-point'; mode: '3-4' | '7-8' | 'tritone' | 'resolve'; step?: 0 | 1 }
  | { kind: 'momentary'; momentId: MomentaryScaleId; view: 'chord' | 'scale' };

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

export function ScalesChromaticIntervalsTab({
  rootId,
  onRootChange,
}: ScalesChromaticIntervalsTabProps) {
  const [focus, setFocus] = useState<StageFocus>({ kind: 'scale', variant: 'chromatic' });
  const [selectedIntervalId, setSelectedIntervalId] = useState<IntervalId>('3M');
  const [selectedMomentId, setSelectedMomentId] = useState<MomentaryScaleId>('ii7-dorico');
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const chromaticData = useMemo(() => computeChromaticEnharmony(rootId), [rootId]);
  const intervals = useMemo(() => computeIntervalsFromRoot(rootId), [rootId]);
  const criticalPoints = useMemo(() => computeMajorCriticalPoints(rootId), [rootId]);
  const momentaryExamples = useMemo(() => computeMomentaryScaleExamples(rootId), [rootId]);

  const activeInterval = useMemo(
    () => intervals.find((iv) => iv.id === selectedIntervalId) ?? intervals[3],
    [intervals, selectedIntervalId]
  );

  const activeMoment = useMemo(
    () => momentaryExamples.find((m) => m.id === selectedMomentId) ?? momentaryExamples[0],
    [momentaryExamples, selectedMomentId]
  );

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopPlayback = () => {
    rhodesEngine.cancelArpeggio();
    setArpeggioMidi(null);
    setIsPlaying(false);
  };

  const playSingleNote = (note: VoicedNote) => {
    stopPlayback();
    void rhodesEngine.playSingleNote(note.toneName, '2n', 0.82);
  };

  const playBlock = (notes: VoicedNote[], duration = 1.65) => {
    stopPlayback();
    void rhodesEngine.playChordBlock(
      notes.map((n) => n.toneName),
      duration
    );
  };

  const playScaleRun = (notes: VoicedNote[], stepMs = 215) => {
    stopPlayback();
    setIsPlaying(true);
    void rhodesEngine.playScaleRun(
      notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => {
        setArpeggioMidi(null);
        setIsPlaying(false);
      },
      stepMs
    );
  };

  const playIntervalMelodic = (first: VoicedNote, second: VoicedNote) => {
    stopPlayback();
    setIsPlaying(true);
    void rhodesEngine.playIntervalPair(
      { midi: first.midi, toneName: first.toneName },
      { midi: second.midi, toneName: second.toneName },
      (midi) => {
        setArpeggioMidi(midi);
        if (midi === null) setIsPlaying(false);
      }
    );
  };

  const playTritoneResolution = () => {
    stopPlayback();
    setIsPlaying(true);
    setFocus({ kind: 'critical-point', mode: 'resolve', step: 0 });
    void rhodesEngine.playChordSequence(
      [
        { toneNames: criticalPoints.tritonePair.map((n) => n.toneName) },
        { toneNames: criticalPoints.resolutionPair.map((n) => n.toneName) },
      ],
      1050,
      (stepIdx) => {
        if (stepIdx === 0 || stepIdx === 1) {
          setFocus({ kind: 'critical-point', mode: 'resolve', step: stepIdx });
        }
      },
      () => {
        setIsPlaying(false);
      }
    );
  };

  const handleSelectRoot = (nextKeyId: string) => {
    stopPlayback();
    onRootChange(nextKeyId);
    const nextChromatic = computeChromaticEnharmony(nextKeyId);
    void rhodesEngine.playSingleNote(nextChromatic.majorScaleNotes[0].toneName, '2n', 0.8);
  };

  const stageDisplay = useMemo((): {
    title: string;
    subtitle: string;
    formulaLabel: string;
    notes: VoicedNote[];
    primaryActionLabel: string;
    onPrimaryAction: () => void;
  } => {
    if (focus.kind === 'scale') {
      if (focus.variant === 'chromatic') {
        return {
          title: `Escala Cromática desde ${chromaticData.keyRoot.label} (${chromaticData.keyRoot.spanish})`,
          subtitle: 'Los 12 semitonos completos en orden, con ortografía adaptada a la tonalidad activa.',
          formulaLabel: '12 semitonos (½ tono entre cada tecla)',
          notes: chromaticData.chromaticScaleNotes,
          primaryActionLabel: 'Tocar Escala Cromática',
          onPrimaryAction: () => playScaleRun(chromaticData.chromaticScaleNotes, 175),
        };
      }
      return {
        title: `Escala Mayor de ${chromaticData.keyRoot.label} (${chromaticData.keyRoot.spanish})`,
        subtitle: chromaticData.spellingRuleNote,
        formulaLabel: chromaticData.majorScaleSpellings.join(' – '),
        notes: chromaticData.majorScaleNotes,
        primaryActionLabel: 'Tocar Escala Mayor',
        onPrimaryAction: () => playScaleRun(chromaticData.majorScaleNotes, 225),
      };
    }

    if (focus.kind === 'semitone') {
      const item = chromaticData.semitones[focus.semitone] ?? chromaticData.semitones[0];
      return {
        title: `${item.primaryNote.displayName} (${item.primaryNote.spanishName})${
          item.altName ? ` · Enarmónico: ${item.altName}` : ''
        }`,
        subtitle: item.isDiatonic
          ? `Grado ${item.diatonicDegree}° diatónico de ${chromaticData.keyRoot.label} Mayor (+${item.semitone} semitonos).`
          : `Nota cromática de paso (+${item.semitone} semitonos desde ${chromaticData.keyRoot.label}).`,
        formulaLabel: item.isDiatonic ? `Grado ${item.diatonicDegree}°` : 'Semitono cromático',
        notes: [item.primaryNote],
        primaryActionLabel: 'Escuchar Nota',
        onPrimaryAction: () => playSingleNote(item.primaryNote),
      };
    }

    if (focus.kind === 'enharmonic') {
      const pair =
        chromaticData.enharmonicPairs.find((p) => p.id === focus.pairId) ??
        chromaticData.enharmonicPairs[0];
      const chosen = focus.side === 'primary' ? pair.primaryNote : pair.altNote;
      const twin = focus.side === 'primary' ? pair.altNote : pair.primaryNote;
      return {
        title: `${chosen.displayName} (${chosen.spanishName}) = ${twin.displayName} (${twin.spanishName})`,
        subtitle: pair.contextNote,
        formulaLabel: 'Misma tecla física y misma frecuencia exacta',
        notes: [chosen],
        primaryActionLabel: 'Escuchar Nota',
        onPrimaryAction: () => playSingleNote(chosen),
      };
    }

    if (focus.kind === 'interval') {
      const iv = intervals.find((item) => item.id === focus.intervalId) ?? activeInterval;
      if (focus.inverted) {
        const [invLow, invHigh] = iv.invertedPairNotes;
        return {
          title: `Inversión de ${iv.nameSpanish} → ${iv.invertedNameSpanish}`,
          subtitle: `${invLow.displayName} → ${invHigh.displayName} · ${iv.invertedRuleSummary}`,
          formulaLabel: `${iv.invertedSemitones} semitonos (Regla del 9)`,
          notes: iv.id === '8J' ? [invLow] : [invLow, invHigh],
          primaryActionLabel: 'Escuchar Invertido',
          onPrimaryAction: () => playIntervalMelodic(invLow, invHigh),
        };
      }
      return {
        title: `${iv.nameSpanish}: ${iv.rootNote.displayName} → ${iv.targetNote.displayName}`,
        subtitle: `${iv.character}${iv.altSpellingLabel ? ` · ${iv.altSpellingLabel}` : ''}`,
        formulaLabel: `${iv.semitones} semitonos · ${iv.tonesLabel}`,
        notes: [iv.rootNote, iv.targetNote],
        primaryActionLabel: 'Escuchar Intervalo',
        onPrimaryAction: () => playIntervalMelodic(iv.rootNote, iv.targetNote),
      };
    }

    if (focus.kind === 'critical-point') {
      if (focus.mode === '3-4') {
        const [n3, n4] = criticalPoints.semitone34;
        return {
          title: `Punto Crítico 3–4: ${criticalPoints.semitone34Label}`,
          subtitle: `Primer semitono diatónico de ${chromaticData.keyRoot.label} Mayor: el 4° grado (${n4.displayName}) siente atracción descendente hacia la 3ª (${n3.displayName}).`,
          formulaLabel: '1 semitono (½ tono) · Atracción 4 → 3',
          notes: [n3, n4],
          primaryActionLabel: 'Escuchar 3–4',
          onPrimaryAction: () => playIntervalMelodic(n3, n4),
        };
      }
      if (focus.mode === '7-8') {
        const [n7, n8] = criticalPoints.semitone78;
        return {
          title: `Punto Crítico 7–8: ${criticalPoints.semitone78Label}`,
          subtitle: `Segundo semitono diatónico de ${chromaticData.keyRoot.label} Mayor: la sensible (${n7.displayName}) empuja medio tono hacia la tónica (${n8.displayName}).`,
          formulaLabel: '1 semitono (½ tono) · Sensible 7 → 8',
          notes: [n7, n8],
          primaryActionLabel: 'Escuchar 7–8',
          onPrimaryAction: () => playIntervalMelodic(n7, n8),
        };
      }
      if (focus.mode === 'tritone') {
        const [n4, n7] = criticalPoints.tritonePair;
        return {
          title: `Tritono Diatónico (4° + 7°): ${n4.displayName} + ${n7.displayName}`,
          subtitle: criticalPoints.tritoneResolutionSummary,
          formulaLabel: '6 semitonos (3 tonos) · Motor de tensión tonal',
          notes: [n4, n7],
          primaryActionLabel: 'Escuchar Tritono',
          onPrimaryAction: () => playBlock([n4, n7], 1.7),
        };
      }
      const isResolved = focus.step === 1;
      const [n4, n7] = criticalPoints.tritonePair;
      const [n3, n8] = criticalPoints.resolutionPair;
      return {
        title: isResolved
          ? `Resolución a 3° + 8°: ${n3.displayName} + ${n8.displayName}`
          : `Tritono (4° + 7°): ${n4.displayName} + ${n7.displayName}`,
        subtitle: criticalPoints.tritoneResolutionSummary,
        formulaLabel: isResolved
          ? `${n4.displayName}↓${n3.displayName} y ${n7.displayName}↑${n8.displayName}`
          : 'Tensión máxima → pide resolver por semitono',
        notes: isResolved ? [n3, n8] : [n4, n7],
        primaryActionLabel: 'Escuchar Resolución',
        onPrimaryAction: () => playTritoneResolution(),
      };
    }

    const moment = momentaryExamples.find((m) => m.id === focus.momentId) ?? activeMoment;
    if (focus.view === 'chord') {
      return {
        title: `Acorde ${moment.chordSymbol} (${moment.roman})`,
        subtitle: `Escala momentánea sugerida: ${moment.momentaryScaleName} · ${moment.contextRole}`,
        formulaLabel: moment.chordNotes.map((n) => n.displayName).join(' – '),
        notes: moment.chordNotes,
        primaryActionLabel: 'Tocar Acorde',
        onPrimaryAction: () => playBlock(moment.chordNotes, 1.75),
      };
    }
    return {
      title: `Escala Momentánea: ${moment.momentaryScaleName}`,
      subtitle: `Sobre ${moment.chordSymbol} (${moment.roman}) · Nota clave: ${moment.characteristicNote}`,
      formulaLabel: moment.formulaLabel,
      notes: moment.scaleNotes,
      primaryActionLabel: 'Tocar Escala Momentánea',
      onPrimaryAction: () => playScaleRun(moment.scaleNotes, 225),
    };
  }, [focus, chromaticData, intervals, activeInterval, criticalPoints, momentaryExamples, activeMoment]);

  return (
    <div className="space-y-6">
      {/* Selector Global de 12 Tonalidades */}
      <section
        aria-label="Selector de tonalidad para escala cromática, intervalos y escala momentánea"
        className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Tonalidad Base (12 tonalidades)
          </h2>
          <span className="text-xs text-zinc-400">
            Recalcula los 12 semitonos, ortografía enarmónica, intervalos, inversiones y escalas momentáneas
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {ROOT_OPTIONS.map((root) => {
            const isSelected = root.id === rootId;
            return (
              <button
                key={root.id}
                type="button"
                onClick={() => handleSelectRoot(root.id)}
                aria-pressed={isSelected}
                className={`rounded-lg px-2 py-2 border text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isSelected
                    ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                    : 'bg-[#0F1117] border-[#252A38] text-zinc-200 hover:border-[#4A536C] hover:bg-[#171B26]'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${NOTE_SWATCH_CLASS[root.baseLetter]} ${
                      root.isAccidental ? HATCH_CLASS[root.baseLetter] : ''
                    }`}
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

      {/* Escenario del Teclado Visual en Vivo */}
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
              onClick={stageDisplay.onPrimaryAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
              <span>{stageDisplay.primaryActionLabel}</span>
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={stopPlayback}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Detener</span>
              </button>
            )}
          </div>
        </div>

        <PianoKeyboard activeNotes={stageDisplay.notes} arpeggioMidi={arpeggioMidi} />

        <ColorLegend />
      </section>

      {/* =================================================================== */}
      {/* BLOQUE 1: ESCALA CROMÁTICA (12 SEMITONOS) Y ENARMONÍA               */}
      {/* =================================================================== */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
              <GitCompareArrows className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Bloque 1 · Escala Cromática (12 Semitonos) y Enarmonía</span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Los 12 Semitonos y su Ortografía en {chromaticData.keyRoot.label} Mayor
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
              {chromaticData.spellingRuleNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setFocus({ kind: 'scale', variant: 'chromatic' });
                playScaleRun(chromaticData.chromaticScaleNotes, 175);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Escala Cromática (12)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFocus({ kind: 'scale', variant: 'major' });
                playScaleRun(chromaticData.majorScaleNotes, 225);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-zinc-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
              <span>Escala Mayor (7)</span>
            </button>
          </div>
        </div>

        {/* Cinta de 12 Semitonos */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-zinc-300 font-semibold">
              Armadura de {chromaticData.keyRoot.label} Mayor:{' '}
              <span className="text-[#E5A93B]">{chromaticData.accidentalSignatureLabel}</span>
            </span>
            <span className="text-zinc-400 font-mono">
              {chromaticData.majorScaleSpellings.join(' – ')}
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-2">
            {chromaticData.semitones.map((item) => {
              const isSelected = focus.kind === 'semitone' && focus.semitone === item.semitone;
              return (
                <button
                  key={item.semitone}
                  type="button"
                  onClick={() => {
                    setFocus({ kind: 'semitone', semitone: item.semitone });
                    playSingleNote(item.primaryNote);
                  }}
                  aria-pressed={isSelected}
                  className={`rounded-xl p-2.5 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isSelected
                      ? 'bg-[#1C2233] border-[#E5A93B]'
                      : item.isDiatonic
                        ? 'bg-[#121622] border-[#2C3347] hover:border-[#4B5675]'
                        : 'bg-[#0C0E14] border-[#1E2230] hover:border-[#373E54]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                        NOTE_SWATCH_CLASS[item.primaryNote.baseLetter]
                      } ${
                        item.primaryNote.isAccidental
                          ? HATCH_CLASS[item.primaryNote.baseLetter]
                          : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`text-[10px] font-mono ${
                        item.isDiatonic ? 'text-[#E5A93B] font-bold' : 'text-zinc-500'
                      }`}
                    >
                      {item.isDiatonic ? `${item.diatonicDegree}°` : `+${item.semitone}`}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white leading-tight">
                    {item.primaryName}
                  </div>
                  <div className="text-[10px] text-zinc-400 leading-snug mt-0.5">
                    {item.primaryNote.spanishName}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 mt-1 border-t border-[#1D212E] pt-1 leading-snug">
                    {item.altName ? `= ${item.altName}` : 'Natural'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparador Auditivo de Enarmonía */}
        <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-3">
          <div className="space-y-0.5">
            <h4 className="text-sm font-bold text-white">
              Comparador Auditivo de Enarmonía (Misma tecla, distinta ortografía)
            </h4>
            <p className="text-xs text-zinc-400">
              Pulsa ambos nombres en cualquier par para comprobar que activan exactamente la misma
              tecla y frecuencia, aunque su escritura cambie según la tonalidad.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {chromaticData.enharmonicPairs.map((pair) => {
              const isPrimaryActive =
                focus.kind === 'enharmonic' &&
                focus.pairId === pair.id &&
                focus.side === 'primary';
              const isAltActive =
                focus.kind === 'enharmonic' && focus.pairId === pair.id && focus.side === 'alt';

              return (
                <div
                  key={pair.id}
                  className={`rounded-lg p-3 border space-y-2 ${
                    pair.isWhiteKeyEnharmonic
                      ? 'bg-[#151824] border-[#E5A93B]/40'
                      : 'bg-[#131620] border-[#252A38]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'enharmonic', pairId: pair.id, side: 'primary' });
                          playSingleNote(pair.primaryNote);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-mono font-bold transition-colors cursor-pointer ${
                          isPrimaryActive
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#1B2030] border-[#31394F] text-white hover:border-[#E5A93B]'
                        }`}
                      >
                        <Volume2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{pair.primaryNote.displayName}</span>
                      </button>

                      <span className="text-xs font-mono text-zinc-500">=</span>

                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'enharmonic', pairId: pair.id, side: 'alt' });
                          playSingleNote(pair.altNote);
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-mono font-bold transition-colors cursor-pointer ${
                          isAltActive
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#1B2030] border-[#31394F] text-white hover:border-[#E5A93B]'
                        }`}
                      >
                        <Volume2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{pair.altNote.displayName}</span>
                      </button>
                    </div>

                    {pair.isWhiteKeyEnharmonic && (
                      <span className="text-[10px] font-semibold text-[#E5A93B]">
                        Tecla blanca
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-zinc-400 leading-relaxed">{pair.contextNote}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOQUE 2: INTERVALOS, CUALIDADES, PUNTOS CRÍTICOS E INVERSIÓN       */}
      {/* =================================================================== */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Sliders className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bloque 2 · Intervalos, Puntos Críticos (3–4 y 7–8) e Inversión</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Distancias desde {chromaticData.keyRoot.label} ({chromaticData.keyRoot.spanish}): de 2ª
            menor a 8ª justa
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400">
            Pulsa cualquier intervalo para ver sus semitonos, tonos, qué pasa al alterarlo ±½ tono,
            sus puntos críticos (marcados con ★) y su inversión exacta por la Regla del 9.
          </p>
        </div>

        {/* Puntos Críticos Diatónicos (3-4 y 7-8) + Tritono como Motor de Resolución */}
        <div className="rounded-xl bg-[#0F1117] border border-[#E5A93B]/35 p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[#E5A93B]">
                Puntos Críticos de la Escala Mayor ({chromaticData.keyRoot.label} Mayor): Semitonos 3–4 y 7–8
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {criticalPoints.tritoneResolutionSummary}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                setFocus({ kind: 'critical-point', mode: '3-4' });
                playIntervalMelodic(criticalPoints.semitone34[0], criticalPoints.semitone34[1]);
              }}
              className={`rounded-lg p-3 border text-left transition-colors cursor-pointer ${
                focus.kind === 'critical-point' && focus.mode === '3-4'
                  ? 'bg-[#1D2334] border-[#E5A93B]'
                  : 'bg-[#141722] border-[#252B3D] hover:border-[#4A536C]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-[#E5A93B]">
                <span>Punto Crítico 3–4</span>
                <span>½ tono</span>
              </div>
              <div className="text-xs font-bold text-white mt-1">
                {criticalPoints.semitone34Label}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                4° tiende a bajar hacia 3°
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFocus({ kind: 'critical-point', mode: '7-8' });
                playIntervalMelodic(criticalPoints.semitone78[0], criticalPoints.semitone78[1]);
              }}
              className={`rounded-lg p-3 border text-left transition-colors cursor-pointer ${
                focus.kind === 'critical-point' && focus.mode === '7-8'
                  ? 'bg-[#1D2334] border-[#E5A93B]'
                  : 'bg-[#141722] border-[#252B3D] hover:border-[#4A536C]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-[#E5A93B]">
                <span>Punto Crítico 7–8</span>
                <span>½ tono</span>
              </div>
              <div className="text-xs font-bold text-white mt-1">
                {criticalPoints.semitone78Label}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Sensible 7° empuja hacia 8°/1°
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setFocus({ kind: 'critical-point', mode: 'tritone' });
                playBlock(criticalPoints.tritonePair, 1.7);
              }}
              className={`rounded-lg p-3 border text-left transition-colors cursor-pointer ${
                focus.kind === 'critical-point' && focus.mode === 'tritone'
                  ? 'bg-[#1D2334] border-[#E5A93B]'
                  : 'bg-[#141722] border-[#252B3D] hover:border-[#4A536C]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-[#E5A93B]">
                <span>Tritono (4° + 7°)</span>
                <span>3 tonos</span>
              </div>
              <div className="text-xs font-bold text-white mt-1">
                {criticalPoints.tritonePair[0].displayName} +{' '}
                {criticalPoints.tritonePair[1].displayName}
              </div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Motor de tensión del dominante
              </div>
            </button>

            <button
              type="button"
              onClick={playTritoneResolution}
              className="rounded-lg p-3 bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-left transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                <span>Resolución Tonal</span>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              </div>
              <div className="text-xs font-extrabold mt-1">
                {criticalPoints.tritonePair[0].displayName}–
                {criticalPoints.tritonePair[1].displayName} →{' '}
                {criticalPoints.resolutionPair[0].displayName}–
                {criticalPoints.resolutionPair[1].displayName}
              </div>
              <div className="text-[11px] font-semibold opacity-85 mt-0.5">
                Escuchar 4–7 resolviendo a 3–8
              </div>
            </button>
          </div>
        </div>

        {/* Cuadrícula de los 12 intervalos */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {intervals.map((iv) => {
            const isSelected = selectedIntervalId === iv.id;
            return (
              <button
                key={iv.id}
                type="button"
                onClick={() => {
                  setSelectedIntervalId(iv.id);
                  setFocus({ kind: 'interval', intervalId: iv.id, inverted: false });
                  playIntervalMelodic(iv.rootNote, iv.targetNote);
                }}
                aria-pressed={isSelected}
                className={`rounded-xl p-3 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isSelected
                    ? 'bg-[#1C2233] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C] hover:bg-[#151923]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-white">
                    {iv.shortLabel}
                    {iv.isCriticalPoint && (
                      <span className="ml-1 text-[#E5A93B]" title="Punto crítico">
                        ★
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] font-mono text-[#E5A93B]">{iv.semitones} st</span>
                </div>
                <div className="text-xs text-zinc-300 mt-0.5 leading-snug">{iv.nameSpanish}</div>
                <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-[#1D212E] text-xs font-mono text-zinc-200">
                  <span
                    className={`w-2 h-2 rounded-[2px] border shrink-0 ${
                      NOTE_SWATCH_CLASS[iv.rootNote.baseLetter]
                    }`}
                    aria-hidden="true"
                  />
                  <span>{iv.rootNote.displayName}</span>
                  <span className="text-zinc-500">→</span>
                  <span
                    className={`w-2 h-2 rounded-[2px] border shrink-0 ${
                      NOTE_SWATCH_CLASS[iv.targetNote.baseLetter]
                    }`}
                    aria-hidden="true"
                  />
                  <span>{iv.targetNote.displayName}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Panel detallado: Cualidad + Punto Crítico + ±½ tono + Inversión */}
        <div className="rounded-xl bg-[#0F1117] border border-[#252A38] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#1E2230]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-bold text-white">
                  {activeInterval.nameSpanish}: {activeInterval.rootNote.displayName} (
                  {activeInterval.rootNote.spanishName}) → {activeInterval.targetNote.displayName} (
                  {activeInterval.targetNote.spanishName})
                </h4>
                <span className="text-xs font-mono text-[#E5A93B]">
                  {activeInterval.semitones} semitonos · {activeInterval.tonesLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300">{activeInterval.character}</p>
              {activeInterval.altSpellingLabel && (
                <p className="text-xs font-mono text-[#F5D08A]">{activeInterval.altSpellingLabel}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFocus({ kind: 'interval', intervalId: activeInterval.id, inverted: false });
                  playIntervalMelodic(activeInterval.rootNote, activeInterval.targetNote);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Melódico</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocus({ kind: 'interval', intervalId: activeInterval.id, inverted: false });
                  playBlock([activeInterval.rootNote, activeInterval.targetNote], 1.7);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>Armónico</span>
              </button>
            </div>
          </div>

          {activeInterval.isCriticalPoint && activeInterval.criticalPointLabel && (
            <div className="flex items-start gap-2.5 rounded-lg bg-[#221A0E] border border-[#E5A93B]/50 p-3 text-xs text-[#F5D08A]">
              <AlertTriangle className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-bold text-white">Punto Crítico: </span>
                {activeInterval.criticalPointLabel}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-[#141722] border border-[#23283A] p-3 space-y-1">
              <span className="font-semibold text-zinc-200">Si bajas ½ tono (−1 semitono)</span>
              <p className="text-zinc-400 leading-relaxed">{activeInterval.alterDownText}</p>
            </div>
            <div className="rounded-lg bg-[#141722] border border-[#23283A] p-3 space-y-1">
              <span className="font-semibold text-zinc-200">Si subes ½ tono (+1 semitono)</span>
              <p className="text-zinc-400 leading-relaxed">{activeInterval.alterUpText}</p>
            </div>
          </div>

          {/* Inversión del Intervalo (Regla del 9 y cambio de cualidad/sonoridad) */}
          <div className="rounded-xl bg-[#131724] border border-[#2D3650] p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <ArrowUpDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Inversión del Intervalo (Regla del 9 y Cambio de Cualidad)</span>
                </div>
                <div className="text-sm font-bold text-white">
                  {activeInterval.nameSpanish} ({activeInterval.semitones} st) se invierte en{' '}
                  <span className="text-[#E5A93B]">{activeInterval.invertedNameSpanish}</span> (
                  {activeInterval.invertedSemitones} st)
                </div>
                <p className="text-xs text-zinc-400">
                  Subimos la nota grave una octava:{' '}
                  <span className="font-mono text-zinc-200">
                    {activeInterval.invertedPairNotes[0].displayName} →{' '}
                    {activeInterval.invertedPairNotes[1].displayName}
                  </span>{' '}
                  · {activeInterval.invertedRuleSummary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setFocus({ kind: 'interval', intervalId: activeInterval.id, inverted: true });
                    playIntervalMelodic(
                      activeInterval.invertedPairNotes[0],
                      activeInterval.invertedPairNotes[1]
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Invertido Melódico</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocus({ kind: 'interval', intervalId: activeInterval.id, inverted: true });
                    playBlock(
                      activeInterval.id === '8J'
                        ? [activeInterval.invertedPairNotes[0]]
                        : [activeInterval.invertedPairNotes[0], activeInterval.invertedPairNotes[1]],
                      1.7
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Invertido Armónico</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2.5 border-t border-[#232B42] text-[11px]">
              <div className="rounded-lg bg-[#0F121D] border border-[#22283C] px-3 py-2">
                <span className="font-semibold text-white">Mayor ↔ Menor:</span>{' '}
                <span className="text-zinc-400">
                  Cambia la sonoridad (ej. 3ªM dulce ↔ 6ªm nostálgica; 2ªm tensa ↔ 7ªM abierta).
                </span>
              </div>
              <div className="rounded-lg bg-[#0F121D] border border-[#22283C] px-3 py-2">
                <span className="font-semibold text-white">Aumentado ↔ Disminuido:</span>{' '}
                <span className="text-zinc-400">
                  El tritono (4ªAum ↔ 5ªDism, 6+6=12 st) mantiene su tensión simétrica al invertirse.
                </span>
              </div>
              <div className="rounded-lg bg-[#0F121D] border border-[#22283C] px-3 py-2">
                <span className="font-semibold text-white">Justo → Justo:</span>{' '}
                <span className="text-zinc-400">
                  4ªJ ↔ 5ªJ y 8ªJ ↔ Unísono conservan su estabilidad consonante (suma siempre 9).
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* BLOQUE 3: ESCALA MOMENTÁNEA (RELACIÓN ACORDE-ESCALA EN CONTEXTO)    */}
      {/* =================================================================== */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bloque 3 · Escala Momentánea (Escala-Acorde en Tiempo Real)</span>
          </div>
          <h3 className="text-lg font-bold text-white">
            Qué Escala Vive sobre Cada Acorde en {chromaticData.keyRoot.label} Mayor
          </h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
            Cada acorde dentro de una progresión activa temporalmente una{' '}
            <strong className="text-zinc-200">escala momentánea</strong> que define sus notas de
            acorde, tensiones limpias y notas de paso — incluso cuando aparece un dominante
            secundario fuera de la tonalidad (como V7/vi).
          </p>
        </div>

        {/* Selector de 5 momentos armónicos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {momentaryExamples.map((m) => {
            const isSelected = selectedMomentId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedMomentId(m.id);
                  setFocus({ kind: 'momentary', momentId: m.id, view: 'scale' });
                  playScaleRun(m.scaleNotes, 215);
                }}
                aria-pressed={isSelected}
                className={`rounded-xl p-3.5 border text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#1C2233] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C] hover:bg-[#151923]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1 text-xs font-mono">
                    <span className="text-[#E5A93B] font-bold">{m.roman}</span>
                    <span className="text-zinc-400">{m.chordSymbol}</span>
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">
                    {m.momentaryScaleName}
                  </div>
                </div>
                <div className="text-[11px] font-mono text-zinc-400 pt-1 border-t border-[#1D212E]">
                  {m.formulaLabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* Ficha del momento seleccionado */}
        <div className="rounded-xl bg-[#0F1117] border border-[#252A38] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#1E2230]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="text-xs font-mono font-bold text-[#E5A93B]">
                  {activeMoment.roman} · {activeMoment.chordSymbol}
                </span>
                <h4 className="text-base font-bold text-white">
                  {activeMoment.momentaryScaleName}
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300">{activeMoment.contextRole}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFocus({ kind: 'momentary', momentId: activeMoment.id, view: 'chord' });
                  playBlock(activeMoment.chordNotes, 1.75);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                <span>Tocar Acorde ({activeMoment.chordSymbol})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocus({ kind: 'momentary', momentId: activeMoment.id, view: 'scale' });
                  playScaleRun(activeMoment.scaleNotes, 220);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Escuchar Escala Momentánea</span>
              </button>
            </div>
          </div>

          {/* Notas de la escala momentánea */}
          <div className="flex flex-wrap items-center gap-2">
            {activeMoment.scaleNotes.slice(0, -1).map((note, idx) => (
              <button
                key={`${note.midi}-${idx}`}
                type="button"
                onClick={() => playSingleNote(note)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161A26] hover:bg-[#1E2436] border border-[#282F42] text-xs font-mono text-zinc-100 transition-colors cursor-pointer"
              >
                <span
                  className={`w-2.5 h-2.5 rounded-[3px] border shrink-0 ${
                    NOTE_SWATCH_CLASS[note.baseLetter]
                  } ${note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''}`}
                  aria-hidden="true"
                />
                <span className="font-bold">{note.displayName}</span>
                <span className="text-[10px] text-zinc-400">({note.degree})</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-[#141722] border border-[#23283A] p-3 space-y-1">
              <span className="font-semibold text-[#E5A93B]">Nota característica</span>
              <p className="text-zinc-300 leading-relaxed">{activeMoment.characteristicNote}</p>
            </div>
            <div className="rounded-lg bg-[#141722] border border-[#23283A] p-3 space-y-1">
              <span className="font-semibold text-zinc-200">Cuidado armónico / Nota de paso</span>
              <p className="text-zinc-400 leading-relaxed">{activeMoment.avoidNoteInfo}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
