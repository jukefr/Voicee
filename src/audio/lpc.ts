import type { AnalysisMode, FormantPole, FormantReading } from './types';

/**
 * Computes Linear Predictive Coding (LPC) vocal tract formants (F1, F2, F3)
 * via windowed-sinc anti-aliased decimation to ~11-16 kHz, adaptive two-stage
 * pre-emphasis (so light/thin glottal spectra do not bury F2/F3), Levinson-Durbin
 * recursion, and Durand-Kerner complex root finding.
 *
 * Also computes dB-weighted spectral resonance brightness so both voiced vowels
 * (including light front vowels like /i/) and unvoiced Whisper Siren exercises
 * produce accurate, vowel-consistent vocal size readings.
 */

const lowpassCache = new Map<number, Float32Array>();

function getLowpassKernel(decimation: number): Float32Array {
  const cached = lowpassCache.get(decimation);
  if (cached) return cached;

  // Hamming-windowed sinc FIR with flat passband past 4.2 kHz and clean stopband
  const halfLen = Math.min(32, Math.max(6, decimation * 3 + 1));
  const len = halfLen * 2 + 1;
  const kernel = new Float32Array(len);
  const fc = 0.44 / decimation;
  let sum = 0;

  for (let i = 0; i < len; i++) {
    const n = i - halfLen;
    const sinc = n === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * n) / (Math.PI * n);
    const hamming = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (len - 1));
    const v = sinc * hamming;
    kernel[i] = v;
    sum += v;
  }

  for (let i = 0; i < len; i++) {
    kernel[i] /= sum;
  }

  lowpassCache.set(decimation, kernel);
  return kernel;
}

/**
 * Solves roots of monic polynomial z^n + c[0]*z^(n-1) + ... + c[n-1] = 0
 * using the Durand-Kerner method.
 */
export function findPolynomialRoots(coeffs: Float64Array): Array<{ re: number; im: number }> {
  const n = coeffs.length;
  if (n === 0) return [];

  const rr = new Float64Array(n);
  const ri = new Float64Array(n);

  // Asymmetric circle initialization to prevent symmetry lock
  for (let k = 0; k < n; k++) {
    const angle = (2 * Math.PI * k) / n + 0.12345;
    const radius = 0.85 + 0.02 * (k % 3);
    rr[k] = radius * Math.cos(angle);
    ri[k] = radius * Math.sin(angle);
  }

  const maxIter = 52;
  for (let iter = 0; iter < maxIter; iter++) {
    let maxDelta = 0;
    for (let i = 0; i < n; i++) {
      const zr = rr[i];
      const zi = ri[i];

      // Evaluate P(z) via Horner's method
      let pr = 1;
      let pi = 0;
      for (let k = 0; k < n; k++) {
        const nextR = pr * zr - pi * zi + coeffs[k];
        const nextI = pr * zi + pi * zr;
        pr = nextR;
        pi = nextI;
      }

      // Evaluate product of (z_i - z_j) for j != i
      let dr = 1;
      let di = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const diffR = zr - rr[j];
        const diffI = zi - ri[j];
        const nextR = dr * diffR - di * diffI;
        const nextI = dr * diffI + di * diffR;
        dr = nextR;
        di = nextI;
      }

      const denom = dr * dr + di * di;
      if (denom < 1e-18) continue;

      const stepR = (pr * dr + pi * di) / denom;
      const stepI = (pi * dr - pr * di) / denom;
      rr[i] -= stepR;
      ri[i] -= stepI;

      const delta = Math.abs(stepR) + Math.abs(stepI);
      if (delta > maxDelta) maxDelta = delta;
    }
    if (maxDelta < 1e-6) break;
  }

  const roots: Array<{ re: number; im: number }> = [];
  for (let k = 0; k < n; k++) {
    roots.push({ re: rr[k], im: ri[k] });
  }
  return roots;
}

function runLevinsonPass(
  autocorr: Float64Array,
  order: number,
  r0Override: number
): { coeffs: Float64Array | null; fullOrder: boolean } {
  const a = new Float64Array(order + 1);
  const prev = new Float64Array(order + 1);
  let err = r0Override;
  let stableOrder = 0;
  const minErr = r0Override * 1e-12;

  for (let i = 1; i <= order; i++) {
    let acc = autocorr[i];
    for (let j = 1; j < i; j++) {
      acc += prev[j] * autocorr[i - j];
    }
    const k = -acc / err;
    if (!Number.isFinite(k) || Math.abs(k) >= 0.9995) {
      return {
        coeffs: stableOrder >= 2 ? prev.slice(1, stableOrder + 1) : null,
        fullOrder: false,
      };
    }
    a[i] = k;
    for (let j = 1; j < i; j++) {
      a[j] = prev[j] + k * prev[i - j];
    }
    err *= 1 - k * k;
    for (let j = 1; j <= i; j++) {
      prev[j] = a[j];
    }
    stableOrder = i;
    if (!Number.isFinite(err) || err <= minErr) {
      return {
        coeffs: stableOrder >= 2 ? prev.slice(1, stableOrder + 1) : null,
        fullOrder: false,
      };
    }
  }

  return { coeffs: a.subarray(1, order + 1), fullOrder: true };
}

/**
 * Levinson-Durbin recursion returning prediction polynomial coefficients
 * [a1, a2, ..., ap] such that A(z) = 1 + a1*z^-1 + ... + ap*z^-p.
 *
 * When a steep or nearly deterministic spectrum causes a reflection coefficient
 * |k| >= 0.9995 (or drives the relative residual below 1e-12), this retries with
 * progressive diagonal loading (white-noise regularization) without mutating the
 * input autocorrelation array, and falls back to the highest guaranteed-stable
 * lower-order AR polynomial rather than discarding all poles.
 */
export function levinsonDurbin(autocorr: Float64Array, order: number): Float64Array | null {
  const r0 = autocorr[0];
  if (!Number.isFinite(r0) || r0 <= 1e-18 || order < 1) return null;

  const first = runLevinsonPass(autocorr, order, r0);
  if (first.fullOrder) {
    return first.coeffs;
  }

  let best = first.coeffs;
  const fallbackLoads = [1.0005, 1.002, 1.01, 1.03];
  for (const factor of fallbackLoads) {
    const attempt = runLevinsonPass(autocorr, order, r0 * factor);
    if (attempt.fullOrder && attempt.coeffs) {
      return attempt.coeffs;
    }
    if (attempt.coeffs && (!best || attempt.coeffs.length > best.length)) {
      best = attempt.coeffs;
    }
  }

  return best;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Extracts vocal tract formants using LPC on a decimated ~10.5-16 kHz speech frame.
 * Works consistently across 16 kHz saved WAVs, 44.1/48 kHz phone mics, and 96 kHz USB interfaces.
 */
export function extractLpcFormants(frame: Float32Array, sampleRate: number): FormantPole[] {
  if (frame.length < 256 || sampleRate < 8000) return [];

  // Target decimated sample rate around 10.5-12 kHz for >= 20 kHz inputs; keep 16 kHz at 1x
  const decimation =
    sampleRate >= 20000 ? Math.max(2, Math.floor(sampleRate / 11000)) : 1;
  const fs = sampleRate / decimation;
  const decLen = Math.floor(frame.length / decimation);
  if (decLen < 128) return [];

  const signal = new Float64Array(decLen);
  if (decimation > 1) {
    const kernel = getLowpassKernel(decimation);
    const halfK = kernel.length >> 1;
    for (let i = 0; i < decLen; i++) {
      const center = i * decimation;
      let acc = 0;
      for (let k = -halfK; k <= halfK; k++) {
        const idx = Math.max(0, Math.min(frame.length - 1, center + k));
        acc += frame[idx] * kernel[k + halfK];
      }
      signal[i] = acc;
    }
  } else {
    for (let i = 0; i < decLen; i++) {
      signal[i] = frame[i];
    }
  }

  // Stage 1 pre-emphasis (+6 dB/oct to cancel baseline glottal rolloff).
  // Track validStart so un-differenced leading edge samples never inject a
  // broadband impulse spike into autocorrelation after multi-stage flattening.
  const preBuf = new Float64Array(decLen);
  const preCoeff1 = 0.96;
  for (let i = 1; i < decLen; i++) {
    preBuf[i] = signal[i] - preCoeff1 * signal[i - 1];
  }
  let validStart = 1;

  // Up to two adaptive spectral-tilt flattening stages for light/thin glottal sources
  // and steep low-F1 spectra (e.g. light /i/ or /u/) so high formants are preserved
  // without burying F2/F3 or triggering Levinson-Durbin instability
  const adaptiveThresholds = [0.35, 0.65];
  for (const threshold of adaptiveThresholds) {
    let r0 = 0;
    let r1 = 0;
    for (let i = validStart + 1; i < decLen; i++) {
      const v = preBuf[i];
      r0 += v * v;
      r1 += v * preBuf[i - 1];
    }
    const residualRho = r0 > 1e-18 ? r1 / r0 : 0;
    if (residualRho <= threshold) break;
    const preCoeff = clamp(residualRho * 0.94, 0, 0.92);
    for (let i = decLen - 1; i >= validStart + 1; i--) {
      preBuf[i] = preBuf[i] - preCoeff * preBuf[i - 1];
    }
    validStart++;
  }

  // Zero-endpoint Hann window prevents boundary discontinuities from adding a
  // flat noise floor that masks softer F2/F3 peaks in light voices
  const effLen = decLen - validStart;
  if (effLen < 64) return [];
  const windowed = new Float64Array(effLen);
  for (let i = 0; i < effLen; i++) {
    const hann = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (effLen - 1)));
    windowed[i] = preBuf[i + validStart] * hann;
  }

  // Order rule of thumb: fs(kHz) + 2 (e.g. 14 @ 12 kHz, 18 @ 16 kHz)
  const order = Math.max(10, Math.min(18, Math.round(fs / 1000) + 2));
  const autocorr = new Float64Array(order + 1);
  for (let lag = 0; lag <= order; lag++) {
    let sum = 0;
    for (let i = 0; i < effLen - lag; i++) {
      sum += windowed[i] * windowed[i + lag];
    }
    autocorr[lag] = sum;
  }

  // Ultra-mild initial diagonal loading (-50 dB) keeps soft F2/F3 peaks sharp;
  // levinsonDurbin escalates regularization automatically if a steep spectrum hits |k| >= 0.9995.
  if (!Number.isFinite(autocorr[0]) || autocorr[0] <= 1e-18) return [];
  autocorr[0] *= 1.00001;

  const lpcCoeffs = levinsonDurbin(autocorr, order);
  if (!lpcCoeffs) return [];

  const roots = findPolynomialRoots(lpcCoeffs);
  const poles: FormantPole[] = [];

  for (const root of roots) {
    // Only keep upper half-plane complex conjugate poles
    if (root.im <= 1e-4) continue;
    const radius = Math.hypot(root.re, root.im);
    if (radius <= 0.1 || radius >= 0.9995) continue;

    const angle = Math.atan2(root.im, root.re);
    const freqHz = (angle * fs) / (2 * Math.PI);
    // Pole radius r = exp(-pi * B / fs) => bandwidth B = -(fs / pi) * ln(r)
    const bandwidthHz = -(fs / Math.PI) * Math.log(radius);

    // Filter to genuine vocal tract resonances (exclude wide spectral-tilt poles)
    if (freqHz >= 220 && freqHz <= 4600 && bandwidthHz > 15 && bandwidthHz < 480) {
      poles.push({ freqHz, bandwidthHz });
    }
  }

  poles.sort((a, b) => a.freqHz - b.freqHz);
  return poles;
}

/**
 * Estimates log-magnitude (dB-weighted) spectral resonance centroid (Hz) and
 * bright-to-dark energy balance directly from the magnitude spectrum.
 * Using dB above dynamic noise floor prevents a loud low F1 from hiding bright F2/F3
 * peaks on light front vowels while remaining highly responsive to Whisper Sirens.
 */
export function computeSpectralResonance(
  magSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number
): { centroidHz: number; brightRatio: number } {
  const binHz = sampleRate / fftSize;
  const minBin = Math.max(1, Math.floor(260 / binHz));
  const maxBin = Math.min(magSpectrum.length - 1, Math.ceil(4200 / binHz));

  let peakDb = -140;
  for (let k = minBin; k <= maxBin; k++) {
    const db = 20 * Math.log10(Math.max(magSpectrum[k], 1e-7));
    if (db > peakDb) peakDb = db;
  }

  if (peakDb < -90) {
    return { centroidHz: 0, brightRatio: 0.5 };
  }

  // Keep energy within 42 dB of local spectral peak so both F1 and softer F2/F3 contribute
  const floorDb = peakDb - 42;
  let weightedLogSum = 0;
  let totalWeight = 0;
  let darkWeight = 0;
  let brightWeight = 0;

  for (let k = minBin; k <= maxBin; k++) {
    const freq = k * binHz;
    // Mild +3 dB/oct perceptual brightness tilt
    const db = 20 * Math.log10(Math.max(magSpectrum[k], 1e-7)) + 3 * Math.log2(freq / 500);
    const excess = db - floorDb;
    if (excess <= 0) continue;

    const w = excess * excess;
    weightedLogSum += Math.log2(freq) * w;
    totalWeight += w;

    if (freq < 1000) {
      darkWeight += w;
    } else if (freq >= 1200 && freq <= 3900) {
      brightWeight += w;
    }
  }

  if (totalWeight <= 1e-12) {
    return { centroidHz: 0, brightRatio: 0.5 };
  }

  const centroidHz = Math.pow(2, weightedLogSum / totalWeight);
  const brightRatio = brightWeight / Math.max(1e-12, darkWeight + brightWeight);
  return { centroidHz, brightRatio };
}

/**
 * Estimates vocal formants (F1, F2, F3) and normalizes them into a 0..100
 * Vocal Size score (0 = large/dark vocal tract, 100 = small/bright vocal tract)
 * using vowel-robust vocal tract length (VTL) geometric formant scaling.
 */
export function estimateFormantsAndSize(
  frame: Float32Array,
  magSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  mode: AnalysisMode,
  isVoiced: boolean
): FormantReading {
  const { centroidHz, brightRatio } = computeSpectralResonance(magSpectrum, sampleRate, fftSize);
  const poles = extractLpcFormants(frame, sampleRate);

  // Assign F1, F2, F3 from physiological vocal tract bands
  const f1Pole = poles.find((p) => p.freqHz >= 240 && p.freqHz <= 1050) ?? null;
  const f2Pole =
    poles.find(
      (p) => p.freqHz >= Math.max(820, (f1Pole?.freqHz ?? 500) + 240) && p.freqHz <= 3050
    ) ?? null;
  const f3Pole =
    poles.find(
      (p) => p.freqHz >= Math.max(2000, (f2Pole?.freqHz ?? 1500) + 320) && p.freqHz <= 4200
    ) ?? null;

  const f1Hz = f1Pole ? f1Pole.freqHz : null;
  const f2Hz = f2Pole ? f2Pole.freqHz : null;
  const f3Hz = f3Pole ? f3Pole.freqHz : null;
  const activePoles = [f1Pole, f2Pole, f3Pole].filter((p): p is FormantPole => p !== null);

  // Spectral brightness score: maps log-weighted centroid ~750 Hz (dark) -> ~2400 Hz (bright)
  const centroidNorm =
    centroidHz > 0
      ? clamp(
          ((Math.log2(centroidHz) - Math.log2(750)) / (Math.log2(2400) - Math.log2(750))) * 100,
          0,
          100
        )
      : 50;
  const spectralScore = clamp(0.62 * centroidNorm + 0.38 * (brightRatio * 100), 0, 100);

  // Whisper mode or unvoiced frames (Whisper Siren / Big-Small Dog): spectral brightness + F2
  if (mode === 'whisper' || !isVoiced) {
    const f2Bonus =
      f2Hz !== null ? clamp(((f2Hz - 1050) / (2550 - 1050)) * 100, 0, 100) : spectralScore;
    const sizeScore = clamp(0.68 * spectralScore + 0.32 * f2Bonus, 0, 100);
    return {
      f1Hz,
      f2Hz,
      f3Hz,
      poles: activePoles,
      spectralCentroidHz: centroidHz,
      sizeScore,
      confidence: centroidHz > 0 ? 0.78 : 0,
    };
  }

  // Voiced speech: vocal tract shortening scales all formants upward together (~15-22%).
  // The geometric mean (F1*F2*F3)^(1/3) and F3 strongly cancel vowel-specific F1/F2 trade-offs
  // (e.g. /i/ has low F1 + very high F2/F3; /a/ has high F1 + lower F2; both share the same VTL).
  let lpcSize: number | null = null;
  let lpcBlend = 0;
  let confidence = 0.45;

  if (f1Hz !== null && f2Hz !== null && f3Hz !== null) {
    const geomMean = Math.cbrt(f1Hz * f2Hz * f3Hz);
    // Peterson & Barney / Hillenbrand reference: large masc ~1050-1245 Hz, small fem ~1415-1680 Hz
    const vtlScore = clamp(
      ((Math.log2(geomMean) - Math.log2(960)) / (Math.log2(1680) - Math.log2(960))) * 100,
      0,
      100
    );
    const f3Score = clamp(((f3Hz - 2150) / (3250 - 2150)) * 100, 0, 100);
    lpcSize = clamp(0.68 * vtlScore + 0.32 * f3Score, 0, 100);
    lpcBlend = 0.82;
    confidence = 0.96;
  } else if (f1Hz !== null && f2Hz !== null) {
    // Blend arithmetic mean (handles low-F1/high-F2 front vowels like /i/) with geometric mean
    const mean12 = 0.65 * ((f1Hz + f2Hz) * 0.5) + 0.35 * Math.sqrt(f1Hz * f2Hz);
    lpcSize = clamp(((mean12 - 680) / (1520 - 680)) * 100, 0, 100);
    lpcBlend = 0.72;
    confidence = 0.78;
  } else if (f2Hz !== null && f3Hz !== null) {
    const geom23 = Math.sqrt(f2Hz * f3Hz);
    lpcSize = clamp(
      ((Math.log2(geom23) - Math.log2(1500)) / (Math.log2(3000) - Math.log2(1500))) * 100,
      0,
      100
    );
    lpcBlend = 0.75;
    confidence = 0.8;
  } else if (f2Hz !== null) {
    lpcSize = clamp(((f2Hz - 1050) / (2450 - 1050)) * 100, 0, 100);
    lpcBlend = 0.55;
    confidence = 0.62;
  } else if (f1Hz !== null) {
    // Do NOT let lone F1 override spectral brightness (front vowel /i/ naturally has low F1)
    const s1 = clamp(((f1Hz - 340) / (800 - 340)) * 100, 0, 100);
    lpcSize = s1;
    lpcBlend = 0.22;
    confidence = 0.52;
  }

  const sizeScore =
    lpcSize !== null ? clamp(lpcBlend * lpcSize + (1 - lpcBlend) * spectralScore, 0, 100) : spectralScore;

  return {
    f1Hz,
    f2Hz,
    f3Hz,
    poles: activePoles,
    spectralCentroidHz: centroidHz,
    sizeScore,
    confidence,
  };
}
