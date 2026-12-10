import type { AcousticFrame, VoiceTargets } from '../audio/types';
import { quadrantLabel } from '../audio/analyzer';

export interface MatrixPoint {
  size: number;
  weight: number;
}

interface FullnessMatrixProps {
  frame: AcousticFrame | null;
  trail: MatrixPoint[];
  targets: VoiceTargets;
  isListening: boolean;
}

const VIEW_W = 400;
const VIEW_H = 300;
const PAD_L = 36;
const PAD_R = 16;
const PAD_T = 20;
const PAD_B = 30;
const PLOT_W = VIEW_W - PAD_L - PAD_R;
const PLOT_H = VIEW_H - PAD_T - PAD_B;

function mapX(sizeScore: number): number {
  const clamped = Math.max(0, Math.min(100, sizeScore));
  return PAD_L + (clamped / 100) * PLOT_W;
}

/** Weight 0 (light) sits at top, 100 (heavy) sits at bottom */
function mapY(weightScore: number): number {
  const clamped = Math.max(0, Math.min(100, weightScore));
  return PAD_T + (clamped / 100) * PLOT_H;
}

export function FullnessMatrix({ frame, trail, targets, isListening }: FullnessMatrixProps) {
  const midX = mapX(50);
  const midY = mapY(50);

  // Pass 1 (Trans Sky Blue): target Small + Light region (upper-right)
  const targetX = mapX(targets.sizeTargetMin);
  const targetW = PAD_L + PLOT_W - targetX;
  const targetH = mapY(targets.weightTargetMax) - PAD_T;

  // Pass 2 (Trans Pink): overfull / heavy-small caution plate overlapping slightly on the
  // vertical threshold so the two passes multiply-overprint in register with no text on the seam
  const pinkX = mapX(Math.max(50, targets.sizeTargetMin - 6));
  const pinkY = mapY(Math.max(42, targets.weightTargetMax - 6));
  const pinkW = PAD_L + PLOT_W - pinkX;
  const pinkH = PAD_T + PLOT_H - pinkY;

  const isWhisper = frame?.mode === 'whisper';
  const hasActiveSignal = Boolean(isListening && frame?.isActive);
  const hasVoiced2D = Boolean(hasActiveSignal && !isWhisper && frame?.isVoiced);
  const cursorX = frame ? mapX(frame.formants.sizeScore) : midX;
  const cursorY = frame ? mapY(frame.weight.weightScore) : midY;

  const trailPoints = !isWhisper
    ? trail
        .map((pt) => `${mapX(pt.size).toFixed(1)},${mapY(pt.weight).toFixed(1)}`)
        .join(' ')
    : '';

  const statusText = !isListening
    ? 'Microphone off'
    : !frame?.isActive
      ? 'Listening for voice'
      : isWhisper
        ? `Whisper size ${Math.round(frame.formants.sizeScore)} / 100`
        : !frame.isVoiced
          ? `Unvoiced size ${Math.round(frame.formants.sizeScore)} / 100`
          : quadrantLabel(frame.quadrant);

  const ariaSummary =
    hasActiveSignal && frame
      ? isWhisper
        ? `Whisper vocal size meter: size ${Math.round(frame.formants.sizeScore)} out of 100. Vocal weight is paused during whisper drills.`
        : `Vocal fullness chart: size ${Math.round(frame.formants.sizeScore)} out of 100, weight ${Math.round(frame.weight.weightScore)} out of 100, currently in ${quadrantLabel(frame.quadrant)}.`
      : 'Vocal fullness chart comparing vocal size from large to small against vocal weight from heavy to light. Target region is upper right, small and light.';

  return (
    <section className="matrix-panel" aria-labelledby="matrix-heading">
      <div className="matrix-panel__head">
        <h2 id="matrix-heading">Fullness matrix</h2>
        <span className="matrix-status" role="status" aria-live="polite">
          {statusText}
        </span>
      </div>

      <div className="matrix-stage grain-plate">
        <svg
          className="matrix-svg"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={ariaSummary}
        >
          {/* Pass 1 (Trans Sky Blue): target small + light zone */}
          <rect
            className="matrix-pass-sky"
            x={targetX}
            y={PAD_T}
            width={Math.max(0, targetW)}
            height={Math.max(0, targetH)}
          />

          {/* Pass 2 (Trans Pink): overfull small + heavy caution plate */}
          <rect
            className="matrix-pass-pink"
            x={pinkX}
            y={pinkY}
            width={Math.max(0, pinkW)}
            height={Math.max(0, pinkH)}
          />

          {/* Subtle reference gridlines */}
          <line className="matrix-gridline" x1={mapX(25)} y1={PAD_T} x2={mapX(25)} y2={PAD_T + PLOT_H} />
          <line className="matrix-gridline" x1={mapX(75)} y1={PAD_T} x2={mapX(75)} y2={PAD_T + PLOT_H} />
          <line className="matrix-gridline" x1={PAD_L} y1={mapY(25)} x2={PAD_L + PLOT_W} y2={mapY(25)} />
          <line className="matrix-gridline" x1={PAD_L} y1={mapY(75)} x2={PAD_L + PLOT_W} y2={mapY(75)} />

          {/* Center quadrant crosshairs */}
          <line className="matrix-axis" x1={midX} y1={PAD_T} x2={midX} y2={PAD_T + PLOT_H} />
          <line className="matrix-axis" x1={PAD_L} y1={midY} x2={PAD_L + PLOT_W} y2={midY} />

          {/* Quadrant labels kept strictly clear of the overprint overlap strip */}
          <text className="matrix-label" x={PAD_L + 10} y={PAD_T + 20}>
            Large + light
          </text>
          <text className="matrix-sublabel" x={PAD_L + 10} y={PAD_T + 35}>
            Hollow or airy
          </text>

          <text className="matrix-label" x={PAD_L + PLOT_W - 10} y={PAD_T + 20} textAnchor="end">
            Small + light
          </text>
          <text className="matrix-sublabel" x={PAD_L + PLOT_W - 10} y={PAD_T + 35} textAnchor="end">
            Balanced target
          </text>

          <text className="matrix-label" x={PAD_L + 10} y={PAD_T + PLOT_H - 24}>
            Large + heavy
          </text>
          <text className="matrix-sublabel" x={PAD_L + 10} y={PAD_T + PLOT_H - 9}>
            Baseline chest
          </text>

          <text
            className="matrix-label"
            x={PAD_L + PLOT_W - 10}
            y={PAD_T + PLOT_H - 24}
            textAnchor="end"
          >
            Small + heavy
          </text>
          <text
            className="matrix-sublabel"
            x={PAD_L + PLOT_W - 10}
            y={PAD_T + PLOT_H - 9}
            textAnchor="end"
          >
            Overfull or pressed
          </text>

          {/* Left Y-axis weight labels (vertical, properly anchored to top & bottom halves) */}
          <text
            className="matrix-sublabel"
            x={16}
            y={PAD_T + 14}
            textAnchor="end"
            transform={`rotate(-90 16 ${PAD_T + 14})`}
          >
            Lighter weight
          </text>
          <text
            className="matrix-sublabel"
            x={16}
            y={PAD_T + PLOT_H - 10}
            textAnchor="start"
            transform={`rotate(-90 16 ${PAD_T + PLOT_H - 10})`}
          >
            Heavier weight
          </text>

          {/* Bottom X-axis vocal size labels */}
          <text className="matrix-sublabel" x={PAD_L} y={VIEW_H - 9}>
            Large size (dark)
          </text>
          <text className="matrix-sublabel" x={PAD_L + PLOT_W} y={VIEW_H - 9} textAnchor="end">
            Small size (bright)
          </text>

          {/* Live trail (voiced 2D mode only) */}
          {!isWhisper && trail.length >= 2 && (
            <polyline className="matrix-trail" points={trailPoints} />
          )}

          {/* Whisper / unvoiced mode: vertical X-only size guide bar so weight is never fabricated */}
          {hasActiveSignal && !hasVoiced2D && (
            <g>
              <line
                className="matrix-trail"
                x1={cursorX}
                y1={PAD_T}
                x2={cursorX}
                y2={PAD_T + PLOT_H}
              />
              <rect
                className="matrix-cursor-outer"
                x={cursorX - 6}
                y={midY - 6}
                width={12}
                height={12}
              />
              <rect
                className="matrix-cursor-inner"
                x={cursorX - 2}
                y={midY - 2}
                width={4}
                height={4}
              />
            </g>
          )}

          {/* Voiced 2D crosshair marker */}
          {hasVoiced2D && (
            <g>
              <line
                className="matrix-axis"
                x1={cursorX - 11}
                y1={cursorY}
                x2={cursorX + 11}
                y2={cursorY}
              />
              <line
                className="matrix-axis"
                x1={cursorX}
                y1={cursorY - 11}
                x2={cursorX}
                y2={cursorY + 11}
              />
              <rect
                className="matrix-cursor-outer"
                x={cursorX - 6}
                y={cursorY - 6}
                width={12}
                height={12}
              />
              <rect
                className="matrix-cursor-inner"
                x={cursorX - 2}
                y={cursorY - 2}
                width={4}
                height={4}
              />
            </g>
          )}
        </svg>
      </div>

      <div className="matrix-legend">
        <div className="matrix-legend__item">
          <span className="swatch swatch--sky" aria-hidden="true" />
          <span>Pass 1: target small + light zone</span>
        </div>
        <div className="matrix-legend__item">
          <span className="swatch swatch--pink" aria-hidden="true" />
          <span>Pass 2: overfull strain zone</span>
        </div>
      </div>
    </section>
  );
}
