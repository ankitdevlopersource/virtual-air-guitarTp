import { useCallback, useEffect, useRef, useState } from 'react';

export type CameraStatus = 'idle' | 'starting' | 'active' | 'error';

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: string | null;
  facingMode: 'user' | 'environment';
  startCamera: (overrideFacing?: 'user' | 'environment') => Promise<boolean>;
  stopCamera: () => void;
  switchCamera: () => Promise<void>;
}

export function useCamera(initialFacing: 'user' | 'environment' = 'user'): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(initialFacing);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopTracks();
    setStatus('idle');
    setError(null);
  }, [stopTracks]);

  const startCamera = useCallback(
    async (overrideFacing?: 'user' | 'environment'): Promise<boolean> => {
      const targetFacing = overrideFacing ?? facingMode;
      if (overrideFacing) {
        setFacingMode(overrideFacing);
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error');
        setError('Camera access is not supported in this browser. Try Android Chrome over HTTPS.');
        return false;
      }

      stopTracks();
      setStatus('starting');
      setError(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
          },
        });

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          video.playsInline = true;
          video.muted = true;
          await video.play();
        }

        setStatus('active');
        return true;
      } catch (err) {
        stopTracks();
        setStatus('error');
        if (err instanceof DOMException) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            setError('Camera permission denied. Allow camera access in browser settings and retry.');
          } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
            setError('No camera detected on this device. You can still play using the touch zones.');
          } else if (err.name === 'NotReadableError') {
            setError('Camera is busy in another app. Close other camera apps and try again.');
          } else {
            setError(`Camera unavailable: ${err.message}`);
          }
        } else {
          setError('Unable to access camera. You can still test and play via touch zones.');
        }
        return false;
      }
    },
    [facingMode, stopTracks]
  );

  const switchCamera = useCallback(async () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    if (status === 'active' || status === 'starting') {
      await startCamera(nextFacing);
    }
  }, [facingMode, startCamera, status]);

  useEffect(() => {
    return () => {
      stopTracks();
    };
  }, [stopTracks]);

  return {
    videoRef,
    status,
    error,
    facingMode,
    startCamera,
    stopCamera,
    switchCamera,
  };
}
