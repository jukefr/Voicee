import type { PitchReading } from './types';

const NOTE_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/**
 * Converts a frequency in Hz to nearest musical note name and cents deviation.
 */
export function frequencyToNote(hz: number): { noteName: string; centsOffset: number; midi: number } {
  const midiFloat = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(midiFloat);
  const centsOffset = Math.round((midiFloat - midi) * 100);
  const noteIdx = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return {
    noteName: `${NOTE_NAMES[noteIdx]}${octave}`,
    centsOffset,
    midi,
  };
}

export function semitoneDelta(hzA: number, hzB: number): number {
  if (hzA <= 0 || hzB <= 0) return 0;
  return 12 * Math.log2(hzB / hzA);
}

/**
 * YIN fundamental frequency estimator (de Cheveigne & Kawahara, 2002)
 * with optional 2x anti-aliased decimation for low CPU usage even when
 * JavaScript JIT is disabled (e.g. GrapheneOS Vanadium WebView).
 */
export class YinPitchDetector {
  private readonly minHz: number;
  private readonly maxHz: number;
  private readonly threshold: number;
  private decimated = new Float32Array(0);
  private diff = new Float32Array(0);

  constructor(options?: { minHz?: number; maxHz?: number; threshold?: number }) {
    this.minHz = options?.minHz ?? 65;
    this.maxHz = options?.maxHz ?? 560;
    this.threshold = options?.threshold ?? 0.14;
  }

  public detect(frame: Float32Array, sampleRate: number): PitchReading | null {
    if (frame.length < 256 || sampleRate <= 0) return null;

    // Dynamically decimate high sample rates (e.g. 48 kHz -> 24 kHz, 96 kHz -> 24 kHz)
    // so the lag window always reaches minHz (65 Hz) with low CPU even when JIT is disabled.
    const decimation =
      sampleRate >= 72000 && frame.length >= 2048
        ? 4
        : sampleRate >= 36000 && frame.length >= 1024
          ? 2
          : 1;

    let signal: Float32Array;
    let fs: number;
    if (decimation === 4) {
      const decLen = frame.length >> 2;
      if (this.decimated.length !== decLen) {
        this.decimated = new Float32Array(decLen);
      }
      // 7-tap Hamming-weighted lowpass before 4x decimation
      const k = [0.03, 0.11, 0.22, 0.28, 0.22, 0.11, 0.03];
      for (let i = 0; i < decLen; i++) {
        const c = i << 2;
        let acc = 0;
        for (let t = -3; t <= 3; t++) {
          const idx = Math.max(0, Math.min(frame.length - 1, c + t));
          acc += frame[idx] * k[t + 3];
        }
        this.decimated[i] = acc;
      }
      signal = this.decimated;
      fs = sampleRate * 0.25;
    } else if (decimation === 2) {
      const decLen = frame.length >> 1;
      if (this.decimated.length !== decLen) {
        this.decimated = new Float32Array(decLen);
      }
      // 3-tap lowpass [0.25, 0.5, 0.25] before 2x decimation to avoid aliasing
      for (let i = 0; i < decLen; i++) {
        const idx = i << 1;
        const prev = idx > 0 ? frame[idx - 1] : frame[0];
        const curr = frame[idx];
        const next = idx + 1 < frame.length ? frame[idx + 1] : curr;
        this.decimated[i] = 0.25 * prev + 0.5 * curr + 0.25 * next;
      }
      signal = this.decimated;
      fs = sampleRate * 0.5;
    } else {
      signal = frame;
      fs = sampleRate;
    }

    const halfLen = signal.length >> 1;
    const tauMin = Math.max(2, Math.floor(fs / this.maxHz));
    const desiredTauMax = Math.ceil(fs / this.minHz);
    const maxAllowedTau = Math.floor(signal.length * 0.72);
    const tauMax = Math.min(maxAllowedTau, desiredTauMax);
    if (tauMax <= tauMin + 2) return null;

    const windowLen = Math.min(halfLen, signal.length - tauMax - 2);
    if (windowLen < Math.max(32, Math.floor(fs * 0.005))) return null;

    const needed = tauMax + 2;
    if (this.diff.length < needed) {
      this.diff = new Float32Array(needed);
    }
    const diff = this.diff;

    // 1. Squared difference function d(tau)
    diff[0] = 0;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      let sum = 0;
      for (let i = 0; i < windowLen; i++) {
        const delta = signal[i] - signal[i + tau];
        sum += delta * delta;
      }
      diff[tau] = sum;
    }

    // 2. Cumulative mean normalized difference function d'(tau)
    let runningSum = 0;
    diff[0] = 1;
    for (let tau = 1; tau <= tauMax + 1; tau++) {
      runningSum += diff[tau];
      diff[tau] = runningSum > 1e-12 ? (diff[tau] * tau) / runningSum : 1;
    }

    // 3. Absolute threshold search within vocal lag window
    let tauEstimate = -1;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (diff[tau] < this.threshold) {
        while (tau + 1 <= tauMax && diff[tau + 1] < diff[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    // Fallback to global minimum inside vocal range if reasonably periodic
    if (tauEstimate === -1) {
      let bestVal = 0.28;
      for (let tau = tauMin; tau <= tauMax; tau++) {
        if (diff[tau] < bestVal) {
          bestVal = diff[tau];
          tauEstimate = tau;
        }
      }
    }

    if (tauEstimate === -1) return null;

    // 4. Parabolic interpolation around tauEstimate
    const s0 = diff[tauEstimate - 1];
    const s1 = diff[tauEstimate];
    const s2 = diff[tauEstimate + 1];
    const denom = 2 * s1 - s2 - s0;
    let refinedTau = tauEstimate;
    if (Math.abs(denom) > 1e-12) {
      const shift = (s2 - s0) / (2 * denom);
      if (Math.abs(shift) < 1) {
        refinedTau = tauEstimate + shift;
      }
    }

    const frequencyHz = fs / refinedTau;
    if (!Number.isFinite(frequencyHz) || frequencyHz < this.minHz || frequencyHz > this.maxHz) {
      return null;
    }

    const clarity = Math.max(0, Math.min(1, 1 - s1));
    if (clarity < 0.72) return null;

    const { noteName, centsOffset } = frequencyToNote(frequencyHz);
    return {
      frequencyHz,
      clarity,
      noteName,
      centsOffset,
    };
  }
}
