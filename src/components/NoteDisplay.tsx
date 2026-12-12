import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { NoteHistoryState } from '../hooks/useMusicEngine';
import type { AudioStatus } from '../types/music';

interface NoteDisplayProps {
  history: NoteHistoryState;
  audioStatus: AudioStatus;
  audioError: string | null;
  onStartAudio: () => void;
  onTestLeft: () => void;
  onTestRight: () => void;
  onTestBoth: () => void;
}

export const NoteDisplay: React.FC<NoteDisplayProps> = ({
  history,
  audioStatus,
  audioError,
  onStartAudio,
  onTestLeft,
  onTestRight,
  onTestBoth,
}) => {
  const leftChain =
    history.left.length > 0 ? history.left.map((n) => n.name).join(' → ') : 'Waiting for note';
  const rightChain =
    history.right.length > 0 ? history.right.map((n) => n.name).join(' → ') : 'Waiting for note';

  const statusLabel =
    audioStatus === 'playing'
      ? 'Audio: PLAYING'
      : audioStatus === 'ready'
      ? 'Audio: READY'
      : audioStatus === 'muted'
      ? 'Audio: MUTED'
      : audioStatus === 'error'
      ? 'Audio: ERROR'
      : 'Audio: TAP START';

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b1120]/95 p-4 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          {audioStatus === 'muted' ? (
            <VolumeX className="h-4 w-4 text-amber-400" />
          ) : (
            <Volume2 className="h-4 w-4 text-cyan-400" />
          )}
          <span
            data-testid="audio-panel-status"
            className="font-mono-tabular text-xs font-semibold text-white"
          >
            {statusLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onStartAudio}
          className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 whitespace-nowrap shrink-0"
        >
          Start Audio
        </button>
      </div>

      {audioError && (
        <p className="mt-2 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
          {audioError}
        </p>
      )}

      {audioStatus === 'idle' && (
        <p className="mt-2 text-xs text-slate-400">
          Tap Start Audio or any test button below to unlock browser audio synthesis.
        </p>
      )}

      {/* Channel Test Buttons */}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={onTestLeft}
          className="min-h-[44px] rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
        >
          Test Left Hand Sound
        </button>
        <button
          type="button"
          onClick={onTestRight}
          className="min-h-[44px] rounded-xl border border-fuchsia-500/35 bg-fuchsia-500/10 px-3 py-2 text-xs font-semibold text-fuchsia-200 transition hover:bg-fuchsia-500/20"
        >
          Test Right Hand Sound
        </button>
        <button
          type="button"
          onClick={onTestBoth}
          className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
        >
          Test Both Hands Sound
        </button>
      </div>

      {/* Live Note History Trails */}
      <div className="mt-3 grid gap-2 border-t border-white/10 pt-3 text-xs sm:grid-cols-2">
        <div>
          <span className="font-semibold text-cyan-300">LEFT HAND: </span>
          <span className="font-mono-tabular text-slate-200">{leftChain}</span>
        </div>
        <div>
          <span className="font-semibold text-fuchsia-300">RIGHT HAND: </span>
          <span className="font-mono-tabular text-slate-200">{rightChain}</span>
        </div>
      </div>
    </div>
  );
};
