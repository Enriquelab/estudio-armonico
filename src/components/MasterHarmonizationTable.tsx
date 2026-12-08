import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Info, Play, RotateCcw, Sparkles, Square } from 'lucide-react';
import {
  computeMasterHarmonization,
  computeSpecialScale,
  MASTER_CATEGORIES,
  MASTER_SCALES,
  MasterCategoryId,
  MasterChordCell,
  MasterColumnKey,
  MasterHarmonyRow,
  SPECIAL_SCALES,
} from '../music/masterHarmony';
import { BaseLetter, ROOT_OPTIONS } from '../music/theory';
import { rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';

interface MasterHarmonizationTableProps {
  rootId: string;
  onRootChange: (nextRootId: string) => void;
}

const NOTE_DOT_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] border-[#64B5F6]',
  D: 'bg-[#2E7D32] border-[#66BB6A]',
  E: 'bg-[#EAB308] border-[#FEF08A]',
  F: 'bg-[#EA580C] border-[#FDBA74]',
  G: 'bg-[#DC2626] border-[#FCA5A5]',
  A: 'bg-[#9333EA] border-[#D8B4FE]',
  B: 'bg-[#FF80AB] border-[#FFC1D6]',
};

const NOTE_SWATCH_CLASSES: Record<BaseLetter, string> = {
  C: 'bg-[#1565C0] text-white border-[#64B5F6]',
  D: 'bg-[#2E7D32] text-white border-[#66BB6A]',
  E: 'bg-[#EAB308] text-[#111318] border-[#FEF08A]',
  F: 'bg-[#EA580C] text-white border-[#FDBA74]',
  G: 'bg-[#DC2626] text-white border-[#FCA5A5]',
  A: 'bg-[#9333EA] text-white border-[#D8B4FE]',
  B: 'bg-[#FF80AB] text-[#111318] border-[#FFC1D6]',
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

const CHORD_COLUMNS: { key: MasterColumnKey; label: string }[] = [
  { key: 'triada', label: 'Tríada' },
  { key: 'septima', label: '7ª' },
  { key: 'novena', label: '9ª' },
  { key: 'oncena', label: '11ª' },
  { key: 'trecena', label: '13ª' },
];

export function MasterHarmonizationTable({
  rootId,
  onRootChange,
}: MasterHarmonizationTableProps) {
  const [categoryId, setCategoryId] = useState<MasterCategoryId>('fundamentales');
  const [scaleId, setScaleId] = useState<string>('mayor-jonica');
  const [specialScaleId, setSpecialScaleId] = useState<string>(SPECIAL_SCALES[0].id);
  const [specialChordIndex, setSpecialChordIndex] = useState<number | null>(null);
  const [selectedCellRef, setSelectedCellRef] = useState<{
    degreeIndex: number;
    column: MasterColumnKey;
  }>({ degreeIndex: 0, column: 'septima' });
  const [isPlayingScale, setIsPlayingScale] = useState<boolean>(false);
  const [activeScaleMidi, setActiveScaleMidi] = useState<number | null>(null);

  const isSpecialCategory = categoryId === 'pentatonicas-simetricas';

  const scalesInCategory = useMemo(
    () => MASTER_SCALES.filter((s) => s.category === categoryId),
    [categoryId]
  );

  const computed = useMemo(
    () => computeMasterHarmonization(rootId, scaleId),
    [rootId, scaleId]
  );

  const specialComputed = useMemo(
    () => computeSpecialScale(rootId, specialScaleId),
    [rootId, specialScaleId]
  );

  const selectedRow: MasterHarmonyRow =
    computed.rows[selectedCellRef.degreeIndex] ?? computed.rows[0];
  const selectedCell: MasterChordCell =
    selectedRow.cells[selectedCellRef.column] ?? selectedRow.cells.septima;

  const activeSpecialChord =
    specialChordIndex !== null ? specialComputed.chordExamples[specialChordIndex] ?? null : null;

  useEffect(() => {
    return () => {
      rhodesEngine.cancelArpeggio();
    };
  }, []);

  const stopScalePlayback = () => {
    rhodesEngine.cancelArpeggio();
    setIsPlayingScale(false);
    setActiveScaleMidi(null);
  };

  const handleCategoryChange = (nextCategory: MasterCategoryId) => {
    stopScalePlayback();
    setCategoryId(nextCategory);
    setSpecialChordIndex(null);

    if (nextCategory === 'pentatonicas-simetricas') {
      const nextSpec = computeSpecialScale(rootId, specialScaleId);
      if (nextSpec.notes[0]) {
        void rhodesEngine.playSingleNote(nextSpec.notes[0].toneName, '4n', 0.8);
      }
      return;
    }

    const firstScale = MASTER_SCALES.find((s) => s.category === nextCategory);
    if (firstScale) {
      setScaleId(firstScale.id);
      setSelectedCellRef({ degreeIndex: 0, column: 'septima' });
      const next = computeMasterHarmonization(rootId, firstScale.id);
      const tonicCell = next.rows[0]?.cells.septima;
      if (tonicCell) {
        void rhodesEngine.playChordBlock(
          tonicCell.notes.map((n) => n.toneName),
          1.55
        );
      }
    }
  };

  const handleScaleChange = (nextScaleId: string) => {
    stopScalePlayback();
    setScaleId(nextScaleId);
    setSelectedCellRef({ degreeIndex: 0, column: 'septima' });
    const next = computeMasterHarmonization(rootId, nextScaleId);
    const tonicCell = next.rows[0]?.cells.septima;
    if (tonicCell) {
      void rhodesEngine.playChordBlock(
        tonicCell.notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleSpecialScaleChange = (nextSpecialId: string) => {
    stopScalePlayback();
    setSpecialScaleId(nextSpecialId);
    setSpecialChordIndex(null);
    const nextSpec = computeSpecialScale(rootId, nextSpecialId);
    setIsPlayingScale(true);
    void rhodesEngine.playScaleRun(
      nextSpec.notes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setActiveScaleMidi(midi),
      () => {
        setIsPlayingScale(false);
        setActiveScaleMidi(null);
      },
      195
    );
  };

  const handleRootSelect = (nextRoot: string) => {
    stopScalePlayback();
    onRootChange(nextRoot);

    if (isSpecialCategory) {
      const nextSpec = computeSpecialScale(nextRoot, specialScaleId);
      if (specialChordIndex !== null && nextSpec.chordExamples[specialChordIndex]) {
        void rhodesEngine.playChordBlock(
          nextSpec.chordExamples[specialChordIndex].notes.map((n) => n.toneName),
          1.5
        );
      } else if (nextSpec.notes[0]) {
        void rhodesEngine.playSingleNote(nextSpec.notes[0].toneName, '4n', 0.8);
      }
      return;
    }

    const next = computeMasterHarmonization(nextRoot, scaleId);
    const targetRow = next.rows[selectedCellRef.degreeIndex] ?? next.rows[0];
    const targetCell = targetRow?.cells[selectedCellRef.column] ?? targetRow?.cells.septima;
    if (targetCell) {
      void rhodesEngine.playChordBlock(
        targetCell.notes.map((n) => n.toneName),
        1.5
      );
    }
  };

  const handleCellClick = (degreeIndex: number, column: MasterColumnKey, cell: MasterChordCell) => {
    stopScalePlayback();
    setSelectedCellRef({ degreeIndex, column });
    void rhodesEngine.playChordBlock(
      cell.notes.map((n) => n.toneName),
      1.75
    );
  };

  const handleSpecialNoteClick = (midi: number, toneName: string) => {
    stopScalePlayback();
    setSpecialChordIndex(null);
    setActiveScaleMidi(midi);
    void rhodesEngine.playSingleNote(toneName, '4n', 0.82);
    window.setTimeout(() => {
      setActiveScaleMidi((curr) => (curr === midi ? null : curr));
    }, 320);
  };

  const handleSpecialChordClick = (idx: number) => {
    stopScalePlayback();
    setSpecialChordIndex(idx);
    const chord = specialComputed.chordExamples[idx];
    if (chord) {
      void rhodesEngine.playChordBlock(
        chord.notes.map((n) => n.toneName),
        1.7
      );
    }
  };

  const handleTogglePlayScale = () => {
    if (isPlayingScale) {
      stopScalePlayback();
      return;
    }
    setSpecialChordIndex(null);
    setIsPlayingScale(true);
    const targetNotes = isSpecialCategory ? specialComputed.notes : computed.scaleNotes;
    void rhodesEngine.playScaleRun(
      targetNotes.map((n) => ({ midi: n.midi, toneName: n.toneName })),
      (midi) => setActiveScaleMidi(midi),
      () => {
        setIsPlayingScale(false);
        setActiveScaleMidi(null);
      },
      isSpecialCategory ? 200 : 215
    );
  };

  const pianoNotes = isSpecialCategory
    ? activeSpecialChord && !isPlayingScale
      ? activeSpecialChord.notes
      : specialComputed.notes
    : isPlayingScale
      ? computed.scaleNotes
      : selectedCell.notes;

  return (
    <div className="space-y-6">
      {/* Panel de Control: 12 Tonalidades + 3 Categorías + Selector de Escala/Modo */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-5">
        {/* Selector de las 12 tonalidades */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-zinc-200">
              Tonalidad (transponible a las 12 notas)
            </h2>
            <span className="text-xs sm:text-sm font-mono text-[#E5A93B]">
              {isSpecialCategory
                ? `${specialComputed.rootSpanish} (${specialComputed.rootLabel}) · ${specialComputed.scale.name}`
                : `${computed.rootSpanish} (${computed.rootLabel}) · ${computed.scale.name}`}
            </span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {ROOT_OPTIONS.map((root) => {
              const isSelected = root.id === rootId;
              return (
                <button
                  key={root.id}
                  type="button"
                  onClick={() => handleRootSelect(root.id)}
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

        {/* Selector de 4 Categorías */}
        <div className="pt-4 border-t border-[#1F2330] space-y-3">
          <div
            role="tablist"
            aria-label="Categorías de Escalas y Armonización"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
          >
            {MASTER_CATEGORIES.map((cat) => {
              const isActive = cat.id === categoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                    isActive
                      ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                      : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734] text-zinc-300'
                  }`}
                >
                  <div
                    className={`text-sm sm:text-base font-bold leading-snug ${
                      isActive ? 'text-[#E5A93B]' : 'text-white'
                    }`}
                  >
                    {cat.label}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">{cat.subtitle}</div>
                </button>
              );
            })}
          </div>

          {/* Botones de Escalas / Modos dentro de la Categoría */}
          <div
            className="flex flex-wrap items-center gap-2 pt-1"
            role="group"
            aria-label="Seleccionar escala o modo"
          >
            {isSpecialCategory
              ? SPECIAL_SCALES.map((sc) => {
                  const isSelected = sc.id === specialScaleId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleSpecialScaleChange(sc.id)}
                      aria-pressed={isSelected}
                      className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isSelected
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-semibold'
                          : 'bg-[#0F1117] hover:bg-[#181C27] border-[#252A38] text-zinc-200'
                      }`}
                    >
                      {sc.name}
                    </button>
                  );
                })
              : scalesInCategory.map((sc) => {
                  const isSelected = sc.id === scaleId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => handleScaleChange(sc.id)}
                      aria-pressed={isSelected}
                      className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isSelected
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-semibold'
                          : 'bg-[#0F1117] hover:bg-[#181C27] border-[#252A38] text-zinc-200'
                      }`}
                    >
                      {sc.shortName}
                    </button>
                  );
                })}
          </div>
        </div>
      </section>

      {isSpecialCategory ? (
        /* Vista Especial: Pentatónicas, Blues y Simétricas */
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-6">
          {/* Encabezado + Fórmula de Intervalos + Botón Reproducir en Rhodes */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#1F2330]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-zinc-400">
                <span className="text-[#E5A93B]">Pentatónicas, Blues y Simétricas</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{specialComputed.uniqueNoteCount} notas por octava</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {specialComputed.rootSpanish} ({specialComputed.rootLabel}) ·{' '}
                {specialComputed.scale.name}
              </h2>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
                <span className="text-base sm:text-lg font-mono font-semibold text-[#E5A93B] tabular-nums">
                  Fórmula: {specialComputed.scale.formulaText}
                </span>
                {specialComputed.scale.blueNoteIndex !== undefined &&
                  specialComputed.notes[specialComputed.scale.blueNoteIndex] && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8]">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      <span>
                        Blue Note (#4):{' '}
                        {specialComputed.notes[specialComputed.scale.blueNoteIndex].displayName} (
                        {specialComputed.notes[specialComputed.scale.blueNoteIndex].spanishName})
                      </span>
                    </span>
                  )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePlayScale}
              className={`inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] ${
                isPlayingScale
                  ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                  : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
              }`}
            >
              {isPlayingScale ? (
                <>
                  <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Detener Escala</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  <span>Reproducir en Rhodes</span>
                </>
              )}
            </button>
          </div>

          {/* Tira Interactiva de Notas con Colores Oficiales */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-zinc-200">
                Notas de la escala en {specialComputed.rootSpanish} ({specialComputed.rootLabel})
              </h3>
              <span className="text-xs text-zinc-400">
                Haz clic en cualquier nota para escucharla en el piano eléctrico
              </span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="flex items-center gap-2 min-w-max py-1">
                {specialComputed.notes.map((note, idx) => {
                  const isBlue = specialComputed.scale.blueNoteIndex === idx;
                  const isHighlighted = activeScaleMidi === note.midi;

                  return (
                    <button
                      key={`${specialComputed.scale.id}-${rootId}-note-${idx}`}
                      type="button"
                      onClick={() => handleSpecialNoteClick(note.midi, note.toneName)}
                      aria-label={`Escuchar nota ${note.displayName} (${note.degree})`}
                      className={`min-w-[70px] px-3 py-2.5 rounded-lg border-2 flex flex-col items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        NOTE_SWATCH_CLASSES[note.baseLetter]
                      } ${note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''} ${
                        isHighlighted
                          ? 'scale-105 ring-2 ring-[#E5A93B] ring-offset-2 ring-offset-[#13151C]'
                          : isBlue
                            ? 'ring-2 ring-[#38BDF8] ring-offset-2 ring-offset-[#13151C]'
                            : 'hover:brightness-110'
                      }`}
                    >
                      <span className="text-[10px] font-mono font-bold opacity-90 leading-none">
                        {isBlue ? `★ ${note.degree}` : note.degree}
                      </span>
                      <span className="text-base font-bold leading-tight mt-0.5">
                        {note.displayName}
                      </span>
                      <span className="text-[11px] font-medium opacity-85 leading-none">
                        {note.spanishName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tarjeta de Aplicación Práctica */}
          <div className="rounded-xl bg-[#0F1117] border border-[#232734] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 space-y-1.5 lg:pr-5 lg:border-r lg:border-[#1F2330]">
              <div className="text-xs font-mono text-[#E5A93B]">01. Aplicación práctica</div>
              <h3 className="text-base font-semibold text-white">Dónde y cómo usarla</h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {specialComputed.scale.practicalApplication}
              </p>
            </div>

            <div className="lg:col-span-4 space-y-1.5 lg:pr-5 lg:border-r lg:border-[#1F2330]">
              <div className="text-xs font-mono text-[#E5A93B]">02. Clave musical</div>
              <h3 className="text-base font-semibold text-white">
                {specialComputed.scale.keyInsightTitle}
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {specialComputed.keyInsightText}
              </p>
            </div>

            <div className="lg:col-span-3 space-y-2.5">
              <div className="text-xs font-mono text-[#E5A93B]">03. Acordes ideales</div>
              <div className="space-y-2">
                {specialComputed.chordExamples.map((chord, idx) => {
                  const isSelectedChord = specialChordIndex === idx && !isPlayingScale;
                  return (
                    <button
                      key={`${specialComputed.scale.id}-chord-${chord.symbol}`}
                      type="button"
                      onClick={() => handleSpecialChordClick(idx)}
                      aria-pressed={isSelectedChord}
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                        isSelectedChord
                          ? 'bg-[#1D2230] border-[#E5A93B] text-white'
                          : 'bg-[#13151C] hover:bg-[#191D28] border-[#252A38] text-zinc-200'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-mono font-bold ${
                            isSelectedChord ? 'text-[#E5A93B]' : 'text-white'
                          }`}
                        >
                          {chord.symbol}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">Escuchar</span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-0.5 leading-snug">
                        {chord.roleLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* Encabezado de la Escala + Tabla Interactiva de Armonización */
        <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-6">
        {/* Ficha Resumen: Nota Característica, Uso Práctico y Acordes Característicos */}
        <div className="space-y-4 pb-5 border-b border-[#1F2330]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              {computed.scale.parentOrigin && (
                <div className="text-xs font-mono text-[#E5A93B]">
                  {computed.scale.parentOrigin}
                </div>
              )}
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {computed.rootSpanish} · {computed.scale.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleTogglePlayScale}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                isPlayingScale
                  ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                  : 'bg-[#1D2230] hover:bg-[#262D40] border border-[#E5A93B]/60 text-white'
              }`}
            >
              {isPlayingScale ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>Detener Escala</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current text-[#E5A93B]" aria-hidden="true" />
                  <span>Escuchar Escala</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            <div className="space-y-1 md:pr-4 md:border-r md:border-[#1F2330]">
              <div className="text-xs font-mono text-[#E5A93B]">Nota característica</div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {computed.scale.characteristicNote}
              </p>
            </div>

            <div className="space-y-1 md:pr-4 md:border-r md:border-[#1F2330]">
              <div className="text-xs font-mono text-[#E5A93B]">Uso práctico</div>
              <p className="text-sm text-zinc-200 leading-relaxed">
                {computed.scale.practicalUse}
              </p>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-mono text-[#E5A93B]">Acordes característicos</div>
              <p className="text-sm text-zinc-200 leading-relaxed font-medium">
                {computed.scale.characteristicChordsSummary}
              </p>
            </div>
          </div>
        </div>

        {/* Tabla Maestra con Desplazamiento Horizontal Limpio en Celulares */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm sm:text-base font-semibold text-zinc-200">
              Matriz de Armonización por Grados (I al VII)
            </h3>
            <span className="text-xs text-zinc-400">
              Haz clic en cualquier acorde para escuchar todas sus voces en el piano Rhodes
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#232734] bg-[#0F1117]">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#232734] bg-[#141720] text-xs font-mono text-zinc-400">
                  <th
                    scope="col"
                    className="sticky left-0 z-20 bg-[#141720] px-4 py-3.5 font-semibold border-r border-[#232734] w-[112px]"
                  >
                    Grado
                  </th>
                  {CHORD_COLUMNS.map((col) => (
                    <th key={col.key} scope="col" className="px-2.5 py-3.5 font-semibold text-center">
                      {col.label}
                    </th>
                  ))}
                  <th scope="col" className="px-4 py-3.5 font-semibold min-w-[145px]">
                    Tensiones disponibles
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#1D212D]">
                {computed.rows.map((row) => {
                  const isChar = row.isCharacteristic;
                  return (
                    <tr
                      key={`${computed.scale.id}-${rootId}-row-${row.degreeIndex}`}
                      className={`transition-colors ${
                        isChar
                          ? 'bg-[#E5A93B]/[0.06] hover:bg-[#E5A93B]/[0.09]'
                          : 'hover:bg-[#151823]'
                      }`}
                    >
                      {/* Columna Fija: Grado Romano + Color de Fundamental + Marca Característica */}
                      <th
                        scope="row"
                        className={`sticky left-0 z-10 px-4 py-3 border-r border-[#232734] align-middle ${
                          isChar ? 'bg-[#19191B]' : 'bg-[#0F1117]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-3 h-3 rounded-[3px] border shrink-0 ${
                              NOTE_DOT_CLASSES[row.rootBaseLetter]
                            } ${row.rootIsAccidental ? HATCH_CLASS[row.rootBaseLetter] : ''}`}
                            aria-hidden="true"
                          />
                          <div>
                            <div className="text-sm sm:text-base font-mono font-bold text-white leading-none">
                              {row.romanBase}
                            </div>
                            {isChar && (
                              <div className="text-[10px] font-semibold text-[#E5A93B] mt-1 inline-flex items-center gap-1 whitespace-nowrap">
                                <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>Característico</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </th>

                      {/* 5 Columnas Clicables de Acordes: Tríada, 7ª, 9ª, 11ª, 13ª */}
                      {CHORD_COLUMNS.map((col) => {
                        const cell = row.cells[col.key];
                        const isActiveCell =
                          !isPlayingScale &&
                          selectedCellRef.degreeIndex === row.degreeIndex &&
                          selectedCellRef.column === col.key;

                        return (
                          <td key={cell.id} className="p-1.5 text-center align-middle">
                            <button
                              type="button"
                              onClick={() => handleCellClick(row.degreeIndex, col.key, cell)}
                              aria-pressed={isActiveCell}
                              title={
                                cell.hasAvoidNote
                                  ? `${cell.symbol} — Contiene nota a evitar: ${cell.avoidReasons.join('; ')}`
                                  : `Escuchar ${cell.symbol} (${cell.formula})`
                              }
                              className={`w-full px-2.5 py-2.5 rounded-lg border text-xs sm:text-sm font-mono transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                                isActiveCell
                                  ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold shadow-md'
                                  : cell.hasAvoidNote
                                    ? 'bg-[#0C0E14] hover:bg-[#171A24] border-dashed border-[#2C3142] text-zinc-400/80 hover:text-zinc-200 font-medium'
                                    : isChar
                                      ? 'bg-[#171A24] hover:bg-[#212636] border-[#E5A93B]/35 text-white font-semibold'
                                      : 'bg-[#141720] hover:bg-[#1D2230] border-[#252A38] text-zinc-100 font-semibold'
                              }`}
                            >
                              {cell.displayText}
                            </button>
                          </td>
                        );
                      })}

                      {/* Columna 7: Tensiones Disponibles */}
                      <td className="px-4 py-3 text-xs sm:text-sm font-mono text-zinc-300 align-middle whitespace-nowrap">
                        {row.availableTensions}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Leyenda de Notas a Evitar y Acordes Característicos */}
          <div className="rounded-lg bg-[#0F1117] border border-[#232838] p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed space-y-1">
              <p>
                <strong className="text-white font-mono">(Acorde)</strong> entre paréntesis indica{' '}
                <strong className="text-white">notas a evitar</strong>: son extensiones que caen a
                distancia de 9ª menor (un semitono) sobre una nota estructural del acorde —como la
                11ª natural en <span className="font-mono text-zinc-200">(CMaj11)</span> o{' '}
                <span className="font-mono text-zinc-200">(G11)</span>, o la b9 en{' '}
                <span className="font-mono text-zinc-200">(Em7b9)</span>—. En acompañamiento suelen
                evitarse o usarse solo como notas de paso; al hacer clic aquí podrás escucharlas
                completas y ver exactamente cuál nota genera el choque.
              </p>
              {computed.scale.isModalView && (
                <p className="text-zinc-400">
                  Las filas marcadas como{' '}
                  <strong className="text-[#E5A93B]">Característico</strong> destacan los acordes
                  que contienen la nota clave de <strong className="text-zinc-200">{computed.scale.shortName}</strong> y
                  definen de inmediato el color propio del modo.
                </p>
              )}
            </div>
          </div>
        </div>
        </section>
      )}

      {/* Piano Rhodes de 3 Octavas Siempre Visible y Sincronizado Debajo */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-xs font-mono text-[#E5A93B]">
              {isSpecialCategory
                ? activeSpecialChord && !isPlayingScale
                  ? 'Acorde de aplicación en el piano'
                  : 'Escala activa en el piano'
                : isPlayingScale
                  ? 'Escuchando escala'
                  : 'Acorde activo en el piano'}
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {isSpecialCategory
                ? activeSpecialChord && !isPlayingScale
                  ? `${activeSpecialChord.symbol} · ${activeSpecialChord.roleLabel}`
                  : `${specialComputed.rootSpanish} (${specialComputed.rootLabel}) · ${specialComputed.scale.name}`
                : isPlayingScale
                  ? `${computed.rootSpanish} · ${computed.scale.name}`
                  : `${selectedCell.displayText} (${selectedRow.romanBase})`}
            </h3>
            {isSpecialCategory ? (
              activeSpecialChord && !isPlayingScale ? (
                <button
                  type="button"
                  onClick={() => setSpecialChordIndex(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93B] hover:text-[#F5C563] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Volver a ver la escala en el piano</span>
                </button>
              ) : (
                <span className="text-xs sm:text-sm font-mono text-zinc-400">
                  {specialComputed.scale.formulaText}
                </span>
              )
            ) : (
              !isPlayingScale && (
                <span className="text-xs sm:text-sm font-mono text-zinc-400">
                  {selectedCell.formula} · {selectedCell.notes.length} voces
                </span>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {pianoNotes.map((note, idx) => (
              <span key={`${note.midi}-${idx}`} className="inline-flex items-center gap-1.5 text-sm">
                <span
                  className={`w-3.5 h-3.5 rounded-[3px] border shrink-0 ${
                    NOTE_DOT_CLASSES[note.baseLetter]
                  } ${note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''}`}
                  aria-hidden="true"
                />
                <span className="font-bold text-zinc-100">{note.displayName}</span>
                <span className="text-xs font-mono text-zinc-500">({note.degree})</span>
              </span>
            ))}
          </div>
        </div>

        {/* Aviso contextual puntual si el acorde pulsado tiene nota a evitar */}
        {!isSpecialCategory && !isPlayingScale && selectedCell.hasAvoidNote && (
          <div
            role="status"
            className="rounded-lg bg-[#231B12] border border-[#E5A93B]/45 px-4 py-3 flex items-start gap-2.5 text-sm"
          >
            <AlertTriangle className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-amber-100/95 leading-snug">
              <strong className="text-[#F5C563]">Choque armónico (nota a evitar):</strong>{' '}
              {selectedCell.avoidReasons.join(' · ')}. Se reproduce con todas sus voces para que
              puedas entrenar el oído e identificar esa fricción.
            </div>
          </div>
        )}

        <PianoKeyboard activeNotes={pianoNotes} arpeggioMidi={activeScaleMidi} />

        <ColorLegend />
      </section>
    </div>
  );
}
