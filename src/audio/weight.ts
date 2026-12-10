import { linearToDb } from './fft';
import type { FormantPole, WeightReading } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Finds the peak linear magnitude near a target frequency within +/- searchWidthHz,
 * using quadratic interpolation across neighboring FFT bins.
 */
function peakMagnitudeNear(
  magSpectrum: Float32Array,
  targetHz: number,
  binHz: number,
  searchRatio = 0.14
): number {
  const halfWidth = Math.max(2, Math.round((targetHz * searchRatio) / binHz));
  const centerBin = Math.round(targetHz / binHz);
  const lo = Math.max(1, centerBin - halfWidth);
  const hi = Math.min(magSpectrum.length - 2, centerBin + halfWidth);

  let bestBin = lo;
  let bestVal = magSpectrum[lo];
  for (let k = lo + 1; k <= hi; k++) {
    if (magSpectrum[k] > bestVal) {
      bestVal = magSpectrum[k];
      bestBin = k;
    }
  }

  // Parabolic peak refinement
  const left = magSpectrum[bestBin - 1];
  const right = magSpectrum[bestBin + 1];
  const denom = left - 2 * bestVal + right;
  if (Math.abs(denom) > 1e-12) {
    const p = 0.5 * ((left - right) / denom);
    if (Math.abs(p) < 1) {
      return Math.max(bestVal, bestVal - 0.25 * (left - right) * p);
    }
  }
  return bestVal;
}

/**
 * Computes the vocal tract formant transfer-function magnitude in dB at frequency `freqHz`
 * given detected LPC poles (F1, F2, F3) using the Iseli, Shue & Alwan (2007) discrete
 * all-pole resonator model so H1*-H2* and spectral tilt measure true glottal fold weight
 * independent of vowel articulation (/i/, /u/, /a/, /e/).
 */
function vocalTractGainDb(
  freqHz: number,
  poles: FormantPole[] | undefined,
  sampleRate: number
): number {
  if (!poles || poles.length === 0 || sampleRate <= 0) return 0;
  const omega = (2 * Math.PI * freqHz) / sampleRate;
  let totalDb = 0;

  for (const pole of poles) {
    if (pole.freqHz < 220 || pole.freqHz > 4200) continue;
    // Clamp bandwidth into physiological bounds so noisy poles never over-subtract
    const bw = clamp(pole.bandwidthHz, 65, 380);
    const r = Math.exp((-Math.PI * bw) / sampleRate);
    const omegaK = (2 * Math.PI * pole.freqHz) / sampleRate;
    const d1 = 1 - 2 * r * Math.cos(omega - omegaK) + r * r;
    const d2 = 1 - 2 * r * Math.cos(omega + omegaK) + r * r;
    const denom = Math.max(d1 * d2, 1e-12);
    const dcGain = (1 - r) * (1 - r);
    totalDb += 10 * Math.log10(dcGain / denom);
  }

  return totalDb;
}

/**
 * Estimates inter-harmonic noise / spectral flatness in the 1.4-4.0 kHz band
 * to detect excessive breathiness (air escape) versus clean thin fold closure.
 */
function estimateHighBandBreathiness(
  magSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  f0Hz: number | null,
  pitchClarity: number
): number {
  const binHz = sampleRate / fftSize;
  const lo = Math.max(1, Math.floor(1400 / binHz));
  const hi = Math.min(magSpectrum.length - 1, Math.ceil(4000 / binHz));
  const count = hi - lo + 1;
  if (count < 4) return 0;

  let logSum = 0;
  let arithSum = 0;
  for (let k = lo; k <= hi; k++) {
    const p = Math.max(magSpectrum[k] * magSpectrum[k], 1e-12);
    logSum += Math.log(p);
    arithSum += p;
  }

  const geomMean = Math.exp(logSum / count);
  const arithMean = arithSum / count;
  const flatness = arithMean > 1e-12 ? geomMean / arithMean : 0;

  // Combine spectral flatness with periodicity deficit (1 - clarity)
  const clarityPenalty = f0Hz !== null ? clamp((0.92 - pitchClarity) / 0.25, 0, 1) : 0.6;
  const flatnessNorm = clamp((flatness - 0.08) / 0.42, 0, 1);

  return clamp(0.6 * flatnessNorm + 0.4 * clarityPenalty, 0, 1);
}

/**
 * Estimates Vocal Weight (glottal fold mass / closure thickness) from:
 * 1. Formant-compensated H1* - H2* harmonic amplitude difference (dB)
 * 2. Formant-compensated multi-harmonic spectral tilt (dB/octave across H1*..H8*)
 * 3. Inter-harmonic breathiness / aspiration noise check
 *
 * Output weightScore: 0 = very light/thin, 100 = very heavy/thick.
 */
export function estimateVocalWeight(
  magSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  f0Hz: number | null,
  pitchClarity: number,
  formantPoles?: FormantPole[]
): WeightReading {
  const binHz = sampleRate / fftSize;
  const breathiness = estimateHighBandBreathiness(
    magSpectrum,
    sampleRate,
    fftSize,
    f0Hz,
    pitchClarity
  );

  if (f0Hz === null || f0Hz < 65 || f0Hz > 560) {
    return {
      weightScore: 30,
      h1MinusH2Db: null,
      spectralTiltDb: -12,
      breathiness,
      isBreathy: breathiness > 0.68,
    };
  }

  const h1Mag = peakMagnitudeNear(magSpectrum, f0Hz, binHz, 0.16);
  const h2Mag = peakMagnitudeNear(magSpectrum, 2 * f0Hz, binHz, 0.14);
  const h1Db = linearToDb(h1Mag) - vocalTractGainDb(f0Hz, formantPoles, sampleRate);
  const h2Db = linearToDb(h2Mag) - vocalTractGainDb(2 * f0Hz, formantPoles, sampleRate);
  const h1MinusH2Db = h1Db - h2Db;

  // Weighted least-squares harmonic spectral tilt in dB per octave across H1*..H8*
  const maxHarmonic = Math.min(8, Math.floor(Math.min(3400, sampleRate * 0.42) / f0Hz));
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  let nHarm = 0;

  for (let h = 1; h <= maxHarmonic; h++) {
    const targetHz = h * f0Hz;
    const peak = peakMagnitudeNear(magSpectrum, targetHz, binHz, 0.12);
    const db = linearToDb(peak) - vocalTractGainDb(targetHz, formantPoles, sampleRate);
    const oct = Math.log2(h); // 0 for H1, 1 for H2, 2 for H4, 3 for H8
    sumX += oct;
    sumY += db;
    sumXX += oct * oct;
    sumXY += oct * db;
    nHarm++;
  }

  let spectralTiltDb = -9;
  if (nHarm >= 3) {
    const denom = nHarm * sumXX - sumX * sumX;
    if (Math.abs(denom) > 1e-9) {
      spectralTiltDb = (nHarm * sumXY - sumX * sumY) / denom;
    }
  }

  // Heavy/pressed fold closure: H1*-H2* around -4 to +4 dB, tilt shallow (-1 to -6 dB/oct)
  // Thin/light fold closure: H1*-H2* around +8 to +16 dB, tilt steeper (-10 to -18 dB/oct)
  const h1h2Weight = clamp(((14 - h1MinusH2Db) / 18) * 100, 0, 100);
  const tiltWeight = clamp(((spectralTiltDb + 15.5) / 13.5) * 100, 0, 100);

  // Modest (10%) pitch-mass prior so light low voices still clearly read light and heavy high voices read heavy
  const f0Prior = clamp(((205 - f0Hz) / 120) * 100, 0, 100);

  const rawWeight = 0.45 * h1h2Weight + 0.45 * tiltWeight + 0.1 * f0Prior;
  const weightScore = clamp(rawWeight, 0, 100);

  // Flag breathiness when high-band noise is elevated AND fold closure is very light
  const isBreathy = breathiness > 0.62 && (h1MinusH2Db > 9 || weightScore < 28);

  return {
    weightScore,
    h1MinusH2Db,
    spectralTiltDb,
    breathiness,
    isBreathy,
  };
}
