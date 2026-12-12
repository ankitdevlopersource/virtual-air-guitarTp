import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScaleLadder, midiToFrequency } from '../utils/pitchMapping';
import { mapHandPositionToNote } from './noteMapping';

test('midiToFrequency returns 440Hz for A4 (MIDI 69)', () => {
  assert.equal(Math.round(midiToFrequency(69)), 440);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.01);
});

test('buildScaleLadder produces C Major notes across 2 octaves plus top tonic', () => {
  const ladder = buildScaleLadder('c_major', 3, 2);
  assert.equal(ladder[0].name, 'C3');
  assert.equal(ladder[ladder.length - 1].name, 'C5');
  assert.equal(ladder.length, 15);
});

test('mapHandPositionToNote raises pitch when moving upward and maps left/right independently', () => {
  const boundsLeft = { minX: 0.05, maxX: 0.45, minY: 0.1, maxY: 0.9 };
  const boundsRight = { minX: 0.55, maxX: 0.95, minY: 0.1, maxY: 0.9 };

  const lowLeft = mapHandPositionToNote({
    x: 0.1,
    y: 0.88,
    channel: 'left',
    bounds: boundsLeft,
    scaleId: 'c_major',
    baseOctave: 3,
    octaveSpan: 2,
  });

  const highLeft = mapHandPositionToNote({
    x: 0.4,
    y: 0.12,
    channel: 'left',
    bounds: boundsLeft,
    scaleId: 'c_major',
    baseOctave: 3,
    octaveSpan: 2,
  });

  const midRight = mapHandPositionToNote({
    x: 0.75,
    y: 0.5,
    channel: 'right',
    bounds: boundsRight,
    scaleId: 'c_major',
    baseOctave: 3,
    octaveSpan: 2,
  });

  assert.ok(highLeft.note.midi > lowLeft.note.midi);
  assert.ok(highLeft.continuousFrequency > lowLeft.continuousFrequency);
  assert.notEqual(lowLeft.note.midi, midRight.note.midi);
});
