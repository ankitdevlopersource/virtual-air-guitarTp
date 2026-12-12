import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalibrationWizard } from './components/CalibrationWizard';
import { CameraView } from './components/CameraView';
import { HandTrackingOverlay } from './components/HandTrackingOverlay';
import { InstrumentSelector } from './components/InstrumentSelector';
import { MusicControls, TopStatusHud } from './components/MusicControls';
import { MusicZones } from './components/MusicZones';
import { NoteDisplay } from './components/NoteDisplay';
import { SettingsPanel } from './components/SettingsPanel';
import { WelcomeScreen } from './components/WelcomeScreen';
import { exitNativeApp, useAndroidNative } from './hooks/useAndroidNative';
import { useCamera } from './hooks/useCamera';
import { useHandTracking } from './hooks/useHandTracking';
import { useMusicEngine } from './hooks/useMusicEngine';
import {
  loadCalibration,
  loadSettings,
  resetCalibration,
  saveCalibration,
  saveSettings,
} from './services/calibration';
import type { AppSettings, CalibrationData, HandChannel, Point3D } from './types/music';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [screen, setScreen] = useState<'welcome' | 'playing'>(() =>
    shouldAutostart() ? 'playing' : 'welcome'
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [calibration, setCalibration] = useState<CalibrationData>(() => loadCalibration());
  const [paused, setPaused] = useState(false);
  const [showAudioPanel, setShowAudioPanel] = useState(false);
  const [showInstrumentModal, setShowInstrumentModal] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const latestSampleRef = useRef<{ left: Point3D | null; right: Point3D | null }>({
    left: null,
    right: null,
  });

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const camera = useCamera(settings.cameraFacing);
  const music = useMusicEngine(settings);

  const handleCalibrationSample = useCallback((channel: HandChannel, palm: Point3D) => {
    latestSampleRef.current[channel] = palm;
  }, []);

  const tracking = useHandTracking({
    videoRef: camera.videoRef,
    cameraActive: screen === 'playing' && camera.status === 'active',
    mirrored: camera.facingMode === 'user',
    paused,
    settings,
    calibration,
    onTriggerNote: (channel, note, gesture, velocity, x, y) => {
      void music.triggerNote(channel, note, gesture, velocity, x, y);
    },
    onUpdateSustain: (channel, freq, vel) => {
      void music.updateSustain(channel, freq, vel);
    },
    onStopSustain: music.stopSustain,
    onMuteChannel: music.muteChannel,
    onCalibrationSample: handleCalibrationSample,
  });

  const handleStartPlaying = useCallback(async () => {
    setScreen('playing');
    await music.startAudio();
    await camera.startCamera(settings.cameraFacing);
  }, [camera, music, settings.cameraFacing]);

  const handleExitToWelcome = useCallback(() => {
    camera.stopCamera();
    music.stopSustain('left');
    music.stopSustain('right');
    setScreen('welcome');
  }, [camera, music]);

  const handleSwitchCamera = useCallback(async () => {
    const nextFacing = camera.facingMode === 'user' ? 'environment' : 'user';
    updateSettings({ cameraFacing: nextFacing });
    await camera.switchCamera();
  }, [camera, updateSettings]);

  const handleToggleCamera = useCallback(async () => {
    if (camera.status === 'active') {
      camera.stopCamera();
    } else {
      await camera.startCamera(settings.cameraFacing);
    }
  }, [camera, settings.cameraFacing]);

  const handleSaveCalibration = useCallback((data: CalibrationData) => {
    saveCalibration(data);
    setCalibration(data);
  }, []);

  const handleResetCalibration = useCallback(() => {
    const fresh = resetCalibration();
    setCalibration(fresh);
  }, []);

  const [cameraPromptDismissed, setCameraPromptDismissed] = useState(false);

  const handleAndroidBack = useCallback(() => {
    if (showExitConfirm) {
      setShowExitConfirm(false);
      return;
    }
    if (showSettings) {
      setShowSettings(false);
      return;
    }
    if (showCalibration) {
      setShowCalibration(false);
      return;
    }
    if (showInstrumentModal) {
      setShowInstrumentModal(false);
      return;
    }
    if (showAudioPanel) {
      setShowAudioPanel(false);
      return;
    }
    if (screen === 'playing') {
      setShowExitConfirm(true);
      return;
    }
    void exitNativeApp();
  }, [
    screen,
    showAudioPanel,
    showCalibration,
    showExitConfirm,
    showInstrumentModal,
    showSettings,
  ]);

  useAndroidNative(handleAndroidBack);

  return (
    <div
      data-screen={screen}
      className="relative h-dvh w-full overflow-hidden bg-[#060911] text-slate-100"
    >
      {screen === 'welcome' ? (
        <WelcomeScreen
          onStartPlaying={() => {
            setCameraPromptDismissed(false);
            void handleStartPlaying();
          }}
          onOpenSettings={() => setShowSettings(true)}
        />
      ) : (
        <main className="relative h-full w-full overflow-hidden">
          <CameraView
            videoRef={camera.videoRef}
            status={camera.status}
            facingMode={camera.facingMode}
          />

          <HandTrackingOverlay
            handsRef={tracking.handsRef}
            pendingEventsRef={music.pendingEventsRef}
            settings={settings}
            paused={paused}
          />

          <MusicZones
            settings={settings}
            hud={tracking.hud}
            audioStatus={music.audioStatus}
            onVirtualPlay={(ch, nx, ny, sustain) => {
              void music.startAudio();
              tracking.triggerVirtualZoneNote(ch, nx, ny, sustain);
            }}
            onStopSustain={music.stopSustain}
          />

          {/* Centered clickable camera prompt above MusicZones when camera is inactive */}
          {camera.status !== 'active' && !cameraPromptDismissed && !showAudioPanel && (
            <div className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center px-5 text-center">
              <div className="pointer-events-auto max-w-xs rounded-2xl border border-white/15 bg-[#0b1120]/90 p-5 backdrop-blur-md sm:max-w-sm">
                <p className="font-display text-base font-semibold text-white">
                  {camera.status === 'starting'
                    ? 'Starting Live Camera...'
                    : camera.status === 'error'
                    ? 'Camera Unavailable'
                    : 'Live Camera Ready'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {camera.error ??
                    'Start your camera for two-hand air tracking, or tap directly inside Left & Right zones.'}
                </p>
                {camera.status !== 'starting' && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void camera.startCamera(settings.cameraFacing)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 active:scale-[0.98] sm:text-sm"
                    >
                      {camera.status === 'error' ? 'Retry Camera' : 'Start Camera'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraPromptDismissed(true)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 sm:text-sm"
                    >
                      Use Touch Zones
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <TopStatusHud
            cameraStatus={camera.status}
            audioStatus={music.audioStatus}
            hud={tracking.hud}
            settings={settings}
            onExitToWelcome={handleExitToWelcome}
          />

          {/* Model Error Banner (only if local MediaPipe model fails to load) */}
          {tracking.hud.modelError && (
            <div className="fixed inset-x-4 top-14 z-30 mx-auto max-w-md rounded-xl border border-rose-500/30 bg-rose-950/90 px-4 py-2.5 text-xs text-rose-100 backdrop-blur-md">
              {tracking.hud.modelError}
            </div>
          )}

          {/* Expandable Audio & Note History Drawer */}
          {showAudioPanel && (
            <div className="fixed inset-x-3 bottom-20 z-30 mx-auto max-w-2xl">
              <NoteDisplay
                history={music.noteHistory}
                audioStatus={music.audioStatus}
                audioError={music.audioError}
                onStartAudio={() => void music.startAudio()}
                onTestLeft={() => void music.testLeftHand()}
                onTestRight={() => void music.testRightHand()}
                onTestBoth={() => void music.testBothHands()}
              />
            </div>
          )}

          <MusicControls
            cameraStatus={camera.status}
            audioStatus={music.audioStatus}
            hud={tracking.hud}
            settings={settings}
            paused={paused}
            showAudioPanel={showAudioPanel}
            onToggleAudioPanel={() => setShowAudioPanel((v) => !v)}
            onOpenInstrumentSelector={() => setShowInstrumentModal(true)}
            onOpenCalibration={() => setShowCalibration(true)}
            onOpenSettings={() => setShowSettings(true)}
            onToggleEffects={() => updateSettings({ effectsEnabled: !settings.effectsEnabled })}
            onToggleMute={() => updateSettings({ muted: !settings.muted })}
            onTogglePause={() => setPaused((p) => !p)}
            onSwitchCamera={() => void handleSwitchCamera()}
            onToggleCamera={() => void handleToggleCamera()}
            onExitToWelcome={handleExitToWelcome}
          />
        </main>
      )}

      {!isOnline && (
        <div className="fixed bottom-20 left-3 z-40 rounded-xl border border-amber-400/30 bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md">
          Offline Mode — Running locally from cache
        </div>
      )}

      <InstrumentSelector
        open={showInstrumentModal}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setShowInstrumentModal(false)}
      />

      <CalibrationWizard
        open={showCalibration}
        hud={tracking.hud}
        currentCalibration={calibration}
        latestSampleRef={latestSampleRef}
        onTestLeft={() => void music.testLeftHand()}
        onTestRight={() => void music.testRightHand()}
        onTestBoth={() => void music.testBothHands()}
        onSaveCalibration={handleSaveCalibration}
        onClose={() => setShowCalibration(false)}
      />

      <SettingsPanel
        open={showSettings}
        settings={settings}
        calibratedAt={calibration.calibratedAt}
        onUpdate={(patch) => {
          updateSettings(patch);
          if (patch.cameraFacing && screen === 'playing' && camera.status === 'active') {
            void camera.startCamera(patch.cameraFacing);
          }
        }}
        onResetCalibration={handleResetCalibration}
        onOpenCalibration={() => {
          if (screen !== 'playing') {
            void handleStartPlaying();
          }
          setShowCalibration(true);
        }}
        onClose={() => setShowSettings(false)}
      />

      {showExitConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Leave Playing Screen"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0b1120] p-6">
            <h2 className="font-display text-lg font-bold text-white">
              Leave Instrument View?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              You are currently playing Virtual Air Guitar. Return to the welcome screen or keep
              playing?
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitConfirm(false);
                  handleExitToWelcome();
                }}
                className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Welcome Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
