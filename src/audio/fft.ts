/**
 * Pure TypeScript radix-2 Cooley-Tukey FFT with precomputed twiddle tables
 * and Hann window. Designed for zero-allocation real-time operation even
 * when JIT is disabled (e.g. GrapheneOS Vanadium WebView).
 */
export class Radix2FFT {
  public readonly size: number;
  private readonly bitRev: Uint32Array;
  private readonly cosTable: Float32Array;
  private readonly sinTable: Float32Array;
  private readonly hann: Float32Array;
  private readonly real: Float32Array;
  private readonly imag: Float32Array;

  constructor(size: number) {
    if ((size & (size - 1)) !== 0 || size < 16) {
      throw new Error(`FFT size must be a power of 2 >= 16, received ${size}`);
    }
    this.size = size;
    const half = size >> 1;
    this.bitRev = new Uint32Array(size);
    this.cosTable = new Float32Array(half);
    this.sinTable = new Float32Array(half);
    this.hann = new Float32Array(size);
    this.real = new Float32Array(size);
    this.imag = new Float32Array(size);

    const bits = Math.round(Math.log2(size));
    for (let i = 0; i < size; i++) {
      let rev = 0;
      let x = i;
      for (let b = 0; b < bits; b++) {
        rev = (rev << 1) | (x & 1);
        x >>= 1;
      }
      this.bitRev[i] = rev;
      this.hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
    }

    for (let i = 0; i < half; i++) {
      const angle = (-2 * Math.PI * i) / size;
      this.cosTable[i] = Math.cos(angle);
      this.sinTable[i] = Math.sin(angle);
    }
  }

  /**
   * Computes single-sided linear magnitude spectrum (length = size / 2 + 1)
   * normalized by window coherent gain.
   */
  public magnitudeSpectrum(input: Float32Array, outMag?: Float32Array): Float32Array {
    const n = this.size;
    const half = n >> 1;
    const mag = outMag && outMag.length >= half + 1 ? outMag : new Float32Array(half + 1);
    const re = this.real;
    const im = this.imag;
    const bitRev = this.bitRev;
    const hann = this.hann;

    const copyLen = Math.min(input.length, n);
    for (let i = 0; i < n; i++) {
      const idx = bitRev[i];
      re[idx] = i < copyLen ? input[i] * hann[i] : 0;
      im[idx] = 0;
    }

    for (let step = 2; step <= n; step <<= 1) {
      const halfStep = step >> 1;
      const tableStep = n / step;
      for (let group = 0; group < n; group += step) {
        let twIdx = 0;
        for (let pair = 0; pair < halfStep; pair++) {
          const i = group + pair;
          const j = i + halfStep;
          const wr = this.cosTable[twIdx];
          const wi = this.sinTable[twIdx];
          const tr = wr * re[j] - wi * im[j];
          const ti = wr * im[j] + wi * re[j];
          re[j] = re[i] - tr;
          im[j] = im[i] - ti;
          re[i] += tr;
          im[i] += ti;
          twIdx += tableStep;
        }
      }
    }

    // Coherent gain of Hann window is 0.5; single-sided scale is 4 / n
    const scale = 4 / n;
    for (let k = 0; k <= half; k++) {
      const rk = re[k];
      const ik = im[k];
      mag[k] = Math.hypot(rk, ik) * scale;
    }
    mag[0] *= 0.5;
    mag[half] *= 0.5;
    return mag;
  }
}

export function linearToDb(value: number): number {
  return 20 * Math.log10(Math.max(value, 1e-7));
}
