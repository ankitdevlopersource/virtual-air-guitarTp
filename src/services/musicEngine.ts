import type { AudioStatus, HandChannel, InstrumentId, NoteInfo } from '../types/music';
import { createDistortionCurve, synthesizeKarplusStrongBuffer } from '../utils/audioHelpers';
import { midiToFrequency } from '../utils/pitchMapping';
import { AudioEngine } from './audioEngine';

interface SustainVoice {
  oscillators: OscillatorNode[];
  filter: BiquadFilterNode;
  gain: GainNode;
  instrument: InstrumentId;
  ended: boolean;
}

export const INSTRUMENT_LABELS: Record<InstrumentId, string> = {
  acoustic_guitar: 'Acoustic Guitar',
  electric_guitar: 'Electric Guitar',
  clean_guitar: 'Clean Electric Guitar',
  piano: 'Piano',
  synth: 'Synthesizer',
  ambient_synth: 'Ambient Synth',
  soft_strings: 'Soft Strings',
};

export class MusicEngine {
  private audio = new AudioEngine();
  private bufferCache = new Map<string, AudioBuffer>();
  private sustainVoices: Record<HandChannel, SustainVoice | null> = {
    left: null,
    right: null,
  };
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;

  onStatusChange(listener: (status: AudioStatus, error: string | null) => void): () => void {
    return this.audio.onStatusChange(listener);
  }

  getStatus(): AudioStatus {
    return this.audio.getStatus();
  }

  async start(): Promise<boolean> {
    return this.audio.init();
  }

  setVolume(volume: number): void {
    this.audio.setVolume(volume);
  }

  setReverb(reverb: number): void {
    this.audio.setReverb(reverb);
  }

  setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
    if (muted) {
      this.stopSustain('left');
      this.stopSustain('right');
    }
  }

  private getOrCreateGuitarBuffer(
    ctx: AudioContext,
    instrument: 'acoustic_guitar' | 'electric_guitar' | 'clean_guitar',
    midi: number,
    frequency: number
  ): AudioBuffer {
    const key = `${instrument}:${midi}`;
    const existing = this.bufferCache.get(key);
    if (existing) return existing;

    const brightness =
      instrument === 'acoustic_guitar'
        ? 0.65
        : instrument === 'clean_guitar'
        ? 0.82
        : 0.9;
    const damping =
      instrument === 'acoustic_guitar'
        ? 0.992
        : instrument === 'clean_guitar'
        ? 0.995
        : 0.9965;
    const duration = instrument === 'acoustic_guitar' ? 2.2 : 2.6;

    const buf = synthesizeKarplusStrongBuffer(ctx, frequency, duration, brightness, damping);
    // Keep bounded cache size to preserve mobile RAM
    if (this.bufferCache.size > 96) {
      const firstKey = this.bufferCache.keys().next().value;
      if (firstKey) this.bufferCache.delete(firstKey);
    }
    this.bufferCache.set(key, buf);
    return buf;
  }

  async playNote(
    channel: HandChannel,
    note: NoteInfo,
    instrument: InstrumentId,
    velocity = 0.8
  ): Promise<boolean> {
    const ok = await this.audio.init();
    const ctx = this.audio.getContext();
    const bus = this.audio.getChannelOutput(channel);
    if (!ok || !ctx || !bus) return false;

    const now = ctx.currentTime;
    const vel = Math.max(0.15, Math.min(1.0, velocity));

    if (
      instrument === 'acoustic_guitar' ||
      instrument === 'electric_guitar' ||
      instrument === 'clean_guitar'
    ) {
      this.playGuitarNote(ctx, bus, channel, note, instrument, vel, now);
      return true;
    }

    if (instrument === 'piano') {
      this.playPianoNote(ctx, bus, channel, note.frequency, vel, now);
      return true;
    }

    this.playSynthPluck(ctx, bus, channel, note.frequency, instrument, vel, now);
    return true;
  }

  private playGuitarNote(
    ctx: AudioContext,
    bus: AudioNode,
    channel: HandChannel,
    note: NoteInfo,
    instrument: 'acoustic_guitar' | 'electric_guitar' | 'clean_guitar',
    vel: number,
    now: number
  ): void {
    const buffer = this.getOrCreateGuitarBuffer(ctx, instrument, note.midi, note.frequency);
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.58 * vel, now + 0.008);
    voiceGain.gain.exponentialRampToValueAtTime(0.001, now + buffer.duration);

    if (instrument === 'acoustic_guitar') {
      // Warm wooden guitar body resonance
      const bodyFilter = ctx.createBiquadFilter();
      bodyFilter.type = 'peaking';
      bodyFilter.frequency.value = 210;
      bodyFilter.Q.value = 1.4;
      bodyFilter.gain.value = 4.5;

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 2600 + vel * 2400;

      src.connect(bodyFilter);
      bodyFilter.connect(warmth);
      warmth.connect(voiceGain);
    } else if (instrument === 'electric_guitar') {
      if (!this.distortionCurve) {
        this.distortionCurve = createDistortionCurve(18);
      }
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.distortionCurve;
      shaper.oversample = '2x';

      const ampFilter = ctx.createBiquadFilter();
      ampFilter.type = 'lowpass';
      ampFilter.frequency.value = 3400 + vel * 1800;
      ampFilter.Q.value = 1.6;

      src.connect(shaper);
      shaper.connect(ampFilter);
      ampFilter.connect(voiceGain);
    } else {
      // Clean electric Strat-like chime
      const chime = ctx.createBiquadFilter();
      chime.type = 'highshelf';
      chime.frequency.value = 2200;
      chime.gain.value = 3.5;

      src.connect(chime);
      chime.connect(voiceGain);
    }

    voiceGain.connect(bus);
    this.audio.trackVoiceStart(channel);
    src.onended = () => {
      voiceGain.disconnect();
      this.audio.trackVoiceEnd(channel);
    };
    src.start(now);
    src.stop(now + buffer.duration);
  }

  private playPianoNote(
    ctx: AudioContext,
    bus: AudioNode,
    channel: HandChannel,
    frequency: number,
    vel: number,
    now: number
  ): void {
    const duration = 1.75;
    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.42 * vel, now + 0.009);
    voiceGain.gain.exponentialRampToValueAtTime(0.14 * vel, now + 0.25);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400 + vel * 4800, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + duration);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(frequency, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(frequency * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.26 * vel, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.02, now + 0.45);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(frequency * 3, now);
    const thirdGain = ctx.createGain();
    thirdGain.gain.setValueAtTime(0.09 * vel, now);
    thirdGain.gain.exponentialRampToValueAtTime(0.005, now + 0.22);

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    osc3.connect(thirdGain);
    thirdGain.connect(filter);

    filter.connect(voiceGain);
    voiceGain.connect(bus);

    this.audio.trackVoiceStart(channel);
    osc1.onended = () => {
      voiceGain.disconnect();
      this.audio.trackVoiceEnd(channel);
    };

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + duration);
    osc2.stop(now + duration);
    osc3.stop(now + duration);
  }

  private playSynthPluck(
    ctx: AudioContext,
    bus: AudioNode,
    channel: HandChannel,
    frequency: number,
    instrument: 'synth' | 'ambient_synth' | 'soft_strings',
    vel: number,
    now: number
  ): void {
    const isPad = instrument === 'ambient_synth' || instrument === 'soft_strings';
    const attack = instrument === 'synth' ? 0.015 : instrument === 'ambient_synth' ? 0.14 : 0.18;
    const duration = isPad ? 2.1 : 0.95;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0008, now);
    voiceGain.gain.linearRampToValueAtTime(0.36 * vel, now + attack);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = instrument === 'synth' ? 3.6 : 1.1;
    filter.frequency.setValueAtTime(instrument === 'synth' ? 3800 * vel + 800 : 2100, now);
    filter.frequency.exponentialRampToValueAtTime(instrument === 'synth' ? 520 : 950, now + duration);

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();

    oscA.type = instrument === 'ambient_synth' ? 'sine' : 'sawtooth';
    oscB.type = instrument === 'soft_strings' ? 'sawtooth' : 'triangle';

    oscA.frequency.setValueAtTime(frequency, now);
    oscB.frequency.setValueAtTime(frequency * (instrument === 'ambient_synth' ? 1.5 : 1.005), now);
    oscB.detune.setValueAtTime(instrument === 'soft_strings' ? -8 : 6, now);

    const mixB = ctx.createGain();
    mixB.gain.value = instrument === 'ambient_synth' ? 0.35 : 0.65;

    oscA.connect(filter);
    oscB.connect(mixB);
    mixB.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(bus);

    this.audio.trackVoiceStart(channel);
    oscA.onended = () => {
      voiceGain.disconnect();
      this.audio.trackVoiceEnd(channel);
    };

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration);
    oscB.stop(now + duration);
  }

  /**
   * Starts or smoothly updates a sustained continuous-pitch note (used in Synth mode and Open Palm sustain).
   */
  async startOrUpdateSustain(
    channel: HandChannel,
    frequency: number,
    instrument: InstrumentId,
    velocity = 0.72
  ): Promise<void> {
    const ok = await this.audio.init();
    const ctx = this.audio.getContext();
    const bus = this.audio.getChannelOutput(channel);
    if (!ok || !ctx || !bus) return;

    const now = ctx.currentTime;
    const clampedFreq = Math.max(65, Math.min(2200, frequency));
    const existing = this.sustainVoices[channel];

    if (existing && !existing.ended && existing.instrument === instrument) {
      existing.oscillators[0].frequency.setTargetAtTime(clampedFreq, now, 0.035);
      if (existing.oscillators[1]) {
        const ratio = instrument === 'ambient_synth' ? 1.5 : 1.004;
        existing.oscillators[1].frequency.setTargetAtTime(clampedFreq * ratio, now, 0.035);
      }
      existing.gain.gain.setTargetAtTime(0.24 * Math.max(0.25, velocity), now, 0.05);
      return;
    }

    if (existing) {
      this.stopSustain(channel);
    }

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0008, now);
    voiceGain.gain.linearRampToValueAtTime(0.24 * Math.max(0.3, velocity), now + 0.08);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = instrument === 'synth' ? 2.4 : 0.9;
    filter.frequency.setValueAtTime(
      instrument === 'synth' || instrument === 'electric_guitar' ? 2600 : 1850,
      now
    );

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type =
      instrument === 'ambient_synth' || instrument === 'piano'
        ? 'sine'
        : instrument === 'acoustic_guitar' || instrument === 'clean_guitar'
        ? 'triangle'
        : 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(clampedFreq, now);
    oscB.frequency.setValueAtTime(
      clampedFreq * (instrument === 'ambient_synth' ? 1.5 : 1.004),
      now
    );

    const subGain = ctx.createGain();
    subGain.gain.value = 0.45;

    oscA.connect(filter);
    oscB.connect(subGain);
    subGain.connect(filter);
    filter.connect(voiceGain);
    voiceGain.connect(bus);

    const voice: SustainVoice = {
      oscillators: [oscA, oscB],
      filter,
      gain: voiceGain,
      instrument,
      ended: false,
    };

    this.sustainVoices[channel] = voice;
    this.audio.trackVoiceStart(channel);

    oscA.onended = () => {
      voice.ended = true;
      voiceGain.disconnect();
      this.audio.trackVoiceEnd(channel);
    };

    oscA.start(now);
    oscB.start(now);
  }

  stopSustain(channel: HandChannel): void {
    const voice = this.sustainVoices[channel];
    const ctx = this.audio.getContext();
    if (!voice || voice.ended || !ctx) {
      this.sustainVoices[channel] = null;
      return;
    }

    const now = ctx.currentTime;
    this.sustainVoices[channel] = null;
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setValueAtTime(Math.max(0.001, voice.gain.gain.value), now);
      voice.gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
      for (const osc of voice.oscillators) {
        osc.stop(now + 0.16);
      }
    } catch {
      // Already stopped
    }
  }

  muteChannel(channel: HandChannel): void {
    this.stopSustain(channel);
  }

  async testLeftHand(instrument: InstrumentId): Promise<boolean> {
    const note: NoteInfo = {
      midi: 60,
      name: 'C4',
      noteOnly: 'C',
      octave: 4,
      frequency: midiToFrequency(60),
      scaleDegreeIndex: 0,
    };
    return this.playNote('left', note, instrument, 0.88);
  }

  async testRightHand(instrument: InstrumentId): Promise<boolean> {
    const note: NoteInfo = {
      midi: 64,
      name: 'E4',
      noteOnly: 'E',
      octave: 4,
      frequency: midiToFrequency(64),
      scaleDegreeIndex: 2,
    };
    return this.playNote('right', note, instrument, 0.88);
  }

  async testBothHands(instrument: InstrumentId): Promise<boolean> {
    const leftNote: NoteInfo = {
      midi: 60,
      name: 'C4',
      noteOnly: 'C',
      octave: 4,
      frequency: midiToFrequency(60),
      scaleDegreeIndex: 0,
    };
    const rightNote: NoteInfo = {
      midi: 67,
      name: 'G4',
      noteOnly: 'G',
      octave: 4,
      frequency: midiToFrequency(67),
      scaleDegreeIndex: 4,
    };
    const [a, b] = await Promise.all([
      this.playNote('left', leftNote, instrument, 0.85),
      this.playNote('right', rightNote, instrument, 0.85),
    ]);
    return a && b;
  }

  dispose(): void {
    this.stopSustain('left');
    this.stopSustain('right');
    this.audio.dispose();
  }
}
