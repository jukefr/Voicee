export type FullnessQuadrant =
  | 'small-light'
  | 'large-light'
  | 'small-heavy'
  | 'large-heavy';

export type AnalysisMode = 'voiced' | 'whisper';

export interface VoiceTargets {
  presetId: string;
  pitchMinHz: number;
  pitchMaxHz: number;
  /** Target vocal size (0 = large/dark, 100 = small/bright) */
  sizeTargetMin: number;
  /** Target vocal weight (0 = light/thin, 100 = heavy/thick) */
  weightTargetMax: number;
  /** Noise gate in dBFS (e.g. -52) */
  noiseGateDb: number;
  /** Reference tone frequency in Hz */
  referenceToneHz: number;
}

export interface PitchReading {
  frequencyHz: number;
  clarity: number;
  noteName: string;
  centsOffset: number;
}

export interface FormantPole {
  freqHz: number;
  bandwidthHz: number;
}

export interface FormantReading {
  f1Hz: number | null;
  f2Hz: number | null;
  f3Hz: number | null;
  poles: FormantPole[];
  spectralCentroidHz: number;
  /** 0 = very large/dark, 100 = very small/bright */
  sizeScore: number;
  confidence: number;
}

export interface WeightReading {
  /** 0 = very light/thin, 100 = very heavy/thick */
  weightScore: number;
  /** H1 - H2 in dB (higher = lighter/breathier, lower = heavier/pressed) */
  h1MinusH2Db: number | null;
  /** Spectral tilt in dB/octave above F0 */
  spectralTiltDb: number;
  /** 0..1 breathiness estimate from inter-harmonic noise / flatness */
  breathiness: number;
  isBreathy: boolean;
}

export interface AcousticFrame {
  timestampMs: number;
  rmsDb: number;
  isActive: boolean;
  isVoiced: boolean;
  mode: AnalysisMode;
  pitch: PitchReading | null;
  formants: FormantReading;
  weight: WeightReading;
  /** 0..100 how closely size and weight match in the target balanced corridor */
  fullnessScore: number;
  quadrant: FullnessQuadrant;
  /** True when small size is paired with heavy weight (overfull / pressed risk) */
  strainRisk: boolean;
  /** Rolling 10th-90th percentile pitch range in semitones over recent voiced frames */
  intonationSemitones: number;
}

export interface TakeSummary {
  mode?: AnalysisMode;
  durationSec: number;
  voicedRatio: number;
  medianPitchHz: number | null;
  pitchRangeSemitones: number;
  meanSizeScore: number;
  meanWeightScore: number;
  meanFullnessScore: number;
  breathinessRatio: number;
  strainRatio: number;
  dominantQuadrant: FullnessQuadrant;
  pitchTraceHz: number[];
}

export interface VoiceTake {
  id: string;
  createdAt: number;
  title: string;
  promptText: string;
  exerciseId?: string;
  note: string;
  feeling?: 'relaxed' | 'neutral' | 'tense';
  summary: TakeSummary;
  wavBuffer: ArrayBuffer;
}

export interface PracticeLogEntry {
  id: string;
  exerciseId: string;
  completedAt: number;
  durationSec: number;
  feeling: 'relaxed' | 'neutral' | 'tense';
}

export const TARGET_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  pitchMinHz: number;
  pitchMaxHz: number;
  sizeTargetMin: number;
  weightTargetMax: number;
  referenceToneHz: number;
}> = [
  {
    id: 'balanced-fem',
    label: 'Feminine balanced',
    description: 'Comfortable mid-high speaking range with bright size and light fold weight.',
    pitchMinHz: 175,
    pitchMaxHz: 225,
    sizeTargetMin: 56,
    weightTargetMax: 44,
    referenceToneHz: 196,
  },
  {
    id: 'warm-contralto',
    label: 'Warm contralto',
    description: 'Lower feminine pitch band relying primarily on small size and light weight.',
    pitchMinHz: 155,
    pitchMaxHz: 198,
    sizeTargetMin: 58,
    weightTargetMax: 42,
    referenceToneHz: 175,
  },
  {
    id: 'bright-fem',
    label: 'Bright and higher',
    description: 'Higher feminine register with bright oral resonance and buoyant weight.',
    pitchMinHz: 195,
    pitchMaxHz: 255,
    sizeTargetMin: 60,
    weightTargetMax: 40,
    referenceToneHz: 220,
  },
  {
    id: 'androgynous',
    label: 'Androgynous',
    description: 'Gender-neutral range with moderate resonance brightness and balanced weight.',
    pitchMinHz: 145,
    pitchMaxHz: 185,
    sizeTargetMin: 46,
    weightTargetMax: 54,
    referenceToneHz: 165,
  },
];

export const DEFAULT_TARGETS: VoiceTargets = {
  presetId: 'balanced-fem',
  pitchMinHz: 175,
  pitchMaxHz: 225,
  sizeTargetMin: 56,
  weightTargetMax: 44,
  noiseGateDb: -48,
  referenceToneHz: 196,
};
