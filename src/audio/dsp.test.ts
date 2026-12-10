import { describe, expect, it } from 'vitest';
import {
  VoiceAnalyzer,
  classifyQuadrant,
  computeFullnessScore,
  summarizeRecording,
} from './analyzer';
import { Radix2FFT } from './fft';
import { estimateFormantsAndSize, extractLpcFormants, levinsonDurbin } from './lpc';
import { DEFAULT_TARGETS } from './types';
import {
  concatFloat32Chunks,
  decodeWavPcm16,
  encodeWavPcm16,
  resampleMono,
} from './wav';
import { estimateVocalWeight } from './weight';
import { YinPitchDetector, frequencyToNote, semitoneDelta } from './yin';

/**
 * Generates a harmonic glottal-like signal with configurable spectral slope.
 * Steeper rolloffExponent (e.g. 2.4) simulates thin/light fold closure;
 * shallow rolloffExponent (e.g. 0.7) simulates heavy/thick fold buzz.
 */
function synthHarmonicVoice(
  f0Hz: number,
  sampleRate: number,
  length: number,
  rolloffExponent: number,
  noiseAmplitude = 0
): Float32Array {
  const out = new Float32Array(length);
  // Cover speech harmonics up to 4.2 kHz so low-F0 voices still excite F2/F3 realistically
  const maxHarm = Math.min(36, Math.floor(Math.min(4200, sampleRate * 0.42) / f0Hz));
  // Deterministic PRNG for repeatable noise
  let seed = 1234567;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let n = 0; n < length; n++) {
    let sample = 0;
    const t = n / sampleRate;
    for (let h = 1; h <= maxHarm; h++) {
      const amp = 1 / Math.pow(h, rolloffExponent);
      sample += amp * Math.sin(2 * Math.PI * f0Hz * h * t);
    }
    if (noiseAmplitude > 0) {
      sample += noiseAmplitude * rand();
    }
    out[n] = sample;
  }

  // Normalize peak to 0.7
  let peak = 0;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) {
    for (let i = 0; i < length; i++) out[i] = (out[i] / peak) * 0.7;
  }
  return out;
}

/**
 * Filters a source signal through a cascade of 2nd-order digital formant resonators
 * to create realistic synthetic vocal tract vowels (F1, F2, F3).
 */
function applyFormantFilter(
  input: Float32Array,
  sampleRate: number,
  formants: Array<{ freqHz: number; bwHz: number }>
): Float32Array {
  let buf = new Float32Array(input);
  for (const { freqHz, bwHz } of formants) {
    const r = Math.exp((-Math.PI * bwHz) / sampleRate);
    const omega = (2 * Math.PI * freqHz) / sampleRate;
    const a1 = -2 * r * Math.cos(omega);
    const a2 = r * r;
    const gain = 1 - r;

    const next = new Float32Array(buf.length);
    let y1 = 0;
    let y2 = 0;
    for (let i = 0; i < buf.length; i++) {
      const y = gain * buf[i] - a1 * y1 - a2 * y2;
      next[i] = y;
      y2 = y1;
      y1 = y;
    }
    buf = next;
  }

  // Discard initial filter transient and normalize
  let peak = 0;
  for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i]));
  if (peak > 0) {
    for (let i = 0; i < buf.length; i++) buf[i] = (buf[i] / peak) * 0.65;
  }
  return buf;
}

describe('Radix2FFT', () => {
  it('detects the exact frequency bin of a pure sine wave', () => {
    const sampleRate = 48000;
    const fftSize = 2048;
    const fft = new Radix2FFT(fftSize);
    const targetHz = 468.75; // Exact bin 20 at 48000 / 2048
    const input = new Float32Array(fftSize);
    for (let i = 0; i < fftSize; i++) {
      input[i] = Math.sin((2 * Math.PI * targetHz * i) / sampleRate);
    }
    const mag = fft.magnitudeSpectrum(input);
    let peakBin = 0;
    let peakVal = -1;
    for (let k = 1; k < mag.length; k++) {
      if (mag[k] > peakVal) {
        peakVal = mag[k];
        peakBin = k;
      }
    }
    expect(peakBin).toBe(20);
    expect(peakVal).toBeGreaterThan(0.95);
  });

  it('rejects non-power-of-2 sizes', () => {
    expect(() => new Radix2FFT(1000)).toThrow();
    expect(() => new Radix2FFT(8)).toThrow();
  });
});

describe('YinPitchDetector & musical helpers', () => {
  const yin = new YinPitchDetector();
  const sampleRate = 48000;

  it.each([110, 174.61, 196, 220, 261.63, 329.63])(
    'accurately tracks harmonic voice at %s Hz within +/-1.5 Hz',
    (hz) => {
      const sig = synthHarmonicVoice(hz, sampleRate, 2048, 1.1);
      const reading = yin.detect(sig, sampleRate);
      expect(reading).not.toBeNull();
      expect(Math.abs(reading!.frequencyHz - hz)).toBeLessThan(1.5);
      expect(reading!.clarity).toBeGreaterThan(0.9);
    }
  );

  it('returns null on silence and pure unvoiced white noise', () => {
    const silence = new Float32Array(2048);
    expect(yin.detect(silence, sampleRate)).toBeNull();

    let seed = 9999;
    const noise = new Float32Array(2048);
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 48271) % 2147483647;
      noise[i] = (seed / 2147483647) * 2 - 1;
    }
    expect(yin.detect(noise, sampleRate)).toBeNull();
  });

  it('maps frequencies to exact note names and semitone deltas', () => {
    expect(frequencyToNote(440).noteName).toBe('A4');
    expect(frequencyToNote(196).noteName).toBe('G3');
    expect(frequencyToNote(261.63).noteName).toBe('C4');
    expect(semitoneDelta(110, 220)).toBeCloseTo(12, 3);
    expect(semitoneDelta(0, 220)).toBe(0);
  });
});

describe('LPC formant tracking & vocal size estimation', () => {
  const sampleRate = 48000;
  const fftSize = 2048;
  const fft = new Radix2FFT(fftSize);

  it('ranks a small/bright vocal tract strictly higher in sizeScore than a large/dark vocal tract at identical pitch', () => {
    const excitation = synthHarmonicVoice(196, sampleRate, 4096, 1.0);

    // Large / dark vocal tract formants
    const darkRaw = applyFormantFilter(excitation, sampleRate, [
      { freqHz: 460, bwHz: 70 },
      { freqHz: 1180, bwHz: 95 },
      { freqHz: 2350, bwHz: 130 },
    ]);
    const darkFrame = darkRaw.subarray(1500, 1500 + fftSize);

    // Small / bright vocal tract formants (~20-35% higher)
    const brightRaw = applyFormantFilter(excitation, sampleRate, [
      { freqHz: 640, bwHz: 75 },
      { freqHz: 1980, bwHz: 100 },
      { freqHz: 2980, bwHz: 140 },
    ]);
    const brightFrame = brightRaw.subarray(1500, 1500 + fftSize);

    const darkPoles = extractLpcFormants(darkFrame, sampleRate);
    const brightPoles = extractLpcFormants(brightFrame, sampleRate);
    expect(darkPoles.length).toBeGreaterThanOrEqual(2);
    expect(brightPoles.length).toBeGreaterThanOrEqual(2);

    const darkRes = estimateFormantsAndSize(
      darkFrame,
      fft.magnitudeSpectrum(darkFrame),
      sampleRate,
      fftSize,
      'voiced',
      true
    );
    const brightRes = estimateFormantsAndSize(
      brightFrame,
      fft.magnitudeSpectrum(brightFrame),
      sampleRate,
      fftSize,
      'voiced',
      true
    );

    expect(darkRes.f2Hz).not.toBeNull();
    expect(brightRes.f2Hz).not.toBeNull();
    expect(Math.abs(darkRes.f2Hz! - 1180)).toBeLessThan(120);
    expect(Math.abs(brightRes.f2Hz! - 1980)).toBeLessThan(120);
    expect(brightRes.sizeScore).toBeGreaterThan(58);
    expect(brightRes.sizeScore).toBeGreaterThan(darkRes.sizeScore + 35);
  });

  it('tracks unvoiced Whisper Siren sweeps (dark ha vs bright hee)', () => {
    let seed = 424242;
    const noise = new Float32Array(4096);
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 16807) % 2147483647;
      noise[i] = (seed / 2147483647) * 2 - 1;
    }

    const darkWhisper = applyFormantFilter(noise, sampleRate, [
      { freqHz: 720, bwHz: 110 },
      { freqHz: 1150, bwHz: 140 },
    ]).subarray(1200, 1200 + fftSize);

    const brightWhisper = applyFormantFilter(noise, sampleRate, [
      { freqHz: 2150, bwHz: 140 },
      { freqHz: 3100, bwHz: 180 },
    ]).subarray(1200, 1200 + fftSize);

    const darkScore = estimateFormantsAndSize(
      darkWhisper,
      fft.magnitudeSpectrum(darkWhisper),
      sampleRate,
      fftSize,
      'whisper',
      false
    ).sizeScore;
    const brightScore = estimateFormantsAndSize(
      brightWhisper,
      fft.magnitudeSpectrum(brightWhisper),
      sampleRate,
      fftSize,
      'whisper',
      false
    ).sizeScore;

    expect(brightScore).toBeGreaterThan(darkScore + 25);
  });

  it('recovers stable lower-order LPC coefficients when |k| >= 0.9995 and preserves poles on steep light masc /i/', () => {
    // Pure narrowband cosine autocorrelation hits |k| >= 0.9995 at order 3; fallback preserves order-2 pole
    const singularAc = new Float64Array(15);
    for (let lag = 0; lag < singularAc.length; lag++) {
      singularAc[lag] = Math.cos((2 * Math.PI * 270 * lag) / 12000);
    }
    const fallbackCoeffs = levinsonDurbin(singularAc, 14);
    expect(fallbackCoeffs).not.toBeNull();
    expect(fallbackCoeffs!.length).toBeGreaterThanOrEqual(2);

    // Silence and non-finite inputs still return null
    expect(levinsonDurbin(new Float64Array(15), 14)).toBeNull();

    // Steep low-F1 light masc /i/ at 16 kHz and 48 kHz must preserve F1, F2, and F3 accurately
    const mascIFormants = [
      { freqHz: 270, bwHz: 55 },
      { freqHz: 2290, bwHz: 95 },
      { freqHz: 3010, bwHz: 140 },
    ];
    for (const sr of [16000, 48000]) {
      const len = sr === 16000 ? 1024 : 2048;
      const localFft = new Radix2FFT(len);
      const exc = synthHarmonicVoice(120, sr, len * 3, 2.2);
      const sig = applyFormantFilter(exc, sr, mascIFormants).subarray(len, len * 2);
      const reading = estimateFormantsAndSize(
        sig,
        localFft.magnitudeSpectrum(sig),
        sr,
        len,
        'voiced',
        true
      );
      expect(reading.f1Hz).not.toBeNull();
      expect(reading.f2Hz).not.toBeNull();
      expect(reading.f3Hz).not.toBeNull();
      expect(Math.abs(reading.f1Hz! - 270)).toBeLessThan(60);
      expect(Math.abs(reading.f2Hz! - 2290)).toBeLessThan(120);
      expect(Math.abs(reading.f3Hz! - 3010)).toBeLessThan(140);
    }

    // Light fem /a/ and /i/ at 48 kHz must keep F3 intact (regression against preBuf[0] impulse masking)
    const femAExc = synthHarmonicVoice(210, 48000, 6144, 2.0);
    const femASig = applyFormantFilter(femAExc, 48000, [
      { freqHz: 850, bwHz: 80 },
      { freqHz: 1220, bwHz: 100 },
      { freqHz: 2810, bwHz: 140 },
    ]).subarray(2048, 4096);
    const femAReading = estimateFormantsAndSize(
      femASig,
      fft.magnitudeSpectrum(femASig),
      48000,
      fftSize,
      'voiced',
      true
    );
    expect(femAReading.f3Hz).not.toBeNull();
    expect(Math.abs(femAReading.f3Hz! - 2810)).toBeLessThan(120);

    // Quiet (-45 dBFS) voiced frame keeps full formant extraction intact
    const quietSig = applyFormantFilter(synthHarmonicVoice(196, 48000, 4096, 1.5), 48000, [
      { freqHz: 640, bwHz: 75 },
      { freqHz: 1980, bwHz: 100 },
      { freqHz: 2980, bwHz: 140 },
    ]).subarray(1500, 1500 + 2048);
    for (let i = 0; i < quietSig.length; i++) quietSig[i] *= 0.005;
    const quietPoles = extractLpcFormants(quietSig, 48000);
    expect(quietPoles.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Vocal weight & breathiness estimation', () => {
  const sampleRate = 48000;
  const fftSize = 2048;
  const fft = new Radix2FFT(fftSize);

  it('separates heavy glottal fold buzz from light thin fold vibration at the same 196 Hz pitch', () => {
    const heavySig = synthHarmonicVoice(196, sampleRate, fftSize, 0.55);
    const lightSig = synthHarmonicVoice(196, sampleRate, fftSize, 2.35);

    const heavy = estimateVocalWeight(
      fft.magnitudeSpectrum(heavySig),
      sampleRate,
      fftSize,
      196,
      0.98
    );
    const light = estimateVocalWeight(
      fft.magnitudeSpectrum(lightSig),
      sampleRate,
      fftSize,
      196,
      0.98
    );

    expect(heavy.weightScore).toBeGreaterThan(light.weightScore + 25);
    expect(light.h1MinusH2Db!).toBeGreaterThan(heavy.h1MinusH2Db! + 5);
  });

  it('detects elevated breathiness when aspiration noise dominates high bands', () => {
    const cleanThin = synthHarmonicVoice(210, sampleRate, fftSize, 2.2, 0.0);
    const breathyThin = synthHarmonicVoice(210, sampleRate, fftSize, 2.4, 0.45);

    const cleanRes = estimateVocalWeight(
      fft.magnitudeSpectrum(cleanThin),
      sampleRate,
      fftSize,
      210,
      0.97
    );
    const breathyRes = estimateVocalWeight(
      fft.magnitudeSpectrum(breathyThin),
      sampleRate,
      fftSize,
      210,
      0.74
    );

    expect(breathyRes.breathiness).toBeGreaterThan(cleanRes.breathiness + 0.3);
    expect(breathyRes.isBreathy).toBe(true);
  });

  it('keeps vocal weight separated across vowels (/a/, /i/, /e/, /u/) using formant compensation and preserves bright size on light /i/', () => {
    const lightExc = synthHarmonicVoice(200, sampleRate, 4096, 2.2);
    const heavyExc = synthHarmonicVoice(200, sampleRate, 4096, 0.65);

    const vowels = [
      {
        name: 'fem /a/',
        formants: [
          { freqHz: 850, bwHz: 80 },
          { freqHz: 1220, bwHz: 100 },
          { freqHz: 2810, bwHz: 140 },
        ],
      },
      {
        name: 'fem /i/',
        formants: [
          { freqHz: 310, bwHz: 60 },
          { freqHz: 2790, bwHz: 110 },
          { freqHz: 3310, bwHz: 150 },
        ],
      },
      {
        name: 'fem /e/',
        formants: [
          { freqHz: 610, bwHz: 75 },
          { freqHz: 2330, bwHz: 110 },
          { freqHz: 2990, bwHz: 140 },
        ],
      },
      {
        name: 'fem /u/',
        formants: [
          { freqHz: 370, bwHz: 65 },
          { freqHz: 950, bwHz: 90 },
          { freqHz: 2670, bwHz: 140 },
        ],
      },
    ];

    let maxLightWeight = 0;
    let minHeavyWeight = 100;
    let lightEeSize = 0;

    for (const v of vowels) {
      const lFrame = applyFormantFilter(lightExc, sampleRate, v.formants).subarray(
        1500,
        1500 + fftSize
      );
      const lMag = fft.magnitudeSpectrum(lFrame);
      const lForm = estimateFormantsAndSize(lFrame, lMag, sampleRate, fftSize, 'voiced', true);
      const lWeight = estimateVocalWeight(lMag, sampleRate, fftSize, 200, 0.98, lForm.poles);
      maxLightWeight = Math.max(maxLightWeight, lWeight.weightScore);
      if (v.name === 'fem /i/') lightEeSize = lForm.sizeScore;

      const hFrame = applyFormantFilter(heavyExc, sampleRate, v.formants).subarray(
        1500,
        1500 + fftSize
      );
      const hMag = fft.magnitudeSpectrum(hFrame);
      const hForm = estimateFormantsAndSize(hFrame, hMag, sampleRate, fftSize, 'voiced', true);
      const hWeight = estimateVocalWeight(hMag, sampleRate, fftSize, 200, 0.98, hForm.poles);
      minHeavyWeight = Math.min(minHeavyWeight, hWeight.weightScore);
    }

    expect(minHeavyWeight).toBeGreaterThan(maxLightWeight + 8);
    expect(lightEeSize).toBeGreaterThan(48);
  });
});

describe('Fullness classification, VoiceAnalyzer & offline take summary', () => {
  it('classifies all four Size x Weight quadrants correctly', () => {
    expect(classifyQuadrant(70, 30)).toBe('small-light');
    expect(classifyQuadrant(30, 30)).toBe('large-light');
    expect(classifyQuadrant(70, 75)).toBe('small-heavy');
    expect(classifyQuadrant(25, 80)).toBe('large-heavy');

    const balancedFullness = computeFullnessScore(72, 28, DEFAULT_TARGETS);
    const hollowFullness = computeFullnessScore(25, 25, DEFAULT_TARGETS);
    const pressedFullness = computeFullnessScore(75, 80, DEFAULT_TARGETS);
    expect(balancedFullness).toBeGreaterThan(hollowFullness + 20);
    expect(balancedFullness).toBeGreaterThan(pressedFullness + 20);
  });

  it('measures intonation pitch spread across varying speech phrases vs monotone', () => {
    const sampleRate = 16000;
    const segA = synthHarmonicVoice(180, sampleRate, 8000, 1.8);
    const segB = synthHarmonicVoice(235, sampleRate, 8000, 1.8);
    const expressive = concatFloat32Chunks([segA, segB]);
    const monotone = synthHarmonicVoice(200, sampleRate, 16000, 1.8);

    const exprSummary = summarizeRecording(expressive, sampleRate, DEFAULT_TARGETS);
    const monoSummary = summarizeRecording(monotone, sampleRate, DEFAULT_TARGETS);

    expect(exprSummary.medianPitchHz).not.toBeNull();
    expect(exprSummary.pitchRangeSemitones).toBeGreaterThan(3.5);
    expect(monoSummary.pitchRangeSemitones).toBeLessThan(0.5);
  });

  it('returns inactive reading on silence without crashing', () => {
    const analyzer = new VoiceAnalyzer(2048);
    const res = analyzer.analyzeFrame(
      new Float32Array(2048),
      48000,
      DEFAULT_TARGETS,
      'voiced',
      1000
    );
    expect(res.isActive).toBe(false);
    expect(res.pitch).toBeNull();
  });

  it('recomputes noteName and centsOffset when the median spike filter suppresses an octave jump', () => {
    const analyzer = new VoiceAnalyzer(2048);
    const f200 = synthHarmonicVoice(200, 48000, 2048, 1.5);
    const f400 = synthHarmonicVoice(400, 48000, 2048, 1.5);

    analyzer.analyzeFrame(f200, 48000, DEFAULT_TARGETS, 'voiced', 100);
    analyzer.analyzeFrame(f200, 48000, DEFAULT_TARGETS, 'voiced', 160);
    const filtered = analyzer.analyzeFrame(f400, 48000, DEFAULT_TARGETS, 'voiced', 220);

    expect(filtered.pitch).not.toBeNull();
    expect(Math.abs(filtered.pitch!.frequencyHz - 200)).toBeLessThan(2);
    expect(filtered.pitch!.noteName).toBe('G3');
  });

  it('produces consistent formants and pitch across 16 kHz, 48 kHz, and 96 kHz sample rates', () => {
    const formants = [
      { freqHz: 640, bwHz: 75 },
      { freqHz: 1980, bwHz: 100 },
      { freqHz: 2980, bwHz: 140 },
    ];
    const sig48 = applyFormantFilter(synthHarmonicVoice(196, 48000, 8192, 1.8), 48000, formants);
    const sig16 = resampleMono(sig48, 48000, 16000);
    const sig96 = applyFormantFilter(synthHarmonicVoice(196, 96000, 16384, 1.8), 96000, formants);

    const fft48 = new Radix2FFT(2048);
    const fft16 = new Radix2FFT(1024);
    const fft96 = new Radix2FFT(4096);

    const f48 = sig48.subarray(2000, 2000 + 2048);
    const f16 = sig16.subarray(660, 660 + 1024);
    const f96 = sig96.subarray(4000, 4000 + 4096);

    const r48 = estimateFormantsAndSize(f48, fft48.magnitudeSpectrum(f48), 48000, 2048, 'voiced', true);
    const r16 = estimateFormantsAndSize(f16, fft16.magnitudeSpectrum(f16), 16000, 1024, 'voiced', true);
    const r96 = estimateFormantsAndSize(f96, fft96.magnitudeSpectrum(f96), 96000, 4096, 'voiced', true);

    expect(Math.abs(r48.sizeScore - r16.sizeScore)).toBeLessThan(3);
    expect(Math.abs(r48.sizeScore - r96.sizeScore)).toBeLessThan(3);

    const yin = new YinPitchDetector();
    const low96 = yin.detect(synthHarmonicVoice(80, 96000, 4096, 1.0), 96000);
    expect(low96).not.toBeNull();
    expect(Math.abs(low96!.frequencyHz - 80)).toBeLessThan(1.5);
  });

  it('summarizes whisper recordings truthfully and never labels pure silence as small-light', () => {
    let seed = 424242;
    const noise = new Float32Array(16000);
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 16807) % 2147483647;
      noise[i] = (seed / 2147483647) * 2 - 1;
    }

    const brightWhisper = applyFormantFilter(noise, 16000, [
      { freqHz: 2150, bwHz: 140 },
      { freqHz: 3100, bwHz: 180 },
    ]);
    const darkWhisper = applyFormantFilter(noise, 16000, [
      { freqHz: 720, bwHz: 110 },
      { freqHz: 1150, bwHz: 140 },
    ]);

    const brightSummary = summarizeRecording(brightWhisper, 16000, DEFAULT_TARGETS, 'whisper');
    const darkSummary = summarizeRecording(darkWhisper, 16000, DEFAULT_TARGETS, 'whisper');
    const silentSummary = summarizeRecording(new Float32Array(16000), 16000, DEFAULT_TARGETS, 'voiced');

    expect(brightSummary.mode).toBe('whisper');
    expect(brightSummary.meanSizeScore).toBeGreaterThan(75);
    expect(darkSummary.meanSizeScore).toBeLessThan(30);
    expect(silentSummary.dominantQuadrant).toBe('large-heavy');
    expect(silentSummary.voicedRatio).toBe(0);
    expect(silentSummary.medianPitchHz).toBeNull();
    expect(silentSummary.meanFullnessScore).toBe(0);

    const shortSilent = summarizeRecording(new Float32Array(128), 16000, DEFAULT_TARGETS, 'voiced');
    expect(shortSilent.voicedRatio).toBe(0);
    expect(shortSilent.meanFullnessScore).toBe(0);

    const silentWhisper = summarizeRecording(new Float32Array(16000), 16000, DEFAULT_TARGETS, 'whisper');
    expect(silentWhisper.mode).toBe('whisper');
    expect(silentWhisper.voicedRatio).toBe(0);
    expect(silentWhisper.meanFullnessScore).toBe(0);
    expect(silentWhisper.dominantQuadrant).toBe('large-heavy');
  });
});

describe('WAV PCM16 encoder, decoder & resampler', () => {
  it('round-trips a mono waveform with preserved sample rate and low quantization error', () => {
    const sampleRate = 16000;
    const input = synthHarmonicVoice(220, sampleRate, 1600, 1.5);
    const wav = encodeWavPcm16(input, sampleRate);
    const decoded = decodeWavPcm16(wav);

    expect(decoded.sampleRate).toBe(16000);
    expect(decoded.samples.length).toBe(1600);

    let maxErr = 0;
    for (let i = 0; i < input.length; i++) {
      maxErr = Math.max(maxErr, Math.abs(input[i] - decoded.samples[i]));
    }
    expect(maxErr).toBeLessThan(0.001);
  });

  it('downsamples 48 kHz audio to 16 kHz cleanly while preserving fundamental frequency', () => {
    const src = synthHarmonicVoice(196, 48000, 4800, 1.4);
    const down = resampleMono(src, 48000, 16000);
    expect(down.length).toBe(1600);

    const yin = new YinPitchDetector();
    const detected = yin.detect(down.subarray(0, 1024), 16000);
    expect(detected).not.toBeNull();
    expect(Math.abs(detected!.frequencyHz - 196)).toBeLessThan(2);
  });

  it('rejects invalid or truncated WAV buffers', () => {
    expect(() => decodeWavPcm16(new ArrayBuffer(12))).toThrow();
    expect(() => decodeWavPcm16(new ArrayBuffer(64))).toThrow();
  });
});
