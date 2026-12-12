import type { GestureType, Point3D } from '../types/music';
import { distance2D } from '../utils/landmarkSmoothing';

export interface GestureFrameInput {
  landmarks: Point3D[];
  palmCenter: Point3D;
  speed: number;
  noteChanged: boolean;
  timestamp: number;
  sensitivity: number;
}

export interface GestureFrameOutput {
  gesture: GestureType;
  shouldTriggerNote: boolean;
  shouldSustain: boolean;
  shouldMute: boolean;
  velocity: number;
  pinchDistance: number;
  isPinched: boolean;
  isOpenPalm: boolean;
  isClosedFist: boolean;
}

function isFingerExtended(
  landmarks: Point3D[],
  tipIdx: number,
  pipIdx: number,
  mcpIdx: number,
  palmScale: number
): boolean {
  const wrist = landmarks[0];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  const mcp = landmarks[mcpIdx];
  if (!wrist || !tip || !pip || !mcp) return false;
  const dTip = distance2D(wrist, tip);
  const dPip = distance2D(wrist, pip);
  const dMcp = distance2D(wrist, mcp);
  return dTip > dPip + palmScale * 0.08 && dTip > dMcp + palmScale * 0.16;
}

function isFingerCurled(
  landmarks: Point3D[],
  tipIdx: number,
  pipIdx: number,
  palmScale: number
): boolean {
  const wrist = landmarks[0];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  if (!wrist || !tip || !pip) return false;
  return distance2D(wrist, tip) <= distance2D(wrist, pip) + palmScale * 0.08;
}

export class HandGestureRecognizer {
  private wasPinched = false;
  private lastPinchAt = 0;
  private lastFlickAt = 0;
  private lastMoveTriggerAt = 0;
  private prevIndexTip: Point3D | null = null;
  private prevTimestamp = 0;

  reset(): void {
    this.wasPinched = false;
    this.prevIndexTip = null;
    this.prevTimestamp = 0;
  }

  evaluate(input: GestureFrameInput): GestureFrameOutput {
    const { landmarks, speed, noteChanged, timestamp, sensitivity } = input;
    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const indexTip = landmarks[8];
    const middleMcp = landmarks[9];

    const palmScale = Math.max(0.06, distance2D(wrist, middleMcp));
    const rawPinch = distance2D(thumbTip, indexTip);
    const pinchRatio = rawPinch / palmScale;

    // Pinch hysteresis prevents bounce when hovering near threshold
    const pinchEnter = 0.36 + (1 - sensitivity) * 0.04;
    const pinchExit = 0.50;
    const isPinched = this.wasPinched ? pinchRatio < pinchExit : pinchRatio < pinchEnter;
    const pinchJustStarted = isPinched && !this.wasPinched && timestamp - this.lastPinchAt > 140;

    if (pinchJustStarted) {
      this.lastPinchAt = timestamp;
    }
    this.wasPinched = isPinched;

    // Finger posture checks (index 8/6/5, middle 12/10/9, ring 16/14/13, pinky 20/18/17)
    const idxExt = isFingerExtended(landmarks, 8, 6, 5, palmScale);
    const midExt = isFingerExtended(landmarks, 12, 10, 9, palmScale);
    const ringExt = isFingerExtended(landmarks, 16, 14, 13, palmScale);
    const pinkyExt = isFingerExtended(landmarks, 20, 18, 17, palmScale);
    const extendedCount = [idxExt, midExt, ringExt, pinkyExt].filter(Boolean).length;

    const idxCurled = isFingerCurled(landmarks, 8, 6, palmScale);
    const midCurled = isFingerCurled(landmarks, 12, 10, palmScale);
    const ringCurled = isFingerCurled(landmarks, 16, 14, palmScale);
    const pinkyCurled = isFingerCurled(landmarks, 20, 18, palmScale);
    const curledCount = [idxCurled, midCurled, ringCurled, pinkyCurled].filter(Boolean).length;

    const isOpenPalm = !isPinched && extendedCount >= 3;
    const isClosedFist = !isPinched && curledCount >= 4;

    // Index finger flick speed calculation
    let indexSpeed = 0;
    if (this.prevIndexTip && this.prevTimestamp > 0 && timestamp > this.prevTimestamp) {
      const dtSec = (timestamp - this.prevTimestamp) / 1000;
      const dist = distance2D(this.prevIndexTip, indexTip);
      indexSpeed = dist / Math.max(0.008, dtSec);
    }
    this.prevIndexTip = { ...indexTip };
    this.prevTimestamp = timestamp;

    const flickThreshold = 1.65 - sensitivity * 0.55;
    const flickTriggered =
      !isClosedFist &&
      !isPinched &&
      indexSpeed > flickThreshold &&
      timestamp - this.lastFlickAt > 170;

    if (flickTriggered) {
      this.lastFlickAt = timestamp;
    }

    // Hand movement across musical note boundaries (only if moving deliberately!)
    const stationaryThreshold = 0.09;
    const moveTriggered =
      !isClosedFist &&
      !isOpenPalm &&
      noteChanged &&
      speed >= stationaryThreshold &&
      timestamp - this.lastMoveTriggerAt > 120;

    if (moveTriggered) {
      this.lastMoveTriggerAt = timestamp;
    }

    // Determine primary gesture state
    let gesture: GestureType = 'idle';
    if (isClosedFist) {
      gesture = 'closed_fist';
    } else if (isPinched) {
      gesture = 'pinch';
    } else if (flickTriggered) {
      gesture = 'flick';
    } else if (isOpenPalm) {
      gesture = 'open_palm';
    } else if (speed >= stationaryThreshold) {
      gesture = 'move';
    }

    const shouldTriggerNote = pinchJustStarted || flickTriggered || moveTriggered;
    const velocity = Math.max(
      0.32,
      Math.min(
        1.0,
        pinchJustStarted
          ? 0.78 + Math.min(0.22, speed * 0.25)
          : flickTriggered
          ? 0.45 + Math.min(0.55, indexSpeed * 0.22)
          : 0.4 + Math.min(0.55, speed * 0.45)
      )
    );

    return {
      gesture,
      shouldTriggerNote,
      shouldSustain: isOpenPalm && !isClosedFist,
      shouldMute: isClosedFist,
      velocity,
      pinchDistance: pinchRatio,
      isPinched,
      isOpenPalm,
      isClosedFist,
    };
  }
}
