import type { CalibrationBounds, HandChannel, NoteInfo, ScaleId } from '../types/music';
import { buildScaleLadder, midiToFrequency, SCALES } from '../utils/pitchMapping';

export interface MappedZonePosition {
  note: NoteInfo;
  continuousFrequency: number;
  normalizedX: number;
  normalizedY: number;
  zoneLadderIndex: number;
}

export function normalizeWithinBounds(
  value: number,
  min: number,
  max: number
): number {
  const span = Math.max(0.08, max - min);
  return Math.max(0, Math.min(1, (value - min) / span));
}

/**
 * Maps a hand's 2D position inside its independent music zone to a stable
 * musical note and continuous pitch frequency.
 *
 * - Vertical axis (higher up = higher pitch) controls octave / vertical pitch tier.
 * - Horizontal axis within the hand's zone selects the scale degree.
 * - Optional previousIndex hysteresis prevents rapid jitter at note boundaries.
 */
export function mapHandPositionToNote(params: {
  x: number;
  y: number;
  channel: HandChannel;
  bounds: CalibrationBounds;
  scaleId: ScaleId;
  baseOctave: number;
  octaveSpan: number;
  previousLadderIndex?: number | null;
}): MappedZonePosition {
  const {
    x,
    y,
    bounds,
    scaleId,
    baseOctave,
    octaveSpan,
    previousLadderIndex = null,
  } = params;

  const nx = normalizeWithinBounds(x, bounds.minX, bounds.maxX);
  // Invert Y so moving hand UP increases pitch
  const ny = 1 - normalizeWithinBounds(y, bounds.minY, bounds.maxY);

  const scale = SCALES[scaleId] ?? SCALES.c_major;
  const ladder = buildScaleLadder(scaleId, baseOctave, octaveSpan);

  // Combine vertical pitch weight (70%) + horizontal scale-degree weight (30%)
  // so both moving up/down AND moving horizontally across the zone select distinct musical notes.
  const degreeCount = scale.intervals.length;
  const verticalOctaveProgress = ny * Math.max(1, octaveSpan);
  const horizontalDegreeOffset = nx * (degreeCount - 1);

  const rawIndexFloat =
    Math.floor(verticalOctaveProgress * degreeCount * 0.7 + horizontalDegreeOffset * 0.3 + ny * (ladder.length - 1) * 0.35);

  // Cleaner, deterministic 2D grid index:
  // Vertical position selects octave row (plus fine pitch within octave),
  // Horizontal position selects scale degree within that octave.
  const octaveRow = Math.min(
    Math.max(0, octaveSpan - 1),
    Math.floor(ny * octaveSpan)
  );
  const degIndex = Math.min(degreeCount - 1, Math.floor(nx * degreeCount));
  // Combine vertical pitch height & horizontal note degree into unified ladder index
  const combinedPosition = Math.max(
    0,
    Math.min(1, ny * 0.72 + nx * 0.28)
  );
  const gridIndex = octaveRow * degreeCount + degIndex;
  const targetFloat = (gridIndex * 0.5 + combinedPosition * (ladder.length - 1) * 0.5);

  let ladderIndex = Math.max(0, Math.min(ladder.length - 1, Math.round(targetFloat)));

  // Hysteresis band around boundary (only switch if moved clearly past 0.22 of a step)
  if (
    previousLadderIndex !== null &&
    previousLadderIndex >= 0 &&
    previousLadderIndex < ladder.length &&
    Math.abs(targetFloat - previousLadderIndex) < 0.58 &&
    Math.abs(rawIndexFloat - previousLadderIndex) <= 1
  ) {
    ladderIndex = previousLadderIndex;
  }

  const note = ladder[ladderIndex] ?? ladder[0];

  // Continuous frequency glides smoothly across full vertical+horizontal range
  const minMidi = ladder[0].midi;
  const maxMidi = ladder[ladder.length - 1].midi;
  const continuousMidi = minMidi + (ny * 0.8 + nx * 0.2) * (maxMidi - minMidi);
  const continuousFrequency = midiToFrequency(continuousMidi);

  return {
    note,
    continuousFrequency,
    normalizedX: nx,
    normalizedY: ny,
    zoneLadderIndex: ladderIndex,
  };
}
