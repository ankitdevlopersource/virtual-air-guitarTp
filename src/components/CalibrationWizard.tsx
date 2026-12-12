import React, { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { TrackingHudSnapshot } from '../hooks/useHandTracking';
import { DEFAULT_CALIBRATION, expandBoundsWithPoint } from '../services/calibration';
import type { CalibrationBounds, CalibrationData, HandChannel, Point3D } from '../types/music';

interface CalibrationWizardProps {
  open: boolean;
  hud: TrackingHudSnapshot;
  currentCalibration: CalibrationData;
  latestSampleRef: React.MutableRefObject<{ left: Point3D | null; right: Point3D | null }>;
  onTestLeft: () => void;
  onTestRight: () => void;
  onTestBoth: () => void;
  onSaveCalibration: (data: CalibrationData) => void;
  onClose: () => void;
}

const CALIBRATION_STEPS = [
  { step: 1, title: 'Show Both Hands', desc: 'Hold both hands comfortably in front of the camera.' },
  { step: 2, title: 'Detect & Identify Hands', desc: 'Confirm Left Hand (Cyan) and Right Hand (Magenta) lock in.' },
  { step: 3, title: 'Prepare Left Hand', desc: 'Raise your left hand in the Left Zone.' },
  { step: 4, title: 'Measure Left Range', desc: 'Move your left hand up, down, left, and right to map its range.' },
  { step: 5, title: 'Prepare Right Hand', desc: 'Raise your right hand in the Right Zone.' },
  { step: 6, title: 'Measure Right Range', desc: 'Move your right hand up, down, left, and right to map its range.' },
  { step: 7, title: 'Calibrate Note Positions', desc: 'Confirm left and right scale bounds before saving.' },
  { step: 8, title: 'Test Both Audio Channels', desc: 'Play Channel A (Left) and Channel B (Right) to confirm audio.' },
  { step: 9, title: 'Save Calibration', desc: 'Store your custom air-zone calibration locally on this device.' },
];

export const CalibrationWizard: React.FC<CalibrationWizardProps> = ({
  open,
  hud,
  currentCalibration,
  latestSampleRef,
  onTestLeft,
  onTestRight,
  onTestBoth,
  onSaveCalibration,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [leftBounds, setLeftBounds] = useState<CalibrationBounds>(currentCalibration.left);
  const [rightBounds, setRightBounds] = useState<CalibrationBounds>(currentCalibration.right);
  const [measuring, setMeasuring] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    setLeftBounds({ ...DEFAULT_CALIBRATION.left });
    setRightBounds({ ...DEFAULT_CALIBRATION.right });
  }, [open]);

  // Sample hand range dynamically during Steps 4 and 6
  useEffect(() => {
    if (!open) return;
    const stepNum = stepIndex + 1;
    if (stepNum !== 4 && stepNum !== 6) {
      setMeasuring(false);
      return;
    }

    setMeasuring(true);
    const ch: HandChannel = stepNum === 4 ? 'left' : 'right';
    // Reset tight seed around first sample so movement expands cleanly
    let initialized = false;

    const timer = window.setInterval(() => {
      const pt = latestSampleRef.current[ch];
      if (!pt) return;
      if (!initialized) {
        initialized = true;
        const seed: CalibrationBounds = {
          minX: Math.max(0.02, pt.x - 0.05),
          maxX: Math.min(0.98, pt.x + 0.05),
          minY: Math.max(0.05, pt.y - 0.06),
          maxY: Math.min(0.95, pt.y + 0.06),
        };
        if (ch === 'left') setLeftBounds(seed);
        else setRightBounds(seed);
      } else {
        if (ch === 'left') {
          setLeftBounds((prev) => expandBoundsWithPoint(prev, pt));
        } else {
          setRightBounds((prev) => expandBoundsWithPoint(prev, pt));
        }
      }
    }, 80);

    return () => window.clearInterval(timer);
  }, [open, stepIndex, latestSampleRef]);

  if (!open) return null;

  const active = CALIBRATION_STEPS[stepIndex];
  const isFinal = stepIndex === CALIBRATION_STEPS.length - 1;

  const handleNext = () => {
    if (isFinal) {
      onSaveCalibration({
        left: leftBounds,
        right: rightBounds,
        calibratedAt: Date.now(),
      });
      onClose();
    } else {
      setStepIndex((i) => Math.min(CALIBRATION_STEPS.length - 1, i + 1));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Calibration Wizard"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-white/10 bg-[#0b1120] p-6 sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p className="font-mono-tabular text-xs font-semibold text-cyan-300">
              Step {active.step} of {CALIBRATION_STEPS.length}
            </p>
            <h2 className="font-display text-lg font-bold text-white">{active.title}</h2>
          </div>
          <button
            type="button"
            aria-label="Close Calibration Wizard"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-400 transition-all duration-200"
            style={{ width: `${((stepIndex + 1) / CALIBRATION_STEPS.length) * 100}%` }}
          />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">{active.desc}</p>

        {/* Live Step Status Panels */}
        <div className="mt-4 rounded-xl border border-white/10 bg-[#060911] p-4 text-xs">
          {active.step <= 2 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 p-3">
                <p className="font-semibold text-cyan-300">Left Hand</p>
                <p className="mt-1 text-slate-200">
                  {hud.leftDetected ? 'Detected' : 'Waiting for hand'}
                </p>
              </div>
              <div className="rounded-lg border border-fuchsia-500/25 bg-fuchsia-500/10 p-3">
                <p className="font-semibold text-fuchsia-300">Right Hand</p>
                <p className="mt-1 text-slate-200">
                  {hud.rightDetected ? 'Detected' : 'Waiting for hand'}
                </p>
              </div>
            </div>
          )}

          {(active.step === 3 || active.step === 4) && (
            <div className="space-y-1.5 font-mono-tabular text-slate-300">
              <p className="font-sans font-semibold text-cyan-300">
                {measuring ? 'Capturing Left-Hand Range...' : 'Left Hand Ready'}
              </p>
              <p>
                X: {leftBounds.minX.toFixed(2)} – {leftBounds.maxX.toFixed(2)} · Y:{' '}
                {leftBounds.minY.toFixed(2)} – {leftBounds.maxY.toFixed(2)}
              </p>
            </div>
          )}

          {(active.step === 5 || active.step === 6) && (
            <div className="space-y-1.5 font-mono-tabular text-slate-300">
              <p className="font-sans font-semibold text-fuchsia-300">
                {measuring ? 'Capturing Right-Hand Range...' : 'Right Hand Ready'}
              </p>
              <p>
                X: {rightBounds.minX.toFixed(2)} – {rightBounds.maxX.toFixed(2)} · Y:{' '}
                {rightBounds.minY.toFixed(2)} – {rightBounds.maxY.toFixed(2)}
              </p>
            </div>
          )}

          {active.step === 7 && (
            <div className="space-y-2 font-mono-tabular text-slate-300">
              <p className="font-sans font-semibold text-white">Calibrated Note Bounds</p>
              <p className="text-cyan-300">
                Left: X[{leftBounds.minX.toFixed(2)}..{leftBounds.maxX.toFixed(2)}] Y[
                {leftBounds.minY.toFixed(2)}..{leftBounds.maxY.toFixed(2)}]
              </p>
              <p className="text-fuchsia-300">
                Right: X[{rightBounds.minX.toFixed(2)}..{rightBounds.maxX.toFixed(2)}] Y[
                {rightBounds.minY.toFixed(2)}..{rightBounds.maxY.toFixed(2)}]
              </p>
            </div>
          )}

          {active.step === 8 && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={onTestLeft}
                className="min-h-[44px] rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Test Left Ch A
              </button>
              <button
                type="button"
                onClick={onTestRight}
                className="min-h-[44px] rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/15 px-3 font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25"
              >
                Test Right Ch B
              </button>
              <button
                type="button"
                onClick={onTestBoth}
                className="min-h-[44px] rounded-lg border border-white/20 bg-white/10 px-3 font-semibold text-white hover:bg-white/15"
              >
                Test Both
              </button>
            </div>
          )}

          {active.step === 9 && (
            <div className="flex items-center gap-2.5 text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Ready to save your personalized air bounds locally.</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="min-h-[48px] rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-slate-200 disabled:opacity-40"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="flex-1 min-h-[48px] rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
          >
            {isFinal ? 'Save & Finish' : 'Next Step'}
          </button>
        </div>
      </div>
    </div>
  );
};
