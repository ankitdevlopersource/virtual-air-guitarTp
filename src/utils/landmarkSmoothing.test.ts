import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeHandMotion,
  computePalmCenter,
  sensitivityToAlpha,
  smoothLandmarks,
} from './landmarkSmoothing';
import type { Point3D } from '../types/music';

function makeHand(x: number, y: number): Point3D[] {
  return Array.from({ length: 21 }, (_, idx) => ({
    x: x + idx * 0.001,
    y: y + idx * 0.001,
    z: 0,
  }));
}

test('smoothLandmarks interpolates between previous and next frames', () => {
  const prev = makeHand(0.2, 0.5);
  const next = makeHand(0.6, 0.5);
  const smoothed = smoothLandmarks(prev, next, 0.5);
  assert.equal(smoothed.length, 21);
  assert.ok(smoothed[0].x > 0.2 && smoothed[0].x < 0.6);
});

test('computePalmCenter averages palm anchor landmarks', () => {
  const hand = makeHand(0.5, 0.5);
  const center = computePalmCenter(hand);
  assert.ok(Math.abs(center.x - 0.5088) < 0.01);
  assert.ok(Math.abs(center.y - 0.5088) < 0.01);
});

test('computeHandMotion returns zero when hand is virtually stationary', () => {
  const motion = computeHandMotion({ x: 0.5, y: 0.5, z: 0 }, { x: 0.5002, y: 0.5001, z: 0 }, 33);
  assert.equal(motion.speed, 0);
});

test('sensitivityToAlpha bounds output cleanly', () => {
  assert.ok(sensitivityToAlpha(0) >= 0.25);
  assert.ok(sensitivityToAlpha(1) <= 0.85);
});
