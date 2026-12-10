import { Radix2FFT } from './fft';
import { estimateFormantsAndSize } from './lpc';
import { estimateVocalWeight } from './weight';
import { YinPitchDetector, frequencyToNote, semitoneDelta } from './yin';
import type {
  AcousticFrame,
  AnalysisMode,
  FullnessQuadrant,
  TakeSummary,
  VoiceTargets,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeRmsDb(samples: Float32Array): number {
  if (samples.length === 0) return -100;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / samples.length);
  return 20 * Math.log10(Math.max(rms, 1e-5));
}

export function classifyQuadrant(sizeScore: number, weightScore: number): FullnessQuadrant {
  const isSmall = sizeScore >= 50;
  const isLight = weightScore <= 50;
  if (isSmall && isLight) return 'small-light';
  if (!isSmall && isLight) return 'large-light';
  if (isSmall && !isLight) return 'small-heavy';
  return 'large-heavy';
}

export function quadrantLabel(quadrant: FullnessQuadrant): string {
  switch (quadrant) {
    case 'small-light':
      return 'Small + light (balanced)';
    case 'large-light':
      return 'Large + light (hollow)';
    case 'small-heavy':
      return 'Small + heavy (overfull)';
    case 'large-heavy':
      return 'Large + heavy (baseline)';
  }
}

/**
 * Computes how well vocal size and vocal weight match inside the balanced
 * target corridor (high size + low weight, without hollowness or overfull strain).
 */
export function computeFullnessScore(
  sizeScore: number,
  weightScore: number,
  targets: VoiceTargets
): number {
  const lightness = 100 - weightScore;
  // Perceptual fullness requires size and lightness to track together (small mismatch)
  const balanceGap = Math.abs(sizeScore - lightness);
  const balanceQuality = clamp(100 - balanceGap * 1.35, 0, 100);

  // Target proximity to user's personal goal corridor
  const sizeGoal = clamp((sizeScore / Math.max(1, targets.sizeTargetMin)) * 100, 0, 100);
  const lightTargetMin = Math.max(1, 100 - targets.weightTargetMax);
  const lightGoal = clamp((lightness / lightTargetMin) * 100, 0, 100);

  return clamp(0.45 * balanceQuality + 0.275 * sizeGoal + 0.275 * lightGoal, 0, 100);
}

function medianOf(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

function percentileRangeSemitones(pitchHistoryHz: number[]): number {
  if (pitchHistoryHz.length < 4) return 0;
  const sorted = [...pitchHistoryHz].sort((a, b) => a - b);
  const p10 = sorted[Math.floor((sorted.length - 1) * 0.1)];
  const p90 = sorted[Math.floor((sorted.length - 1) * 0.9)];
  return Math.max(0, semitoneDelta(p10, p90));
}

/**
 * Stateful real-time & offline voice analyzer with 3-frame median spike rejection
 * on pitch, independent exponential smoothing on size/weight, formant-compensated
 * vocal weight, and rolling prosody tracking.
 */
export class VoiceAnalyzer {
  private readonly fft: Radix2FFT;
  private readonly yin: YinPitchDetector;
  private readonly magBuf: Float32Array;
  private readonly rawPitchWindow: number[] = [];
  private readonly voicedPitchHistory: Array<{ timeMs: number; hz: number }> = [];

  private smoothedSize = 50;
  private smoothedWeight = 50;
  private hasSmoothedSize = false;
  private hasSmoothedWeight = false;

  constructor(fftSize = 2048) {
    this.fft = new Radix2FFT(fftSize);
    this.yin = new YinPitchDetector({ minHz: 65, maxHz: 560, threshold: 0.14 });
    this.magBuf = new Float32Array((fftSize >> 1) + 1);
  }

  public reset(): void {
    this.rawPitchWindow.length = 0;
    this.voicedPitchHistory.length = 0;
    this.smoothedSize = 50;
    this.smoothedWeight = 50;
    this.hasSmoothedSize = false;
    this.hasSmoothedWeight = false;
  }

  public analyzeFrame(
    samples: Float32Array,
    sampleRate: number,
    targets: VoiceTargets,
    mode: AnalysisMode,
    timestampMs = Date.now()
  ): AcousticFrame {
    const rmsDb = computeRmsDb(samples);
    // Whisper drills are softer than full speech, so drop gate 8 dB in whisper mode
    const effectiveGate = mode === 'whisper' ? targets.noiseGateDb - 8 : targets.noiseGateDb;
    const isActive = rmsDb >= effectiveGate;

    // Trim intonation history to rolling 6-second window
    while (
      this.voicedPitchHistory.length > 0 &&
      timestampMs - this.voicedPitchHistory[0].timeMs > 6000
    ) {
      this.voicedPitchHistory.shift();
    }

    if (!isActive) {
      this.rawPitchWindow.length = 0;
      return {
        timestampMs,
        rmsDb,
        isActive: false,
        isVoiced: false,
        mode,
        pitch: null,
        formants: {
          f1Hz: null,
          f2Hz: null,
          f3Hz: null,
          poles: [],
          spectralCentroidHz: 0,
          sizeScore: this.smoothedSize,
          confidence: 0,
        },
        weight: {
          weightScore: this.smoothedWeight,
          h1MinusH2Db: null,
          spectralTiltDb: 0,
          breathiness: 0,
          isBreathy: false,
        },
        fullnessScore: computeFullnessScore(this.smoothedSize, this.smoothedWeight, targets),
        quadrant: classifyQuadrant(this.smoothedSize, this.smoothedWeight),
        strainRisk: false,
        intonationSemitones: percentileRangeSemitones(this.voicedPitchHistory.map((p) => p.hz)),
      };
    }

    const mag = this.fft.magnitudeSpectrum(samples, this.magBuf);
    let pitch = mode === 'voiced' ? this.yin.detect(samples, sampleRate) : null;

    // 3-frame median filter on pitch to reject transient octave spikes (recomputing noteName/cents)
    if (pitch) {
      this.rawPitchWindow.push(pitch.frequencyHz);
      if (this.rawPitchWindow.length > 3) {
        this.rawPitchWindow.shift();
      }
      if (this.rawPitchWindow.length === 3) {
        const medHz = medianOf(this.rawPitchWindow);
        if (Math.abs(semitoneDelta(pitch.frequencyHz, medHz)) > 5) {
          const { noteName, centsOffset } = frequencyToNote(medHz);
          pitch = { ...pitch, frequencyHz: medHz, noteName, centsOffset };
        }
      }
      this.voicedPitchHistory.push({ timeMs: timestampMs, hz: pitch.frequencyHz });
    } else {
      this.rawPitchWindow.length = 0;
    }

    const isVoiced = pitch !== null;
    const formants = estimateFormantsAndSize(
      samples,
      mag,
      sampleRate,
      this.fft.size,
      mode,
      isVoiced
    );
    const weight = estimateVocalWeight(
      mag,
      sampleRate,
      this.fft.size,
      pitch ? pitch.frequencyHz : null,
      pitch ? pitch.clarity : 0,
      formants.poles
    );

    // Smooth size & weight independently so unvoiced/whisper frames never corrupt smoothedWeight
    const alpha = 0.34;
    if (!this.hasSmoothedSize) {
      this.smoothedSize = formants.sizeScore;
      this.hasSmoothedSize = true;
    } else {
      this.smoothedSize = this.smoothedSize + alpha * (formants.sizeScore - this.smoothedSize);
    }

    if (isVoiced) {
      if (!this.hasSmoothedWeight) {
        this.smoothedWeight = weight.weightScore;
        this.hasSmoothedWeight = true;
      } else {
        this.smoothedWeight =
          this.smoothedWeight + alpha * (weight.weightScore - this.smoothedWeight);
      }
    }

    const smoothedFormants = { ...formants, sizeScore: this.smoothedSize };
    const smoothedWeightReading = { ...weight, weightScore: this.smoothedWeight };
    const quadrant = classifyQuadrant(this.smoothedSize, this.smoothedWeight);
    const fullnessScore = computeFullnessScore(this.smoothedSize, this.smoothedWeight, targets);
    const strainRisk = isVoiced && this.smoothedSize > 60 && this.smoothedWeight > 62;
    const intonationSemitones = percentileRangeSemitones(
      this.voicedPitchHistory.map((p) => p.hz)
    );

    return {
      timestampMs,
      rmsDb,
      isActive: true,
      isVoiced,
      mode,
      pitch,
      formants: smoothedFormants,
      weight: smoothedWeightReading,
      fullnessScore,
      quadrant,
      strainRisk,
      intonationSemitones,
    };
  }
}

/**
 * Runs deterministic offline analysis across an entire recorded mono PCM clip
 * so saved takes show exact, truthful acoustic statistics for both voiced and whisper takes.
 */
export function summarizeRecording(
  samples: Float32Array,
  sampleRate: number,
  targets: VoiceTargets,
  mode: AnalysisMode = 'voiced'
): TakeSummary {
  const durationSec = sampleRate > 0 ? samples.length / sampleRate : 0;
  const frameSize = sampleRate >= 72000 ? 4096 : sampleRate >= 32000 ? 2048 : 1024;
  const hopSize = frameSize >> 1;

  if (samples.length < frameSize || sampleRate <= 0) {
    return {
      mode,
      durationSec,
      voicedRatio: 0,
      medianPitchHz: null,
      pitchRangeSemitones: 0,
      meanSizeScore: 50,
      meanWeightScore: 50,
      meanFullnessScore: 0,
      breathinessRatio: 0,
      strainRatio: 0,
      dominantQuadrant: 'large-heavy',
      pitchTraceHz: [],
    };
  }

  const analyzer = new VoiceAnalyzer(frameSize);
  const pitches: number[] = [];
  const sizes: number[] = [];
  const activeWhisperSizes: number[] = [];
  const weights: number[] = [];
  const fullnesses: number[] = [];
  const trace: number[] = [];
  const quadCounts: Record<FullnessQuadrant, number> = {
    'small-light': 0,
    'large-light': 0,
    'small-heavy': 0,
    'large-heavy': 0,
  };

  let totalFrames = 0;
  let voicedFrames = 0;
  let activeFrames = 0;
  let breathyFrames = 0;
  let strainFrames = 0;

  for (let offset = 0; offset + frameSize <= samples.length; offset += hopSize) {
    const slice = samples.subarray(offset, offset + frameSize);
    const timeMs = (offset / sampleRate) * 1000;
    const res = analyzer.analyzeFrame(slice, sampleRate, targets, mode, timeMs);
    totalFrames++;

    if (mode === 'whisper') {
      if (res.isActive) {
        activeFrames++;
        activeWhisperSizes.push(res.formants.sizeScore);
        trace.push(Math.round(res.formants.sizeScore));
      } else {
        trace.push(0);
      }
      continue;
    }

    if (res.isVoiced && res.pitch) {
      voicedFrames++;
      activeFrames++;
      pitches.push(res.pitch.frequencyHz);
      sizes.push(res.formants.sizeScore);
      weights.push(res.weight.weightScore);
      fullnesses.push(res.fullnessScore);
      quadCounts[res.quadrant]++;
      if (res.weight.isBreathy) breathyFrames++;
      if (res.strainRisk) strainFrames++;
      trace.push(Math.round(res.pitch.frequencyHz));
    } else {
      if (res.isActive) {
        activeFrames++;
        activeWhisperSizes.push(res.formants.sizeScore);
      }
      trace.push(0);
    }
  }

  // Downsample trace to at most 80 points for compact storage & sparklines
  const maxTrace = 80;
  let compactTrace = trace;
  if (trace.length > maxTrace) {
    compactTrace = [];
    const step = trace.length / maxTrace;
    for (let i = 0; i < maxTrace; i++) {
      compactTrace.push(trace[Math.floor(i * step)]);
    }
  }

  const mean = (arr: number[], fallback: number) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : fallback;

  if (mode === 'whisper') {
    const hasWhisperSignal = activeWhisperSizes.length > 0;
    const meanSize = mean(activeWhisperSizes, 50);
    return {
      mode: 'whisper',
      durationSec,
      voicedRatio: totalFrames > 0 ? activeFrames / totalFrames : 0,
      medianPitchHz: null,
      pitchRangeSemitones: 0,
      meanSizeScore: meanSize,
      meanWeightScore: 50,
      meanFullnessScore: hasWhisperSignal ? meanSize : 0,
      breathinessRatio: 0,
      strainRatio: 0,
      dominantQuadrant: !hasWhisperSignal
        ? 'large-heavy'
        : meanSize >= 50
          ? 'small-light'
          : 'large-light',
      pitchTraceHz: compactTrace,
    };
  }

  const effectiveSizes = sizes.length > 0 ? sizes : activeWhisperSizes;
  const meanSizeScore = mean(effectiveSizes, 50);
  const meanWeightScore = mean(weights, 50);
  const meanFullnessScore = mean(fullnesses, 0);

  let dominantQuadrant: FullnessQuadrant = 'large-heavy';
  if (voicedFrames > 0) {
    let maxQ = -1;
    (Object.keys(quadCounts) as FullnessQuadrant[]).forEach((q) => {
      if (quadCounts[q] > maxQ) {
        maxQ = quadCounts[q];
        dominantQuadrant = q;
      }
    });
  } else if (activeFrames > 0) {
    dominantQuadrant = meanSizeScore >= 50 ? 'small-light' : 'large-light';
  }

  return {
    mode: 'voiced',
    durationSec,
    voicedRatio: totalFrames > 0 ? voicedFrames / totalFrames : 0,
    medianPitchHz: pitches.length > 0 ? medianOf(pitches) : null,
    pitchRangeSemitones: percentileRangeSemitones(pitches),
    meanSizeScore,
    meanWeightScore,
    meanFullnessScore,
    breathinessRatio: voicedFrames > 0 ? breathyFrames / voicedFrames : 0,
    strainRatio: voicedFrames > 0 ? strainFrames / voicedFrames : 0,
    dominantQuadrant,
    pitchTraceHz: compactTrace,
  };
}
