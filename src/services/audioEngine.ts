import type { AudioStatus, HandChannel } from '../types/music';
import { createImpulseResponseBuffer } from '../utils/audioHelpers';

interface ChannelBus {
  inputGain: GainNode;
  toneFilter: BiquadFilterNode;
  panner: StereoPannerNode;
  activeVoices: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private wetGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private channels: Record<HandChannel, ChannelBus> | null = null;

  private masterVolume = 0.8;
  private reverbMix = 0.35;
  private muted = false;
  private lastError: string | null = null;
  private statusListeners = new Set<(status: AudioStatus, error: string | null) => void>();

  onStatusChange(listener: (status: AudioStatus, error: string | null) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.getStatus(), this.lastError);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private emitStatus(): void {
    const status = this.getStatus();
    for (const listener of this.statusListeners) {
      listener(status, this.lastError);
    }
  }

  getContext(): AudioContext | null {
    return this.ctx;
  }

  getChannelOutput(channel: HandChannel): AudioNode | null {
    return this.channels?.[channel].inputGain ?? null;
  }

  getStatus(): AudioStatus {
    if (this.lastError) return 'error';
    if (!this.ctx) return 'idle';
    if (this.ctx.state !== 'running') return 'idle';
    if (this.muted) return 'muted';
    const totalActive =
      (this.channels?.left.activeVoices ?? 0) + (this.channels?.right.activeVoices ?? 0);
    return totalActive > 0 ? 'playing' : 'ready';
  }

  getActiveVoiceCount(channel?: HandChannel): number {
    if (!this.channels) return 0;
    if (channel) return this.channels[channel].activeVoices;
    return this.channels.left.activeVoices + this.channels.right.activeVoices;
  }

  async init(): Promise<boolean> {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioCtx) {
        this.lastError = 'Web Audio API is not supported in this browser.';
        this.emitStatus();
        return false;
      }

      if (!this.ctx) {
        this.ctx = new AudioCtx({ latencyHint: 'interactive' });
        this.setupGraph(this.ctx);
      }

      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.lastError = null;
      this.emitStatus();
      return this.ctx.state === 'running';
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Unable to initialize audio output.';
      this.emitStatus();
      return false;
    }
  }

  private setupGraph(ctx: AudioContext): void {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.18;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : this.masterVolume;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 1 - this.reverbMix * 0.45;

    const wetGain = ctx.createGain();
    wetGain.gain.value = this.reverbMix * 0.65;

    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulseResponseBuffer(ctx, 1.85, 2.5);

    dryGain.connect(compressor);
    convolver.connect(wetGain);
    wetGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    const createChannel = (pan: number): ChannelBus => {
      const inputGain = ctx.createGain();
      inputGain.gain.value = 0.9;

      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.value = 9500;
      toneFilter.Q.value = 0.7;

      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;

      inputGain.connect(toneFilter);
      toneFilter.connect(panner);
      panner.connect(dryGain);
      panner.connect(convolver);

      return { inputGain, toneFilter, panner, activeVoices: 0 };
    };

    this.compressor = compressor;
    this.masterGain = masterGain;
    this.dryGain = dryGain;
    this.wetGain = wetGain;
    this.convolver = convolver;
    this.channels = {
      left: createChannel(-0.24),
      right: createChannel(0.24),
    };
  }

  setVolume(volume: number): void {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.ctx && this.masterGain) {
      const target = this.muted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
  }

  setReverb(reverb: number): void {
    this.reverbMix = Math.max(0, Math.min(1, reverb));
    if (this.ctx && this.dryGain && this.wetGain) {
      this.dryGain.gain.setTargetAtTime(1 - this.reverbMix * 0.4, this.ctx.currentTime, 0.03);
      this.wetGain.gain.setTargetAtTime(this.reverbMix * 0.72, this.ctx.currentTime, 0.03);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const target = this.muted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
    }
    this.emitStatus();
  }

  trackVoiceStart(channel: HandChannel): void {
    if (!this.channels) return;
    this.channels[channel].activeVoices += 1;
    this.emitStatus();
  }

  trackVoiceEnd(channel: HandChannel): void {
    if (!this.channels) return;
    this.channels[channel].activeVoices = Math.max(0, this.channels[channel].activeVoices - 1);
    this.emitStatus();
  }

  dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.channels = null;
    this.masterGain = null;
    this.dryGain = null;
    this.wetGain = null;
    this.convolver = null;
    this.compressor = null;
    this.emitStatus();
  }
}
