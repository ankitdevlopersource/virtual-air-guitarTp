import { useCallback, useEffect, useRef, useState } from 'react';
import { HandGestureRecognizer } from '../services/gestureRecognition';
import { HandTrackingService } from '../services/handTracking';
import { mapHandPositionToNote } from '../services/noteMapping';
import type {
  AppSettings,
  CalibrationData,
  GestureType,
  HandChannel,
  HandTrackingState,
  NoteInfo,
  Point3D,
} from '../types/music';
import {
  computeHandMotion,
  computePalmCenter,
  sensitivityToAlpha,
  smoothLandmarks,
} from '../utils/landmarkSmoothing';

function createEmptyHandState(channel: HandChannel): HandTrackingState {
  return {
    channel,
    detected: false,
    landmarks: [],
    palmCenter: { x: channel === 'left' ? 0.25 : 0.75, y: 0.5, z: 0 },
    indexTip: { x: channel === 'left' ? 0.25 : 0.75, y: 0.5, z: 0 },
    thumbTip: { x: channel === 'left' ? 0.25 : 0.75, y: 0.5, z: 0 },
    speed: 0,
    direction: { dx: 0, dy: 0 },
    pinchDistance: 1,
    isPinched: false,
    isOpenPalm: false,
    isClosedFist: false,
    gesture: 'idle',
    confidence: 0,
    currentNote: null,
    continuousFrequency: null,
    lastUpdatedAt: 0,
  };
}

export interface TrackingHudSnapshot {
  fps: number;
  modelReady: boolean;
  modelError: string | null;
  leftDetected: boolean;
  rightDetected: boolean;
  leftNote: NoteInfo | null;
  rightNote: NoteInfo | null;
  leftGesture: GestureType;
  rightGesture: GestureType;
  leftPitchNorm: number;
  rightPitchNorm: number;
}

interface UseHandTrackingParams {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  cameraActive: boolean;
  mirrored: boolean;
  paused: boolean;
  settings: AppSettings;
  calibration: CalibrationData;
  onTriggerNote: (
    channel: HandChannel,
    note: NoteInfo,
    gesture: GestureType,
    velocity: number,
    x: number,
    y: number
  ) => void;
  onUpdateSustain: (channel: HandChannel, frequency: number, velocity: number) => void;
  onStopSustain: (channel: HandChannel) => void;
  onMuteChannel: (channel: HandChannel) => void;
  onCalibrationSample?: (channel: HandChannel, palm: Point3D) => void;
}

export function useHandTracking(params: UseHandTrackingParams) {
  const {
    videoRef,
    cameraActive,
    mirrored,
    paused,
    settings,
    calibration,
    onTriggerNote,
    onUpdateSustain,
    onStopSustain,
    onMuteChannel,
    onCalibrationSample,
  } = params;

  const trackerRef = useRef<HandTrackingService | null>(null);
  const handsRef = useRef<Record<HandChannel, HandTrackingState>>({
    left: createEmptyHandState('left'),
    right: createEmptyHandState('right'),
  });

  const recognizersRef = useRef<Record<HandChannel, HandGestureRecognizer>>({
    left: new HandGestureRecognizer(),
    right: new HandGestureRecognizer(),
  });
  const lastLadderIndexRef = useRef<Record<HandChannel, number | null>>({
    left: null,
    right: null,
  });
  const lastPitchNormRef = useRef<Record<HandChannel, number>>({ left: 0.5, right: 0.5 });

  // Latest props in refs so RAF loop never tears down on UI state changes
  const latestRef = useRef({
    mirrored,
    paused,
    settings,
    calibration,
    onTriggerNote,
    onUpdateSustain,
    onStopSustain,
    onMuteChannel,
    onCalibrationSample,
  });
  latestRef.current = {
    mirrored,
    paused,
    settings,
    calibration,
    onTriggerNote,
    onUpdateSustain,
    onStopSustain,
    onMuteChannel,
    onCalibrationSample,
  };

  const [hud, setHud] = useState<TrackingHudSnapshot>({
    fps: 0,
    modelReady: false,
    modelError: null,
    leftDetected: false,
    rightDetected: false,
    leftNote: null,
    rightNote: null,
    leftGesture: 'idle',
    rightGesture: 'idle',
    leftPitchNorm: 0.5,
    rightPitchNorm: 0.5,
  });

  useEffect(() => {
    const service = new HandTrackingService();
    trackerRef.current = service;
    let mounted = true;

    void service.init().then((ok) => {
      if (!mounted) return;
      setHud((prev) => ({
        ...prev,
        modelReady: ok,
        modelError: service.getError(),
      }));
    });

    return () => {
      mounted = false;
      service.dispose();
    };
  }, []);

  useEffect(() => {
    if (!cameraActive) {
      latestRef.current.onStopSustain('left');
      latestRef.current.onStopSustain('right');
      handsRef.current.left = createEmptyHandState('left');
      handsRef.current.right = createEmptyHandState('right');
      setHud((prev) => ({
        ...prev,
        fps: 0,
        leftDetected: false,
        rightDetected: false,
        leftGesture: 'idle',
        rightGesture: 'idle',
      }));
      return;
    }

    let rafId = 0;
    let lastVideoTime = -1;
    let frameCounter = 0;
    let fpsWindowStart = performance.now();
    let currentFps = 0;
    let lastHudSync = 0;
    let skipAlternateFrame = false;
    let toggleFlag = false;

    const processFrame = (now: number) => {
      rafId = requestAnimationFrame(processFrame);

      const {
        mirrored: isMirrored,
        paused: isPaused,
        settings: curSettings,
        calibration: curCalib,
        onTriggerNote: triggerNote,
        onUpdateSustain: updateSustain,
        onStopSustain: stopSustain,
        onMuteChannel: muteChannel,
        onCalibrationSample: sampleCalib,
      } = latestRef.current;

      const video = videoRef.current;
      const tracker = trackerRef.current;

      if (!video || !tracker || !tracker.isReady() || video.readyState < 2 || isPaused) {
        if (isPaused) {
          stopSustain('left');
          stopSustain('right');
        }
        return;
      }

      if (video.currentTime === lastVideoTime) {
        return;
      }
      lastVideoTime = video.currentTime;

      // Adaptive performance optimization for slower Android devices
      if (skipAlternateFrame) {
        toggleFlag = !toggleFlag;
        if (toggleFlag) return;
      }

      const tStart = performance.now();
      const detections = tracker.detect(video, now, {
        mirrored: isMirrored,
        handedness: curSettings.handedness,
      });
      const inferMs = performance.now() - tStart;
      if (inferMs > 34) {
        skipAlternateFrame = true;
      } else if (inferMs < 18) {
        skipAlternateFrame = false;
      }

      frameCounter++;
      if (now - fpsWindowStart >= 500) {
        currentFps = Math.round((frameCounter * 1000) / (now - fpsWindowStart));
        frameCounter = 0;
        fpsWindowStart = now;
      }

      const seenChannels = new Set<HandChannel>();

      for (const det of detections) {
        const ch = det.channel;
        seenChannels.add(ch);
        const prevHand = handsRef.current[ch];
        const sensitivity =
          ch === 'left' ? curSettings.leftSensitivity : curSettings.rightSensitivity;
        const alpha = sensitivityToAlpha(sensitivity);

        const smoothed = smoothLandmarks(
          prevHand.detected ? prevHand.landmarks : null,
          det.landmarks,
          alpha
        );
        const palm = computePalmCenter(smoothed);
        const dtMs = prevHand.lastUpdatedAt > 0 ? now - prevHand.lastUpdatedAt : 33;
        const motion = computeHandMotion(
          prevHand.detected ? prevHand.palmCenter : null,
          palm,
          dtMs
        );

        if (sampleCalib) {
          sampleCalib(ch, palm);
        }

        const mapped = mapHandPositionToNote({
          x: palm.x,
          y: palm.y,
          channel: ch,
          bounds: curCalib[ch],
          scaleId: curSettings.scaleId,
          baseOctave: curSettings.baseOctave,
          octaveSpan: curSettings.octaveSpan,
          previousLadderIndex: lastLadderIndexRef.current[ch],
        });

        const prevIdx = lastLadderIndexRef.current[ch];
        const noteChanged = prevIdx !== null && prevIdx !== mapped.zoneLadderIndex;
        lastLadderIndexRef.current[ch] = mapped.zoneLadderIndex;
        lastPitchNormRef.current[ch] = mapped.normalizedY;

        const gestureOut = recognizersRef.current[ch].evaluate({
          landmarks: smoothed,
          palmCenter: palm,
          speed: motion.speed,
          noteChanged,
          timestamp: now,
          sensitivity,
        });

        handsRef.current[ch] = {
          channel: ch,
          detected: true,
          landmarks: smoothed,
          palmCenter: palm,
          indexTip: smoothed[8] ?? palm,
          thumbTip: smoothed[4] ?? palm,
          speed: motion.speed,
          direction: { dx: motion.dx, dy: motion.dy },
          pinchDistance: gestureOut.pinchDistance,
          isPinched: gestureOut.isPinched,
          isOpenPalm: gestureOut.isOpenPalm,
          isClosedFist: gestureOut.isClosedFist,
          gesture: gestureOut.gesture,
          confidence: det.confidence,
          currentNote: mapped.note,
          continuousFrequency: mapped.continuousFrequency,
          lastUpdatedAt: now,
        };

        if (gestureOut.shouldMute) {
          muteChannel(ch);
        } else if (curSettings.mode === 'synth' && gestureOut.shouldSustain) {
          void updateSustain(ch, mapped.continuousFrequency, gestureOut.velocity);
        } else if (gestureOut.shouldSustain && curSettings.mode !== 'guitar') {
          void updateSustain(ch, mapped.continuousFrequency, gestureOut.velocity);
        } else {
          if (prevHand.isOpenPalm && !gestureOut.shouldSustain) {
            stopSustain(ch);
          }
          if (gestureOut.shouldTriggerNote) {
            // In Melody & Guitar modes, prioritize pinch/flick or clear note boundary movement
            triggerNote(
              ch,
              mapped.note,
              gestureOut.gesture,
              gestureOut.velocity,
              smoothed[8]?.x ?? palm.x,
              smoothed[8]?.y ?? palm.y
            );
          }
        }
      }

      // Gracefully release tracking if a hand disappears for > 220ms
      for (const ch of ['left', 'right'] as const) {
        if (!seenChannels.has(ch)) {
          const hand = handsRef.current[ch];
          if (hand.detected && now - hand.lastUpdatedAt > 220) {
            handsRef.current[ch] = {
              ...hand,
              detected: false,
              gesture: 'idle',
              isPinched: false,
              isOpenPalm: false,
              isClosedFist: false,
              speed: 0,
            };
            recognizersRef.current[ch].reset();
            stopSustain(ch);
          }
        }
      }

      if (now - lastHudSync > 80) {
        lastHudSync = now;
        setHud({
          fps: currentFps,
          modelReady: tracker.isReady(),
          modelError: tracker.getError(),
          leftDetected: handsRef.current.left.detected,
          rightDetected: handsRef.current.right.detected,
          leftNote: handsRef.current.left.currentNote,
          rightNote: handsRef.current.right.currentNote,
          leftGesture: handsRef.current.left.gesture,
          rightGesture: handsRef.current.right.gesture,
          leftPitchNorm: lastPitchNormRef.current.left,
          rightPitchNorm: lastPitchNormRef.current.right,
        });
      }
    };

    rafId = requestAnimationFrame(processFrame);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [cameraActive, videoRef]);

  /**
   * Allows direct touch/pointer interaction on virtual music zones when testing
   * or playing without hands in front of the lens.
   */
  const triggerVirtualZoneNote = useCallback(
    (channel: HandChannel, normX: number, normY: number, sustain = false) => {
      const {
        settings: curSettings,
        calibration: curCalib,
        onTriggerNote: triggerNote,
        onUpdateSustain: updateSustain,
      } = latestRef.current;

      const mapped = mapHandPositionToNote({
        x: normX,
        y: normY,
        channel,
        bounds: curCalib[channel],
        scaleId: curSettings.scaleId,
        baseOctave: curSettings.baseOctave,
        octaveSpan: curSettings.octaveSpan,
        previousLadderIndex: null,
      });

      handsRef.current[channel] = {
        ...handsRef.current[channel],
        detected: true,
        palmCenter: { x: normX, y: normY, z: 0 },
        indexTip: { x: normX, y: normY, z: 0 },
        gesture: sustain ? 'open_palm' : 'pinch',
        currentNote: mapped.note,
        continuousFrequency: mapped.continuousFrequency,
        lastUpdatedAt: performance.now(),
      };

      setHud((prev) => ({
        ...prev,
        [channel === 'left' ? 'leftNote' : 'rightNote']: mapped.note,
        [channel === 'left' ? 'leftGesture' : 'rightGesture']: sustain ? 'open_palm' : 'pinch',
        [channel === 'left' ? 'leftPitchNorm' : 'rightPitchNorm']: mapped.normalizedY,
      }));

      if (sustain && curSettings.mode === 'synth') {
        void updateSustain(channel, mapped.continuousFrequency, 0.85);
      } else {
        triggerNote(channel, mapped.note, 'pinch', 0.88, normX, normY);
      }
      return mapped.note;
    },
    []
  );

  return {
    handsRef,
    hud,
    triggerVirtualZoneNote,
  };
}
