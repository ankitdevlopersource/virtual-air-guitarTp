/**
 * Creates a stereo procedural impulse response for ConvolverNode reverb.
 */
export function createImpulseResponseBuffer(
  ctx: AudioContext,
  durationSec = 1.8,
  decay = 2.6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const channelData = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const noise = Math.random() * 2 - 1;
      // Gentle damping on reverb tail for warm natural hall decay
      lp = lp * 0.35 + noise * 0.65;
      channelData[i] = lp * env * 0.55;
    }
  }
  return buffer;
}

/**
 * Generates a soft-clipping tube overdrive curve for WaveShaperNode.
 */
export function createDistortionCurve(drive = 22): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + drive) * x) / (1 + drive * Math.abs(x));
  }
  return curve;
}

/**
 * Karplus-Strong plucked-string synthesizer with fractional delay interpolation
 * for accurate musical pitch across octaves C2–C7.
 */
export function synthesizeKarplusStrongBuffer(
  ctx: AudioContext,
  frequency: number,
  durationSec = 2.1,
  brightness = 0.68,
  damping = 0.994
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const totalSamples = Math.max(256, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const out = buffer.getChannelData(0);

  const exactPeriod = Math.max(4, sampleRate / Math.max(40, frequency));
  const intPeriod = Math.floor(exactPeriod);
  const frac = exactPeriod - intPeriod;

  // Excitation noise burst shaped by brightness lowpass
  const delayLine = new Float32Array(intPeriod + 2);
  let lastNoise = 0;
  for (let i = 0; i < delayLine.length; i++) {
    const white = Math.random() * 2 - 1;
    lastNoise = lastNoise * (1 - brightness) + white * brightness;
    delayLine[i] = lastNoise;
  }

  let writeIdx = 0;
  let prevSample = 0;

  for (let i = 0; i < totalSamples; i++) {
    const readIdxA = (writeIdx + 1) % delayLine.length;
    const readIdxB = (writeIdx + 2) % delayLine.length;
    const interp = delayLine[readIdxA] * (1 - frac) + delayLine[readIdxB] * frac;

    // Two-point Karplus-Strong string averaging filter + subtle pick body click
    const filtered = damping * 0.5 * (interp + prevSample);
    prevSample = interp;

    // Smooth tail fade out in last 100ms
    const fadeStart = totalSamples - Math.floor(sampleRate * 0.1);
    const fade = i > fadeStart ? Math.max(0, (totalSamples - i) / (totalSamples - fadeStart)) : 1;

    out[i] = interp * fade;
    delayLine[writeIdx] = filtered;
    writeIdx = (writeIdx + 1) % delayLine.length;
  }

  return buffer;
}
