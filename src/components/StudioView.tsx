import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  Mic,
  MicOff,
  Pause,
  PinOff,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { summarizeRecording } from '../audio/analyzer';
import { MAX_RECORDING_SECONDS, VoiceAudioEngine, type MicStatus } from '../audio/engine';
import type {
  AcousticFrame,
  AnalysisMode,
  PracticeLogEntry,
  VoiceTake,
  VoiceTargets,
} from '../audio/types';
import { frequencyToNote } from '../audio/yin';
import type { PracticeRoutine, VoiceExercise } from '../data/exercises';
import { READING_PROMPTS } from '../data/prompts';
import { triggerLightHaptic } from '../native/capacitor';
import { FullnessMatrix, type MatrixPoint } from './FullnessMatrix';
import {
  CONTOUR_WINDOW_SEC,
  PitchContourChart,
  type ContourSample,
} from './PitchContourChart';

interface StudioViewProps {
  targets: VoiceTargets;
  customPrompt: string;
  activeExercise: VoiceExercise | null;
  activeRoutine: PracticeRoutine | null;
  routineStepIndex: number;
  routineLength: number;
  hasNextRoutineExercise: boolean;
  anchorTake: VoiceTake | null;
  onClearExercise: () => void;
  onNextRoutineExercise: () => void;
  onUnpinAnchor: () => void;
  onTakeSaved: (take: VoiceTake) => Promise<void>;
  onUpdateTakeFeeling: (take: VoiceTake, feeling: 'relaxed' | 'neutral' | 'tense') => Promise<void>;
  onLogComplete: (entry: PracticeLogEntry) => Promise<void>;
  onGoToJournal: () => void;
}

const MAX_CONTOUR_SAMPLES = 240;
const TRAIL_LEN = 22;

function sizeDescriptor(score: number): string {
  if (score >= 66) return 'Small and bright';
  if (score >= 52) return 'Compact balanced';
  if (score >= 38) return 'Mid neutral';
  return 'Large and dark';
}

function weightDescriptor(score: number, isBreathy: boolean): string {
  if (isBreathy) return 'Airy or breathy';
  if (score <= 36) return 'Light and thin';
  if (score <= 52) return 'Balanced weight';
  if (score <= 68) return 'Medium heavy';
  return 'Heavy buzz';
}

function formatFormantSummary(
  f1Hz: number | null,
  f2Hz: number | null,
  f3Hz: number | null,
  centroidHz: number
): string {
  const parts: string[] = [];
  if (f1Hz !== null) parts.push(`F1 ${Math.round(f1Hz)}`);
  if (f2Hz !== null) parts.push(`F2 ${Math.round(f2Hz)}`);
  if (f3Hz !== null) parts.push(`F3 ${Math.round(f3Hz)}`);
  if (parts.length >= 2) {
    return `${parts.join(', ')}\u00A0Hz`;
  }
  return `centroid ${Math.round(centroidHz)}\u00A0Hz`;
}

function formatTakeSummaryLine(take: VoiceTake): string {
  const { summary } = take;
  if (summary.mode === 'whisper') {
    if (summary.voicedRatio <= 0) {
      return 'Whisper take, no signal detected above noise gate';
    }
    return `Whisper resonance take, mean size ${Math.round(summary.meanSizeScore)} / 100`;
  }
  if (summary.voicedRatio <= 0 || summary.medianPitchHz === null) {
    return 'No voice detected above noise gate (check mic input or lower room noise gate)';
  }
  return `Median ${Math.round(summary.medianPitchHz)}\u00A0Hz, size ${Math.round(summary.meanSizeScore)}, weight ${Math.round(summary.meanWeightScore)}, fullness ${Math.round(summary.meanFullnessScore)}%`;
}

export function StudioView({
  targets,
  customPrompt,
  activeExercise,
  activeRoutine,
  routineStepIndex,
  routineLength,
  hasNextRoutineExercise,
  anchorTake,
  onClearExercise,
  onNextRoutineExercise,
  onUnpinAnchor,
  onTakeSaved,
  onUpdateTakeFeeling,
  onLogComplete,
  onGoToJournal,
}: StudioViewProps) {
  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [mode, setMode] = useState<AnalysisMode>(activeExercise?.mode ?? 'voiced');
  const [frame, setFrame] = useState<AcousticFrame | null>(null);
  const [trail, setTrail] = useState<MatrixPoint[]>([]);
  const [contour, setContour] = useState<ContourSample[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [lastTake, setLastTake] = useState<VoiceTake | null>(null);
  const [saveError, setSaveError] = useState<string>('');
  const [tonePlaying, setTonePlaying] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);

  // Active drill dock state inside Studio
  const [prevExerciseId, setPrevExerciseId] = useState<string | null>(activeExercise?.id ?? null);
  const [drillStepIndex, setDrillStepIndex] = useState(0);
  const [drillLogNotice, setDrillLogNotice] = useState('');
  const [drillLoggedTense, setDrillLoggedTense] = useState(false);
  const drillStartedAtRef = useRef<number>(0);

  // Pinned Studio Anchor / Goal clip playback state
  const [prevAnchorId, setPrevAnchorId] = useState<string | null>(anchorTake?.id ?? null);
  const [anchorPlaying, setAnchorPlaying] = useState(false);
  const [anchorError, setAnchorError] = useState('');
  const anchorAudioRef = useRef<HTMLAudioElement | null>(null);
  const anchorUrlRef = useRef<string | null>(null);
  const lastTakeAudioRef = useRef<HTMLAudioElement | null>(null);

  const engineRef = useRef<VoiceAudioEngine | null>(null);
  const recordTimerRef = useRef<number | null>(null);
  const stopRecordingRef = useRef<() => Promise<void>>(async () => {});
  const initialTargetsRef = useRef<VoiceTargets>(targets);
  const modeRef = useRef<AnalysisMode>(mode);

  // Reset drill dock & mode cleanly during render when activeExercise changes
  const currentExerciseId = activeExercise?.id ?? null;
  if (currentExerciseId !== prevExerciseId) {
    setPrevExerciseId(currentExerciseId);
    setDrillStepIndex(0);
    setDrillLogNotice('');
    setDrillLoggedTense(false);
    if (activeExercise) {
      setMode(activeExercise.mode);
      setPromptIndex(0);
      setTrail([]);
      setContour([]);
    }
  }

  // Reset anchor playback UI state cleanly when pinned anchor changes
  const currentAnchorId = anchorTake?.id ?? null;
  if (currentAnchorId !== prevAnchorId) {
    setPrevAnchorId(currentAnchorId);
    setAnchorPlaying(false);
    setAnchorError('');
  }

  const prompts = useMemo(() => {
    const list = [...READING_PROMPTS];
    if (customPrompt.trim()) {
      list.unshift({
        id: 'custom-user-prompt',
        label: 'Your custom script',
        focus: 'Personal practice text from Guide and Settings',
        text: customPrompt.trim(),
      });
    }
    if (activeExercise) {
      list.unshift({
        id: `exercise-${activeExercise.id}`,
        label: activeExercise.title,
        focus: activeExercise.goal,
        text: activeExercise.samplePrompt,
      });
    }
    return list;
  }, [customPrompt, activeExercise]);

  const currentPrompt = prompts[promptIndex % prompts.length] ?? READING_PROMPTS[0];

  useEffect(() => {
    drillStartedAtRef.current = Date.now();
  }, [currentExerciseId]);

  // Keep pinned Studio anchor Blob URL synced cleanly (synchronous play() ready for iOS WKWebView)
  const anchorWavBuffer = anchorTake?.wavBuffer ?? null;
  useEffect(() => {
    const audio = anchorAudioRef.current;
    if (audio && audio.getAttribute('src')) {
      audio.pause();
    }

    if (anchorUrlRef.current) {
      URL.revokeObjectURL(anchorUrlRef.current);
      anchorUrlRef.current = null;
    }

    if (!anchorWavBuffer) {
      if (audio && audio.getAttribute('src')) {
        audio.removeAttribute('src');
        audio.load();
      }
      return;
    }

    const url = URL.createObjectURL(new Blob([anchorWavBuffer], { type: 'audio/wav' }));
    anchorUrlRef.current = url;
    if (audio) {
      audio.src = url;
      audio.load();
    }

    return () => {
      if (audio) {
        audio.pause();
      }
      if (anchorUrlRef.current === url) {
        URL.revokeObjectURL(url);
        anchorUrlRef.current = null;
      }
    };
  }, [anchorWavBuffer]);

  const handleStopRecording = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    setIsRecording(false);
    void triggerLightHaptic();

    const captured = engine.stopRecording();
    if (!captured) {
      setSaveError('Recording was too short to analyze. Speak for at least one second.');
      return;
    }

    const activeMode = modeRef.current;
    const summary = summarizeRecording(
      captured.samples16k,
      captured.sampleRate,
      targets,
      activeMode
    );
    const take: VoiceTake = {
      id: `take-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      title: activeExercise ? activeExercise.title : currentPrompt.label,
      promptText: currentPrompt.text,
      exerciseId: activeExercise?.id,
      note: '',
      summary,
      wavBuffer: captured.wavBuffer,
    };

    try {
      await onTakeSaved(take);
      setLastTake(take);
      setSaveError('');
    } catch {
      setSaveError('Could not save this recording to local storage. Check available device space.');
    }
  }, [targets, activeExercise, currentPrompt, onTakeSaved]);

  useEffect(() => {
    stopRecordingRef.current = handleStopRecording;
  }, [handleStopRecording]);

  useEffect(() => {
    const engine = new VoiceAudioEngine(initialTargetsRef.current, {
      onStatusChange: (nextStatus, msg) => {
        setMicStatus(nextStatus);
        setStatusMessage(msg ?? '');
        if (nextStatus === 'error' || nextStatus === 'denied' || nextStatus === 'idle') {
          if (recordTimerRef.current !== null) {
            window.clearInterval(recordTimerRef.current);
            recordTimerRef.current = null;
          }
          setIsRecording(false);
        }
      },
      onRecordingLimitReached: () => {
        void stopRecordingRef.current();
      },
      onFrame: (nextFrame) => {
        setFrame(nextFrame);
        setContour((prev) => {
          const val = !nextFrame.isActive
            ? null
            : nextFrame.mode === 'whisper'
              ? nextFrame.formants.sizeScore
              : nextFrame.pitch
                ? nextFrame.pitch.frequencyHz
                : null;
          const cutoffMs = nextFrame.timestampMs - CONTOUR_WINDOW_SEC * 1000;
          const pruned = prev.filter((pt) => pt.timeMs >= cutoffMs);
          pruned.push({ timeMs: nextFrame.timestampMs, value: val });
          return pruned.length > MAX_CONTOUR_SAMPLES
            ? pruned.slice(pruned.length - MAX_CONTOUR_SAMPLES)
            : pruned;
        });
        if (nextFrame.isActive && nextFrame.isVoiced && nextFrame.mode === 'voiced') {
          setTrail((prev) => [
            ...prev.slice(-(TRAIL_LEN - 1)),
            { size: nextFrame.formants.sizeScore, weight: nextFrame.weight.weightScore },
          ]);
        }
      },
    });
    engineRef.current = engine;
    return () => {
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateTargets(targets);
  }, [targets]);

  useEffect(() => {
    modeRef.current = mode;
    engineRef.current?.updateMode(mode);
  }, [mode]);

  // Key Blob URL strictly on wavBuffer so updating throat feeling mid-playback never reloads <audio>
  const lastTakeWavBuffer = lastTake?.wavBuffer ?? null;
  const lastTakeUrl = useMemo(() => {
    if (!lastTakeWavBuffer) return null;
    return URL.createObjectURL(new Blob([lastTakeWavBuffer], { type: 'audio/wav' }));
  }, [lastTakeWavBuffer]);

  useEffect(() => {
    return () => {
      if (lastTakeUrl) URL.revokeObjectURL(lastTakeUrl);
    };
  }, [lastTakeUrl]);

  const handleModeChange = (nextMode: AnalysisMode) => {
    setMode(nextMode);
    setTrail([]);
    setContour([]);
  };

  const isListening = micStatus === 'listening';

  const handleToggleMic = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    void triggerLightHaptic();

    if (isListening) {
      if (isRecording) {
        await handleStopRecording();
      }
      engine.stop();
      setFrame(null);
      setTrail([]);
      return;
    }

    await engine.start();
  };

  const handleStartRecording = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setSaveError('');
    void triggerLightHaptic();

    // Prevent reference tone, pinned anchor, or prior take playback from bleeding into recording
    if (tonePlaying) {
      engine.stopReferenceTone();
      setTonePlaying(false);
    }
    if (anchorPlaying && anchorAudioRef.current) {
      anchorAudioRef.current.pause();
      setAnchorPlaying(false);
    }
    if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
      lastTakeAudioRef.current.pause();
    }

    if (!isListening) {
      const ok = await engine.start();
      if (!ok) return;
    }

    const started = engine.startRecording();
    if (!started) return;
    setIsRecording(true);
    setRecordElapsedSec(0);
    const startTime = Date.now();
    recordTimerRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setRecordElapsedSec(Math.min(elapsed, MAX_RECORDING_SECONDS));
      if (elapsed >= MAX_RECORDING_SECONDS) {
        void stopRecordingRef.current();
      }
    }, 250);
  };

  const handleReferenceTone = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    void triggerLightHaptic();
    if (tonePlaying) {
      engine.stopReferenceTone();
      setTonePlaying(false);
      return;
    }
    if (anchorPlaying && anchorAudioRef.current) {
      anchorAudioRef.current.pause();
      setAnchorPlaying(false);
    }
    if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
      lastTakeAudioRef.current.pause();
    }
    setTonePlaying(true);
    try {
      await engine.playReferenceTone(targets.referenceToneHz, 2.2, () => {
        setTonePlaying(false);
      });
    } catch {
      setTonePlaying(false);
    }
  };

  const handleToggleAnchor = () => {
    const audio = anchorAudioRef.current;
    if (!audio || !anchorTake) return;
    setAnchorError('');
    void triggerLightHaptic();

    if (anchorPlaying) {
      audio.pause();
      setAnchorPlaying(false);
      return;
    }

    if (tonePlaying) {
      engineRef.current?.stopReferenceTone();
      setTonePlaying(false);
    }
    if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
      lastTakeAudioRef.current.pause();
    }

    if (!audio.src && anchorUrlRef.current) {
      audio.src = anchorUrlRef.current;
      audio.load();
    }
    audio.currentTime = 0;
    setAnchorPlaying(true);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setAnchorPlaying(false);
        setAnchorError('Could not play anchor clip. Check device mute switch or audio output.');
      });
    }
  };

  const handleQuickDrillLog = async (feeling: 'relaxed' | 'neutral' | 'tense') => {
    if (!activeExercise) return;
    void triggerLightHaptic();
    const nowMs = Date.now();
    const elapsedSec = Math.max(
      15,
      Math.min(
        activeExercise.durationSec * 2,
        drillStartedAtRef.current > 0
          ? Math.round((nowMs - drillStartedAtRef.current) / 1000)
          : 15
      )
    );
    try {
      await onLogComplete({
        id: `log-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        exerciseId: activeExercise.id,
        completedAt: nowMs,
        durationSec: elapsedSec,
        feeling,
      });
      drillStartedAtRef.current = nowMs;
      setDrillLoggedTense(feeling === 'tense');
      const isFinalRoutineDrill =
        Boolean(activeRoutine) && routineStepIndex >= 0 && !hasNextRoutineExercise;
      setDrillLogNotice(
        feeling === 'tense'
          ? 'Logged. Stop drilling for now, sip water, and do a gentle silent-laugh release before speaking again.'
          : isFinalRoutineDrill
            ? `Routine complete (${activeRoutine!.title}). All ${routineLength} drills finished; hydrate and rest your voice.`
            : 'Drill logged to local practice history.'
      );
    } catch {
      setDrillLoggedTense(true);
      setDrillLogNotice('Could not save this drill check-in to local storage.');
    }
  };

  const handleSelectLastTakeFeeling = async (feeling: 'relaxed' | 'neutral' | 'tense') => {
    if (!lastTake) return;
    void triggerLightHaptic();
    const previous = lastTake;
    const updated: VoiceTake = { ...lastTake, feeling };
    setLastTake(updated);
    try {
      await onUpdateTakeFeeling(previous, feeling);
      setSaveError('');
    } catch {
      setLastTake(previous);
      setSaveError('Could not update throat comfort in local storage.');
    }
  };

  const refNote = frequencyToNote(targets.referenceToneHz);
  const rmsPercent = frame ? Math.max(0, Math.min(1, (frame.rmsDb + 64) / 56)) : 0;

  const pitchValue =
    isListening && frame?.isVoiced && frame.pitch
      ? `${Math.round(frame.pitch.frequencyHz)}\u00A0Hz`
      : mode === 'whisper'
        ? 'Unvoiced'
        : isListening
          ? 'Waiting'
          : 'Off';

  const pitchMeta =
    isListening && frame?.isVoiced && frame.pitch
      ? `${frame.pitch.noteName} (${
          frame.pitch.frequencyHz < targets.pitchMinHz
            ? 'below target'
            : frame.pitch.frequencyHz > targets.pitchMaxHz
              ? 'above target'
              : 'in target band'
        })`
      : mode === 'whisper'
        ? 'Pitch paused for whisper siren'
        : `Target ${targets.pitchMinHz} to ${targets.pitchMaxHz}\u00A0Hz`;

  const sizeValue =
    isListening && frame?.isActive
      ? `${Math.round(frame.formants.sizeScore)}`
      : isListening
        ? 'Waiting'
        : 'Off';

  const sizeMeta =
    isListening && frame?.isActive
      ? `${sizeDescriptor(frame.formants.sizeScore)} (${formatFormantSummary(
          frame.formants.f1Hz,
          frame.formants.f2Hz,
          frame.formants.f3Hz,
          frame.formants.spectralCentroidHz
        )})`
      : `Target ${targets.sizeTargetMin}+ out of 100`;

  const weightValue =
    isListening && frame?.isVoiced
      ? `${Math.round(frame.weight.weightScore)}`
      : mode === 'whisper'
        ? 'Unvoiced'
        : isListening
          ? 'Waiting'
          : 'Off';

  const weightMeta =
    isListening && frame?.isVoiced
      ? `${weightDescriptor(frame.weight.weightScore, frame.weight.isBreathy)}${
          frame.weight.h1MinusH2Db !== null
            ? ` (H1*-H2* ${frame.weight.h1MinusH2Db >= 0 ? '+' : ''}${frame.weight.h1MinusH2Db.toFixed(1)}\u00A0dB)`
            : ''
        }`
      : `Target under ${targets.weightTargetMax} (lighter is lower)`;

  const intonationValue =
    isListening && frame && frame.intonationSemitones > 0.1
      ? `${frame.intonationSemitones.toFixed(1)}\u00A0st`
      : isListening
        ? '0.0\u00A0st'
        : 'Off';

  const intonationMeta =
    isListening && frame && frame.intonationSemitones > 0.1
      ? frame.intonationSemitones < 2.2
        ? 'Flat contour; try gentle pitch waves'
        : frame.intonationSemitones <= 8.5
          ? 'Expressive conversational range'
          : 'Wide expressive sweep'
      : 'Pitch movement over last 6 s';

  const activeStep =
    activeExercise && activeExercise.steps.length > 0
      ? activeExercise.steps[Math.min(drillStepIndex, activeExercise.steps.length - 1)]
      : null;

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>Live acoustic studio</h1>
          <p className="view-head__sub">
            Balance vocal size and vocal weight together rather than pushing pitch alone.
          </p>
        </div>

        <div className="seg" role="group" aria-label="Analysis mode">
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'voiced'}
            onClick={() => handleModeChange('voiced')}
          >
            Voiced speech
          </button>
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'whisper'}
            onClick={() => handleModeChange('whisper')}
          >
            Whisper resonance
          </button>
        </div>
      </header>

      {/* Active Drill Dock (step cues + quick completion logging without leaving Studio) */}
      {activeExercise && (
        <section className="drill-dock" aria-label="Active guided drill">
          <div className="drill-dock__head">
            <div className="alert-banner__body">
              <span className="alert-banner__title">Active drill: {activeExercise.title}</span>
              {activeRoutine && routineStepIndex >= 0 && (
                <span className="stat-cell__meta">
                  Routine: {activeRoutine.title} (drill {routineStepIndex + 1} of {routineLength})
                </span>
              )}
            </div>
            <div className="toolbar-row">
              {hasNextRoutineExercise && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={onNextRoutineExercise}
                >
                  <span>Next routine drill</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              )}
              <button type="button" className="btn btn--quiet" onClick={onClearExercise}>
                Clear drill
              </button>
            </div>
          </div>

          {activeStep && (
            <div className="drill-dock__step">
              <div className="drill-dock__step-meta">
                <span className="num">
                  Step {drillStepIndex + 1} of {activeExercise.steps.length} ({activeStep.durationSec}s)
                </span>
                <div className="toolbar-row">
                  <button
                    type="button"
                    className="btn btn--quiet btn--icon"
                    aria-label="Previous drill step"
                    disabled={drillStepIndex === 0}
                    onClick={() => setDrillStepIndex((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--icon"
                    aria-label="Next drill step"
                    disabled={drillStepIndex >= activeExercise.steps.length - 1}
                    onClick={() =>
                      setDrillStepIndex((i) => Math.min(activeExercise.steps.length - 1, i + 1))
                    }
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="drill-dock__cue">{activeStep.cue}</p>
              <p className="stat-cell__meta">Strain check: {activeExercise.watchFor}</p>
            </div>
          )}

          <div className="drill-dock__footer">
            <span className="stat-cell__label">Quick completion check-in</span>
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleQuickDrillLog('relaxed')}
              >
                <Check size={16} aria-hidden="true" />
                <span>Log relaxed</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleQuickDrillLog('neutral')}
              >
                <span>Log neutral</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleQuickDrillLog('tense')}
              >
                <span>Log tension</span>
              </button>
            </div>
            {drillLogNotice && (
              <div
                className={`alert-banner ${drillLoggedTense ? 'alert-banner--warn' : 'alert-banner--ok'}`}
                role="status"
              >
                <div className="alert-banner__body">
                  <span>{drillLogNotice}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {(micStatus === 'denied' ||
        micStatus === 'unsupported' ||
        micStatus === 'error' ||
        micStatus === 'interrupted') && (
        <div
          className={`alert-banner ${micStatus === 'interrupted' ? 'alert-banner--warn' : 'alert-banner--error'}`}
          role="alert"
        >
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">
              {micStatus === 'interrupted' ? 'Audio session interrupted' : 'Microphone unavailable'}
            </span>
            <span>{statusMessage}</span>
          </div>
        </div>
      )}

      {saveError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">Recording not saved</span>
            <span>{saveError}</span>
          </div>
        </div>
      )}

      {anchorError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">Anchor playback error</span>
            <span>{anchorError}</span>
          </div>
        </div>
      )}

      {isListening && frame?.strainRisk && (
        <div className="alert-banner alert-banner--warn" role="status">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">Overfull tension check</span>
            <span>
              Small size paired with heavy weight can feel pressed. Pause, take a silent-laugh breath, and soften the fold buzz.
            </span>
          </div>
        </div>
      )}

      {isListening && frame?.isVoiced && frame.weight.isBreathy && !frame.strainRisk && (
        <div className="alert-banner" role="status">
          <div className="alert-banner__body">
            <span className="alert-banner__title">Excessive air escape detected</span>
            <span>
              Your voice is reading breathy rather than cleanly thin. Try a brief gentle hum (“mmm”) to reconnect clean fold closure.
            </span>
          </div>
        </div>
      )}

      {/* Persistent hidden audio element for one-tap Studio Anchor playback (iOS WKWebView gesture safe) */}
      <audio
        ref={anchorAudioRef}
        hidden
        preload="auto"
        onPlay={() => setAnchorPlaying(true)}
        onPause={() => setAnchorPlaying(false)}
        onEnded={() => setAnchorPlaying(false)}
      />

      {/* Primary Control Bar */}
      <div className="studio-controls">
        <div className="studio-controls__left">
          <button
            type="button"
            className="btn btn--primary"
            aria-pressed={isListening}
            aria-busy={micStatus === 'requesting'}
            onClick={() => void handleToggleMic()}
          >
            {isListening ? (
              <MicOff size={18} aria-hidden="true" />
            ) : (
              <Mic size={18} aria-hidden="true" />
            )}
            <span>
              {micStatus === 'requesting'
                ? 'Opening mic…'
                : isListening
                  ? 'Stop mic'
                  : 'Start mic'}
            </span>
          </button>

          {!isRecording ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleStartRecording()}
            >
              <Circle size={16} aria-hidden="true" />
              <span>Record take</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--secondary"
              aria-pressed="true"
              onClick={() => void handleStopRecording()}
            >
              <Square size={16} aria-hidden="true" />
              <span className="num">Stop ({recordElapsedSec}s)</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn--quiet"
            aria-pressed={tonePlaying}
            onClick={() => void handleReferenceTone()}
          >
            <Volume2 size={18} aria-hidden="true" />
            <span className="num">
              {tonePlaying
                ? 'Stop tone'
                : `Tone ${refNote.noteName} ${Math.round(targets.referenceToneHz)} Hz`}
            </span>
          </button>
        </div>

        <div className="studio-controls__right">
          <div
            className="mic-level"
            aria-label={`Input level ${isListening && frame ? Math.round(frame.rmsDb) : -60} decibels`}
          >
            <span>Input</span>
            <div className="mic-level__track" aria-hidden="true">
              <div
                className="mic-level__fill"
                style={{ transform: `scaleX(${isListening ? rmsPercent : 0})` }}
              />
            </div>
            <span className="num">
              {isListening && frame ? `${Math.round(frame.rmsDb)}\u00A0dB` : 'Idle'}
            </span>
          </div>
        </div>
      </div>

      {/* Pinned personal Studio Anchor / Goal clip bar for one-tap ear calibration */}
      {anchorTake && (
        <div className="anchor-bar" role="region" aria-label="Pinned Studio anchor clip">
          <div className="alert-banner__body">
            <span className="alert-banner__title">Anchor clip: {anchorTake.title}</span>
            <span className="stat-cell__meta">{formatTakeSummaryLine(anchorTake)}</span>
          </div>
          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn--secondary"
              aria-pressed={anchorPlaying}
              onClick={handleToggleAnchor}
            >
              {anchorPlaying ? (
                <Pause size={16} aria-hidden="true" />
              ) : (
                <Play size={16} aria-hidden="true" />
              )}
              <span>{anchorPlaying ? 'Stop anchor' : 'Play anchor'}</span>
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--icon"
              aria-label={`Unpin anchor ${anchorTake.title}`}
              onClick={onUnpinAnchor}
            >
              <PinOff size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Main 2-column Signature Workspace */}
      <div className="studio-grid">
        <FullnessMatrix
          frame={frame}
          trail={trail}
          targets={targets}
          isListening={isListening}
        />

        <section className="readout-panel" aria-labelledby="readouts-heading">
          <h2 id="readouts-heading" className="visually-hidden">
            Live acoustic measurements
          </h2>

          <div className="stat-grid">
            <div className="stat-cell">
              <span className="stat-cell__label">Pitch (F0)</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isVoiced && frame.pitch) ? 'stat-cell__value--idle' : ''}`}
              >
                {pitchValue}
              </span>
              <span className="stat-cell__meta">{pitchMeta}</span>
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">Vocal size (resonance)</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isActive) ? 'stat-cell__value--idle' : ''}`}
              >
                {sizeValue}
              </span>
              <span className="stat-cell__meta">{sizeMeta}</span>
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">Vocal weight (fold mass)</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isVoiced) ? 'stat-cell__value--idle' : ''}`}
              >
                {weightValue}
              </span>
              <span className="stat-cell__meta">{weightMeta}</span>
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">Intonation spread</span>
              <span
                className={`stat-cell__value ${!(isListening && frame && frame.intonationSemitones > 0.1) ? 'stat-cell__value--idle' : ''}`}
              >
                {intonationValue}
              </span>
              <span className="stat-cell__meta">{intonationMeta}</span>
            </div>
          </div>

          <PitchContourChart
            samples={contour}
            targets={targets}
            mode={mode}
            windowSec={CONTOUR_WINDOW_SEC}
          />
        </section>
      </div>

      {/* Instant playback strip + throat comfort log right after finishing a recording */}
      {lastTake && lastTakeUrl && (
        <div className="audio-bar" role="region" aria-label="Latest recorded take">
          <div className="audio-bar__meta">
            <strong>Saved locally: {lastTake.title}</strong>
            <div className="stat-cell__meta">{formatTakeSummaryLine(lastTake)}</div>
            <div className="feeling-row" role="group" aria-label="Throat comfort for this recording">
              <span className="stat-cell__label">Throat feel</span>
              {(['relaxed', 'neutral', 'tense'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  className="filter-chip filter-chip--compact"
                  aria-pressed={lastTake.feeling === level}
                  onClick={() => void handleSelectLastTakeFeeling(level)}
                >
                  {level === 'relaxed' ? 'Relaxed' : level === 'neutral' ? 'Neutral' : 'Tense'}
                </button>
              ))}
            </div>
            {lastTake.feeling === 'tense' && (
              <div className="stat-cell__meta">
                Felt tense: pause, sip water, and rest your throat before recording another take.
              </div>
            )}
          </div>
          <audio ref={lastTakeAudioRef} controls src={lastTakeUrl} preload="metadata" />
          <button type="button" className="btn btn--quiet" onClick={onGoToJournal}>
            Review in Journal
          </button>
        </div>
      )}

      {/* Practice Reading Prompt Strip */}
      <section className="prompt-strip" aria-labelledby="prompt-heading">
        <div className="prompt-strip__head">
          <h2 id="prompt-heading">{currentPrompt.label}</h2>
          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn--quiet btn--icon"
              aria-label="Previous reading prompt"
              onClick={() => setPromptIndex((i) => (i - 1 + prompts.length) % prompts.length)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--icon"
              aria-label="Next reading prompt"
              onClick={() => setPromptIndex((i) => (i + 1) % prompts.length)}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="prompt-strip__text">{currentPrompt.text}</p>
        <p className="prompt-strip__focus">Focus: {currentPrompt.focus}</p>
      </section>
    </div>
  );
}
