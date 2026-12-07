import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Compass,
  GitBranch,
  Heart,
  Layers,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { BaseLetter, ROOT_OPTIONS, VoicedNote } from '../music/theory';
import {
  BitonalityPresetId,
  computeBitonalityExamples,
  computeDiatonicDegrees,
  computeTonalJourneys,
  computeTritoneSubstitution,
  ExtensionLevel,
  getRootOption,
  TONAL_FUNCTION_GROUPS,
  TonalFunctionId,
} from '../music/tonalLab';
import {
  AreaChordRole,
  computeModalInterchange,
  computeSecondaryDominants,
  computeTonalAreasDetail,
  ModalInterchangeChord,
  ModalInterchangeId,
  SecondaryDomChain,
  SecondaryDominantItem,
  SecondaryDomTargetId,
  TonalAreaBlueprint,
  TonalAreaChordMember,
} from '../music/functionalHarmonyAreas';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { TonalAreasSection } from './TonalAreasSection';
import { ModalInterchangeTab } from './ModalInterchangeTab';
import { SecondaryDominantsTab } from './SecondaryDominantsTab';

type LabSectionTab =
  | 'functions'
  | 'modal-interchange'
  | 'secondary-doms'
  | 'tritone'
  | 'bitonality';
type TritoneFocusView = 'v7' | 'bII7' | 'tritone-only' | 'cadence-a' | 'cadence-b';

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

const EXTENSION_STEPS: { level: ExtensionLevel; label: string; shortDesc: string }[] = [
  { level: 7, label: '+7', shortDesc: '7ª' },
  { level: 9, label: '+9', shortDesc: '9ª' },
  { level: 11, label: '+11', shortDesc: '11ª' },
  { level: 13, label: '+13', shortDesc: '13ª' },
];

export function TonalFunctionsLab() {
  const [selectedKeyId, setSelectedKeyId] = useState<string>('C');
  const [activeTab, setActiveTab] = useState<LabSectionTab>('functions');

  // State for Tab 1: Tonal Functions / Areas + Cumulative Extensions + Journeys
  const [selectedDegreeIndex, setSelectedDegreeIndex] = useState<number>(0);
  const [extensionLevel, setExtensionLevel] = useState<ExtensionLevel>(0);
  const [activeJourneyId, setActiveJourneyId] = useState<'basico' | 'emotivo' | 'extendido' | null>(
    null
  );
  const [activeJourneyStep, setActiveJourneyStep] = useState<number | null>(null);

  // State for Tab 2: Tritone Substitution (bII7)
  const [tritoneView, setTritoneView] = useState<TritoneFocusView>('bII7');
  const [cadenceStepIndex, setCadenceStepIndex] = useState<number | null>(null);

  // State for Tab 3: Bitonality
  const [selectedBitonalityId, setSelectedBitonalityId] =
    useState<BitonalityPresetId>('luminosa');
  const [modernFusionFlavor, setModernFusionFlavor] = useState<'moderna-vi' | 'moderna-bvi'>(
    'moderna-bvi'
  );

  // State for Áreas Tonales, Intercambio Modal & Dominantes Secundarios / SubV7
  const [areaFocus, setAreaFocus] = useState<{
    areaId: TonalFunctionId;
    role: AreaChordRole;
  } | null>(null);
  const [selectedModalId, setSelectedModalId] = useState<ModalInterchangeId>('iv-m7');
  const [selectedSecTargetId, setSelectedSecTargetId] = useState<SecondaryDomTargetId>('V');
  const [activeSeqTag, setActiveSeqTag] = useState<string | null>(null);
  const [activeSeqStepIdx, setActiveSeqStepIdx] = useState<number | null>(null);
  const [activeSeqDisplay, setActiveSeqDisplay] = useState<{
    title: string;
    subtitle: string;
    formulaLabel: string;
    notes: VoicedNote[];
  } | null>(null);

  // Shared arpeggio / playback highlight state
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [isSequencePlaying, setIsSequencePlaying] = useState<boolean>(false);

  const keyRoot = useMemo(() => getRootOption(selectedKeyId), [selectedKeyId]);

  // Derived data for Tabs 1..5
  const degrees = useMemo(
    () => computeDiatonicDegrees(selectedKeyId, extensionLevel),
    [selectedKeyId, extensionLevel]
  );

  const selectedDegree = degrees[selectedDegreeIndex] ?? degrees[0];

  const tonalAreas = useMemo(() => computeTonalAreasDetail(selectedKeyId), [selectedKeyId]);

  const modalChords = useMemo(() => computeModalInterchange(selectedKeyId), [selectedKeyId]);

  const secondaryDoms = useMemo(() => computeSecondaryDominants(selectedKeyId), [selectedKeyId]);

  const tritoneData = useMemo(
    () => computeTritoneSubstitution(selectedKeyId),
    [selectedKeyId]
  );

  const bitonalityExamples = useMemo(
    () => computeBitonalityExamples(selectedKeyId),
    [selectedKeyId]
  );

  const selectedBitonality = useMemo(
    () =>
      bitonalityExamples.find((ex) => ex.id === selectedBitonalityId) ?? bitonalityExamples[0],
    [bitonalityExamples, selectedBitonalityId]
  );

  const tonalJourneys = useMemo(() => computeTonalJourneys(selectedKeyId), [selectedKeyId]);

  const activeJourney = useMemo(
    () => tonalJourneys.find((j) => j.id === activeJourneyId) ?? null,
    [tonalJourneys, activeJourneyId]
  );

  // Clean up audio on unmount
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
    setActiveJourneyStep(null);
    setCadenceStepIndex(null);
    setActiveSeqTag(null);
    setActiveSeqStepIdx(null);
    setActiveSeqDisplay(null);
  };

  // Compute what is currently displayed on the unified Piano Stage
  const stageDisplay = useMemo((): {
    title: string;
    subtitle: string;
    formulaLabel: string;
    notes: VoicedNote[];
  } => {
    // Active sequence (Áreas / Intercambio Modal / Dominantes Secundarios) overrides while playing
    if (activeSeqDisplay) {
      return activeSeqDisplay;
    }

    // Active journey overrides keyboard display while playing
    if (activeJourney && activeJourneyStep !== null && activeJourney.steps[activeJourneyStep]) {
      const step = activeJourney.steps[activeJourneyStep];
      return {
        title: `${step.symbol} (${step.roman})`,
        subtitle: `${activeJourney.title} · Paso ${activeJourneyStep + 1} de ${activeJourney.steps.length}: ${step.stageLabel}`,
        formulaLabel: activeJourney.romanSummary,
        notes: step.notes,
      };
    }

    if (activeTab === 'modal-interchange') {
      const chord = modalChords.find((c) => c.id === selectedModalId) ?? modalChords[0];
      return {
        title: `${chord.symbol} (${chord.roman})`,
        subtitle: `Intercambio Modal desde ${chord.sourceMode} · ${chord.borrowedDegrees}`,
        formulaLabel: `Cadencia: ${chord.progressionLabel}`,
        notes: chord.chordNotes,
      };
    }

    if (activeTab === 'secondary-doms') {
      const item =
        secondaryDoms.items.find((i) => i.id === selectedSecTargetId) ?? secondaryDoms.items[0];
      return {
        title: `${item.v7Symbol} (${item.romanV7}) → ${item.targetSymbol}`,
        subtitle: `Tonicización de ${item.targetRoman} · SubV7: ${item.subV7Symbol} · Tritono: ${item.sharedTritoneLabel}`,
        formulaLabel: `${item.relIISymbol} → ${item.v7Symbol} → ${item.targetSymbol}`,
        notes: item.v7Notes,
      };
    }

    if (activeTab === 'tritone') {
      const classicalSteps = [
        { roman: 'ii7', symbol: tritoneData.ii7Symbol, notes: tritoneData.ii7Notes },
        { roman: 'V7', symbol: tritoneData.v7Symbol, notes: tritoneData.v7Notes },
        { roman: 'Imaj7', symbol: tritoneData.imaj7Symbol, notes: tritoneData.imaj7Notes },
      ];
      const tritoneSteps = [
        { roman: 'ii7', symbol: tritoneData.ii7Symbol, notes: tritoneData.ii7Notes },
        { roman: 'bII7', symbol: tritoneData.bII7Symbol, notes: tritoneData.bII7Notes },
        { roman: 'Imaj7', symbol: tritoneData.imaj7Symbol, notes: tritoneData.imaj7Notes },
      ];

      if (tritoneView === 'cadence-a' && cadenceStepIndex !== null && classicalSteps[cadenceStepIndex]) {
        const st = classicalSteps[cadenceStepIndex];
        return {
          title: `${st.symbol} (${st.roman})`,
          subtitle: `Cadencia Clásica en ${keyRoot.label} Mayor · Bajo: ${tritoneData.classicalBassLine}`,
          formulaLabel: `${tritoneData.ii7Symbol} – ${tritoneData.v7Symbol} – ${tritoneData.imaj7Symbol}`,
          notes: st.notes,
        };
      }
      if (tritoneView === 'cadence-b' && cadenceStepIndex !== null && tritoneSteps[cadenceStepIndex]) {
        const st = tritoneSteps[cadenceStepIndex];
        return {
          title: `${st.symbol} (${st.roman})`,
          subtitle: `Sustitución Tritonal en ${keyRoot.label} Mayor · Bajo cromático: ${tritoneData.tritoneBassLine}`,
          formulaLabel: `${tritoneData.ii7Symbol} – ${tritoneData.bII7Symbol} – ${tritoneData.imaj7Symbol}`,
          notes: st.notes,
        };
      }
      if (tritoneView === 'tritone-only') {
        return {
          title: `Tritono Compartido: ${tritoneData.sharedTritoneNotes.map((n) => n.displayName).join(' + ')}`,
          subtitle: `Las dos notas sensibles idénticas dentro de ${tritoneData.v7Symbol} (V7) y ${tritoneData.bII7Symbol} (bII7)`,
          formulaLabel: 'Intervalo de 6 semitonos (tritono)',
          notes: tritoneData.sharedTritoneNotes,
        };
      }
      if (tritoneView === 'v7') {
        return {
          title: `${tritoneData.v7Symbol} (V7 · Dominante Original)`,
          subtitle: `Tritono interno: ${tritoneData.v7TritoneRoles}`,
          formulaLabel: '1 - 3 - 5 - b7',
          notes: tritoneData.v7Notes,
        };
      }
      return {
        title: `${tritoneData.bII7Symbol} (bII7 · 5ª Sustituta)`,
        subtitle: `Mismo tritono invertido: ${tritoneData.bII7TritoneRoles}`,
        formulaLabel: '1 - 3 - 5 - b7 (Sustituto Tritonal)',
        notes: tritoneData.bII7Notes,
      };
    }

    if (activeTab === 'bitonality') {
      return {
        title: `${selectedBitonality.slashTitle} (${selectedBitonality.romanRatio})`,
        subtitle: `${selectedBitonality.title} · ${selectedBitonality.resultingColorLabel}`,
        formulaLabel: `MI: ${selectedBitonality.leftHandSymbol} · MD: ${selectedBitonality.rightHandSymbol}`,
        notes: selectedBitonality.combinedNotes,
      };
    }

    // Tab 1: Áreas Tonales member focus (Principal / Relativo / Auxiliar / Super-Acorde)
    if (areaFocus) {
      const area = tonalAreas.find((a) => a.id === areaFocus.areaId);
      const member = area?.members.find((m) => m.role === areaFocus.role);
      if (area && member) {
        return {
          title: `${member.symbol} (${member.roman})`,
          subtitle: `${area.title} · ${member.roleLabel} · ${area.stabilityTag}`,
          formulaLabel: member.notes.map((n) => n.displayName).join(' – '),
          notes: member.notes,
        };
      }
    }

    // Tab 1 default: Tonal Functions & Extensions
    const groupMeta =
      TONAL_FUNCTION_GROUPS.find((g) => g.id === selectedDegree.functionId) ??
      TONAL_FUNCTION_GROUPS[0];
    return {
      title: `${selectedDegree.extendedSymbol} (${selectedDegree.roman})`,
      subtitle: `Función ${groupMeta.title} (${groupMeta.metaphor}) · ${selectedDegree.emotionTitle}`,
      formulaLabel: selectedDegree.formula,
      notes: selectedDegree.notes,
    };
  }, [
    activeSeqDisplay,
    activeJourney,
    activeJourneyStep,
    activeTab,
    modalChords,
    selectedModalId,
    secondaryDoms,
    selectedSecTargetId,
    tritoneData,
    tritoneView,
    cadenceStepIndex,
    keyRoot.label,
    selectedBitonality,
    areaFocus,
    tonalAreas,
    selectedDegree,
  ]);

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

  const handleSelectKey = (nextKeyId: string) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setSelectedKeyId(nextKeyId);

    // Audition the active view immediately in the newly selected key
    if (activeTab === 'functions') {
      if (areaFocus) {
        const nextAreas = computeTonalAreasDetail(nextKeyId);
        const area = nextAreas.find((a) => a.id === areaFocus.areaId);
        const member = area?.members.find((m) => m.role === areaFocus.role);
        if (member) {
          void rhodesEngine.playChordBlock(
            member.notes.map((n) => n.toneName),
            1.6
          );
          return;
        }
      }
      const nextDegrees = computeDiatonicDegrees(nextKeyId, extensionLevel);
      const nextChord = nextDegrees[selectedDegreeIndex] ?? nextDegrees[0];
      void rhodesEngine.playChordBlock(
        nextChord.notes.map((n) => n.toneName),
        1.55
      );
    } else if (activeTab === 'modal-interchange') {
      const nextModal = computeModalInterchange(nextKeyId);
      const target = nextModal.find((c) => c.id === selectedModalId) ?? nextModal[0];
      void rhodesEngine.playChordBlock(
        target.chordNotes.map((n) => n.toneName),
        1.65
      );
    } else if (activeTab === 'secondary-doms') {
      const nextSec = computeSecondaryDominants(nextKeyId);
      const target =
        nextSec.items.find((i) => i.id === selectedSecTargetId) ?? nextSec.items[0];
      void rhodesEngine.playChordBlock(
        target.v7Notes.map((n) => n.toneName),
        1.6
      );
    } else if (activeTab === 'tritone') {
      const nextTri = computeTritoneSubstitution(nextKeyId);
      if (tritoneView === 'cadence-a' || tritoneView === 'cadence-b') {
        setTritoneView('bII7');
      }
      const previewNotes =
        tritoneView === 'v7'
          ? nextTri.v7Notes
          : tritoneView === 'tritone-only'
            ? nextTri.sharedTritoneNotes
            : nextTri.bII7Notes;
      void rhodesEngine.playChordBlock(
        previewNotes.map((n) => n.toneName),
        1.55
      );
    } else {
      const nextBitoList = computeBitonalityExamples(nextKeyId);
      const nextBito =
        nextBitoList.find((item) => item.id === selectedBitonalityId) ?? nextBitoList[0];
      void rhodesEngine.playChordBlock(
        nextBito.combinedNotes.map((n) => n.toneName),
        1.75
      );
    }
  };

  const handleSelectDegree = (degreeIdx: number) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setAreaFocus(null);
    setSelectedDegreeIndex(degreeIdx);
    const target = degrees[degreeIdx];
    if (target) {
      void rhodesEngine.playChordBlock(
        target.notes.map((n) => n.toneName),
        1.65
      );
    }
  };

  const handleToggleExtension = (clickedLevel: ExtensionLevel) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setAreaFocus(null);

    const orderedLevels: ExtensionLevel[] = [0, 7, 9, 11, 13];
    let nextLevel: ExtensionLevel;
    if (clickedLevel === 0) {
      nextLevel = 0;
    } else if (extensionLevel === clickedLevel) {
      const prevIdx = Math.max(0, orderedLevels.indexOf(clickedLevel) - 1);
      nextLevel = orderedLevels[prevIdx];
    } else {
      nextLevel = clickedLevel;
    }

    setExtensionLevel(nextLevel);
    const updatedDegrees = computeDiatonicDegrees(selectedKeyId, nextLevel);
    const updatedChord = updatedDegrees[selectedDegreeIndex] ?? updatedDegrees[0];
    void rhodesEngine.playChordBlock(
      updatedChord.notes.map((n) => n.toneName),
      1.75
    );
  };

  const handlePlayJourney = (journeyId: 'basico' | 'emotivo' | 'extendido') => {
    const journey = tonalJourneys.find((j) => j.id === journeyId);
    if (!journey) return;

    stopAllPlayback();
    setAreaFocus(null);
    setActiveTab('functions');
    setActiveJourneyId(journeyId);
    setIsSequencePlaying(true);

    void rhodesEngine.playChordSequence(
      journey.steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      journey.stepMs,
      (stepIdx) => {
        setActiveJourneyStep(stepIdx);
      },
      () => {
        setIsSequencePlaying(false);
        setActiveJourneyStep(null);
      }
    );
  };

  const runCustomSequence = (
    tag: string,
    steps: { title: string; subtitle: string; formulaLabel: string; notes: VoicedNote[] }[],
    stepMs = 1050
  ) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setActiveSeqTag(tag);
    setIsSequencePlaying(true);

    void rhodesEngine.playChordSequence(
      steps.map((s) => ({ toneNames: s.notes.map((n) => n.toneName) })),
      stepMs,
      (stepIdx) => {
        setActiveSeqStepIdx(stepIdx);
        if (stepIdx !== null && steps[stepIdx]) {
          setActiveSeqDisplay(steps[stepIdx]);
        }
      },
      () => {
        setIsSequencePlaying(false);
        setActiveSeqTag(null);
        setActiveSeqStepIdx(null);
        setActiveSeqDisplay(null);
      }
    );
  };

  const handleSelectAreaMember = (area: TonalAreaBlueprint, member: TonalAreaChordMember) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setAreaFocus({ areaId: area.id, role: member.role });
    void rhodesEngine.playChordBlock(
      member.notes.map((n) => n.toneName),
      1.7
    );
  };

  const handlePlayAreaCycle = (area: TonalAreaBlueprint) => {
    const steps = area.members.map((member) => ({
      title: `${member.symbol} (${member.roman})`,
      subtitle: `${area.title} · ${member.roleLabel} · ${area.stabilityTag}`,
      formulaLabel: member.notes.map((n) => n.displayName).join(' – '),
      notes: member.notes,
    }));
    runCustomSequence(`area-${area.id}`, steps, 1080);
  };

  const handlePlayModalChord = (chord: ModalInterchangeChord, mode: 'block' | 'arpeggio') => {
    setSelectedModalId(chord.id);
    if (mode === 'arpeggio') {
      arpeggiateNotes(chord.chordNotes);
    } else {
      playChordNotes(chord.chordNotes, 1.8);
    }
  };

  const handlePlayModalProgression = (chord: ModalInterchangeChord) => {
    setSelectedModalId(chord.id);
    const steps = chord.progressionSteps.map((st, idx) => ({
      title: `${st.symbol} (${st.roman})`,
      subtitle: `Intercambio Modal (${chord.roman}) · Paso ${idx + 1} de ${chord.progressionSteps.length}`,
      formulaLabel: chord.progressionLabel,
      notes: st.notes,
    }));
    runCustomSequence(`mi-${chord.id}`, steps, 1120);
  };

  const handlePlaySecSingleV7 = (item: SecondaryDominantItem) => {
    setSelectedSecTargetId(item.id);
    playChordNotes(item.v7Notes, 1.75);
  };

  const handlePlaySecResolution = (item: SecondaryDominantItem) => {
    setSelectedSecTargetId(item.id);
    runCustomSequence(
      `sec-res-${item.id}`,
      [
        {
          title: `${item.v7Symbol} (${item.romanV7})`,
          subtitle: `Dominante Secundario hacia ${item.targetRoman} · Tritono: ${item.sharedTritoneLabel}`,
          formulaLabel: `${item.v7Symbol} → ${item.targetSymbol}`,
          notes: item.v7Notes,
        },
        {
          title: `${item.targetSymbol} (${item.targetRoman})`,
          subtitle: `Resolución sobre el grado ${item.targetRoman} en ${keyRoot.label} Mayor`,
          formulaLabel: `${item.v7Symbol} → ${item.targetSymbol}`,
          notes: item.targetNotes,
        },
      ],
      1120
    );
  };

  const handlePlaySecTwoFiveOne = (item: SecondaryDominantItem) => {
    setSelectedSecTargetId(item.id);
    const label = `${item.relIISymbol} → ${item.v7Symbol} → ${item.targetSymbol}`;
    runCustomSequence(
      `sec-251-${item.id}`,
      [
        {
          title: `${item.relIISymbol} (${item.romanRelII})`,
          subtitle: `Segundo relacionado preparando a ${item.v7Symbol}`,
          formulaLabel: label,
          notes: item.relIINotes,
        },
        {
          title: `${item.v7Symbol} (${item.romanV7})`,
          subtitle: `Dominante secundario (${item.romanV7})`,
          formulaLabel: label,
          notes: item.v7Notes,
        },
        {
          title: `${item.targetSymbol} (${item.targetRoman})`,
          subtitle: `Resolución del módulo II-7 → V7 sobre ${item.targetRoman}`,
          formulaLabel: label,
          notes: item.targetNotes,
        },
      ],
      1040
    );
  };

  const handlePlaySecSubV7Resolution = (item: SecondaryDominantItem) => {
    setSelectedSecTargetId(item.id);
    const label = `${item.subV7Symbol} (${item.romanSubV7}) → ${item.targetSymbol}`;
    runCustomSequence(
      `sec-sub-${item.id}`,
      [
        {
          title: `${item.subV7Symbol} (${item.romanSubV7})`,
          subtitle: `Sustituto Tritonal de ${item.v7Symbol} · Comparte tritono ${item.sharedTritoneLabel}`,
          formulaLabel: label,
          notes: item.subV7Notes,
        },
        {
          title: `${item.targetSymbol} (${item.targetRoman})`,
          subtitle: `Resolución descendente por semitono hacia ${item.targetSymbol}`,
          formulaLabel: label,
          notes: item.targetNotes,
        },
      ],
      1120
    );
  };

  const handlePlaySecChain = (chain: SecondaryDomChain) => {
    const steps = chain.steps.map((st, idx) => ({
      title: `${st.symbol} (${st.roman})`,
      subtitle: `${chain.title} · Paso ${idx + 1} de ${chain.steps.length}`,
      formulaLabel: chain.romanSummary,
      notes: st.notes,
    }));
    runCustomSequence(`sec-chain-${chain.id}`, steps, 980);
  };

  const handlePlayTritoneCadence = (variant: 'cadence-a' | 'cadence-b') => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setTritoneView(variant);
    setIsSequencePlaying(true);

    const chordSeq =
      variant === 'cadence-a'
        ? [tritoneData.ii7Notes, tritoneData.v7Notes, tritoneData.imaj7Notes]
        : [tritoneData.ii7Notes, tritoneData.bII7Notes, tritoneData.imaj7Notes];

    void rhodesEngine.playChordSequence(
      chordSeq.map((notes) => ({ toneNames: notes.map((n) => n.toneName) })),
      1080,
      (stepIdx) => {
        setCadenceStepIndex(stepIdx);
      },
      () => {
        setIsSequencePlaying(false);
        setCadenceStepIndex(null);
      }
    );
  };

  const handleInspectTritoneChord = (view: 'v7' | 'bII7' | 'tritone-only') => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setTritoneView(view);

    const notes =
      view === 'v7'
        ? tritoneData.v7Notes
        : view === 'bII7'
          ? tritoneData.bII7Notes
          : tritoneData.sharedTritoneNotes;
    void rhodesEngine.playChordBlock(
      notes.map((n) => n.toneName),
      1.7
    );
  };

  const handleSelectBitonality = (presetId: BitonalityPresetId, mode: 'block' | 'arpeggio') => {
    setSelectedBitonalityId(presetId);
    if (presetId === 'moderna-vi' || presetId === 'moderna-bvi') {
      setModernFusionFlavor(presetId);
    }
    const target = bitonalityExamples.find((ex) => ex.id === presetId);
    if (!target) return;

    if (mode === 'arpeggio') {
      arpeggiateNotes(target.combinedNotes);
    } else {
      playChordNotes(target.combinedNotes, 1.9);
    }
  };

  const handleSwitchTab = (nextTab: LabSectionTab) => {
    stopAllPlayback();
    setActiveJourneyId(null);
    setAreaFocus(null);
    setActiveTab(nextTab);
  };

  const tritoneSharedPcs = useMemo(
    () => new Set(tritoneData.sharedTritoneNotes.map((n) => n.midi % 12)),
    [tritoneData]
  );

  // Bitonality cards arranged cleanly as the 3 practical applications
  const bitonalityCards = useMemo(() => {
    const lum = bitonalityExamples.find((b) => b.id === 'luminosa')!;
    const mod = bitonalityExamples.find((b) => b.id === modernFusionFlavor)!;
    const tri = bitonalityExamples.find((b) => b.id === 'tritonal')!;
    return [lum, mod, tri];
  }, [bitonalityExamples, modernFusionFlavor]);

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Encabezado Principal */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1D212C] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-[0.14em] text-[#E5A93B]">
            Enrique Labariega Academy · Laboratorio Armónico
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Funciones, Tritono y Bitonalidad
          </h1>
          <p className="text-sm text-zinc-400 max-w-3xl">
            Explora en las 12 tonalidades las áreas tonales y funciones (principal, relativo,
            auxiliar y super-acorde), el intercambio modal, los dominantes secundarios y sustitutos
            (SubV7), la sustitución tritonal (bII7) y la bitonalidad en tiempo real.
          </p>
        </div>

        <div className="text-xs font-mono text-zinc-400 shrink-0">
          Tonalidad activa: <span className="text-[#E5A93B] font-semibold">{keyRoot.label} Mayor ({keyRoot.spanish})</span>
        </div>
      </section>

      {/* SELECTOR GLOBAL DE 12 TONALIDADES */}
      <section
        aria-label="Selector global de tonalidad"
        className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Selector Global de Tonalidad (12 tonalidades)
          </h2>
          <span className="text-xs text-zinc-400">
            Recalcula áreas tonales, intercambio modal, dominantes secundarios/SubV7, tritono y bitonalidad en tiempo real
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

      {/* ESCENARIO INTERACTIVO DEL PIANO (siempre visible y sincronizado con los 3 módulos) */}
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

        {/* Notas activas con código de color oficial */}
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

      {/* NAVEGACIÓN DE LOS 5 MÓDULOS TEÓRICOS */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 p-1.5 rounded-xl bg-[#13151C] border border-[#232734]"
        role="tablist"
        aria-label="Secciones de Funciones, Intercambio Modal, Dominantes Secundarios, Tritono y Bitonalidad"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'functions'}
          onClick={() => handleSwitchTab('functions')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'functions'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Heart className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">1. Áreas y Funciones</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'modal-interchange'}
          onClick={() => handleSwitchTab('modal-interchange')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'modal-interchange'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">2. Intercambio Modal</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'secondary-doms'}
          onClick={() => handleSwitchTab('secondary-doms')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'secondary-doms'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <GitBranch className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">3. Dominantes Secundarios y SubV7</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tritone'}
          onClick={() => handleSwitchTab('tritone')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'tritone'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">4. Tritono (bII7)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bitonality'}
          onClick={() => handleSwitchTab('bitonality')}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
            activeTab === 'bitonality'
              ? 'bg-[#E5A93B] text-[#0B0C10]'
              : 'text-zinc-300 hover:text-white hover:bg-[#1B1F2C]'
          }`}
        >
          <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="text-center leading-snug">5. Bitonalidad</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: ÁREAS TONALES, FUNCIONES (7 GRADOS), EMOCIONES Y VIAJES        */}
      {/* ===================================================================== */}
      {activeTab === 'functions' && (
        <div className="space-y-6">
          {/* 0. Mapa de Áreas Tonales: Principal, Relativo, Auxiliar y Super-Acorde */}
          <TonalAreasSection
            keyLabel={`${keyRoot.label} Mayor`}
            areas={tonalAreas}
            selectedAreaMemberKey={areaFocus ? `${areaFocus.areaId}:${areaFocus.role}` : null}
            activeSeqTag={activeSeqTag}
            onSelectMember={handleSelectAreaMember}
            onPlayAreaCycle={handlePlayAreaCycle}
            onStopPlayback={stopAllPlayback}
          />

          {/* 1. Tarjetas de los 7 Grados agrupadas por Función Tonal */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {TONAL_FUNCTION_GROUPS.map((group) => {
              const groupDegrees = group.degreeIndices.map((idx) => degrees[idx]);
              return (
                <div
                  key={group.id}
                  className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-white">{group.title}</h3>
                      <span className="text-xs font-semibold text-[#E5A93B]">{group.metaphor}</span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">{group.summary}</p>
                  </div>

                  <div className="space-y-2">
                    {groupDegrees.map((deg) => {
                      const isSelected = deg.index === selectedDegree.index;
                      return (
                        <button
                          key={deg.index}
                          type="button"
                          onClick={() => handleSelectDegree(deg.index)}
                          aria-pressed={isSelected}
                          className={`w-full text-left rounded-xl p-3 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                            isSelected
                              ? 'bg-[#1C2130] border-[#E5A93B] shadow-[0_0_0_1px_rgba(229,169,59,0.25)]'
                              : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C] hover:bg-[#151923]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-3 h-3 rounded-[3px] border shrink-0 ${
                                  NOTE_SWATCH_CLASS[deg.rootLetter]
                                } ${deg.rootIsAccidental ? HATCH_CLASS[deg.rootLetter] : ''}`}
                                aria-hidden="true"
                              />
                              <span className="text-base font-bold text-white leading-snug">
                                {deg.extendedSymbol}
                              </span>
                              <span className="text-xs font-mono text-zinc-400">{deg.roman}</span>
                            </div>

                            <span className="text-[11px] text-zinc-400 shrink-0">
                              {deg.isPrincipal
                                ? 'Grado pilar'
                                : `${deg.sharedWithPrincipal.sharedCount}/3 notas con ${deg.sharedWithPrincipal.principalRoman}`}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1.5 leading-snug">
                            {deg.emotionTitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>

          {/* 2. Ficha Emocional + Notas Compartidas + Selector Acumulativo de Extensiones */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Izquierda: Ficha Emocional y Notas Compartidas */}
            <div className="lg:col-span-6 rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#E5A93B]">
                    Ficha Emocional del Grado {selectedDegree.roman}
                  </span>
                  <span className="text-xs font-mono text-zinc-400">
                    {selectedDegree.extendedSymbol}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{selectedDegree.emotionTitle}</h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {selectedDegree.emotionDescription}
                </p>
              </div>

              {/* Indicador Visual de Notas Compartidas */}
              <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    Notas Compartidas con el Grado Pilar ({selectedDegree.sharedWithPrincipal.principalRoman}{' '}
                    · {selectedDegree.sharedWithPrincipal.principalSymbol})
                  </span>
                  <span className="font-mono text-[#E5A93B] font-semibold">
                    {selectedDegree.sharedWithPrincipal.sharedCount} de 3 notas
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedDegree.triadNotes.map((note) => {
                    const isShared = selectedDegree.sharedWithPrincipal.sharedNotes.some(
                      (sn) => sn.midi % 12 === note.midi % 12
                    );
                    return (
                      <div
                        key={note.midi}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                          isShared
                            ? 'bg-[#1A1F2D] border-[#E5A93B]/70 text-white'
                            : 'bg-[#12151E] border-[#252A38] text-zinc-400'
                        }`}
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[note.baseLetter]} ${
                            note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold">{note.displayName}</span>
                        <span className="text-zinc-400">({note.spanishName})</span>
                        {isShared && !selectedDegree.isPrincipal && (
                          <span className="text-[10px] text-[#E5A93B] font-sans font-semibold ml-0.5">
                            común
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {selectedDegree.sharedWithPrincipal.explanation}
                </p>
              </div>
            </div>

            {/* Derecha: Selector Interactivo Acumulativo de Extensiones (+7, +9, +11, +13) */}
            <div className="lg:col-span-6 rounded-xl bg-[#13151C] border border-[#232734] p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Selector Acumulativo de Extensiones
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Activa cada capa para escuchar y ver cómo evoluciona {selectedDegree.triadSymbol}
                    </p>
                  </div>
                  {extensionLevel > 0 && (
                    <button
                      type="button"
                      onClick={() => handleToggleExtension(0)}
                      className="text-xs text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      Volver a tríada
                    </button>
                  )}
                </div>

                <div
                  className="grid grid-cols-4 gap-2"
                  role="group"
                  aria-label="Extensiones acumulativas del acorde"
                >
                  {EXTENSION_STEPS.map((step) => {
                    const isActive = extensionLevel >= step.level;
                    const isExactTop = extensionLevel === step.level;
                    return (
                      <button
                        key={step.level}
                        type="button"
                        onClick={() => handleToggleExtension(step.level)}
                        aria-pressed={isActive}
                        className={`rounded-xl py-3 px-2 border text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                          isExactTop
                            ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold shadow-sm'
                            : isActive
                              ? 'bg-[#262013] border-[#E5A93B]/65 text-[#F5D08A] font-semibold'
                              : 'bg-[#0F1117] border-[#252A38] text-zinc-300 hover:border-[#4A536C] hover:text-white'
                        }`}
                      >
                        <div className="text-base font-mono font-bold leading-none">
                          {step.label}
                        </div>
                        <div
                          className={`text-[11px] mt-1 ${
                            isExactTop ? 'text-[#0B0C10]/80' : 'text-zinc-400'
                          }`}
                        >
                          {step.shortDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Color Emocional Dinámico de la Extensión */}
                <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E5A93B]">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{selectedDegree.extensionEmotionTitle}</span>
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed">
                    {selectedDegree.extensionEmotionDescription}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E2230]">
                <span className="text-xs font-mono text-zinc-400">
                  Acorde actual: <strong className="text-white">{selectedDegree.extendedSymbol}</strong>{' '}
                  ({selectedDegree.formula})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playChordNotes(selectedDegree.notes)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Tocar Acorde</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => arpeggiateNotes(selectedDegree.notes)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1E2B] hover:bg-[#23293A] border border-[#2D3448] text-zinc-100 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B]" aria-hidden="true" />
                    <span>Arpegiar</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 5. Reproductor Rápido de Ejemplos de Funciones Tonales */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
                <h3 className="text-base font-bold text-white">
                  Ejemplos de Funciones Tonales en {keyRoot.label} Mayor
                </h3>
              </div>
              <span className="text-xs text-zinc-400">
                Escucha cómo las funciones crean movimiento y narrativa armónica
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {tonalJourneys.map((journey) => {
                const isThisPlaying = isSequencePlaying && activeJourneyId === journey.id;
                return (
                  <div
                    key={journey.id}
                    className={`rounded-xl p-4 border transition-colors flex flex-col justify-between gap-3 ${
                      isThisPlaying
                        ? 'bg-[#1A1F2E] border-[#E5A93B]'
                        : 'bg-[#0F1117] border-[#222634]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-white">{journey.title}</span>
                        <span className="text-xs font-mono text-[#E5A93B]">
                          {journey.romanSummary}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">{journey.arcDescription}</p>

                      {/* Acordes reales en la tonalidad elegida */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {journey.steps.map((step, idx) => {
                          const isStepLit = isThisPlaying && activeJourneyStep === idx;
                          return (
                            <span
                              key={`${journey.id}-${idx}`}
                              className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                                isStepLit
                                  ? 'bg-[#E5A93B] text-[#0B0C10] font-bold'
                                  : 'bg-[#181C27] text-zinc-300'
                              }`}
                            >
                              {step.symbol}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        isThisPlaying ? stopAllPlayback() : handlePlayJourney(journey.id)
                      }
                      className={`w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isThisPlaying
                          ? 'bg-[#7F1D1D] hover:bg-[#991B1B] text-white'
                          : 'bg-[#1B2030] hover:bg-[#E5A93B] text-zinc-100 hover:text-[#0B0C10] border border-[#2D344A] hover:border-[#E5A93B]'
                      }`}
                    >
                      {isThisPlaying ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Detener</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>Escuchar {journey.title}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: INTERCAMBIO MODAL (ACORDES PRESTADOS DE MODOS PARALELOS)       */}
      {/* ===================================================================== */}
      {activeTab === 'modal-interchange' && (
        <ModalInterchangeTab
          keyLabel={`${keyRoot.label} Mayor`}
          chords={modalChords}
          selectedId={selectedModalId}
          activeSeqTag={activeSeqTag}
          activeStepIdx={activeSeqStepIdx}
          onPlayChord={handlePlayModalChord}
          onPlayProgression={handlePlayModalProgression}
          onStopPlayback={stopAllPlayback}
        />
      )}

      {/* ===================================================================== */}
      {/* TAB 3: DOMINANTES SECUNDARIOS, MÓDULOS II-7 -> V7 Y SUSTITUTOS SubV7  */}
      {/* ===================================================================== */}
      {activeTab === 'secondary-doms' && (
        <SecondaryDominantsTab
          keyLabel={`${keyRoot.label} Mayor`}
          analysis={secondaryDoms}
          selectedTargetId={selectedSecTargetId}
          activeSeqTag={activeSeqTag}
          activeStepIdx={activeSeqStepIdx}
          onPlaySingleV7={handlePlaySecSingleV7}
          onPlayResolution={handlePlaySecResolution}
          onPlayTwoFiveOne={handlePlaySecTwoFiveOne}
          onPlaySubV7Resolution={handlePlaySecSubV7Resolution}
          onPlayChain={handlePlaySecChain}
          onStopPlayback={stopAllPlayback}
        />
      )}

      {/* ===================================================================== */}
      {/* TAB 4: MÓDULO SUSTITUCIÓN TRITONAL (5ta Sustituta / bII7)            */}
      {/* ===================================================================== */}
      {activeTab === 'tritone' && (
        <div className="space-y-5">
          {/* Explicación práctica + Visualización del Tritono Compartido */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-5">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">
                Sustitución Tritonal (5ª Sustituta / bII7) en {tritoneData.keyLabel}
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-3xl">
                Todo acorde dominante <strong className="text-white">{tritoneData.v7Symbol} (V7)</strong>{' '}
                debe su tensión magnética a dos notas separadas por un tritono. Si reemplazamos{' '}
                <strong className="text-white">{tritoneData.v7Symbol}</strong> por el dominante ubicado a
                un tritono de distancia —<strong className="text-[#E5A93B]">{tritoneData.bII7Symbol} (bII7)</strong>—,
                las dos notas sensibles quedan exactamente en las mismas teclas, pero el bajo resuelve
                cayendo cromáticamente por semitono ({tritoneData.tritoneBassLine}).
              </p>
            </div>

            {/* Tarjetas V7 vs bII7 + Tritono Compartido */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* V7 */}
              <button
                type="button"
                onClick={() => handleInspectTritoneChord('v7')}
                className={`text-left rounded-xl p-4 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  tritoneView === 'v7'
                    ? 'bg-[#1B2030] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="text-base font-bold text-white">{tritoneData.v7Symbol}</span>
                  <span className="text-xs font-mono text-zinc-400">V7 Original</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {tritoneData.v7Notes.map((n) => {
                    const isTritone = tritoneSharedPcs.has(n.midi % 12);
                    return (
                      <span
                        key={n.midi}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono border ${
                          isTritone
                            ? 'bg-[#251E11] border-[#E5A93B] text-white font-semibold'
                            : 'bg-[#161923] border-[#252A38] text-zinc-300'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-[2px] border ${NOTE_SWATCH_CLASS[n.baseLetter]}`}
                          aria-hidden="true"
                        />
                        {n.displayName}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-400">{tritoneData.v7TritoneRoles}.</p>
              </button>

              {/* Solo Tritono Compartido */}
              <button
                type="button"
                onClick={() => handleInspectTritoneChord('tritone-only')}
                className={`text-left rounded-xl p-4 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  tritoneView === 'tritone-only'
                    ? 'bg-[#241E12] border-[#E5A93B]'
                    : 'bg-[#141418] border-[#3B311B] hover:border-[#E5A93B]/80'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="text-base font-bold text-[#F5D08A]">Tritono Compartido</span>
                  <span className="text-xs font-mono text-[#E5A93B]">Mismas 2 teclas</span>
                </div>
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {tritoneData.sharedTritoneNotes.map((n) => (
                    <span
                      key={n.midi}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A1D29] border border-[#E5A93B]/75 text-xs font-mono text-white font-bold"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                          n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                        }`}
                        aria-hidden="true"
                      />
                      {n.displayName} ({n.spanishName})
                    </span>
                  ))}
                </div>
                <p className="text-xs text-zinc-300">
                  Haz clic para escuchar únicamente el intervalo de tritono que une a ambos acordes.
                </p>
              </button>

              {/* bII7 */}
              <button
                type="button"
                onClick={() => handleInspectTritoneChord('bII7')}
                className={`text-left rounded-xl p-4 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  tritoneView === 'bII7'
                    ? 'bg-[#1B2030] border-[#E5A93B]'
                    : 'bg-[#0F1117] border-[#222634] hover:border-[#3D455C]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <span className="text-base font-bold text-[#E5A93B]">
                    {tritoneData.bII7Symbol}
                  </span>
                  <span className="text-xs font-mono text-zinc-400">bII7 Sustituto</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {tritoneData.bII7Notes.map((n) => {
                    const isTritone = tritoneSharedPcs.has(n.midi % 12);
                    return (
                      <span
                        key={n.midi}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono border ${
                          isTritone
                            ? 'bg-[#251E11] border-[#E5A93B] text-white font-semibold'
                            : 'bg-[#161923] border-[#252A38] text-zinc-300'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-[2px] border ${NOTE_SWATCH_CLASS[n.baseLetter]}`}
                          aria-hidden="true"
                        />
                        {n.displayName}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-400">{tritoneData.bII7TritoneRoles}.</p>
              </button>
            </div>

            {/* Comparador Auditivo A/B */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#1E2230]">
              {/* Botón A: Cadencia Clásica */}
              <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-400">Opción A · Clásica</span>
                    <span className="text-xs font-mono text-zinc-400">
                      Bajo: {tritoneData.classicalBassLine}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold text-white">
                    {[
                      { label: tritoneData.ii7Symbol, roman: 'ii7' },
                      { label: tritoneData.v7Symbol, roman: 'V7' },
                      { label: tritoneData.imaj7Symbol, roman: 'Imaj7' },
                    ].map((st, idx) => {
                      const lit =
                        isSequencePlaying &&
                        tritoneView === 'cadence-a' &&
                        cadenceStepIndex === idx;
                      return (
                        <span
                          key={st.roman}
                          className={`px-2.5 py-1 rounded-md border transition-colors ${
                            lit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                              : 'bg-[#161923] border-[#252A38] text-zinc-200'
                          }`}
                        >
                          {st.label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayTritoneCadence('cadence-a')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1A1F2E] hover:bg-[#252C40] border border-[#2E364D] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current text-[#E5A93B]" aria-hidden="true" />
                  <span>A · Cadencia Clásica (ii7 – V7 – Imaj7)</span>
                </button>
              </div>

              {/* Botón B: Con Sustitución Tritonal */}
              <div className="rounded-xl bg-[#141720] border border-[#E5A93B]/50 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#E5A93B]">
                      Opción B · Sustitución Tritonal
                    </span>
                    <span className="text-xs font-mono text-[#F5D08A]">
                      Bajo cromático: {tritoneData.tritoneBassLine}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold text-white">
                    {[
                      { label: tritoneData.ii7Symbol, roman: 'ii7' },
                      { label: tritoneData.bII7Symbol, roman: 'bII7' },
                      { label: tritoneData.imaj7Symbol, roman: 'Imaj7' },
                    ].map((st, idx) => {
                      const lit =
                        isSequencePlaying &&
                        tritoneView === 'cadence-b' &&
                        cadenceStepIndex === idx;
                      return (
                        <span
                          key={st.roman}
                          className={`px-2.5 py-1 rounded-md border transition-colors ${
                            lit
                              ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10]'
                              : idx === 1
                                ? 'bg-[#251E11] border-[#E5A93B]/60 text-[#F5D08A]'
                                : 'bg-[#161923] border-[#252A38] text-zinc-200'
                          }`}
                        >
                          {st.label}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlayTritoneCadence('cadence-b')}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10] text-sm font-bold transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>B · Con Sustitución Tritonal (ii7 – bII7 – Imaj7)</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: MÓDULO BITONALIDAD (Dos Tonalidades a la Vez)                  */}
      {/* ===================================================================== */}
      {activeTab === 'bitonality' && (
        <div className="space-y-5">
          {/* Explicación + Desglose Dual Mano Izquierda vs Mano Derecha */}
          <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-white">
                Bitonalidad en {keyRoot.label} Mayor: Dos Tonalidades a la Vez
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-3xl">
                La bitonalidad consiste en tocar una <strong className="text-white">tonalidad base</strong>{' '}
                en el registro grave (mano izquierda) mientras superponemos{' '}
                <strong className="text-[#E5A93B]">otra tríada o tonalidad distinta</strong> en el
                registro agudo (mano derecha). En el teclado verás las teclas etiquetadas como{' '}
                <span className="font-mono text-zinc-200">MI</span> (mano izquierda) y{' '}
                <span className="font-mono text-[#E5A93B]">MD</span> (mano derecha), cada una con su
                color oficial.
              </p>
            </div>

            {/* Visualización Dual en Tarjetas (Mano Izquierda vs Mano Derecha) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#0F1117] border border-[#222634] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-zinc-300">
                    Mano Izquierda · Tonalidad Base (Registro Grave)
                  </span>
                  <span className="font-mono font-bold text-white">
                    {selectedBitonality.leftHandSymbol}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedBitonality.leftHandNotes.map((n) => (
                    <span
                      key={n.midi}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#161923] border border-[#252A38] text-xs font-mono text-zinc-200"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                          n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {n.displayName} ({n.spanishName})
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#141722] border border-[#E5A93B]/45 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F5D08A]">
                    Mano Derecha · Tonalidad Superior (Registro Agudo)
                  </span>
                  <span className="font-mono font-bold text-[#E5A93B]">
                    {selectedBitonality.rightHandSymbol}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedBitonality.rightHandNotes.map((n) => (
                    <span
                      key={n.midi}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1A1E2D] border border-[#E5A93B]/45 text-xs font-mono text-white"
                    >
                      <span
                        className={`w-2.5 h-2.5 rounded-[3px] border ${NOTE_SWATCH_CLASS[n.baseLetter]} ${
                          n.isAccidental ? HATCH_CLASS[n.baseLetter] : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {n.displayName} ({n.spanishName})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3 Aplicaciones Prácticas Interactivas */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {bitonalityCards.map((example) => {
              const isSelected = example.id === selectedBitonality.id;
              const isModernCard = example.categoryIndex === 2;

              return (
                <div
                  key={example.categoryIndex}
                  className={`rounded-xl p-5 border transition-all flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'bg-[#191E2D] border-[#E5A93B]'
                      : 'bg-[#13151C] border-[#232734]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono text-[#E5A93B]">
                          {example.categoryIndex}. {example.romanRatio} · {example.slashTitle}
                        </span>
                        <h4 className="text-base font-bold text-white mt-0.5">{example.title}</h4>
                      </div>
                    </div>

                    {/* Sub-selector VI / I vs bVI / I en la tarjeta de Bitonalidad Moderna */}
                    {isModernCard && (
                      <div
                        className="inline-flex items-center p-0.5 rounded-lg bg-[#0F1117] border border-[#252A38]"
                        role="group"
                        aria-label="Variante de bitonalidad moderna"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectBitonality('moderna-vi', 'block')}
                          aria-pressed={modernFusionFlavor === 'moderna-vi'}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                            modernFusionFlavor === 'moderna-vi'
                              ? 'bg-[#E5A93B] text-[#0B0C10]'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          VI / I
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectBitonality('moderna-bvi', 'block')}
                          aria-pressed={modernFusionFlavor === 'moderna-bvi'}
                          className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                            modernFusionFlavor === 'moderna-bvi'
                              ? 'bg-[#E5A93B] text-[#0B0C10]'
                              : 'text-zinc-300 hover:text-white'
                          }`}
                        >
                          bVI / I
                        </button>
                      </div>
                    )}

                    <p className="text-xs font-semibold text-zinc-200">
                      {example.resultingColorLabel}
                    </p>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {example.emotionSummary}
                    </p>
                    <p className="text-xs text-zinc-400 leading-relaxed pt-1 border-t border-[#222634]">
                      {example.practicalTip}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectBitonality(example.id, 'block')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#E5A93B] hover:bg-[#F0B94D] text-[#0B0C10]'
                          : 'bg-[#1A1F2E] hover:bg-[#E5A93B] text-white hover:text-[#0B0C10] border border-[#2D3448]'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Simultáneo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectBitonality(example.id, 'arpeggio')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0F1117] hover:bg-[#1B2030] border border-[#2A3042] text-zinc-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current text-[#E5A93B] shrink-0" aria-hidden="true" />
                      <span>Arpegiar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}
    </div>
  );
}
