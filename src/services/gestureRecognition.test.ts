import test from 'node:test';
import assert from 'node:assert/strict';
import { HandGestureRecognizer } from './gestureRecognition';
import type { Point3D } from '../types/music';

function buildOpenHand(palmX = 0.3, palmY = 0.5): Point3D[] {
  const pts: Point3D[] = Array.from({ length: 21 }, () => ({ x: palmX, y: palmY, z: 0 }));
  pts[0] = { x: palmX, y: palmY + 0.12, z: 0 }; // wrist
  pts[4] = { x: palmX - 0.11, y: palmY - 0.02, z: 0 }; // thumb tip far from index
  pts[5] = { x: palmX - 0.04, y: palmY + 0.01, z: 0 };
  pts[6] = { x: palmX - 0.04, y: palmY - 0.05, z: 0 };
  pts[8] = { x: palmX - 0.04, y: palmY - 0.14, z: 0 }; // index tip extended
  pts[9] = { x: palmX, y: palmY, z: 0 }; // middle MCP
  pts[10] = { x: palmX, y: palmY - 0.06, z: 0 };
  pts[12] = { x: palmX, y: palmY - 0.15, z: 0 }; // middle tip extended
  pts[13] = { x: palmX + 0.04, y: palmY + 0.01, z: 0 };
  pts[14] = { x: palmX + 0.04, y: palmY - 0.05, z: 0 };
  pts[16] = { x: palmX + 0.04, y: palmY - 0.14, z: 0 }; // ring tip extended
  pts[17] = { x: palmX + 0.08, y: palmY + 0.02, z: 0 };
  pts[18] = { x: palmX + 0.08, y: palmY - 0.04, z: 0 };
  pts[20] = { x: palmX + 0.08, y: palmY - 0.11, z: 0 }; // pinky tip extended
  return pts;
}

test('pinch triggers once on close contact and does not spam while held', () => {
  const recognizer = new HandGestureRecognizer();
  const hand = buildOpenHand();
  // Frame 1: open
  const f1 = recognizer.evaluate({
    landmarks: hand,
    palmCenter: hand[9],
    speed: 0,
    noteChanged: false,
    timestamp: 1000,
    sensitivity: 0.75,
  });
  assert.equal(f1.isOpenPalm, true);
  assert.equal(f1.shouldTriggerNote, false);

  // Frame 2: thumb tip touches index tip
  const pinched = buildOpenHand();
  pinched[4] = { ...pinched[8], x: pinched[8].x + 0.01 };
  const f2 = recognizer.evaluate({
    landmarks: pinched,
    palmCenter: pinched[9],
    speed: 0.05,
    noteChanged: false,
    timestamp: 1200,
    sensitivity: 0.75,
  });
  assert.equal(f2.gesture, 'pinch');
  assert.equal(f2.shouldTriggerNote, true);

  // Frame 3: still pinched -> must NOT retrigger continuously
  const f3 = recognizer.evaluate({
    landmarks: pinched,
    palmCenter: pinched[9],
    speed: 0,
    noteChanged: false,
    timestamp: 1240,
    sensitivity: 0.75,
  });
  assert.equal(f3.isPinched, true);
  assert.equal(f3.shouldTriggerNote, false);
});

test('closed fist detects mute state', () => {
  const recognizer = new HandGestureRecognizer();
  const fist = buildOpenHand();
  // Curl all fingertips below PIP toward wrist
  fist[8] = { x: fist[5].x, y: fist[0].y - 0.02, z: 0 };
  fist[12] = { x: fist[9].x, y: fist[0].y - 0.02, z: 0 };
  fist[16] = { x: fist[13].x, y: fist[0].y - 0.02, z: 0 };
  fist[20] = { x: fist[17].x, y: fist[0].y - 0.02, z: 0 };

  const res = recognizer.evaluate({
    landmarks: fist,
    palmCenter: fist[9],
    speed: 0,
    noteChanged: false,
    timestamp: 2000,
    sensitivity: 0.75,
  });
  assert.equal(res.isClosedFist, true);
  assert.equal(res.shouldMute, true);
  assert.equal(res.shouldTriggerNote, false);
});

test('stationary hand does not fire accidental movement notes', () => {
  const recognizer = new HandGestureRecognizer();
  const hand = buildOpenHand();
  // Curl index slightly so not open palm
  hand[12] = { x: hand[9].x, y: hand[0].y - 0.02, z: 0 };
  hand[16] = { x: hand[13].x, y: hand[0].y - 0.02, z: 0 };
  hand[20] = { x: hand[17].x, y: hand[0].y - 0.02, z: 0 };

  const res = recognizer.evaluate({
    landmarks: hand,
    palmCenter: hand[9],
    speed: 0.01,
    noteChanged: true,
    timestamp: 3000,
    sensitivity: 0.75,
  });
  assert.equal(res.shouldTriggerNote, false);
});
