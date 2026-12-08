import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Minus,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  X,
} from 'lucide-react';
import {
  computeTransposedSong,
  getTransposerKeyOptions,
  normalizeSearchText,
  SONG_GENRE_FILTERS,
  SONG_GENRE_GROOVE_MAP,
  SONGBOOK_SONGS,
  SongEntry,
  SongGenreFilter,
} from '../music/songbook';
import { BaseLetter } from '../music/theory';
import { GroovePatternId, rhodesEngine } from '../audio/rhodesEngine';
import { PianoKeyboard } from './PianoKeyboard';
import { ColorLegend } from './ColorLegend';
import { ProgressionRhythmToggle } from './ProgressionRhythmToggle';

interface SongbookModeProps {
  masterBpm: number;
  onMasterBpmChange: (nextBpm: number) => void;
}

type SongPlaybackStyle = 'groove' | 'simple';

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

function formatSemitoneDelta(shift: number): string {
  const normalized = ((shift % 12) + 12) % 12;
  if (normalized === 0) return 'Original';
  const signed = normalized > 6 ? normalized - 12 : normalized;
  return signed > 0 ? `+${signed} st` : `${signed} st`;
}

export function SongbookMode({ masterBpm, onMasterBpmChange }: SongbookModeProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<SongGenreFilter>('todos');
  const [selectedSongId, setSelectedSongId] = useState<string>(SONGBOOK_SONGS[0].id);
  const [semitoneShift, setSemitoneShift] = useState<number>(0);
  const [playbackStyle, setPlaybackStyle] = useState<SongPlaybackStyle>('groove');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeBarIndex, setActiveBarIndex] = useState<number>(0);
  const [activeBeatIndex, setActiveBeatIndex] = useState<number>(0);

  const studyPanelRef = useRef<HTMLDivElement | null>(null);

  const selectedSong: SongEntry = useMemo(
    () => SONGBOOK_SONGS.find((s) => s.id === selectedSongId) ?? SONGBOOK_SONGS[0],
    [selectedSongId]
  );

  const boleroClassics = useMemo(
    () => SONGBOOK_SONGS.filter((s) => s.genre === 'bolero'),
    []
  );

  // Pre-compute original chord symbols once for rich search indexing
  const songSearchIndex = useMemo(() => {
    const map = new Map<string, string>();
    for (const song of SONGBOOK_SONGS) {
      const orig = computeTransposedSong(song, 0);
      const chordSymbols = orig.measures.map((m) => m.symbol).join(' ');
      const romans = orig.measures.map((m) => m.roman).join(' ');
      const blob = [
        song.title,
        song.artist,
        song.genreLabel,
        orig.originalKeySymbol,
        orig.originalKeySpanish,
        song.progressionTag,
        chordSymbols,
        romans,
        song.harmonicSecret,
        song.teachingNote ?? '',
        ...song.searchKeywords,
      ].join(' ');
      map.set(song.id, normalizeSearchText(blob));
    }
    return map;
  }, []);

  const filteredSongs = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    return SONGBOOK_SONGS.filter((song) => {
      if (selectedGenre !== 'todos' && song.genre !== selectedGenre) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = songSearchIndex.get(song.id) ?? '';
      return haystack.includes(normalizedQuery);
    });
  }, [searchQuery, selectedGenre, songSearchIndex]);

  const transposed = useMemo(
    () => computeTransposedSong(selectedSong, semitoneShift),
    [selectedSong, semitoneShift]
  );

  const keyOptions = useMemo(
    () => getTransposerKeyOptions(selectedSong.keyMode),
    [selectedSong.keyMode]
  );

  const safeBarIndex = Math.min(activeBarIndex, transposed.measures.length - 1);
  const currentMeasure = transposed.measures[safeBarIndex] ?? transposed.measures[0];

  const activeGroovePattern: GroovePatternId =
    playbackStyle === 'simple' ? 'simple' : SONG_GENRE_GROOVE_MAP[selectedSong.genre];

  // Clean up audio loop when leaving Mode 5
  useEffect(() => {
    return () => {
      rhodesEngine.stopStyleLoop();
    };
  }, []);

  // Sync live master BPM changes into Tone.js Transport while playing
  useEffect(() => {
    if (isPlaying) {
      rhodesEngine.updateLoopBpm(masterBpm);
    }
  }, [masterBpm, isPlaying]);

  // Sync live transposition or Groove/Simple toggle without interrupting playback
  useEffect(() => {
    if (!isPlaying) return;
    rhodesEngine.updateProgressionLoop({
      groovePattern: activeGroovePattern,
      measures: transposed.measures.map((m) => ({
        toneNames: m.notes.map((n) => n.toneName),
      })),
    });
  }, [transposed, activeGroovePattern, isPlaying]);

  const handleSelectSong = (song: SongEntry) => {
    const isSameSong = song.id === selectedSong.id;
    setSelectedSongId(song.id);
    setSemitoneShift(0);
    setActiveBarIndex(0);
    setActiveBeatIndex(0);
    onMasterBpmChange(song.defaultBpm);

    const nextView = computeTransposedSong(song, 0);
    const nextPattern: GroovePatternId =
      playbackStyle === 'simple' ? 'simple' : SONG_GENRE_GROOVE_MAP[song.genre];

    if (isPlaying) {
      if (!isSameSong && song.chords.length !== selectedSong.chords.length) {
        void rhodesEngine.startProgressionLoop(
          {
            groovePattern: nextPattern,
            measures: nextView.measures.map((m) => ({
              toneNames: m.notes.map((n) => n.toneName),
            })),
          },
          song.defaultBpm,
          {
            onStep: (barIdx, beatIdx) => {
              setActiveBarIndex(barIdx);
              setActiveBeatIndex(beatIdx);
            },
          }
        );
      } else {
        rhodesEngine.updateProgressionLoop({
          groovePattern: nextPattern,
          measures: nextView.measures.map((m) => ({
            toneNames: m.notes.map((n) => n.toneName),
          })),
        });
        rhodesEngine.updateLoopBpm(song.defaultBpm);
      }
    } else {
      void rhodesEngine.playChordBlock(
        nextView.measures[0].notes.map((n) => n.toneName),
        1.55
      );
    }
  };

  const handleTogglePlayback = async () => {
    if (isPlaying) {
      rhodesEngine.stopStyleLoop();
      setIsPlaying(false);
      setActiveBeatIndex(0);
      return;
    }

    setIsPlaying(true);
    setActiveBarIndex(0);
    setActiveBeatIndex(0);
    await rhodesEngine.startProgressionLoop(
      {
        groovePattern: activeGroovePattern,
        measures: transposed.measures.map((m) => ({
          toneNames: m.notes.map((n) => n.toneName),
        })),
      },
      masterBpm,
      {
        onStep: (barIdx, beatIdx) => {
          setActiveBarIndex(barIdx);
          setActiveBeatIndex(beatIdx);
        },
      }
    );
  };

  const handleTransposeByStep = (delta: number) => {
    const nextShift = (((semitoneShift + delta) % 12) + 12) % 12;
    setSemitoneShift(nextShift);
    if (!isPlaying) {
      const preview = computeTransposedSong(selectedSong, nextShift);
      const bar = preview.measures[safeBarIndex] ?? preview.measures[0];
      void rhodesEngine.playChordBlock(
        bar.notes.map((n) => n.toneName),
        1.4
      );
    }
  };

  const handleSelectTargetKey = (targetPc: number) => {
    const nextShift = (((targetPc - selectedSong.tonicPc) % 12) + 12) % 12;
    setSemitoneShift(nextShift);
    if (!isPlaying) {
      const preview = computeTransposedSong(selectedSong, nextShift);
      const bar = preview.measures[safeBarIndex] ?? preview.measures[0];
      void rhodesEngine.playChordBlock(
        bar.notes.map((n) => n.toneName),
        1.4
      );
    }
  };

  const handleResetKey = () => {
    if (semitoneShift === 0) return;
    setSemitoneShift(0);
    if (!isPlaying) {
      const preview = computeTransposedSong(selectedSong, 0);
      const bar = preview.measures[safeBarIndex] ?? preview.measures[0];
      void rhodesEngine.playChordBlock(
        bar.notes.map((n) => n.toneName),
        1.4
      );
    }
  };

  const handleMeasureClick = (barIdx: number) => {
    setActiveBarIndex(barIdx);
    if (!isPlaying) {
      const measure = transposed.measures[barIdx];
      if (measure) {
        void rhodesEngine.playChordBlock(
          measure.notes.map((n) => n.toneName),
          1.6
        );
      }
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedGenre('todos');
  };

  return (
    <div className="space-y-7">
      {/* Encabezado + Buscador + 10 Filtros de Género */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Cancionero Armónico · Éxitos Mundiales
          </h1>
          <span className="text-sm text-zinc-400 tabular-nums">
            {filteredSongs.length} de {SONGBOOK_SONGS.length} canciones ·{' '}
            {SONG_GENRE_FILTERS.length - 1} géneros musicales
          </span>
        </div>

        {/* Barra de búsqueda rápida */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Buscar por canción, artista o progresión (ej. "II-V-I", "Peso Pluma", "Stevie Wonder")...'
            aria-label="Buscar canción, artista o progresión"
            className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#13151C] border border-[#252A38] text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#E5A93B] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Borrar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1E2230] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Filtros rápidos de género (Todos + 9 estilos) */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrar canciones por género"
        >
          {SONG_GENRE_FILTERS.map((genre) => {
            const isActive = selectedGenre === genre.id;
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => setSelectedGenre(genre.id)}
                aria-pressed={isActive}
                className={`px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] ${
                  isActive
                    ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-semibold'
                    : 'bg-[#13151C] border-[#232734] text-zinc-300 hover:bg-[#191D28] hover:text-white'
                }`}
              >
                {genre.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Distribución Maestro–Detalle: Catálogo a la Izquierda + Ficha de Estudio a la Derecha */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna Izquierda: Catálogo Filtrable */}
        <aside
          aria-label="Catálogo de canciones"
          className="lg:col-span-4 rounded-xl bg-[#13151C] border border-[#232734] overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-[#1F2330] flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-zinc-200">Catálogo de Canciones</span>
            <span className="text-xs font-mono text-zinc-400 tabular-nums">
              {filteredSongs.length} {filteredSongs.length === 1 ? 'tema' : 'temas'}
            </span>
          </div>

          {filteredSongs.length === 0 ? (
            <div className="p-6 text-center space-y-3">
              <Music2 className="w-7 h-7 text-zinc-600 mx-auto" aria-hidden="true" />
              <p className="text-sm text-zinc-300">
                No encontramos canciones que coincidan con tu búsqueda.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-lg bg-[#1D2230] hover:bg-[#262D40] border border-[#E5A93B] text-sm font-medium text-white transition-colors cursor-pointer"
              >
                Limpiar búsqueda y filtros
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#1D212D] max-h-[340px] lg:max-h-[670px] overflow-y-auto">
              {filteredSongs.map((song) => {
                const isSelected = song.id === selectedSong.id;
                const origKey = computeTransposedSong(song, 0).originalKeySymbol;
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => handleSelectSong(song)}
                    aria-current={isSelected ? 'true' : undefined}
                    className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E5A93B] ${
                      isSelected
                        ? 'bg-[#1D2230] text-white'
                        : 'bg-transparent hover:bg-[#171B26] text-zinc-200'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-sm sm:text-base font-bold leading-snug ${
                          isSelected ? 'text-[#E5A93B]' : 'text-white'
                        }`}
                      >
                        {song.title}
                      </span>
                      <span className="text-xs font-mono text-zinc-400 shrink-0 tabular-nums">
                        {origKey}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-zinc-400 mt-0.5 leading-snug">
                      {song.artist}
                    </div>
                    <div className="text-xs text-zinc-500 mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-snug">
                      <span className="text-zinc-400">{song.genreLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono break-words">{song.progressionTag}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Columna Derecha: Ficha de Estudio Interactiva */}
        <div
          ref={studyPanelRef}
          className="lg:col-span-8 rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-6 scroll-mt-24"
        >
          {/* Ficha Técnica */}
          <div className="space-y-3 pb-5 border-b border-[#1F2330]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-zinc-400">
              <span className="text-[#E5A93B] font-semibold">{selectedSong.genreLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                Tonalidad original:{' '}
                <strong className="text-zinc-200 font-mono">{transposed.originalKeySymbol}</strong>{' '}
                ({transposed.originalKeySpanish})
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedSong.defaultBpm} BPM sugeridos</span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
                {selectedSong.title}
              </h2>
              <p className="text-base text-zinc-400 mt-0.5">{selectedSong.artist}</p>
            </div>

            {/* El Secreto Armónico + Nota Técnica */}
            <div className="rounded-lg bg-[#0F1117] border border-[#232734] p-4 space-y-2.5">
              <div className="space-y-1">
                <div className="text-xs font-mono text-[#E5A93B]">El secreto armónico</div>
                <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                  {selectedSong.harmonicSecret}
                </p>
              </div>
              {selectedSong.teachingNote && (
                <div className="pt-2.5 border-t border-[#1D2230] space-y-1">
                  <div className="text-xs font-mono text-sky-300">Nota técnica · Qué enseña</div>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    {selectedSong.teachingNote}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Transportador en Tiempo Real (12 Tonalidades) */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F2330]">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-white">Transportador en vivo</div>
              <div className="text-xs sm:text-sm text-zinc-400">
                Tonalidad activa:{' '}
                <strong className="text-[#E5A93B] font-mono">{transposed.keySymbol}</strong> (
                {transposed.keySpanish}) ·{' '}
                <span className="font-mono tabular-nums">
                  {formatSemitoneDelta(semitoneShift)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleTransposeByStep(-1)}
                aria-label="Bajar 1 semitono"
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg bg-[#0F1117] hover:bg-[#1B1F2B] border border-[#262B3A] text-sm font-mono font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1</span>
              </button>

              <select
                aria-label="Elegir tonalidad de destino"
                value={transposed.targetTonicPc}
                onChange={(e) => handleSelectTargetKey(Number(e.target.value))}
                className="px-3 py-2.5 rounded-lg bg-[#0F1117] border border-[#262B3A] text-sm font-medium text-white focus:outline-none focus:border-[#E5A93B] cursor-pointer"
              >
                {keyOptions.map((opt) => (
                  <option key={opt.pc} value={opt.pc}>
                    {selectedSong.keyMode === 'major' ? opt.majorLabel : opt.minorLabel} —{' '}
                    {opt.spanishName}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleTransposeByStep(1)}
                aria-label="Subir 1 semitono"
                className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg bg-[#0F1117] hover:bg-[#1B1F2B] border border-[#262B3A] text-sm font-mono font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>1</span>
              </button>

              {semitoneShift !== 0 && (
                <button
                  type="button"
                  onClick={handleResetKey}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#1D2230] hover:bg-[#262D40] border border-[#E5A93B]/60 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#E5A93B]" aria-hidden="true" />
                  <span>Original</span>
                </button>
              )}
            </div>
          </div>

          {/* Controles de Reproducción + Groove / Bloque Simple + Pulso */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleTogglePlayback()}
                className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A93B] ${
                  isPlaying
                    ? 'bg-[#DC2626] hover:bg-[#EF4444] text-white'
                    : 'bg-[#E5A93B] hover:bg-[#EEB852] text-[#0B0C10]'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Detener</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>Reproducir</span>
                  </>
                )}
              </button>

              <ProgressionRhythmToggle compact />

              {/* Interruptor Groove del Género vs Bloque Simple */}
              <div
                className="inline-flex items-center p-1 rounded-lg bg-[#0F1117] border border-[#232734]"
                role="group"
                aria-label="Estilo de acompañamiento"
              >
                <button
                  type="button"
                  onClick={() => setPlaybackStyle('groove')}
                  aria-pressed={playbackStyle === 'groove'}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors text-center leading-tight cursor-pointer ${
                    playbackStyle === 'groove'
                      ? 'bg-[#1E2332] text-[#E5A93B] font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Groove {selectedSong.genreLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackStyle('simple')}
                  aria-pressed={playbackStyle === 'simple'}
                  className={`px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    playbackStyle === 'simple'
                      ? 'bg-[#1E2332] text-[#E5A93B] font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Bloque Simple
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-4">
              <span className="text-xs sm:text-sm font-mono text-zinc-400 tabular-nums">
                BPM Maestro: <strong className="text-white">{masterBpm}</strong>
              </span>

              <div
                className="flex items-center gap-1.5 font-mono text-xs tabular-nums"
                aria-label="Pulso del compás"
              >
                {[0, 1, 2, 3].map((beat) => {
                  const isBeatActive = isPlaying && activeBeatIndex === beat;
                  return (
                    <span
                      key={beat}
                      className={`w-7 h-7 rounded-md flex items-center justify-center border transition-colors duration-100 ${
                        isBeatActive
                          ? 'bg-[#E5A93B] border-[#E5A93B] text-[#0B0C10] font-bold'
                          : 'bg-[#0F1117] border-[#232734] text-zinc-500'
                      }`}
                    >
                      {beat + 1}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Progresión con Doble Lectura (Cifrado Americano arriba / Números Romanos abajo) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm sm:text-base font-semibold text-zinc-200">
                Progresión ({transposed.measures.length} compases) · Doble lectura
              </h3>
              <span className="text-xs sm:text-sm text-zinc-400">
                Toca cualquier compás para escuchar el acorde y verlo en el piano
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {transposed.measures.map((measure, idx) => {
                const isCurrent = idx === safeBarIndex;
                return (
                  <button
                    key={`${selectedSong.id}-bar-${measure.bar}`}
                    type="button"
                    onClick={() => handleMeasureClick(idx)}
                    aria-pressed={isCurrent}
                    className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] space-y-1.5 ${
                      isCurrent
                        ? 'bg-[#1D2230] border-[#E5A93B]'
                        : 'bg-[#0F1117] hover:bg-[#171A24] border-[#222633]'
                    }`}
                  >
                    <div className="text-[11px] font-mono tabular-nums text-zinc-500">
                      Compás {measure.bar}
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug break-words">
                      {measure.symbol}
                    </div>
                    <div
                      className={`text-sm font-mono font-semibold pt-0.5 ${
                        isCurrent ? 'text-[#E5A93B]' : 'text-zinc-400'
                      }`}
                    >
                      {measure.roman}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Teclado Visual de 3 Octavas Siempre Visible y Sincronizado */}
      <section className="rounded-xl bg-[#13151C] border border-[#232734] p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-sm font-medium text-zinc-400">
              Sonando ahora —{' '}
              <strong className="text-white">{currentMeasure.symbol}</strong>{' '}
              <span className="font-mono text-[#E5A93B]">({currentMeasure.roman})</span>:
            </span>
            {currentMeasure.notes.map((note, idx) => (
              <div key={`${note.midi}-${idx}`} className="inline-flex items-center gap-2">
                <span
                  className={`w-3.5 h-3.5 rounded-[3px] border shrink-0 ${NOTE_DOT_CLASSES[note.baseLetter]} ${
                    note.isAccidental ? HATCH_CLASS[note.baseLetter] : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="text-sm sm:text-base font-bold text-white">
                  {note.displayName}
                  <span className="text-xs font-mono font-normal text-zinc-400 ml-0.5">
                    {note.octave}
                  </span>
                </span>
                <span className="text-xs font-mono text-zinc-500">({note.degree})</span>
              </div>
            ))}
          </div>

          <span className="text-xs sm:text-sm font-mono text-[#E5A93B] tabular-nums">
            {currentMeasure.formula}
          </span>
        </div>

        <PianoKeyboard activeNotes={currentMeasure.notes} arpeggioMidi={null} />

        <ColorLegend />
      </section>

      {/* Sección Especial: Clásicos del Bolero (solo visible en el género Bolero o al estudiar un bolero) */}
      {(selectedGenre === 'bolero' ||
        (selectedGenre === 'todos' && selectedSong.genre === 'bolero')) &&
        boleroClassics.length > 0 && (
          <section
            aria-label="Clásicos del Bolero"
            className="rounded-xl bg-[#13151C] border border-[#232734] p-5 md:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#1F2330]">
              <div className="space-y-1">
                <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                  Clásicos del Bolero
                </h2>
                <p className="text-sm text-zinc-400">
                  Selecciona cualquiera de estas {boleroClassics.length} obras maestras para tocar su progresión en el piano Rhodes y transponerla a las 12 tonalidades.
                </p>
              </div>
              <span className="text-xs sm:text-sm font-mono text-[#E5A93B] shrink-0 tabular-nums">
                {boleroClassics.length} canciones · Transponible a 12 tonos
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {boleroClassics.map((song) => {
                const isSelected = song.id === selectedSong.id;
                const origView = computeTransposedSong(song, 0);
                return (
                  <button
                    key={`classic-bolero-${song.id}`}
                    type="button"
                    onClick={() => {
                      handleSelectSong(song);
                      studyPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    aria-pressed={isSelected}
                    className={`p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A93B] flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#1D2230] border-[#E5A93B]'
                        : 'bg-[#0F1117] hover:bg-[#171B26] border-[#232734]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3
                          className={`text-base sm:text-lg font-bold leading-snug ${
                            isSelected ? 'text-[#E5A93B]' : 'text-white'
                          }`}
                        >
                          {song.title}
                        </h3>
                        <span className="text-xs font-mono text-zinc-400 shrink-0 tabular-nums">
                          {origView.originalKeySymbol} · {song.chords.length} comp.
                        </span>
                      </div>

                      <div className="text-xs text-zinc-400">{song.artist}</div>

                      <div className="px-3 py-2 rounded-lg bg-[#13151C] border border-[#222634] font-mono text-xs text-[#E5A93B] leading-relaxed">
                        {song.progressionTag}
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#1D2230]">
                      <div className="text-[11px] font-mono text-zinc-400">Qué enseña</div>
                      <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                        {song.teachingNote ?? song.harmonicSecret}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
    </div>
  );
}
