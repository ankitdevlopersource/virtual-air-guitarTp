import React from 'react';
import type { CameraStatus } from '../hooks/useCamera';

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  facingMode: 'user' | 'environment';
}

export const CameraView: React.FC<CameraViewProps> = ({
  videoRef,
  status,
  facingMode,
}) => {
  const isMirrored = facingMode === 'user';

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#060911]">
      {/* Atmospheric backdrop shown when camera is idle or unavailable */}
      {status !== 'active' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_35%,rgba(6,182,212,0.12),transparent_48%),radial-gradient(circle_at_75%_35%,rgba(217,70,239,0.12),transparent_48%),linear-gradient(180deg,#060911_0%,#090e1a_100%)]"
        />
      )}

      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          status === 'active' ? 'opacity-100' : 'opacity-0'
        } ${isMirrored ? '-scale-x-100' : ''}`}
      />

      {/* Subtle top and bottom contrast scrims for legible HUD without obscuring the center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#060911]/80 via-[#060911]/35 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060911]/85 via-[#060911]/40 to-transparent"
      />
    </div>
  );
};
