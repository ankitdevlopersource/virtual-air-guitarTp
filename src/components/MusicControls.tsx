import React from 'react';
import {
  Camera,
  CameraOff,
  Crosshair,
  Music,
  Pause,
  Play,
  RefreshCw,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CameraStatus } from '../hooks/useCamera';
import type { TrackingHudSnapshot } from '../hooks/useHandTracking';
import { INSTRUMENT_LABELS } from '../services/musicEngine';
import type { AppSettings, AudioStatus, MusicMode } from '../types/music';

interface MusicControlsProps {
  cameraStatus: CameraStatus;
  audioStatus: AudioStatus;
  hud: TrackingHudSnapshot;
  settings: AppSettings;
  paused: boolean;
  showAudioPanel: boolean;
  onToggleAudioPanel: () => void;
  onOpenInstrumentSelector: () => void;
  onOpenCalibration: () => void;
  onOpenSettings: () => void;
  onToggleEffects: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onSwitchCamera: () => void;
  onToggleCamera: () => void;
  onExitToWelcome: () => void;
}

const MODE_SHORT_LABELS: Record<MusicMode, string> = {
  free_play: 'Free Play',
  melody: 'Melody',
  guitar: 'Guitar',
  synth: 'Synth',
};

export const TopStatusHud: React.FC<{
  cameraStatus: CameraStatus;
  audioStatus: AudioStatus;
  hud: TrackingHudSnapshot;
  settings: AppSettings;
  onExitToWelcome: () => void;
}> = ({ cameraStatus, audioStatus, hud, settings, onExitToWelcome }) => {
  const handCount = (hud.leftDetected ? 1 : 0) + (hud.rightDetected ? 1 : 0);
  const camLabel =
    cameraStatus === 'active'
      ? 'Cam On'
      : cameraStatus === 'starting'
      ? 'Cam...'
      : cameraStatus === 'error'
      ? 'Cam Err'
      : 'Cam Off';
  const audioLabel =
    audioStatus === 'playing'
      ? 'PLAYING'
      : audioStatus === 'ready'
      ? 'READY'
      : audioStatus === 'muted'
      ? 'MUTED'
      : audioStatus === 'error'
      ? 'ERROR'
      : 'TAP AUDIO';

  return (
    <header className="pointer-events-auto fixed inset-x-0 top-0 z-30 flex h-11 items-center justify-between gap-2 border-b border-white/10 bg-[#060911]/80 px-3 backdrop-blur-md sm:h-12 sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onExitToWelcome}
          className="font-display text-xs font-bold text-white hover:text-cyan-300 whitespace-nowrap shrink-0 sm:text-sm"
        >
          Virtual Air Guitar
        </button>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span className="max-w-[96px] truncate text-[11px] text-slate-300 sm:max-w-none sm:text-xs">
          {INSTRUMENT_LABELS[settings.instrument]}
        </span>
      </div>

      <div className="font-mono-tabular flex items-center gap-1.5 text-[10px] text-slate-300 whitespace-nowrap shrink-0 sm:gap-2.5 sm:text-[11px]">
        <span>{camLabel}</span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span className={handCount > 0 ? 'text-cyan-300' : 'text-slate-400'}>
          {handCount}/2
        </span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span
          data-testid="hud-audio-status"
          className={
            audioStatus === 'playing'
              ? 'text-fuchsia-300 font-semibold'
              : audioStatus === 'ready'
              ? 'text-emerald-300'
              : audioStatus === 'error'
              ? 'text-rose-400'
              : 'text-amber-300'
          }
        >
          {audioLabel}
        </span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span>{hud.fps} FPS</span>
      </div>
    </header>
  );
};

export const MusicControls: React.FC<MusicControlsProps> = ({
  cameraStatus,
  audioStatus,
  settings,
  paused,
  showAudioPanel,
  onToggleAudioPanel,
  onOpenInstrumentSelector,
  onOpenCalibration,
  onOpenSettings,
  onToggleEffects,
  onToggleMute,
  onTogglePause,
  onSwitchCamera,
  onToggleCamera,
}) => {
  return (
    <nav
      aria-label="Instrument Controls"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#060911]/88 px-2 py-1.5 pb-safe backdrop-blur-md"
    >
      <div className="no-scrollbar mx-auto flex max-w-5xl items-center justify-between gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={onToggleCamera}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
            cameraStatus === 'active'
              ? 'bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
              : 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
          }`}
        >
          {cameraStatus === 'active' ? (
            <>
              <CameraOff className="h-4 w-4" />
              <span>Stop Cam</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              <span>Start Cam</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenInstrumentSelector}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/15 whitespace-nowrap shrink-0"
        >
          <Music className="h-4 w-4 text-cyan-300" />
          <span>{MODE_SHORT_LABELS[settings.mode]}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAudioPanel}
          aria-expanded={showAudioPanel}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
            showAudioPanel || audioStatus === 'idle'
              ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              : 'bg-white/10 text-slate-100 hover:bg-white/15'
          }`}
        >
          <Volume2 className="h-4 w-4" />
          <span>{audioStatus === 'idle' ? 'Start Audio' : 'Notes & Test'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          {settings.muted ? (
            <VolumeX className="h-4 w-4 text-amber-400" />
          ) : (
            <Volume2 className="h-4 w-4 text-slate-300" />
          )}
          <span className="hidden md:inline">{settings.muted ? 'Muted' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleEffects}
          aria-label={settings.effectsEnabled ? 'Disable Effects' : 'Enable Effects'}
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
            settings.effectsEnabled
              ? 'bg-fuchsia-500/20 text-fuchsia-200'
              : 'bg-white/5 text-slate-400'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden md:inline">{settings.effectsEnabled ? 'FX On' : 'FX Off'}</span>
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Resume Tracking' : 'Pause Tracking'}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          {paused ? <Play className="h-4 w-4 text-emerald-400" /> : <Pause className="h-4 w-4" />}
          <span className="hidden md:inline">{paused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenCalibration}
          aria-label="Calibration Wizard"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <Crosshair className="h-4 w-4 text-cyan-300" />
          <span className="hidden sm:inline">Calibrate</span>
        </button>

        <button
          type="button"
          onClick={onSwitchCamera}
          aria-label="Switch Camera"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <RefreshCw className="h-4 w-4" />
          <span className="hidden lg:inline">Flip Cam</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open Settings"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-xl bg-white/5 px-2.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>
    </nav>
  );
};
