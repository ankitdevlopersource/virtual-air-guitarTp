import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { INSTRUMENT_LABELS } from '../services/musicEngine';
import type { AppSettings, InstrumentId, ScaleId } from '../types/music';
import { SCALES } from '../utils/pitchMapping';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  open: boolean;
  settings: AppSettings;
  calibratedAt: number | null;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onResetCalibration: () => void;
  onOpenCalibration: () => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  open,
  settings,
  calibratedAt,
  onUpdate,
  onResetCalibration,
  onOpenCalibration,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0b1120] p-6 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 className="font-display text-lg font-bold text-white">Settings</h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Sensitivity */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="left-sensitivity"
                className="flex justify-between text-xs font-medium text-cyan-300"
              >
                <span>Left-Hand Sensitivity</span>
                <span className="font-mono-tabular">{Math.round(settings.leftSensitivity * 100)}%</span>
              </label>
              <input
                id="left-sensitivity"
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={settings.leftSensitivity}
                onChange={(e) => onUpdate({ leftSensitivity: Number(e.target.value) })}
                className="mt-2 w-full accent-cyan-400"
              />
            </div>

            <div>
              <label
                htmlFor="right-sensitivity"
                className="flex justify-between text-xs font-medium text-fuchsia-300"
              >
                <span>Right-Hand Sensitivity</span>
                <span className="font-mono-tabular">{Math.round(settings.rightSensitivity * 100)}%</span>
              </label>
              <input
                id="right-sensitivity"
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={settings.rightSensitivity}
                onChange={(e) => onUpdate({ rightSensitivity: Number(e.target.value) })}
                className="mt-2 w-full accent-fuchsia-400"
              />
            </div>
          </div>

          {/* Musical Scale & Instrument */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-scale" className="block text-xs font-medium text-slate-300">
                Musical Scale
              </label>
              <select
                id="settings-scale"
                value={settings.scaleId}
                onChange={(e) => onUpdate({ scaleId: e.target.value as ScaleId })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#060911] px-3 text-sm text-white"
              >
                {Object.values(SCALES).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="settings-instrument" className="block text-xs font-medium text-slate-300">
                Instrument
              </label>
              <select
                id="settings-instrument"
                value={settings.instrument}
                onChange={(e) => onUpdate({ instrument: e.target.value as InstrumentId })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#060911] px-3 text-sm text-white"
              >
                {(Object.entries(INSTRUMENT_LABELS) as Array<[InstrumentId, string]>).map(
                  ([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {/* Octave & Note Range */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-base-octave" className="block text-xs font-medium text-slate-300">
                Starting Octave
              </label>
              <select
                id="settings-base-octave"
                value={settings.baseOctave}
                onChange={(e) => onUpdate({ baseOctave: Number(e.target.value) })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#060911] px-3 text-sm text-white"
              >
                <option value={2}>C2 (Deep Bass)</option>
                <option value={3}>C3 (Standard Guitar)</option>
                <option value={4}>C4 (Middle C)</option>
                <option value={5}>C5 (High Lead)</option>
              </select>
            </div>

            <div>
              <label htmlFor="settings-octave-span" className="block text-xs font-medium text-slate-300">
                Note Range (Octaves)
              </label>
              <select
                id="settings-octave-span"
                value={settings.octaveSpan}
                onChange={(e) => onUpdate({ octaveSpan: Number(e.target.value) })}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 bg-[#060911] px-3 text-sm text-white"
              >
                <option value={1}>1 Octave</option>
                <option value={2}>2 Octaves</option>
                <option value={3}>3 Octaves</option>
              </select>
            </div>
          </div>

          {/* Audio Volume & Reverb */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-volume"
                className="flex justify-between text-xs font-medium text-slate-300"
              >
                <span>Audio Volume</span>
                <span className="font-mono-tabular">{Math.round(settings.volume * 100)}%</span>
              </label>
              <input
                id="settings-volume"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => onUpdate({ volume: Number(e.target.value) })}
                className="mt-2 w-full accent-cyan-400"
              />
            </div>

            <div>
              <label
                htmlFor="settings-reverb"
                className="flex justify-between text-xs font-medium text-slate-300"
              >
                <span>Reverb</span>
                <span className="font-mono-tabular">{Math.round(settings.reverb * 100)}%</span>
              </label>
              <input
                id="settings-reverb"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.reverb}
                onChange={(e) => onUpdate({ reverb: Number(e.target.value) })}
                className="mt-2 w-full accent-fuchsia-400"
              />
            </div>
          </div>

          {/* Neon Effects Settings */}
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#060911] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Neon Visual Effects</span>
              <button
                type="button"
                onClick={() => onUpdate({ effectsEnabled: !settings.effectsEnabled })}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                  settings.effectsEnabled
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.effectsEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="fx-intensity" className="flex justify-between text-[11px] text-slate-400">
                  <span>Intensity</span>
                  <span>{Math.round(settings.effectsIntensity * 100)}%</span>
                </label>
                <input
                  id="fx-intensity"
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={settings.effectsIntensity}
                  onChange={(e) => onUpdate({ effectsIntensity: Number(e.target.value) })}
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="fx-trail" className="flex justify-between text-[11px] text-slate-400">
                  <span>Trail Length</span>
                  <span>{Math.round(settings.trailLength * 100)}%</span>
                </label>
                <input
                  id="fx-trail"
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={settings.trailLength}
                  onChange={(e) => onUpdate({ trailLength: Number(e.target.value) })}
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="fx-particles" className="flex justify-between text-[11px] text-slate-400">
                  <span>Particles</span>
                  <span>{Math.round(settings.particleDensity * 100)}%</span>
                </label>
                <input
                  id="fx-particles"
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={settings.particleDensity}
                  onChange={(e) => onUpdate({ particleDensity: Number(e.target.value) })}
                  className="mt-1 w-full accent-fuchsia-400"
                />
              </div>
            </div>
          </div>

          {/* Camera & Handedness */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-medium text-slate-300">Camera Selection</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdate({ cameraFacing: 'user' })}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                    settings.cameraFacing === 'user'
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ cameraFacing: 'environment' })}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                    settings.cameraFacing === 'environment'
                      ? 'border-cyan-400 bg-cyan-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Rear
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300">Handedness</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdate({ handedness: 'right' })}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                    settings.handedness === 'right'
                      ? 'border-fuchsia-400 bg-fuchsia-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate({ handedness: 'left' })}
                  className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                    settings.handedness === 'left'
                      ? 'border-fuchsia-400 bg-fuchsia-500/15 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Swapped
                </button>
              </div>
            </div>
          </div>

          {/* Calibration Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
            <div className="text-xs text-slate-400">
              {calibratedAt
                ? `Calibrated ${new Date(calibratedAt).toLocaleDateString()}`
                : 'Using default air bounds'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCalibration();
                }}
                className="min-h-[44px] rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Recalibrate
              </button>
              <button
                type="button"
                onClick={onResetCalibration}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <PWAInstallButton className="w-full" />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-cyan-500 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Done
        </button>
      </div>
    </div>
  );
};
