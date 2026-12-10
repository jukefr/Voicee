import type { AnalysisMode, VoiceTargets } from '../audio/types';
import { useI18n } from '../i18n/index';

export const CONTOUR_WINDOW_SEC = 8;

export interface ContourSample {
  timeMs: number;
  /** Hz in voiced mode, size score 0..100 in whisper mode, or null for silent/unvoiced gap */
  value: number | null;
}

interface PitchContourChartProps {
  samples: ContourSample[];
  targets: VoiceTargets;
  mode: AnalysisMode;
  windowSec?: number;
}

const W = 560;
const H = 160;
const PAD_L = 42;
const PAD_R = 12;
const PAD_T = 14;
const PAD_B = 18;
const PLOT_W = W - PAD_L - PAD_R;
const PLOT_H = H - PAD_T - PAD_B;
const MAX_GAP_MS = 350;

export function PitchContourChart({
  samples,
  targets,
  mode,
  windowSec = CONTOUR_WINDOW_SEC,
}: PitchContourChartProps) {
  const { messages, t } = useI18n();
  const isWhisper = mode === 'whisper';
  const yMin = isWhisper ? 0 : 80;
  const yMax = isWhisper ? 100 : 340;
  const ticks = isWhisper ? [0, 35, 65, 100] : [100, 165, 230, 300];

  const mapY = (val: number) => {
    const norm = Math.max(0, Math.min(1, (val - yMin) / (yMax - yMin)));
    return PAD_T + (1 - norm) * PLOT_H;
  };

  const bandTop = isWhisper ? mapY(100) : mapY(targets.pitchMaxHz);
  const bandBottom = isWhisper ? mapY(targets.sizeTargetMin) : mapY(targets.pitchMinHz);

  // Split into contiguous time-accurate segments within the exact rolling `windowSec` span
  const segments: string[] = [];
  const windowMs = Math.max(1000, windowSec * 1000);
  const latestMs = samples.length > 0 ? samples[samples.length - 1].timeMs : 0;
  const startMs = latestMs - windowMs;

  let current: string[] = [];
  let prevTimeMs: number | null = null;

  for (const sample of samples) {
    if (sample.timeMs < startMs) continue;
    if (
      sample.value !== null &&
      Number.isFinite(sample.value) &&
      (prevTimeMs === null || sample.timeMs - prevTimeMs <= MAX_GAP_MS)
    ) {
      const normX = Math.max(0, Math.min(1, (sample.timeMs - startMs) / windowMs));
      const x = PAD_L + normX * PLOT_W;
      const y = mapY(sample.value);
      current.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      prevTimeMs = sample.timeMs;
    } else {
      if (current.length >= 2) segments.push(current.join(' '));
      current = [];
      if (sample.value !== null && Number.isFinite(sample.value)) {
        const normX = Math.max(0, Math.min(1, (sample.timeMs - startMs) / windowMs));
        const x = PAD_L + normX * PLOT_W;
        const y = mapY(sample.value);
        current.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        prevTimeMs = sample.timeMs;
      } else {
        prevTimeMs = null;
      }
    }
  }
  if (current.length >= 2) segments.push(current.join(' '));

  const title = isWhisper
    ? t(messages.contour.whisperTitle, { sec: windowSec })
    : t(messages.contour.pitchTitle, { sec: windowSec });
  const rangeText = isWhisper
    ? t(messages.contour.whisperRange, { min: targets.sizeTargetMin })
    : t(messages.contour.pitchRange, { min: targets.pitchMinHz, max: targets.pitchMaxHz });

  return (
    <div className="contour-block">
      <div className="contour-block__head">
        <h3>{title}</h3>
        <span className="stat-cell__meta">{rangeText}</span>
      </div>

      <svg
        className="contour-svg"
        direction="ltr"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${title}. ${rangeText}.`}
      >
        {/* Target range band */}
        <rect
          className="contour-target-band"
          x={PAD_L}
          y={bandTop}
          width={PLOT_W}
          height={Math.max(2, bandBottom - bandTop)}
        />

        {/* Horizontal 1px solid gridlines */}
        {ticks.map((tick) => {
          const y = mapY(tick);
          return (
            <g key={tick}>
              <line className="matrix-gridline" x1={PAD_L} y1={y} x2={PAD_L + PLOT_W} y2={y} />
              <text className="contour-axis-text" x={PAD_L - 6} y={y + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          );
        })}

        {/* Contiguous trace polylines */}
        {segments.map((pts, i) => (
          <polyline key={i} className="contour-line" points={pts} />
        ))}
      </svg>
    </div>
  );
}
