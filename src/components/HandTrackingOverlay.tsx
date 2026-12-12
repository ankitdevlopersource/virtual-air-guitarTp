import React from 'react';
import type { AppSettings, HandChannel, HandTrackingState, NoteEvent } from '../types/music';
import { NeonEffects } from './NeonEffects';

interface HandTrackingOverlayProps {
  handsRef: React.MutableRefObject<Record<HandChannel, HandTrackingState>>;
  pendingEventsRef: React.MutableRefObject<NoteEvent[]>;
  settings: AppSettings;
  paused: boolean;
}

export const HandTrackingOverlay: React.FC<HandTrackingOverlayProps> = ({
  handsRef,
  pendingEventsRef,
  settings,
  paused,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <NeonEffects
        handsRef={handsRef}
        pendingEventsRef={pendingEventsRef}
        settings={settings}
        paused={paused}
      />
    </div>
  );
};
