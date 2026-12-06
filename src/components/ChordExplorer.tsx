import { useEffect, useMemo, useState } from 'react';
import { AudioLines, Play } from 'lucide-react';
import {
  BaseLetter,
  CHORD_CATEGORIES,
  CHORD_TYPES,
  computeChord,
  INVERSIONS,
  ROOT_OPTIONS,
} from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';

const NOTE_DOT_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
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

export function ChordExplorer() {
  const [rootId, setRootId] = useState<string>('C');
  const [chordTypeId, setChordTypeId] = useState<string>('maj9');
  const [inversion, setInversion] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [arpeggioMidi, setArpeggioMidi] = useState<number | null>(null);
  const [isArpeggiating, setIsArpeggiating] = useState<boolean>(false);

  const computed = useMemo(
    () => computeChord(rootId, chordTypeId, inversion),
    [rootId, chordTypeId, inversion]
  );

  // If the newly selected chord has fewer than 4 notes (triads/sus4), clamp inversion cleanly
  useEffect(() => {
    if (inversion > computed.maxInversion) {
      setInversion(computed.maxInversion);
    }
  }, [computed.maxInversion, inversion]);

  // Clean up running arpeggio on unmount
  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const triggerChordSound = (nextRoot: string, nextType: string, nextInv: number) => {
    const nextChord = computeChord(nextRoot, nextType, nextInv);
    setArpeggioMidi(null);
    setIsArpeggiating(false);
    void rhodesEngine.playChordBlock(nextChord.notes.map((n) => n.toneName));
  };

  const handleRootChange = (nextRoot: string) => {
    setRootId(nextRoot);
    if (autoPlay) {
      triggerChordSound(nextRoot, chordTypeId, inversion);
    }
  };

  const handleTypeChange = (nextType: string) => {
    const def = CHORD_TYPES.find((c) => c.id === nextType);
    const maxInv = def ? Math.min(3, def.intervals.length - 1) : 3;
    const clampedInv = Math.min(inversion, maxInv);
    setChordTypeId(nextType);
    setInversion(clampedInv);
    if (autoPlay) {
      triggerChordSound(rootId, nextType, clampedInv);
    }
  };

  const handleInversionChange = (nextInv: number) => {
    if (nextInv > computed.maxInversion) return;
    setInversion(nextInv);
    if (autoPlay) {
      triggerChordSound(rootId, chordTypeId, nextInv);
    }
  };

  const handlePlayBlock = () => {
    setIsArpeggiating(false);
    setArpeggioMidi(null);
    void rhodesEngine.playChordBlock(computed.notes.map((n) => n.toneName));
  };

  const handlePlayArpeggio = () => {
    setIsArpeggiating(true);
    void rhodesEngine.playArpeggio(
      computed.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setArpeggioMidi(midi),
      () => setIsArpeggiating(false)
    );
  };

  return (
    <div className="space-y-8">
      {/* Main Instrument Display & Playback Stage */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          {/* Chord Readout */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-400">
              <span>{computed.fullNameSpanish}</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-300">{computed.inversionLabel}</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-none">
                {computed.symbol}
              </h1>
              <span className="text-xl sm:text-2xl font-mono font-medium text-[#E5A93B] tabular-nums">
                {computed.formula}
              </span>
            </div>

            <p className="text-base text-zinc-400 max-w-2xl leading-relaxed">
              {computed.characterNote}
            </p>
          </div>

          {/* Primary Playback Actions */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePlayBlock}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#E5A93B] hover:bg-[#EEB852] active:scale-[0.98] text-[#0B0C10] font-semibold text-base transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>Tocar Acorde</span>
            </button>

            <button
              type="button"
              onClick={handlePlayArpeggio}
              className={`inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg border font-semibold text-base transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] whitespace-nowrap shrink-0 cursor-pointer ${
                isArpeggiating
                  ? 'bg-[#252A38] border-[#E5A93B] text-[#E5A93B]'
                  : 'bg-[#1B1E28] hover:bg-[#232736] border-[#2E3445] text-zinc-100'
              }`}
            >
              <AudioLines className="w-5 h-5" aria-hidden="true" />
              <span>Arpegiar</span>
            </button>
          </div>
        </div>

        {/* Active Notes Breakdown Row */}
        <div className="pt-4 border-t border-[#1F2330] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <span className="text-sm font-medium text-zinc-400">Notas activas (grave a agudo):</span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
              {computed.notes.map((note, idx) => (
                <div
                  key={`${note.midi}-${idx}`}
                  className="inline-flex items-center gap-2.5"
                >
                  <span
                    className={`w-4 h-4 rounded-[4px] border shrink-0 ${NOTE_DOT_CLASSES[note.baseLetter]} ${
                      note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-lg font-bold text-white tracking-tight">
                    {note.displayName}
                    <span className="text-xs font-mono font-normal text-zinc-400 ml-0.5">
                      {note.octave}
                    </span>
                  </span>
                  <span className="text-sm text-zinc-400">{note.spanishName}</span>
                  <span className="text-xs font-mono text-zinc-500">({note.degree})</span>
                </div>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-zinc-400 hover:text-zinc-200 cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={autoPlay}
              onChange={(e) => setAutoPlay(e.target.checked)}
              className="w-4 h-4 rounded accent-[#E5A93B] cursor-pointer"
            />
            <span>Escuchar al cambiar</span>
          </label>
        </div>

        {/* 3-Octave Interactive Piano */}
        <PianoKeyboard activeNotes={computed.notes} arpeggioMidi={arpeggioMidi} />

        {/* Color Code Reference */}
        <ColorLegend />
      </section>

      {/* Controls Console: Root + Inversion + Chord Types */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        {/* Left Column: Root Selector & Inversion Selector */}
        <div className="lg:col-span-5 space-y-8">
          {/* Root Note Selector */}
          <div className="space-y-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-white">1. Nota Raíz</h2>
              <span className="text-sm text-zinc-400">12 tonalidades cromáticas</span>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2">
              {ROOT_OPTIONS.map((root) => {
                const isSelected = root.id === rootId;
                return (
                  <button
                    key={root.id}
                    type="button"
                    onClick={() => handleRootChange(root.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[56px] px-3 py-2.5 rounded-lg border flex flex-col items-center justify-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer ${
                      isSelected
                        ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                        : 'bg-[#13151C] hover:bg-[#1B1F2A] border-[#242836] text-zinc-100'
                    }`}
                  >
                    <span className="text-lg font-bold leading-tight">{root.label}</span>
                    <span
                      className={`text-xs leading-tight mt-0.5 ${
                        isSelected ? 'text-[#0B0C10]/80 font-medium' : 'text-zinc-400'
                      }`}
                    >
                      {root.spanish}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inversion Selector */}
          <div className="space-y-3.5 pt-6 border-t border-[#1E222D]">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-white">2. Inversión</h2>
              {computed.maxInversion < 3 && (
                <span className="text-xs text-zinc-400">
                  Acorde de 3 notas: hasta 2ª inversión
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {INVERSIONS.map((inv) => {
                const isDisabled = inv.value > computed.maxInversion;
                const isSelected = inv.value === inversion && !isDisabled;

                return (
                  <button
                    key={inv.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleInversionChange(inv.value)}
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-4 py-2.5 rounded-lg border text-sm md:text-base font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] whitespace-nowrap ${
                      isDisabled
                        ? 'bg-[#0F1117] border-[#1A1D26] text-zinc-600 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#222736] border-[#E5A93B] text-white font-semibold cursor-pointer'
                          : 'bg-[#13151C] hover:bg-[#1B1F2A] border-[#242836] text-zinc-200 cursor-pointer'
                    }`}
                  >
                    {inv.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Chord Types grouped by Category */}
        <div className="lg:col-span-7 space-y-6 lg:border-l lg:border-[#1E222D] lg:pl-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-white">3. Tipo de Acorde</h2>
            <span className="text-sm text-zinc-400">Tríadas · Séptimas · Tensiones</span>
          </div>

          <div className="space-y-6">
            {CHORD_CATEGORIES.map((category) => {
              const items = CHORD_TYPES.filter((c) => c.category === category.id);
              return (
                <div key={category.id} className="space-y-2.5">
                  <h3 className="text-sm font-medium text-zinc-400">{category.label}</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                    {items.map((chord) => {
                      const isSelected = chord.id === chordTypeId;
                      return (
                        <button
                          key={chord.id}
                          type="button"
                          onClick={() => handleTypeChange(chord.id)}
                          aria-pressed={isSelected}
                          className={`min-h-[48px] px-3.5 py-2.5 rounded-lg border text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#E5A93B] cursor-pointer flex items-center justify-between gap-2 ${
                            isSelected
                              ? 'bg-[#222736] border-[#E5A93B] text-white'
                              : 'bg-[#13151C] hover:bg-[#1B1F2A] border-[#242836] text-zinc-200'
                          }`}
                        >
                          <span className="text-base font-semibold whitespace-nowrap">
                            {chord.label}
                          </span>
                          <span
                            className={`text-xs font-mono truncate ${
                              isSelected ? 'text-[#E5A93B]' : 'text-zinc-500'
                            }`}
                          >
                            {chord.degrees.length}n
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
