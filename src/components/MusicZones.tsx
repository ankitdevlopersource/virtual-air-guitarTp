import React, { useMemo, useRef } from 'react';
import type { TrackingHudSnapshot } from '../hooks/useHandTracking';
import type { AppSettings, AudioStatus, GestureType, HandChannel } from '../types/music';
import { buildScaleLadder, SCALES } from '../utils/pitchMapping';

interface MusicZonesProps {
  settings: AppSettings;
  hud: TrackingHudSnapshot;
  audioStatus: AudioStatus;
  onVirtualPlay: (channel: HandChannel, normX: number, normY: number, sustain?: boolean) => void;
  onStopSustain: (channel: HandChannel) => void;
}

function formatGestureLabel(gesture: GestureType, detected: boolean): string {
  if (!detected && gesture === 'idle') return 'Ready';
  switch (gesture) {
    case 'pinch':
      return 'Pinch Pluck';
    case 'flick':
      return 'Finger Flick';
    case 'open_palm':
      return 'Open Sustain';
    case 'closed_fist':
      return 'Fist Mute';
    case 'move':
      return 'Motion';
    default:
      return 'Tracking';
  }
}

export const MusicZones: React.FC<MusicZonesProps> = ({
  settings,
  hud,
  audioStatus,
  onVirtualPlay,
  onStopSustain,
}) => {
  const ladder = useMemo(
    () => buildScaleLadder(settings.scaleId, settings.baseOctave, settings.octaveSpan),
    [settings.scaleId, settings.baseOctave, settings.octaveSpan]
  );

  // Sample up to 8 evenly spaced scale notes for clean mobile-friendly air-ladder markers
  const visibleMarkers = useMemo(() => {
    if (ladder.length <= 8) return [...ladder].reverse();
    const step = (ladder.length - 1) / 7;
    const picks = [];
    for (let i = 7; i >= 0; i--) {
      picks.push(ladder[Math.round(i * step)]);
    }
    return picks;
  }, [ladder]);

  const activePointersRef = useRef<Map<number, { channel: HandChannel; lastMidi?: number }>>(
    new Map()
  );

  const handleZonePointerDown = (
    channel: HandChannel,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const normX = channel === 'left' ? localX * 0.45 + 0.03 : localX * 0.45 + 0.52;
    const normY = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { channel });
    onVirtualPlay(channel, normX, normY, settings.mode === 'synth');
  };

  const handleZonePointerMove = (
    channel: HandChannel,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const localX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const normX = channel === 'left' ? localX * 0.45 + 0.03 : localX * 0.45 + 0.52;
    const normY = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / Math.max(1, rect.height)));
    onVirtualPlay(channel, normX, normY, settings.mode === 'synth');
  };

  const handleZonePointerUp = (channel: HandChannel, e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.delete(e.pointerId);
      onStopSustain(channel);
    }
  };

  const scaleLabel = SCALES[settings.scaleId]?.label ?? 'C Major';

  return (
    <div
      data-testid="music-zones"
      className="absolute inset-0 z-20 grid grid-cols-2 pt-16 pb-28 sm:pt-20 sm:pb-24"
    >
      {/* LEFT HAND MUSIC ZONE (CHANNEL A - CYAN) */}
      <div
        data-testid="zone-left"
        role="region"
        aria-label="Left Hand Music Zone"
        onPointerDown={(e) => handleZonePointerDown('left', e)}
        onPointerMove={(e) => handleZonePointerMove('left', e)}
        onPointerUp={(e) => handleZonePointerUp('left', e)}
        onPointerCancel={(e) => handleZonePointerUp('left', e)}
        className="relative flex flex-col justify-between border-r border-white/10 px-3 py-3 touch-none select-none"
      >
        <div className="pointer-events-none flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-cyan-300">
              Left Hand · Ch A
            </p>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span
                data-testid="left-current-note"
                className="font-mono-tabular text-2xl font-semibold text-white drop-shadow"
              >
                {hud.leftNote ? hud.leftNote.name : '—'}
              </span>
              <span className="text-xs text-slate-300">
                {hud.leftNote ? `Oct ${hud.leftNote.octave}` : scaleLabel}
              </span>
            </div>
          </div>
          <div className="text-right text-[11px] text-slate-300">
            <p className="text-cyan-200">{formatGestureLabel(hud.leftGesture, hud.leftDetected)}</p>
            <p className="text-slate-400">
              {audioStatus === 'muted' ? 'Muted' : hud.leftDetected ? 'Active' : 'Tap or Air'}
            </p>
          </div>
        </div>

        {/* Left Air Scale Note Ladder & Pitch Indicator */}
        <div className="pointer-events-none my-auto flex items-center gap-2">
          <div className="relative h-44 w-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-cyan-500 to-sky-300 transition-all duration-100"
              style={{ height: `${Math.round(hud.leftPitchNorm * 100)}%` }}
            />
          </div>
          <div className="flex flex-col justify-between gap-1 text-[11px] font-mono-tabular">
            {visibleMarkers.map((n) => {
              const isSelected = hud.leftNote?.midi === n.midi;
              return (
                <span
                  key={`L-${n.midi}`}
                  className={
                    isSelected
                      ? 'font-semibold text-cyan-300'
                      : 'text-slate-400/80'
                  }
                >
                  {n.name}
                </span>
              );
            })}
          </div>
        </div>

        <div className="pointer-events-none text-[11px] text-slate-400">
          {hud.leftNote ? `${Math.round(hud.leftNote.frequency)} Hz` : 'Move Up/Down for Pitch'}
        </div>
      </div>

      {/* RIGHT HAND MUSIC ZONE (CHANNEL B - MAGENTA/PURPLE) */}
      <div
        data-testid="zone-right"
        role="region"
        aria-label="Right Hand Music Zone"
        onPointerDown={(e) => handleZonePointerDown('right', e)}
        onPointerMove={(e) => handleZonePointerMove('right', e)}
        onPointerUp={(e) => handleZonePointerUp('right', e)}
        onPointerCancel={(e) => handleZonePointerUp('right', e)}
        className="relative flex flex-col justify-between px-3 py-3 touch-none select-none"
      >
        <div className="pointer-events-none flex items-start justify-between gap-2">
          <div className="text-left text-[11px] text-slate-300">
            <p className="text-fuchsia-300">
              {formatGestureLabel(hud.rightGesture, hud.rightDetected)}
            </p>
            <p className="text-slate-400">
              {audioStatus === 'muted' ? 'Muted' : hud.rightDetected ? 'Active' : 'Tap or Air'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold tracking-wide text-fuchsia-300">
              Right Hand · Ch B
            </p>
            <div className="mt-0.5 flex items-baseline justify-end gap-1.5">
              <span className="text-xs text-slate-300">
                {hud.rightNote ? `Oct ${hud.rightNote.octave}` : scaleLabel}
              </span>
              <span
                data-testid="right-current-note"
                className="font-mono-tabular text-2xl font-semibold text-white drop-shadow"
              >
                {hud.rightNote ? hud.rightNote.name : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Air Scale Note Ladder & Pitch Indicator */}
        <div className="pointer-events-none my-auto flex items-center justify-end gap-2">
          <div className="flex flex-col justify-between gap-1 text-right text-[11px] font-mono-tabular">
            {visibleMarkers.map((n) => {
              const isSelected = hud.rightNote?.midi === n.midi;
              return (
                <span
                  key={`R-${n.midi}`}
                  className={
                    isSelected
                      ? 'font-semibold text-fuchsia-300'
                      : 'text-slate-400/80'
                  }
                >
                  {n.name}
                </span>
              );
            })}
          </div>
          <div className="relative h-44 w-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-fuchsia-500 to-purple-300 transition-all duration-100"
              style={{ height: `${Math.round(hud.rightPitchNorm * 100)}%` }}
            />
          </div>
        </div>

        <div className="pointer-events-none text-right text-[11px] text-slate-400">
          {hud.rightNote ? `${Math.round(hud.rightNote.frequency)} Hz` : 'Move Up/Down for Pitch'}
        </div>
      </div>
    </div>
  );
};
