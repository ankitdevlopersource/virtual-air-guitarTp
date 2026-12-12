import type { AppSettings, CalibrationBounds, CalibrationData, Point3D } from '../types/music';

const CALIBRATION_STORAGE_KEY = 'vag_calibration_v1';
const SETTINGS_STORAGE_KEY = 'vag_settings_v1';

export const DEFAULT_CALIBRATION: CalibrationData = {
  left: { minX: 0.04, maxX: 0.48, minY: 0.12, maxY: 0.88 },
  right: { minX: 0.52, maxX: 0.96, minY: 0.12, maxY: 0.88 },
  calibratedAt: null,
};

export const DEFAULT_SETTINGS: AppSettings = {
  leftSensitivity: 0.72,
  rightSensitivity: 0.72,
  baseOctave: 3,
  octaveSpan: 2,
  scaleId: 'c_major',
  instrument: 'acoustic_guitar',
  mode: 'guitar',
  volume: 0.8,
  reverb: 0.35,
  effectsEnabled: true,
  effectsIntensity: 0.85,
  trailLength: 0.75,
  particleDensity: 0.8,
  cameraFacing: 'user',
  handedness: 'right',
  muted: false,
};

export function loadCalibration(): CalibrationData {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_CALIBRATION;
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) return DEFAULT_CALIBRATION;
    const parsed = JSON.parse(raw) as Partial<CalibrationData>;
    if (!parsed.left || !parsed.right) return DEFAULT_CALIBRATION;
    return {
      left: { ...DEFAULT_CALIBRATION.left, ...parsed.left },
      right: { ...DEFAULT_CALIBRATION.right, ...parsed.right },
      calibratedAt: typeof parsed.calibratedAt === 'number' ? parsed.calibratedAt : null,
    };
  } catch {
    return DEFAULT_CALIBRATION;
  }
}

export function saveCalibration(data: CalibrationData): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetCalibration(): CalibrationData {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(CALIBRATION_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  return {
    left: { ...DEFAULT_CALIBRATION.left },
    right: { ...DEFAULT_CALIBRATION.right },
    calibratedAt: null,
  };
}

export function loadSettings(): AppSettings {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function expandBoundsWithPoint(
  bounds: CalibrationBounds,
  pt: Point3D
): CalibrationBounds {
  return {
    minX: Math.max(0.02, Math.min(bounds.minX, pt.x)),
    maxX: Math.min(0.98, Math.max(bounds.maxX, pt.x)),
    minY: Math.max(0.04, Math.min(bounds.minY, pt.y)),
    maxY: Math.min(0.96, Math.max(bounds.maxY, pt.y)),
  };
}
