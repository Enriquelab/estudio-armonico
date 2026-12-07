import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  GitBranch,
  Layers,
  Music2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import {
  AvoidNoteDemoId,
  BasicSeventhId,
  BasicTriadId,
  ColorSupportQualityId,
  computeAvoidNoteDemos,
  computeColorSupportAnalysis,
  computeExtensionAvailability,
  computeExtensionStack,
  computeHarmonicCliches,
  computeQuartalChords,
  computeSeventhsByThirds,
  computeSingleChordInversions,
  computeSixthsAndSus4,
  computeTriadsByThirds,
  computeVoiceLeadingComparisons,
  ExtensionBaseFamilyId,
  HarmonicClicheId,
  InversionChordKind,
  QuartalChordId,
  SixthSusPresetId,
  UpperExtFlag,
  VoiceLeadingProgressionId,
} from '../music/harmonyFoundations';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';

type FoundationsTabId = 'construction' | 'inversions' | 'sixths-cliches';

type FoundationsFocus =
  | { kind: 'triad'; triadId: BasicTriadId }
  | { kind: 'seventh'; seventhId: BasicSeventhId }
  | { kind: 'quartal'; quartalId: QuartalChordId }
  | { kind: 'extensions'; family: ExtensionBaseFamilyId; activeExts: UpperExtFlag[] }
  | { kind: 'avoid'; demoId: AvoidNoteDemoId; mode: 'clash' | 'clean' }
  | { kind: 'single-inv'; chordKind: InversionChordKind; invIndex: number }
  | {
      kind: 'voice-leading';
      progId: VoiceLeadingProgressionId;
      mode: 'root' | 'inverted';
      stepIndex: number;
    }
  | {
      kind: 'color-support';
      quality: ColorSupportQualityId;
      listenMode: 'full' | 'support' | 'color';
    }
  | { kind: 'sixth-sus'; presetId: SixthSusPresetId }
  | { kind: 'sus-resolve'; variant: 'sus2' | 'sus4'; step: 0 | 1 }
  | { kind: 'cliche'; clicheId: HarmonicClicheId; stepIndex: number };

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

const COLOR_QUALITIES: { id: ColorSupportQualityId; label: string }[] = [
  { id: 'maj7', label: 'Maj7' },
  { id: 'dom7', label: '7 (Dom)' },
  { id: 'min7', label: 'm7' },
  { id: 'm7b5', label: 'm7b5' },
];

export function HarmonicFoundationsLab() {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<FoundationsTabId>('construction');
  const [focus, setFocus] = useState<FoundationsFocus>({ kind: 'triad', triadId: 'major' });

  // Local UI selectors so switching cards keeps clean defaults
  const [extFamily, setExtFamily] = useState<ExtensionBaseFamilyId>('maj7');
  const [extFlags, setExtFlags] = useState<UpperExtFlag[]>(['9']);
  const [invChordKind, setInvChordKind] = useState<InversionChordKind>('seventh');
  const [colorQuality, setColorQuality] = useState<ColorSupportQualityId>('maj7');
  const [colorListenMode, setColorListenMode] = useState<'full' | 'support' | 'color'>('full');

  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [isSequencePlaying, setIsSequencePlaying] = useState<boolean>(false);
  const [activeSeqTag, setActiveSeqTag] = useState<string | null>(null);

  const keyRoot = useMemo(
    () => ROOT_OPTIONS.find((r) => r.id === selectedKeyId) ?? ROOT_OPTIONS[0],
    [selectedKeyId]
  );

  // Derived theory datasets (recalculated live for all 12 keys)
  const triads = useMemo(() => computeTriadsByThirds(selectedKeyId), [selectedKeyId]);
  const sevenths = useMemo(() => computeSeventhsByThirds(selectedKeyId), [selectedKeyId]);
  const quartals = useMemo(() => computeQuartalChords(selectedKeyId), [selectedKeyId]);
  const extStack = useMemo(
    () => computeExtensionStack(selectedKeyId, extFamily, extFlags),
    [selectedKeyId, extFamily, extFlags]
  );
  const extAvailability = useMemo(
    () => computeExtensionAvailability(selectedKeyId, extFamily),
    [selectedKeyId, extFamily]
  );
  const avoidDemos = useMemo(() => computeAvoidNoteDemos(selectedKeyId), [selectedKeyId]);
  const singleInversions = useMemo(
    () => computeSingleChordInversions(selectedKeyId, invChordKind),
    [selectedKeyId, invChordKind]
  );
  const voiceLeadingComparisons = useMemo(
    () => computeVoiceLeadingComparisons(selectedKeyId),
    [selectedKeyId]
  );
  const colorSupport = useMemo(
    () => computeColorSupportAnalysis(selectedKeyId, colorQuality),
    [selectedKeyId, colorQuality]
  );
  const sixthsSus = useMemo(() => computeSixthsAndSus4(selectedKeyId), [selectedKeyId]);
  const cliches = useMemo(() => computeHarmonicCliches(selectedKeyId), [selectedKeyId]);

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  const stopAllPlayback = () => {
    rhodesEngine.cancelArpeggio();
    rhodesEngine.stopStyleLoop();
    setArpeggioMidi(null);
    setIsSequencePlaying(false);
    setActiveSeqTag(null);
  };

  const playChordNotes = (notes: VoicedNote[], durationSec = 1.75) => {
    stopAllPlayback();
    void rhodesEngine.playChordBlock(
      notes.map((n) => n.toneName),
      durationSec
    );
  };

  const arpeggiateNotes = (notes: VoicedNote[]) => {
    stopAllPlayback();
    setIsSequencePlaying(true);
    void rhodesEngine.playArpeggio(
      notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => {
        setArpeggioMidi(null);
        setIsSequencePlaying(false);
      }
    );
  };

  const handleToggleExtFlag = (flag: UpperExtFlag) => {
    let next: UpperExtFlag[] = extFlags.includes(flag)
      ? extFlags.filter((f) => f !== flag)
      : [...extFlags, flag];

    if (flag === '#11' && next.includes('#11')) {
      next = next.filter((f) => f !== '11');
    } else if (flag === '11' && next.includes('11')) {
      next = next.filter((f) => f !== '#11');
    }
    setExtFlags(next);
    setFocus({ kind: 'extensions', family: extFamily, activeExts: next });
    const stack = computeExtensionStack(selectedKeyId, extFamily, next);
    playChordNotes(stack.notes, 1.85);
  };

  const handleSelectExtFamily = (family: ExtensionBaseFamilyId) => {
    const cleanedFlags: UpperExtFlag[] =
      family === 'min7'
        ? extFlags.map((f) => (f === '#11' ? '11' : f))
        : extFlags;
    setExtFamily(family);
    setExtFlags(cleanedFlags);
    setFocus({ kind: 'extensions', family, activeExts: cleanedFlags });
    const stack = computeExtensionStack(selectedKeyId, family, cleanedFlags);
    playChordNotes(stack.notes, 1.85);
  };

  const handlePlayVoiceLeading = (
    progId: VoiceLeadingProgressionId,
    mode: 'root' | 'inverted',
    steps: { notes: VoicedNote[] }[]
  ) => {
    stopAllPlayback();
    setActiveSeqTag(`vl-${progId}-${mode}`);
    setIsSequencePlaying(true);
    void rhodesEngine.playChordSequence(
      steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      1050,
      (stepIdx) => {
        if (stepIdx !== null) {
          setFocus({ kind: 'voice-leading', progId, mode, stepIndex: stepIdx });
        }
      },
      () => {
        setIsSequencePlaying(false);
        setActiveSeqTag(null);
      }
    );
  };

  const handlePlaySusResolution = (variant: 'sus2' | 'sus4') => {
    stopAllPlayback();
    const pair =
      variant === 'sus2'
        ? {
            first: sixthsSus.sus2ResolutionPair.sus2Notes,
            second: sixthsSus.sus2ResolutionPair.majorNotes,
          }
        : {
            first: sixthsSus.sus4ResolutionPair.sus4Notes,
            second: sixthsSus.sus4ResolutionPair.majorNotes,
          };

    setActiveSeqTag(`resolve-${variant}`);
    setIsSequencePlaying(true);
    setFocus({ kind: 'sus-resolve', variant, step: 0 });

    void rhodesEngine.playChordSequence(
      [
        { toneNames: pair.first.map((n) => n.toneName) },
        { toneNames: pair.second.map((n) => n.toneName) },
      ],
      1150,
      (stepIdx) => {
        if (stepIdx === 0 || stepIdx === 1) {
          setFocus({ kind: 'sus-resolve', variant, step: stepIdx });
        }
      },
      () => {
        setIsSequencePlaying(false);
        setActiveSeqTag(null);
      }
    );
  };

  const handlePlayCliche = (clicheId: HarmonicClicheId) => {
    const target = cliches.find((c) => c.id === clicheId);
    if (!target) return;
    stopAllPlayback();
    setActiveSeqTag(`cliche-${clicheId}`);
    setIsSequencePlaying(true);
    setFocus({ kind: 'cliche', clicheId, stepIndex: 0 });

    void rhodesEngine.playChordSequence(
      target.steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      1000,
      (stepIdx) => {
        if (stepIdx !== null) {
          setFocus({ kind: 'cliche', clicheId, stepIndex: stepIdx });
        }
      },
      () => {
        setIsSequencePlaying(false);
        setActiveSeqTag(null);
      }
    );
  };

  const handleSwitchTab = (nextTab: FoundationsTabId) => {
    stopAllPlayback();
    setActiveTab(nextTab);
    if (nextTab === 'construction') {
      setFocus({ kind: 'triad', triadId: 'major' });
    } else if (nextTab === 'inversions') {
      setFocus({ kind: 'single-inv', chordKind: invChordKind, invIndex: 0 });
    } else {
      setFocus({ kind: 'sixth-sus', presetId: '6' });
    }
  };

  const handleSelectKey = (nextKeyId: string) => {
    stopAllPlayback();
    setSelectedKeyId(nextKeyId);

    // Audition current selection immediately in the new key
    if (focus.kind === 'triad') {
      const list = computeTriadsByThirds(nextKeyId);
      const item = list.find((t) => t.id === focus.triadId) ?? list[0];
      void rhodesEngine.playChordBlock(item.notes.map((n) => n.toneName), 1.55);
    } else if (focus.kind === 'seventh') {
      const list = computeSeventhsByThirds(nextKeyId);
      const item = list.find((s) => s.id === focus.seventhId) ?? list[0];
      void rhodesEngine.playChordBlock(item.notes.map((n) => n.toneName), 1.55);
    } else if (focus.kind === 'quartal') {
      const list = computeQuartalChords(nextKeyId);
      const item = list.find((q) => q.id === focus.quartalId) ?? list[0];
      void rhodesEngine.playChordBlock(item.notes.map((n) => n.toneName), 1.65);
    } else if (focus.kind === 'extensions') {
      const st = computeExtensionStack(nextKeyId, focus.family, focus.activeExts);
      void rhodesEngine.playChordBlock(st.notes.map((n) => n.toneName), 1.65);
    } else if (focus.kind === 'avoid') {
      const list = computeAvoidNoteDemos(nextKeyId);
      const item = list.find((a) => a.id === focus.demoId) ?? list[0];
      const notes = focus.mode === 'clash' ? item.clashNotes : item.cleanNotes;
      void rhodesEngine.playChordBlock(notes.map((n) => n.toneName), 1.65);
    } else if (focus.kind === 'single-inv') {
      const cards = computeSingleChordInversions(nextKeyId, focus.chordKind);
      const card = cards[Math.min(focus.invIndex, cards.length - 1)] ?? cards[0];
      void rhodesEngine.playChordBlock(card.notes.map((n) => n.toneName), 1.55);
    } else if (focus.kind === 'color-support') {
      const cs = computeColorSupportAnalysis(nextKeyId, focus.quality);
      const notes =
        focus.listenMode === 'support'
          ? cs.supportNotes
          : focus.listenMode === 'color'
            ? cs.colorNotes
            : cs.fullNotes;
      void rhodesEngine.playChordBlock(notes.map((n) => n.toneName), 1.55);
    } else if (focus.kind === 'cliche') {
      const list = computeHarmonicCliches(nextKeyId);
      const item = list.find((c) => c.id === focus.clicheId) ?? list[0];
      const st = item.steps[focus.stepIndex] ?? item.steps[0];
      void rhodesEngine.playChordBlock(st.notes.map((n) => n.toneName), 1.55);
    } else if (focus.kind === 'voice-leading') {
      const list = computeVoiceLeadingComparisons(nextKeyId);
      const prog = list.find((p) => p.id === focus.progId) ?? list[0];
      const steps = focus.mode === 'root' ? prog.rootPositionSteps : prog.invertedSteps;
      const st = steps[0];
      setFocus({ kind: 'voice-leading', progId: prog.id, mode: focus.mode, stepIndex: 0 });
      if (st) {
        void rhodesEngine.playChordBlock(st.notes.map((n) => n.toneName), 1.55);
      }
    } else if (focus.kind === 'sus-resolve') {
      const s = computeSixthsAndSus4(nextKeyId);
      const notes =
        focus.variant === 'sus2'
          ? s.sus2ResolutionPair.sus2Notes
          : s.sus4ResolutionPair.sus4Notes;
      setFocus({ kind: 'sus-resolve', variant: focus.variant, step: 0 });
      void rhodesEngine.playChordBlock(notes.map((n) => n.toneName), 1.55);
    } else {
      const s = computeSixthsAndSus4(nextKeyId);
      const card =
        focus.kind === 'sixth-sus'
          ? s.cards.find((c) => c.id === focus.presetId) ?? s.cards[0]
          : s.cards[0];
      void rhodesEngine.playChordBlock(card.notes.map((n) => n.toneName), 1.55);
    }
  };

  // Unified stage display for the Piano Keyboard
  const stageDisplay = useMemo((): {
    title: string;
    subtitle: string;
    formulaLabel: string;
    notes: VoicedNote[];
  } => {
    if (focus.kind === 'triad') {
      const t = triads.find((x) => x.id === focus.triadId) ?? triads[0];
      return {
        title: `${t.symbol} · Tríada ${t.label}`,
        subtitle: `${t.thirdStackFormula} · ${t.explanation}`,
        formulaLabel: t.degreeFormula,
        notes: t.notes,
      };
    }

    if (focus.kind === 'seventh') {
      const s = sevenths.find((x) => x.id === focus.seventhId) ?? sevenths[0];
      return {
        title: `${s.symbol} · Acorde de 7ª (${s.label})`,
        subtitle: `${s.thirdStackFormula} · ${s.explanation}`,
        formulaLabel: s.degreeFormula,
        notes: s.notes,
      };
    }

    if (focus.kind === 'quartal') {
      const q = quartals.find((x) => x.id === focus.quartalId) ?? quartals[0];
      return {
        title: `${q.symbol} · ${q.label}`,
        subtitle: `${q.intervalStack} · ${q.explanation}`,
        formulaLabel: q.degreeFormula,
        notes: q.notes,
      };
    }

    if (focus.kind === 'extensions') {
      const st = computeExtensionStack(selectedKeyId, focus.family, focus.activeExts);
      return {
        title: `${st.symbol} · Origen de Extensiones`,
        subtitle: `${st.familyLabel} con apilamiento de terceras superiores en 3 octavas`,
        formulaLabel: st.formula,
        notes: st.notes,
      };
    }

    if (focus.kind === 'avoid') {
      const d = avoidDemos.find((x) => x.id === focus.demoId) ?? avoidDemos[0];
      const isClash = focus.mode === 'clash';
      return {
        title: isClash
          ? `${d.title} · Con Nota a Evitar (${d.avoidLabel})`
          : `${d.title} · Tensión Limpia (${d.cleanLabel})`,
        subtitle: isClash ? d.whyClash : d.solutionTip,
        formulaLabel: isClash ? 'Choque b9 (evitar como reposo)' : 'Solución limpia',
        notes: isClash ? d.clashNotes : d.cleanNotes,
      };
    }

    if (focus.kind === 'single-inv') {
      const cards = computeSingleChordInversions(selectedKeyId, focus.chordKind);
      const card = cards[Math.min(focus.invIndex, cards.length - 1)] ?? cards[0];
      return {
        title: `${card.symbol} (${card.label})`,
        subtitle: card.tip,
        formulaLabel: `Bajo: ${card.bassNote.displayName} (${card.bassDegree}) · ${card.voiceOrderLabel}`,
        notes: card.notes,
      };
    }

    if (focus.kind === 'voice-leading') {
      const prog =
        voiceLeadingComparisons.find((p) => p.id === focus.progId) ?? voiceLeadingComparisons[0];
      const steps = focus.mode === 'root' ? prog.rootPositionSteps : prog.invertedSteps;
      const st = steps[focus.stepIndex] ?? steps[0];
      return {
        title: `${st.symbol} (${st.roman})`,
        subtitle: `${
          focus.mode === 'root'
            ? 'Estado Fundamental (saltos en bloque)'
            : 'Con Inversiones (enlace suave)'
        } · ${prog.romanSummary}`,
        formulaLabel:
          st.commonTonesFromPrev.length > 0
            ? `Notas fijas: ${st.commonTonesFromPrev.join(', ')} · Δ ${st.semitonesMovedFromPrev} st`
            : st.inversionTag,
        notes: st.notes,
      };
    }

    if (focus.kind === 'color-support') {
      const cs = computeColorSupportAnalysis(selectedKeyId, focus.quality);
      const notes =
        focus.listenMode === 'support'
          ? cs.supportNotes
          : focus.listenMode === 'color'
            ? cs.colorNotes
            : cs.fullNotes;
      const tag =
        focus.listenMode === 'support'
          ? 'Solo Soporte (1ª + 5ª)'
          : focus.listenMode === 'color'
            ? 'Solo Color (3ª + 7ª)'
            : 'Acorde Completo (Soporte + Color)';
      return {
        title: `${cs.symbol} · ${tag}`,
        subtitle: cs.summary,
        formulaLabel: notes.map((n) => `${n.displayName} (${n.degree})`).join(' · '),
        notes,
      };
    }

    if (focus.kind === 'sus-resolve') {
      if (focus.variant === 'sus2') {
        const pair = sixthsSus.sus2ResolutionPair;
        const isRes = focus.step === 1;
        return {
          title: isRes
            ? `${pair.majorSymbol} · Resolución a la 3ª Mayor`
            : `${pair.sus2Symbol} · Suspensión en 2ª Mayor`,
          subtitle: pair.explanation,
          formulaLabel: isRes ? '1 - 3 - 5 (Reposo)' : '1 - 2 - 5 (Apertura aérea)',
          notes: isRes ? pair.majorNotes : pair.sus2Notes,
        };
      }
      const pair = sixthsSus.sus4ResolutionPair;
      const isRes = focus.step === 1;
      return {
        title: isRes
          ? `${pair.majorSymbol} · Resolución a la 3ª Mayor`
          : `${pair.sus4Symbol} · Suspensión en 4ª Justa`,
        subtitle: pair.explanation,
        formulaLabel: isRes ? '1 - 3 - 5 (Reposo)' : '1 - 4 - 5 (Expectativa)',
        notes: isRes ? pair.majorNotes : pair.sus4Notes,
      };
    }

    if (focus.kind === 'cliche') {
      const cl = cliches.find((c) => c.id === focus.clicheId) ?? cliches[0];
      const st = cl.steps[focus.stepIndex] ?? cl.steps[0];
      return {
        title: `${st.symbol} · ${cl.title}`,
        subtitle: `${cl.movingLineSummary} · Paso ${focus.stepIndex + 1} de ${cl.steps.length}: ${st.movingVoiceLabel}`,
        formulaLabel: cl.formulaSummary,
        notes: st.notes,
      };
    }

    const card = sixthsSus.cards.find((c) => c.id === focus.presetId) ?? sixthsSus.cards[0];
    return {
      title: `${card.symbol} · ${card.label}`,
      subtitle: `${card.description} ${card.colorTip}`,
      formulaLabel: card.formula,
      notes: card.notes,
    };
  }, [
    focus,
    selectedKeyId,
    triads,
    sevenths,
    quartals,
    avoidDemos,
    voiceLeadingComparisons,
    sixthsSus,
    cliches,
  ]);

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Encabezado */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5A93B]">
            Enrique Labariega Academy · Fundamentos Armónicos
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Fundamentos: Construcción, Inversiones, Color y Clichés
          </h1>
          <p className="text-sm text-zinc-400 max-w-3xl">
            Construye acordes por terceras y cuartas, descubre el origen de las extensiones (9ª,
            11ª/#11, 13ª) y notas a evitar, domina las inversiones con diagonal, distingue color
            (3ª/7ª) vs. soporte (1/5), y escucha acordes 6/m6, sus2/sus4 y clichés armónicos.
          </p>
        </div>

        <div className="text-xs font-mono text-zinc-400 shrink-0">
          Tonalidad activa:{' '}
          <span className="text-[#E5A93B] font-semibold">
            {keyRoot.label} ({keyRoot.spanish})
          </span>
        </div>
      </section>

      {/* Selector Global de 12 Tonalidades */}
      <section
        aria-label="Selector global de tonalidad en Fundamentos"
        className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Selector Global de Tonalidad (12 tonalidades)
          </h2>
          <span className="text-xs text-zinc-400">
            Transpone en tiempo real acordes por terceras/cuartas, extensiones, inversiones, color vs. soporte, 6/m6, sus2/sus4 y clichés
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

      {/* Escenario del Piano en Vivo */}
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tocar Acorde</span>
            </button>
            <button
              type="button"
              onClick={() => arpeggiateNotes(stageDisplay.notes)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1E2B] hover:bg-[#23293A] border border-[#2D3448] text-zinc-100 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
              <span>Arpegiar</span>
            </button>
            {isSequencePlaying && (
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

        {/* Notas iluminadas */}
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
                <span className="text-zinc-500"> ({n.degree})</span>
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

      {/* Navegación interna de Fundamentos (3 pestañas claras) */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-2 p-1.5 rounded-xl bg-[#13151C] border border-[#232734]"
        role="tablist"
        aria-label="Secciones de Fundamentos"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'construction'}
          onClick={() => handleSwitchTab('construction')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'construction'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">1. Terceras, Cuartas, Extensiones y Evitar</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'inversions'}
          onClick={() => handleSwitchTab('inversions')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'inversions'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">2. Inversiones (/Bajo) y Color vs. Soporte</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sixths-cliches'}
          onClick={() => handleSwitchTab('sixths-cliches')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'sixths-cliches'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">3. Acordes 6/m6, sus2/sus4 y Clichés</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: CONSTRUCCIÓN (TERCERAS, CUARTAS, EXTENSIONES Y EVITAR)       */}
      {/* =================================================================== */}
      {activeTab === 'construction' && (
        <div className="space-y-6">
          {/* A. Construcción por Terceras (Tríadas y 7mas) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Construcción Tradicional por Terceras</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Tríadas y Acordes de 7ª sobre {keyRoot.label} ({keyRoot.spanish})
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400">
                Apilar terceras (saltando una nota diatónica cada vez) forma las tríadas y, al sumar
                una tercera más sobre la 5ª, nacen los acordes de 7ª.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-zinc-300">Tríadas básicas (3 notas)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {triads.map((t) => {
                  const isSelected = focus.kind === 'triad' && focus.triadId === t.id;
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                        isSelected
                          ? 'bg-[#1C2233] border-[#E5A93B]'
                          : 'bg-[#0F1117] border-[#222634]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'triad', triadId: t.id as BasicTriadId });
                          playChordNotes(t.notes, 1.7);
                        }}
                        className="text-left space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-base font-bold text-white">{t.symbol}</span>
                          <span className="text-[11px] font-mono text-[#E5A93B]">
                            {t.degreeFormula}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-300">
                          {t.thirdStackFormula}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed">{t.explanation}</p>
                      </button>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-[#1D212E]">
                        <button
                          type="button"
                          onClick={() => {
                            setFocus({ kind: 'triad', triadId: t.id as BasicTriadId });
                            playChordNotes(t.notes, 1.7);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-[#1A1F2E] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                          <span>Acorde</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFocus({ kind: 'triad', triadId: t.id as BasicTriadId });
                            arpeggiateNotes(t.notes);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-[#141722] hover:bg-[#23293A] border border-[#282F42] text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                          <span>Arpegio</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-zinc-300">Acordes de 7ª (4 notas)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {sevenths.map((s) => {
                  const isSelected = focus.kind === 'seventh' && focus.seventhId === s.id;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 transition-all ${
                        isSelected
                          ? 'bg-[#1C2233] border-[#E5A93B]'
                          : 'bg-[#0F1117] border-[#222634]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'seventh', seventhId: s.id as BasicSeventhId });
                          playChordNotes(s.notes, 1.75);
                        }}
                        className="text-left space-y-1.5 cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-base font-bold text-white">{s.symbol}</span>
                          <span className="text-[11px] font-mono text-[#E5A93B]">
                            {s.degreeFormula}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-zinc-300">
                          {s.thirdStackFormula}
                        </div>
                        <p className="text-[11px] text-zinc-400 leading-relaxed">{s.explanation}</p>
                      </button>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-[#1D212E]">
                        <button
                          type="button"
                          onClick={() => {
                            setFocus({ kind: 'seventh', seventhId: s.id as BasicSeventhId });
                            playChordNotes(s.notes, 1.75);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-[#1A1F2E] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" aria-hidden="true" />
                          <span>Acorde</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setFocus({ kind: 'seventh', seventhId: s.id as BasicSeventhId });
                            arpeggiateNotes(s.notes);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-md bg-[#141722] hover:bg-[#23293A] border border-[#282F42] text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                          <span>Arpegio</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* B. Construcción por Cuartas (Armonía Cuartal) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Music2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Construcción por Cuartas (Armonía Cuartal)</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Voicings Modernos por Cuartas sobre {keyRoot.label} ({keyRoot.spanish})
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
                En lugar de apilar terceras, la armonía cuartal apila intervalos de 4ª justa (5
                semitonos) o 4ª aumentada, logrando un sonido abierto, modal y cinematográfico.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {quartals.map((q) => {
                const isSelected = focus.kind === 'quartal' && focus.quartalId === q.id;
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-[#1C2233] border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#222634]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFocus({ kind: 'quartal', quartalId: q.id });
                        playChordNotes(q.notes, 1.85);
                      }}
                      className="text-left space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-white">{q.label}</span>
                        <span className="text-[11px] font-mono text-[#E5A93B]">
                          {q.degreeFormula}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-zinc-300">
                        {q.symbol} · {q.intervalStack}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{q.explanation}</p>
                      <p className="text-[11px] text-zinc-500 pt-1 border-t border-[#1D212E]">
                        Uso: {q.useCase}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'quartal', quartalId: q.id });
                          playChordNotes(q.notes, 1.85);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Acorde</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'quartal', quartalId: q.id });
                          arpeggiateNotes(q.notes);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-zinc-100 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                        <span>Arpegio</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* C. Origen de Extensiones (9ª, 11ª/#11, 13ª) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Origen de Extensiones en la Octava Superior</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  De 2ª, 4ª y 6ª a 9ª, 11ª (#11) y 13ª →{' '}
                  <span className="text-[#E5A93B]">{extStack.symbol}</span>
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Al seguir apilando terceras más allá de la 7ª aparecen la 9ª (2ª+8va), la 11ª/#11
                  (4ª+8va) y la 13ª (6ª+8va).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['maj7', 'dom7', 'min7'] as ExtensionBaseFamilyId[]).map((fam) => {
                  const isSelected = extFamily === fam;
                  const label = fam === 'maj7' ? 'Maj7' : fam === 'dom7' ? '7 (Dom)' : 'm7';
                  return (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => handleSelectExtFamily(fam)}
                      aria-pressed={isSelected}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                          : 'bg-[#0F1117] border-[#282F42] text-zinc-300 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {extAvailability.map((item) => {
                const isActive = extFlags.includes(item.flag);
                const isAvoid = item.status === 'avoid';
                return (
                  <button
                    key={item.flag}
                    type="button"
                    onClick={() => handleToggleExtFlag(item.flag)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? isAvoid
                          ? 'bg-[#2C1418] border-[#EF4444] text-red-200'
                          : 'bg-[#251E11] border-[#E5A93B] text-[#F5D08A]'
                        : 'bg-[#0F1117] border-[#252A38] text-zinc-300 hover:border-[#4A536C]'
                    }`}
                  >
                    <span className="font-mono font-bold">
                      +{item.flag} ({item.note.displayName})
                    </span>
                    <span className="text-[11px] opacity-80">({item.originLabel})</span>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        isAvoid
                          ? 'bg-red-500/15 text-red-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {isAvoid ? 'A evitar' : 'Disponible'}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setFocus({ kind: 'extensions', family: extFamily, activeExts: extFlags });
                  playChordNotes(extStack.notes, 1.9);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer ml-auto"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Escuchar {extStack.symbol}</span>
              </button>
            </div>

            {/* Mapa Claro: Tensiones Disponibles vs. Notas a Evitar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {extAvailability.map((item) => {
                const isAvoid = item.status === 'avoid';
                const isActive = extFlags.includes(item.flag);
                return (
                  <button
                    key={`avail-${item.flag}`}
                    type="button"
                    onClick={() => handleToggleExtFlag(item.flag)}
                    className={`rounded-lg p-3 border text-left transition-colors cursor-pointer space-y-1.5 ${
                      isAvoid
                        ? isActive
                          ? 'bg-[#241215] border-[#EF4444]'
                          : 'bg-[#130E10] border-[#3F1D22] hover:border-[#7F1D1D]'
                        : isActive
                          ? 'bg-[#17221D] border-[#22C55E]'
                          : 'bg-[#0F1117] border-[#222634] hover:border-[#2E4D3B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-white">
                        {item.flag}ª · {item.note.displayName} ({item.note.spanishName})
                      </span>
                      <span
                        className={`text-[10px] font-semibold ${
                          isAvoid ? 'text-red-300' : 'text-emerald-300'
                        }`}
                      >
                        {isAvoid ? 'Nota a evitar' : 'Disponible'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{item.reason}</p>
                  </button>
                );
              })}
            </div>

            {extStack.clashWarning && (
              <div className="flex items-start gap-2.5 rounded-lg bg-[#221A0E] border border-[#E5A93B]/50 p-3 text-xs text-[#F5D08A]">
                <AlertTriangle className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{extStack.clashWarning}</span>
              </div>
            )}
          </section>

          {/* D. Notas a Evitar ("Avoid Notes") */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Notas a Evitar ("Avoid Notes") vs. Tensiones Limpias</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Por qué Ciertas Notas Chocan (Intervalo de 9ª Menor) y Cómo Resolverlas
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
                Una nota a evitar está a medio tono por encima de una nota estructural del acorde
                (generando un choque b9). Compara en audio la diferencia directa en{' '}
                <strong className="text-zinc-200">{keyRoot.label}</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {avoidDemos.map((demo) => {
                const isClashActive =
                  focus.kind === 'avoid' && focus.demoId === demo.id && focus.mode === 'clash';
                const isCleanActive =
                  focus.kind === 'avoid' && focus.demoId === demo.id && focus.mode === 'clean';
                return (
                  <div
                    key={demo.id}
                    className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-white">{demo.title}</h4>
                        <span className="text-xs font-mono text-[#E5A93B]">
                          {demo.chordContext}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{demo.whyClash}</p>
                      <p className="text-xs text-emerald-300/90 leading-relaxed pt-2 border-t border-[#1D212E]">
                        <strong className="text-emerald-300">Solución:</strong> {demo.solutionTip}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'avoid', demoId: demo.id, mode: 'clash' });
                          playChordNotes(demo.clashNotes, 1.8);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          isClashActive
                            ? 'bg-[#7F1D1D] border-[#EF4444] text-white'
                            : 'bg-[#1D1214] hover:bg-[#2C161A] border-[#4B2025] text-red-200'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="leading-snug text-center">Evitar: {demo.avoidLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'avoid', demoId: demo.id, mode: 'clean' });
                          playChordNotes(demo.cleanNotes, 1.8);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          isCleanActive
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                            : 'bg-[#11221A] hover:bg-[#173024] border-[#214B36] text-emerald-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="leading-snug text-center">Limpia: {demo.cleanLabel}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: INVERSIONES CON DIAGONAL (/BAJO) Y COLOR VS. SOPORTE         */}
      {/* =================================================================== */}
      {activeTab === 'inversions' && (
        <div className="space-y-6">
          {/* A. Inversiones con Diagonal (/Bajo) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Inversiones y Cifrado con Diagonal (/Bajo)</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Fundamental, 1ª, 2ª y 3ª Inversión en {keyRoot.label} ({keyRoot.spanish})
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  La nota después de la diagonal indica qué grado va en el bajo. Mismas notas del
                  acorde, distinto peso y conducción melódica.
                </p>
              </div>

              <div className="inline-flex items-center p-1 rounded-lg bg-[#0F1117] border border-[#252A38] shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setInvChordKind('triad');
                    setFocus({ kind: 'single-inv', chordKind: 'triad', invIndex: 0 });
                    const cards = computeSingleChordInversions(selectedKeyId, 'triad');
                    playChordNotes(cards[0].notes, 1.7);
                  }}
                  aria-pressed={invChordKind === 'triad'}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    invChordKind === 'triad'
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Tríada (3 notas)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvChordKind('seventh');
                    setFocus({ kind: 'single-inv', chordKind: 'seventh', invIndex: 0 });
                    const cards = computeSingleChordInversions(selectedKeyId, 'seventh');
                    playChordNotes(cards[0].notes, 1.7);
                  }}
                  aria-pressed={invChordKind === 'seventh'}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    invChordKind === 'seventh'
                      ? 'bg-[#E5A93B] text-[#0B0C10]'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Cuatríada Maj7 (4 notas)
                </button>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                singleInversions.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
              } gap-3`}
            >
              {singleInversions.map((card) => {
                const isSelected =
                  focus.kind === 'single-inv' &&
                  focus.chordKind === invChordKind &&
                  focus.invIndex === card.inversionIndex;
                return (
                  <button
                    key={card.inversionIndex}
                    type="button"
                    onClick={() => {
                      setFocus({
                        kind: 'single-inv',
                        chordKind: invChordKind,
                        invIndex: card.inversionIndex,
                      });
                      playChordNotes(card.notes, 1.75);
                    }}
                    aria-pressed={isSelected}
                    className={`rounded-xl p-4 border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#1C2233] border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-mono text-[#E5A93B]">{card.label}</span>
                        <span className="text-[11px] font-mono text-zinc-400">
                          Bajo: {card.bassDegree}ª
                        </span>
                      </div>
                      <div className="text-lg font-bold text-white">{card.symbol}</div>
                      <div className="text-[11px] font-mono text-zinc-300">
                        {card.voiceOrderLabel}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed pt-1">{card.tip}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Conducción de Voces: I-IV-V-I y ii7-V7-Imaj7 */}
            <div className="space-y-4 pt-3 border-t border-[#1E2230]">
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-white">
                  Demostración Auditiva: Cómo las Inversiones Suavizan los Enlaces
                </h4>
                <p className="text-xs text-zinc-400">
                  Compara en {keyRoot.label} Mayor el salto en bloque (Fundamental) contra el enlace
                  suave con inversiones en ambas cadencias.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {voiceLeadingComparisons.map((prog) => {
                  const isRootPlaying = activeSeqTag === `vl-${prog.id}-root`;
                  const isInvPlaying = activeSeqTag === `vl-${prog.id}-inverted`;
                  return (
                    <div
                      key={prog.id}
                      className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <div className="text-xs font-mono text-[#E5A93B]">{prog.romanSummary}</div>
                          <h5 className="text-sm font-bold text-white">{prog.title}</h5>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-300">
                          {prog.totalRootMovement} st → {prog.totalInvertedMovement} st
                        </span>
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {prog.summaryHighlight}
                      </p>

                      {/* Secuencias paso a paso */}
                      <div className="space-y-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-zinc-500 w-24 shrink-0">Fundamental:</span>
                          {prog.rootPositionSteps.map((st, idx) => {
                            const lit =
                              focus.kind === 'voice-leading' &&
                              focus.progId === prog.id &&
                              focus.mode === 'root' &&
                              focus.stepIndex === idx;
                            return (
                              <button
                                key={`r-${idx}`}
                                type="button"
                                onClick={() => {
                                  setFocus({
                                    kind: 'voice-leading',
                                    progId: prog.id,
                                    mode: 'root',
                                    stepIndex: idx,
                                  });
                                  playChordNotes(st.notes, 1.5);
                                }}
                                className={`px-2 py-1 rounded border font-mono cursor-pointer transition-colors ${
                                  lit
                                    ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                                    : 'bg-[#161923] border-[#262C3C] text-zinc-200 hover:border-[#4A536C]'
                                }`}
                              >
                                {st.symbol}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[#E5A93B] w-24 shrink-0 font-semibold">
                            Con Inversiones:
                          </span>
                          {prog.invertedSteps.map((st, idx) => {
                            const lit =
                              focus.kind === 'voice-leading' &&
                              focus.progId === prog.id &&
                              focus.mode === 'inverted' &&
                              focus.stepIndex === idx;
                            return (
                              <button
                                key={`i-${idx}`}
                                type="button"
                                onClick={() => {
                                  setFocus({
                                    kind: 'voice-leading',
                                    progId: prog.id,
                                    mode: 'inverted',
                                    stepIndex: idx,
                                  });
                                  playChordNotes(st.notes, 1.5);
                                }}
                                className={`px-2 py-1 rounded border font-mono cursor-pointer transition-colors ${
                                  lit
                                    ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                                    : 'bg-[#171C29] border-[#E5A93B]/45 text-[#F5D08A] hover:border-[#E5A93B]'
                                }`}
                              >
                                {st.symbol}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handlePlayVoiceLeading(prog.id, 'root', prog.rootPositionSteps)
                          }
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            isRootPlaying
                              ? 'bg-[#252C40] border-[#E5A93B] text-white'
                              : 'bg-[#1A1F2E] hover:bg-[#23293A] border-[#2D3448] text-zinc-200'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                          <span>Fundamental</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handlePlayVoiceLeading(prog.id, 'inverted', prog.invertedSteps)
                          }
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                            isInvPlaying
                              ? 'bg-[#F0B94D] text-[#0B0C10]'
                              : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Con Inversiones</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* B. Color (3ª/7ª) vs. Soporte (1ª/5ª) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Notas de Color (3ª y 7ª) vs. Notas de Soporte (1ª y 5ª)</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Anatomía de {colorSupport.symbol}: Qué Define el Emocionante Color del Acorde
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">{colorSupport.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_QUALITIES.map((q) => {
                  const isSelected = colorQuality === q.id;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setColorQuality(q.id);
                        setFocus({
                          kind: 'color-support',
                          quality: q.id,
                          listenMode: colorListenMode,
                        });
                        const nextCS = computeColorSupportAnalysis(selectedKeyId, q.id);
                        const notes =
                          colorListenMode === 'support'
                            ? nextCS.supportNotes
                            : colorListenMode === 'color'
                              ? nextCS.colorNotes
                              : nextCS.fullNotes;
                        playChordNotes(notes, 1.75);
                      }}
                      aria-pressed={isSelected}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                          : 'bg-[#0F1117] border-[#282F42] text-zinc-300 hover:text-white'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Tarjeta Soporte (1ª y 5ª) */}
              <div
                className={`rounded-xl p-4 border space-y-3 ${
                  focus.kind === 'color-support' && focus.listenMode === 'support'
                    ? 'bg-[#1A1F2D] border-[#64748B]'
                    : 'bg-[#0F1117] border-[#222634]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-zinc-200">
                    Notas de Soporte (Raíz 1ª + 5ª)
                  </span>
                  <span className="text-xs font-mono text-zinc-400">Marco estructural</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {colorSupport.supportNotes.map((n) => (
                    <span
                      key={n.midi}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#161923] border border-[#2C3346] text-xs font-mono text-zinc-200"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                          n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-bold">{n.displayName}</span>
                      <span className="text-zinc-400">({n.degree})</span>
                    </span>
                  ))}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {colorSupport.supportNoteText}
                </p>
              </div>

              {/* Tarjeta Color (3ª y 7ª) */}
              <div
                className={`rounded-xl p-4 border space-y-3 ${
                  focus.kind === 'color-support' && focus.listenMode === 'color'
                    ? 'bg-[#211C12] border-[#E5A93B]'
                    : 'bg-[#141722] border-[#E5A93B]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#F5D08A]">
                    Notas de Color / Guía (3ª + 7ª)
                  </span>
                  <span className="text-xs font-mono text-[#E5A93B]">Identidad emocional</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {colorSupport.colorNotes.map((n) => (
                    <span
                      key={n.midi}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1D2130] border border-[#E5A93B]/60 text-xs font-mono text-white"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                          n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-bold">{n.displayName}</span>
                      <span className="text-[#F5D08A]">({n.degree})</span>
                    </span>
                  ))}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {colorSupport.colorNoteText}
                </p>
              </div>
            </div>

            {/* Escucha aislada */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setColorListenMode('support');
                  setFocus({
                    kind: 'color-support',
                    quality: colorQuality,
                    listenMode: 'support',
                  });
                  playChordNotes(colorSupport.supportNotes, 1.75);
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#181C28] hover:bg-[#23293A] border border-[#2D3448] text-zinc-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-zinc-400" aria-hidden="true" />
                <span>Escuchar Solo Soporte (1 + 5)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setColorListenMode('color');
                  setFocus({
                    kind: 'color-support',
                    quality: colorQuality,
                    listenMode: 'color',
                  });
                  playChordNotes(colorSupport.colorNotes, 1.75);
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Escuchar Solo Color (3 + 7)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setColorListenMode('full');
                  setFocus({
                    kind: 'color-support',
                    quality: colorQuality,
                    listenMode: 'full',
                  });
                  playChordNotes(colorSupport.fullNotes, 1.85);
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#E5A93B]/50 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                <span>Escuchar Acorde Completo</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: ACORDES 6/m6, SUS2/SUS4 Y CLICHÉS ARMÓNICOS                  */}
      {/* =================================================================== */}
      {activeTab === 'sixths-cliches' && (
        <div className="space-y-6">
          {/* A. Acordes 6 / m6 y Suspendidos sus2 / sus4 */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Acordes de 6ª (6 / m6) y Suspendidos (sus2 / sus4)</span>
                </div>
                <h3 className="text-lg font-bold text-white">
                  Colores Alternativos y Resoluciones en {keyRoot.label} ({keyRoot.spanish})
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400">
                  Escucha cómo sus2 y sus4 reemplazan la 3ª creando apertura o expectativa, y compara
                  la calidez estable de 6 y m6 frente a Maj7.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePlaySusResolution('sus2')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#E5A93B]/60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                  <span>
                    {sixthsSus.sus2ResolutionPair.sus2Symbol} <ArrowRight className="inline w-3 h-3" />{' '}
                    {sixthsSus.sus2ResolutionPair.majorSymbol}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePlaySusResolution('sus4')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>
                    {sixthsSus.sus4ResolutionPair.sus4Symbol} <ArrowRight className="inline w-3 h-3" />{' '}
                    {sixthsSus.sus4ResolutionPair.majorSymbol}
                  </span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sixthsSus.cards.map((card) => {
                const isSelected = focus.kind === 'sixth-sus' && focus.presetId === card.id;
                return (
                  <div
                    key={card.id}
                    className={`rounded-xl p-4 border flex flex-col justify-between gap-3 transition-all ${
                      isSelected
                        ? 'bg-[#1C2233] border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#222634]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFocus({ kind: 'sixth-sus', presetId: card.id });
                        playChordNotes(card.notes, 1.8);
                      }}
                      className="text-left space-y-1.5 cursor-pointer"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-base font-bold text-white">{card.symbol}</span>
                        <span className="text-[11px] font-mono text-[#E5A93B]">{card.formula}</span>
                      </div>
                      <div className="text-xs font-semibold text-zinc-300">{card.badge}</div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{card.description}</p>
                      <p className="text-[11px] text-zinc-500 pt-1 border-t border-[#1D212E]">
                        {card.colorTip}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'sixth-sus', presetId: card.id });
                          playChordNotes(card.notes, 1.8);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md bg-[#1A1F2E] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Acorde</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFocus({ kind: 'sixth-sus', presetId: card.id });
                          arpeggiateNotes(card.notes);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-md bg-[#141722] hover:bg-[#23293A] border border-[#282F42] text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current text-[#E5A93B]" aria-hidden="true" />
                        <span>Arpegio</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* B. Clichés Armónicos (Line Clichés) */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                <Music2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Clichés de Movimiento (Por Grados y Cromáticos)</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Movimiento Melódico sobre un Mismo Acorde en {keyRoot.label} ({keyRoot.spanish})
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-3xl">
                Mantienen la base armónica fija mientras una voz interna camina por grados (como{' '}
                <strong className="text-zinc-200">{keyRoot.label}maj7 – {keyRoot.label}6</strong>) o
                cromáticamente para evitar el estancamiento cuando un acorde dura varios compases.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cliches.map((cliche) => {
                const isPlayingThis = activeSeqTag === `cliche-${cliche.id}`;
                return (
                  <div
                    key={cliche.id}
                    className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono text-[#E5A93B]">
                            {cliche.movingLineSummary}
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                              cliche.movementType === 'Por grados'
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {cliche.movementType}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-white">{cliche.title}</h4>
                        <div className="text-xs font-mono text-zinc-300">
                          {cliche.formulaSummary}
                        </div>
                      </div>

                      <p className="text-xs text-zinc-400 leading-relaxed">{cliche.description}</p>
                      <p className="text-[11px] text-zinc-500">
                        Referencias: {cliche.musicalExamples}
                      </p>

                      {/* Pasos clicables individuales */}
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {cliche.steps.map((st, idx) => {
                          const lit =
                            focus.kind === 'cliche' &&
                            focus.clicheId === cliche.id &&
                            focus.stepIndex === idx;
                          return (
                            <button
                              key={`${cliche.id}-${idx}`}
                              type="button"
                              onClick={() => {
                                setFocus({ kind: 'cliche', clicheId: cliche.id, stepIndex: idx });
                                playChordNotes(st.notes, 1.55);
                              }}
                              className={`px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                                lit
                                  ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                                  : 'bg-[#161923] border-[#252A38] text-zinc-200 hover:border-[#4A536C]'
                              }`}
                            >
                              <div className="text-xs font-mono font-bold leading-snug">
                                {st.symbol}
                              </div>
                              <div
                                className={`text-[10px] leading-snug mt-0.5 ${
                                  lit ? 'text-[#0B0C10]/80 font-semibold' : 'text-zinc-400'
                                }`}
                              >
                                {st.movingVoiceLabel}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePlayCliche(cliche.id)}
                      className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isPlayingThis
                          ? 'bg-[#F0B94D] text-[#0B0C10]'
                          : 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Escuchar Cliché Completo</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
