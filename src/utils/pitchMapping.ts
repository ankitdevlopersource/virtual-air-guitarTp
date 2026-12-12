import type { NoteInfo, ScaleId } from '../types/music';

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export interface ScaleDefinition {
  id: ScaleId;
  label: string;
  rootMidiOffset: number;
  intervals: number[];
}

export const SCALES: Record<ScaleId, ScaleDefinition> = {
  c_major: {
    id: 'c_major',
    label: 'C Major',
    rootMidiOffset: 0,
    intervals: [0, 2, 4, 5, 7, 9, 11],
  },
  a_minor: {
    id: 'a_minor',
    label: 'A Minor',
    rootMidiOffset: 9,
    intervals: [0, 2, 3, 5, 7, 8, 10],
  },
  c_pentatonic_major: {
    id: 'c_pentatonic_major',
    label: 'C Pentatonic',
    rootMidiOffset: 0,
    intervals: [0, 2, 4, 7, 9],
  },
  a_pentatonic_minor: {
    id: 'a_pentatonic_minor',
    label: 'A Minor Pentatonic',
    rootMidiOffset: 9,
    intervals: [0, 3, 5, 7, 10],
  },
  d_dorian: {
    id: 'd_dorian',
    label: 'D Dorian',
    rootMidiOffset: 2,
    intervals: [0, 2, 3, 5, 7, 9, 10],
  },
  e_blues: {
    id: 'e_blues',
    label: 'E Blues',
    rootMidiOffset: 4,
    intervals: [0, 3, 5, 6, 7, 10],
  },
  chromatic: {
    id: 'chromatic',
    label: 'Chromatic',
    rootMidiOffset: 0,
    intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  },
};

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNoteParts(midi: number): { name: string; noteOnly: string; octave: number } {
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;
  const noteOnly = NOTE_NAMES[pc];
  return {
    name: `${noteOnly}${octave}`,
    noteOnly,
    octave,
  };
}

export function buildScaleLadder(
  scaleId: ScaleId,
  baseOctave: number,
  octaveSpan: number
): NoteInfo[] {
  const scale = SCALES[scaleId] ?? SCALES.c_major;
  const clampedBase = Math.max(2, Math.min(5, baseOctave));
  const clampedSpan = Math.max(1, Math.min(3, octaveSpan));
  const baseMidi = (clampedBase + 1) * 12 + scale.rootMidiOffset;
  const notes: NoteInfo[] = [];

  for (let oct = 0; oct < clampedSpan; oct++) {
    for (let deg = 0; deg < scale.intervals.length; deg++) {
      const midi = baseMidi + oct * 12 + scale.intervals[deg];
      if (midi > 96) continue; // cap around C7
      const parts = midiToNoteParts(midi);
      notes.push({
        midi,
        name: parts.name,
        noteOnly: parts.noteOnly,
        octave: parts.octave,
        frequency: midiToFrequency(midi),
        scaleDegreeIndex: deg,
      });
    }
  }

  // Add top tonic note for satisfying full octave closure (e.g., C3..C5)
  const topMidi = baseMidi + clampedSpan * 12;
  if (topMidi <= 96) {
    const topParts = midiToNoteParts(topMidi);
    notes.push({
      midi: topMidi,
      name: topParts.name,
      noteOnly: topParts.noteOnly,
      octave: topParts.octave,
      frequency: midiToFrequency(topMidi),
      scaleDegreeIndex: 0,
    });
  }

  return notes;
}
