import type { Point3D } from '../types/music';

/**
 * Converts user sensitivity (0.2 = smooth, 1.0 = ultra responsive)
 * into an exponential moving average smoothing alpha.
 */
export function sensitivityToAlpha(sensitivity: number): number {
  const clamped = Math.max(0.15, Math.min(1.0, sensitivity));
  return 0.25 + clamped * 0.55;
}

/**
 * Exponential moving average smoothing across all 21 hand landmarks.
 * Uses adaptive boost when a hand moves quickly to reduce lag while keeping
 * stationary hands rock-steady.
 */
export function smoothLandmarks(
  previous: Point3D[] | null,
  next: Point3D[],
  baseAlpha: number
): Point3D[] {
  if (!previous || previous.length !== next.length) {
    return next.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  }

  // Measure wrist displacement to adapt alpha for fast flicks vs steady holds
  const wristDelta = Math.hypot(next[0].x - previous[0].x, next[0].y - previous[0].y);
  const adaptiveAlpha = Math.min(0.92, baseAlpha + Math.min(0.35, wristDelta * 3.5));

  return next.map((pt, idx) => {
    const prev = previous[idx];
    return {
      x: prev.x + (pt.x - prev.x) * adaptiveAlpha,
      y: prev.y + (pt.y - prev.y) * adaptiveAlpha,
      z: prev.z + (pt.z - prev.z) * adaptiveAlpha,
    };
  });
}

export function distance2D(a: Point3D, b: Point3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function computePalmCenter(landmarks: Point3D[]): Point3D {
  // Average of wrist (0), index MCP (5), middle MCP (9), ring MCP (13), pinky MCP (17)
  const indices = [0, 5, 9, 13, 17];
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (const i of indices) {
    const pt = landmarks[i] ?? landmarks[0];
    sx += pt.x;
    sy += pt.y;
    sz += pt.z;
  }
  const n = indices.length;
  return { x: sx / n, y: sy / n, z: sz / n };
}

export function computeHandMotion(
  prevPalm: Point3D | null,
  nextPalm: Point3D,
  dtMs: number
): { speed: number; dx: number; dy: number } {
  if (!prevPalm || dtMs <= 0) {
    return { speed: 0, dx: 0, dy: 0 };
  }
  const dx = nextPalm.x - prevPalm.x;
  const dy = nextPalm.y - prevPalm.y;
  const dist = Math.hypot(dx, dy);
  const dtSec = Math.max(0.008, dtMs / 1000);
  const rawSpeed = dist / dtSec;
  // Filter tiny sensor noise (< 0.025 units/sec)
  const speed = rawSpeed < 0.025 ? 0 : rawSpeed;
  return { speed, dx, dy };
}
