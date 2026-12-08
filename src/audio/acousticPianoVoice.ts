/**
 * Musical note name to MIDI / frequency conversion helpers.
 * Pure math utilities with zero Web Audio node allocations.
 */

const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export function noteNameToMidi(toneName: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(toneName.trim());
  if (!match) return 60; // fallback C4
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number(match[3]);
  const base = NOTE_OFFSETS[letter] ?? 0;
  const shift = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0;
  return (octave + 1) * 12 + base + shift;
}

export function noteNameToFrequency(toneName: string): number {
  const midi = noteNameToMidi(toneName);
  return 440 * Math.pow(2, (midi - 69) / 12);
}
