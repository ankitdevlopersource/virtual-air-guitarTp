import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandChannel, Point3D } from '../types/music';

export interface RawDetectedHand {
  channel: HandChannel;
  landmarks: Point3D[];
  confidence: number;
}

export class HandTrackingService {
  private landmarker: HandLandmarker | null = null;
  private initializing: Promise<void> | null = null;
  private loadError: string | null = null;

  getError(): string | null {
    return this.loadError;
  }

  isReady(): boolean {
    return this.landmarker !== null;
  }

  async init(): Promise<boolean> {
    if (this.landmarker) return true;
    if (this.initializing) {
      await this.initializing;
      return this.landmarker !== null;
    }

    this.initializing = (async () => {
      try {
        this.loadError = null;
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');

        try {
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/models/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.52,
            minHandPresenceConfidence: 0.52,
            minTrackingConfidence: 0.52,
          });
        } catch {
          // Automatic CPU fallback if GPU WebGL delegate is unavailable on device
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/models/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
            minHandDetectionConfidence: 0.52,
            minHandPresenceConfidence: 0.52,
            minTrackingConfidence: 0.52,
          });
        }
      } catch (err) {
        this.loadError =
          err instanceof Error
            ? `Hand tracking model failed to load: ${err.message}`
            : 'Hand tracking model failed to load.';
        this.landmarker = null;
      } finally {
        this.initializing = null;
      }
    })();

    await this.initializing;
    return this.landmarker !== null;
  }

  detect(
    video: HTMLVideoElement,
    timestampMs: number,
    options: { mirrored: boolean; handedness: 'right' | 'left' }
  ): RawDetectedHand[] {
    if (!this.landmarker || video.readyState < 2) return [];

    const result = this.landmarker.detectForVideo(video, timestampMs);
    if (!result.landmarks || result.landmarks.length === 0) {
      return [];
    }

    const candidates: Array<{
      landmarks: Point3D[];
      mediaPipeLabel: string;
      confidence: number;
      wristX: number;
    }> = [];

    for (let i = 0; i < result.landmarks.length; i++) {
      const lm = result.landmarks[i];
      if (!lm || lm.length < 21) continue;

      const mapped = lm.map((p) => ({
        x: options.mirrored ? 1 - p.x : p.x,
        y: p.y,
        z: p.z,
      }));

      const handednessEntry = result.handedness?.[i]?.[0];
      const label = handednessEntry?.categoryName ?? 'Unknown';
      const confidence = handednessEntry?.score ?? 0.8;

      candidates.push({
        landmarks: mapped,
        mediaPipeLabel: label,
        confidence,
        wristX: mapped[0].x,
      });
    }

    if (candidates.length === 0) return [];

    // Assign independent left/right channels cleanly, handling hand crossing & single-hand visibility
    const output: RawDetectedHand[] = [];
    const swap = options.handedness === 'left';

    if (candidates.length === 1) {
      const c = candidates[0];
      // Use screen side when confident, or MediaPipe anatomical handedness adjusted for mirror
      let channel: HandChannel;
      if (c.mediaPipeLabel === 'Left' || c.mediaPipeLabel === 'Right') {
        // In unmirrored video, MediaPipe 'Left' is person's left hand (appears on right side of camera).
        // In mirrored selfie video, user's physical left hand appears on left side of screen.
        const isPhysicalLeft = options.mirrored
          ? c.mediaPipeLabel === 'Right'
          : c.mediaPipeLabel === 'Left';
        channel = isPhysicalLeft ? 'left' : 'right';
      } else {
        channel = c.wristX < 0.5 ? 'left' : 'right';
      }
      if (swap) {
        channel = channel === 'left' ? 'right' : 'left';
      }
      output.push({ channel, landmarks: c.landmarks, confidence: c.confidence });
      return output;
    }

    // Two hands detected: sort left-to-right on screen as fallback, prefer distinct anatomical labels
    const [a, b] = candidates;
    let channelA: HandChannel;
    let channelB: HandChannel;

    if (a.mediaPipeLabel !== b.mediaPipeLabel && a.mediaPipeLabel !== 'Unknown' && b.mediaPipeLabel !== 'Unknown') {
      const aIsPhysicalLeft = options.mirrored
        ? a.mediaPipeLabel === 'Right'
        : a.mediaPipeLabel === 'Left';
      channelA = aIsPhysicalLeft ? 'left' : 'right';
      channelB = channelA === 'left' ? 'right' : 'left';
    } else {
      channelA = a.wristX <= b.wristX ? 'left' : 'right';
      channelB = channelA === 'left' ? 'right' : 'left';
    }

    if (swap) {
      channelA = channelA === 'left' ? 'right' : 'left';
      channelB = channelB === 'left' ? 'right' : 'left';
    }

    output.push({ channel: channelA, landmarks: a.landmarks, confidence: a.confidence });
    output.push({ channel: channelB, landmarks: b.landmarks, confidence: b.confidence });
    return output;
  }

  dispose(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
  }
}
