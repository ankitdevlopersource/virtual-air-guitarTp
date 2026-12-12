import { useCallback, useEffect, useRef, useState } from 'react';
import { MusicEngine } from '../services/musicEngine';
import type {
  AppSettings,
  AudioStatus,
  GestureType,
  HandChannel,
  NoteEvent,
  NoteInfo,
} from '../types/music';

export interface NoteHistoryState {
  left: NoteInfo[];
  right: NoteInfo[];
}

export function useMusicEngine(settings: AppSettings) {
  const engineRef = useRef<MusicEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new MusicEngine();
  }

  const [audioStatus, setAudioStatus] = useState<AudioStatus>('idle');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [noteHistory, setNoteHistory] = useState<NoteHistoryState>({ left: [], right: [] });
  const pendingEventsRef = useRef<NoteEvent[]>([]);
  const eventIdRef = useRef(1);

  useEffect(() => {
    const engine = engineRef.current!;
    const unsub = engine.onStatusChange((status, error) => {
      setAudioStatus(status);
      setAudioError(error);
    });
    return () => {
      unsub();
      engine.dispose();
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setVolume(settings.volume);
    engine.setReverb(settings.reverb);
    engine.setMuted(settings.muted);
  }, [settings.volume, settings.reverb, settings.muted]);

  const recordNoteEvent = useCallback(
    (channel: HandChannel, note: NoteInfo, gesture: GestureType, velocity: number, x: number, y: number) => {
      pendingEventsRef.current.push({
        id: eventIdRef.current++,
        channel,
        note,
        gesture,
        velocity,
        x,
        y,
        timestamp: performance.now(),
      });
      if (pendingEventsRef.current.length > 32) {
        pendingEventsRef.current.shift();
      }
      setNoteHistory((prev) => {
        const list = prev[channel];
        if (list.length > 0 && list[list.length - 1].midi === note.midi) {
          return prev;
        }
        const updated = [...list, note].slice(-5);
        return { ...prev, [channel]: updated };
      });
    },
    []
  );

  const startAudio = useCallback(async () => {
    const ok = await engineRef.current!.start();
    if (!ok) {
      setAudioError('Tap Start Audio again or check browser sound permissions.');
    }
    return ok;
  }, []);

  const triggerNote = useCallback(
    async (
      channel: HandChannel,
      note: NoteInfo,
      gesture: GestureType,
      velocity: number,
      x: number,
      y: number
    ) => {
      const ok = await engineRef.current!.playNote(channel, note, settings.instrument, velocity);
      if (ok) {
        recordNoteEvent(channel, note, gesture, velocity, x, y);
      }
      return ok;
    },
    [recordNoteEvent, settings.instrument]
  );

  const updateSustain = useCallback(
    async (channel: HandChannel, frequency: number, velocity: number) => {
      await engineRef.current!.startOrUpdateSustain(channel, frequency, settings.instrument, velocity);
    },
    [settings.instrument]
  );

  const stopSustain = useCallback((channel: HandChannel) => {
    engineRef.current!.stopSustain(channel);
  }, []);

  const muteChannel = useCallback((channel: HandChannel) => {
    engineRef.current!.muteChannel(channel);
  }, []);

  const testLeftHand = useCallback(async () => {
    const ok = await engineRef.current!.testLeftHand(settings.instrument);
    if (ok) {
      recordNoteEvent(
        'left',
        { midi: 60, name: 'C4', noteOnly: 'C', octave: 4, frequency: 261.63, scaleDegreeIndex: 0 },
        'pinch',
        0.9,
        0.25,
        0.5
      );
    }
    return ok;
  }, [recordNoteEvent, settings.instrument]);

  const testRightHand = useCallback(async () => {
    const ok = await engineRef.current!.testRightHand(settings.instrument);
    if (ok) {
      recordNoteEvent(
        'right',
        { midi: 64, name: 'E4', noteOnly: 'E', octave: 4, frequency: 329.63, scaleDegreeIndex: 2 },
        'pinch',
        0.9,
        0.75,
        0.5
      );
    }
    return ok;
  }, [recordNoteEvent, settings.instrument]);

  const testBothHands = useCallback(async () => {
    const ok = await engineRef.current!.testBothHands(settings.instrument);
    if (ok) {
      recordNoteEvent(
        'left',
        { midi: 60, name: 'C4', noteOnly: 'C', octave: 4, frequency: 261.63, scaleDegreeIndex: 0 },
        'pinch',
        0.9,
        0.25,
        0.5
      );
      recordNoteEvent(
        'right',
        { midi: 67, name: 'G4', noteOnly: 'G', octave: 4, frequency: 392.0, scaleDegreeIndex: 4 },
        'pinch',
        0.9,
        0.75,
        0.4
      );
    }
    return ok;
  }, [recordNoteEvent, settings.instrument]);

  return {
    audioStatus,
    audioError,
    noteHistory,
    pendingEventsRef,
    startAudio,
    triggerNote,
    updateSustain,
    stopSustain,
    muteChannel,
    testLeftHand,
    testRightHand,
    testBothHands,
  };
}
