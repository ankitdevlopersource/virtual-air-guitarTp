export type HandChannel = 'left' | 'right';

export type InstrumentId =
  | 'acoustic_guitar'
  | 'electric_guitar'
  | 'clean_guitar'
  | 'piano'
  | 'synth'
  | 'ambient_synth'
  | 'soft_strings';

export type MusicMode = 'free_play' | 'melody' | 'guitar' | 'synth';

export type ScaleId =
  | 'c_major'
  | 'a_minor'
  | 'c_pentatonic_major'
  | 'a_pentatonic_minor'
  | 'd_dorian'
  | 'e_blues'
  | 'chromatic';

export type GestureType =
  | 'idle'
  | 'pinch'
  | 'flick'
  | 'open_palm'
  | 'closed_fist'
  | 'move';

export type AudioStatus = 'idle' | 'ready' | 'playing' | 'muted' | 'error';

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface NoteInfo {
  midi: number;
  name: string;
  noteOnly: string;
  octave: number;
  frequency: number;
  scaleDegreeIndex: number;
}

export interface HandTrackingState {
  channel: HandChannel;
  detected: boolean;
  landmarks: Point3D[];
  palmCenter: Point3D;
  indexTip: Point3D;
  thumbTip: Point3D;
  speed: number;
  direction: { dx: number; dy: number };
  pinchDistance: number;
  isPinched: boolean;
  isOpenPalm: boolean;
  isClosedFist: boolean;
  gesture: GestureType;
  confidence: number;
  currentNote: NoteInfo | null;
  continuousFrequency: number | null;
  lastUpdatedAt: number;
}

export interface CalibrationBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CalibrationData {
  left: CalibrationBounds;
  right: CalibrationBounds;
  calibratedAt: number | null;
}

export interface AppSettings {
  leftSensitivity: number;
  rightSensitivity: number;
  baseOctave: number;
  octaveSpan: number;
  scaleId: ScaleId;
  instrument: InstrumentId;
  mode: MusicMode;
  volume: number;
  reverb: number;
  effectsEnabled: boolean;
  effectsIntensity: number;
  trailLength: number;
  particleDensity: number;
  cameraFacing: 'user' | 'environment';
  handedness: 'right' | 'left';
  muted: boolean;
}

export interface NoteEvent {
  id: number;
  channel: HandChannel;
  note: NoteInfo;
  gesture: GestureType;
  velocity: number;
  x: number;
  y: number;
  timestamp: number;
}
