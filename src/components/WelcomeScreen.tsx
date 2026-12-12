import React, { useState } from 'react';
import { Camera, HelpCircle, Music2, Settings, Sparkles, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface WelcomeScreenProps {
  onStartPlaying: () => void;
  onOpenSettings: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartPlaying,
  onOpenSettings,
}) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-y-auto bg-[#060911] px-5 py-8 sm:px-10">
      {/* Atmospheric subtle backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(6,182,212,0.14),transparent_42%),radial-gradient(circle_at_80%_30%,rgba(217,70,239,0.14),transparent_42%)]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Virtual Air Guitar
        </span>
        <div className="flex items-center gap-3">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0e1422] px-3.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <Settings className="h-4 w-4 text-slate-300" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto my-auto w-full max-w-5xl py-10">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-cyan-300">
              Two-Hand AI Gesture Instrument · On-Device Tracking & Audio
            </p>
            <h1 className="font-display mt-3 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl [text-wrap:balance]">
              VIRTUAL AIR GUITAR
            </h1>
            <p className="mt-4 max-w-xl text-lg text-slate-300 sm:text-xl">
              Move Your Hands. Create Your Music.
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
              Perform melodies, harmonies, and guitar plucks in thin air using both hands
              simultaneously. Your left hand drives Channel A in cyan; your right hand drives
              Channel B in magenta—completely offline on your smartphone.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStartPlaying}
                className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-cyan-500 px-6 py-3 text-base font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Camera className="h-5 w-5" />
                <span>Start Playing</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHowToPlay(true)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0e1422] px-5 py-3 text-sm font-medium text-slate-100 transition hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <HelpCircle className="h-4 w-4 text-fuchsia-400" />
                <span>How to Play</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white whitespace-nowrap shrink-0"
              >
                <Settings className="h-4 w-4" />
                <span>Settings</span>
              </button>
            </div>
          </div>

          {/* Right column: Dual-channel overview */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-[#0b1120]/90 p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Two Independent Music Channels
              </h2>
              <div className="mt-5 space-y-5 divide-y divide-white/10">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                    <Music2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-cyan-300">
                      Left Hand · Channel A
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Raise or lower your left hand for pitch, sweep sideways to choose scale
                      notes, pinch or flick to pluck.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-fuchsia-300">
                      Right Hand · Channel B
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Independently play counter-melodies and harmonies at the same time with
                      full polyphonic synthesis.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-400">
        <span>Developer: Ankit Yadav</span>
        <span>Runs locally on-device · No API key required</span>
      </footer>

      {/* How to Play Modal */}
      {showHowToPlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How to Play Virtual Air Guitar"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0b1120] p-6 sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="font-display text-xl font-bold text-white">How to Play</h2>
              <button
                type="button"
                aria-label="Close How to Play"
                onClick={() => setShowHowToPlay(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm text-slate-300">
              <div>
                <h3 className="font-semibold text-cyan-300">1. Pinch to Pluck</h3>
                <p className="mt-1 text-slate-400">
                  Touch your thumb and index finger together to pluck the highlighted note in
                  either hand&apos;s music zone.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-fuchsia-300">2. Finger Flick</h3>
                <p className="mt-1 text-slate-400">
                  Flick your index finger quickly for crisp rhythmic notes; speed controls volume
                  and brightness.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-white">3. Move Through Air Zones</h3>
                <p className="mt-1 text-slate-400">
                  Move higher for higher octaves and sideways across the scale ladder. Hold your
                  hand still to pause cleanly without stray notes.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-white">4. Open Palm & Closed Fist</h3>
                <p className="mt-1 text-slate-400">
                  Open your palm for smooth sustained pitch glide in Synth or Free Play mode. Close
                  your fist to mute only that hand&apos;s channel.
                </p>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowHowToPlay(false);
                  onStartPlaying();
                }}
                className="flex-1 min-h-[48px] rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Start Playing Now
              </button>
              <button
                type="button"
                onClick={() => setShowHowToPlay(false)}
                className="min-h-[48px] rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
