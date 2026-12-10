import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Circle,
  HelpCircle,
  Mic,
  MicOff,
  Minus,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Type,
  Volume2,
  X,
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
import {
  getLocalizedPresets,
  getLocalizedPrompts,
  useI18n,
  type MicErrorCode,
  type TranslationMessages,
} from '../i18n/index';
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
  onDeleteTake?: (id: string) => Promise<void>;
  onRestoreTake?: (take: VoiceTake, restoreAnchor?: boolean) => Promise<void>;
  onUpdateTakeFeeling: (take: VoiceTake, feeling: 'relaxed' | 'neutral' | 'tense') => Promise<void>;
  onLogComplete: (entry: PracticeLogEntry) => Promise<void>;
  onGoToJournal: () => void;
  showOnboarding?: boolean;
  simpleReadouts?: boolean;
  largePromptText?: boolean;
  anchorTakeId?: string | null;
  onDismissOnboarding?: () => void;
  onSelectPreset?: (presetId: string) => void;
  onStartWarmup?: () => void;
  onUpdateReferenceTone?: (hz: number) => void;
  onUpdateCustomPrompt?: (text: string) => void;
  onToggleSimpleReadouts?: () => void;
  onToggleLargePromptText?: () => void;
  onPinTakeAsAnchor?: (takeId: string) => void;
}

const MAX_CONTOUR_SAMPLES = 240;
const TRAIL_LEN = 22;
const SEMITONE_RATIO = Math.pow(2, 1 / 12);

function sizeDescriptor(score: number, s: TranslationMessages['studio']): string {
  if (score >= 66) return s.sizeDescSmallBright;
  if (score >= 52) return s.sizeDescCompact;
  if (score >= 38) return s.sizeDescMid;
  return s.sizeDescLargeDark;
}

function weightDescriptor(
  score: number,
  isBreathy: boolean,
  s: TranslationMessages['studio']
): string {
  if (isBreathy) return s.weightDescBreathy;
  if (score <= 36) return s.weightDescLight;
  if (score <= 52) return s.weightDescBalanced;
  if (score <= 68) return s.weightDescMedium;
  return s.weightDescHeavy;
}

function formatFormantSummary(
  f1Hz: number | null,
  f2Hz: number | null,
  f3Hz: number | null,
  centroidHz: number,
  centroidTemplate: string,
  t: (template: string, params?: Record<string, string | number>) => string
): string {
  const parts: string[] = [];
  if (f1Hz !== null) parts.push(`F1 ${Math.round(f1Hz)}`);
  if (f2Hz !== null) parts.push(`F2 ${Math.round(f2Hz)}`);
  if (f3Hz !== null) parts.push(`F3 ${Math.round(f3Hz)}`);
  if (parts.length >= 2) {
    return `\u2066${parts.join(', ')}\u00A0Hz\u2069`;
  }
  return t(centroidTemplate, { hz: Math.round(centroidHz) });
}

function formatTakeSummaryLine(
  take: VoiceTake,
  s: TranslationMessages['studio'],
  t: (template: string, params?: Record<string, string | number>) => string
): string {
  const { summary } = take;
  if (summary.mode === 'whisper') {
    if (summary.voicedRatio <= 0) {
      return s.takeSummaryWhisperSilent;
    }
    return t(s.takeSummaryWhisper, { size: Math.round(summary.meanSizeScore) });
  }
  if (summary.voicedRatio <= 0 || summary.medianPitchHz === null) {
    return s.takeSummaryNoVoice;
  }
  return t(s.takeSummaryVoiced, {
    pitch: Math.round(summary.medianPitchHz),
    size: Math.round(summary.meanSizeScore),
    weight: Math.round(summary.meanWeightScore),
    fullness: Math.round(summary.meanFullnessScore),
  });
}

function getTakeFeedback(take: VoiceTake, s: TranslationMessages['studio']): string {
  const { summary } = take;
  if (summary.mode === 'whisper') {
    return summary.voicedRatio > 0 ? s.takeFeedbackWhisper : '';
  }
  if (summary.voicedRatio <= 0 || summary.medianPitchHz === null) {
    return '';
  }
  switch (summary.dominantQuadrant) {
    case 'small-light':
      return s.takeFeedbackBalanced;
    case 'large-light':
      return s.takeFeedbackHollow;
    case 'small-heavy':
      return s.takeFeedbackOverfull;
    case 'large-heavy':
      return s.takeFeedbackBaseline;
  }
}

function getLiveCoachMessage(
  isListening: boolean,
  frame: AcousticFrame | null,
  mode: AnalysisMode,
  targets: VoiceTargets,
  s: TranslationMessages['studio']
): { text: string; tone: 'neutral' | 'ok' | 'warn' } {
  if (!isListening) {
    return { text: s.coachIdle, tone: 'neutral' };
  }
  if (!frame || !frame.isActive) {
    return { text: s.coachWaiting, tone: 'neutral' };
  }
  if (mode === 'whisper' || frame.mode === 'whisper') {
    return frame.formants.sizeScore >= targets.sizeTargetMin
      ? { text: s.coachWhisperBright, tone: 'ok' }
      : { text: s.coachWhisperDark, tone: 'neutral' };
  }
  if (!frame.isVoiced) {
    return { text: s.coachWaiting, tone: 'neutral' };
  }
  if (frame.strainRisk) {
    return { text: s.coachSmallHeavy, tone: 'warn' };
  }
  if (frame.weight.isBreathy) {
    return { text: s.coachBreathy, tone: 'neutral' };
  }
  if (
    frame.formants.sizeScore >= targets.sizeTargetMin &&
    frame.weight.weightScore <= targets.weightTargetMax
  ) {
    return { text: s.coachInTarget, tone: 'ok' };
  }
  switch (frame.quadrant) {
    case 'small-light':
      return { text: s.coachSmallLightClose, tone: 'ok' };
    case 'large-light':
      return { text: s.coachLargeLight, tone: 'neutral' };
    case 'small-heavy':
      return { text: s.coachSmallHeavy, tone: 'warn' };
    case 'large-heavy':
      return { text: s.coachLargeHeavy, tone: 'neutral' };
  }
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
  onDeleteTake,
  onRestoreTake,
  onUpdateTakeFeeling,
  onLogComplete,
  onGoToJournal,
  showOnboarding = false,
  simpleReadouts = false,
  largePromptText = false,
  anchorTakeId = null,
  onDismissOnboarding,
  onSelectPreset,
  onStartWarmup,
  onUpdateReferenceTone,
  onUpdateCustomPrompt,
  onToggleSimpleReadouts,
  onToggleLargePromptText,
  onPinTakeAsAnchor,
}: StudioViewProps) {
  const { messages, t } = useI18n();
  const s = messages.studio;

  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusErrorCode, setStatusErrorCode] = useState<MicErrorCode | null>(null);
  const [mode, setMode] = useState<AnalysisMode>(activeExercise?.mode ?? 'voiced');
  const [frame, setFrame] = useState<AcousticFrame | null>(null);
  const [trail, setTrail] = useState<MatrixPoint[]>([]);
  const [contour, setContour] = useState<ContourSample[]>([]);

  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsedSec, setRecordElapsedSec] = useState(0);
  const [lastTake, setLastTake] = useState<VoiceTake | null>(null);
  const [discardedTake, setDiscardedTake] = useState<VoiceTake | null>(null);
  const [saveError, setSaveError] = useState<{ message: string; showSaveTitle: boolean } | null>(
    null
  );
  const [tonePlaying, setTonePlaying] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const [showExplanations, setShowExplanations] = useState(false);
  const [localSimpleReadouts, setLocalSimpleReadouts] = useState(simpleReadouts);
  const [localLargePrompt, setLocalLargePrompt] = useState(largePromptText);

  const discardedWasAnchorRef = useRef(false);
  const discardUndoTimerRef = useRef<number | null>(null);
  const discardingRef = useRef(false);
  const restoringRef = useRef(false);
  const takeEpochRef = useRef(0);
  const tonePreviewActiveRef = useRef(false);

  // Inline custom script editor in Studio
  const [editingCustomScript, setEditingCustomScript] = useState(false);
  const [customScriptDraft, setCustomScriptDraft] = useState(customPrompt);

  // Active drill dock state + pure atomic pace timer inside Studio (StrictMode safe)
  const [prevExerciseId, setPrevExerciseId] = useState<string | null>(activeExercise?.id ?? null);
  const [drillTimer, setDrillTimer] = useState<{
    stepIndex: number;
    elapsedSec: number;
    running: boolean;
  }>({ stepIndex: 0, elapsedSec: 0, running: false });
  const [drillLogNotice, setDrillLogNotice] = useState('');
  const [drillLoggedTense, setDrillLoggedTense] = useState(false);
  const drillStartedAtRef = useRef<number>(0);
  const prevDrillStepRef = useRef<number>(0);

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

  const effectiveSimpleReadouts = onToggleSimpleReadouts ? simpleReadouts : localSimpleReadouts;
  const effectiveLargePrompt = onToggleLargePromptText ? largePromptText : localLargePrompt;

  // Reset drill dock & mode cleanly during render when activeExercise changes
  const currentExerciseId = activeExercise?.id ?? null;
  if (currentExerciseId !== prevExerciseId) {
    setPrevExerciseId(currentExerciseId);
    setDrillTimer({ stepIndex: 0, elapsedSec: 0, running: false });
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

  const localizedPrompts = useMemo(() => getLocalizedPrompts(messages), [messages]);
  const localizedPresets = useMemo(() => getLocalizedPresets(messages), [messages]);

  const prompts = useMemo(() => {
    const list = [...localizedPrompts];
    if (customPrompt.trim()) {
      list.unshift({
        id: 'custom-user-prompt',
        label: s.customPromptLabel,
        focus: s.customPromptFocus,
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
  }, [localizedPrompts, customPrompt, activeExercise, s.customPromptLabel, s.customPromptFocus]);

  const safePromptIndex = ((promptIndex % prompts.length) + prompts.length) % prompts.length;
  const currentPrompt = prompts[safePromptIndex] ?? localizedPrompts[0];

  useEffect(() => {
    drillStartedAtRef.current = Date.now();
    prevDrillStepRef.current = 0;
  }, [currentExerciseId]);

  const activeStep =
    activeExercise && activeExercise.steps.length > 0
      ? activeExercise.steps[Math.min(drillTimer.stepIndex, activeExercise.steps.length - 1)]
      : null;

  // In-Studio active drill step timer (pure atomic reducer update, StrictMode safe)
  useEffect(() => {
    if (!drillTimer.running || !activeExercise || activeExercise.steps.length === 0) return;
    const steps = activeExercise.steps;
    const id = window.setInterval(() => {
      setDrillTimer((prev) => {
        if (!prev.running) return prev;
        const step = steps[Math.min(prev.stepIndex, steps.length - 1)];
        const stepDuration = Math.max(1, step?.durationSec ?? 15);
        const next = prev.elapsedSec + 1;
        if (next >= stepDuration) {
          if (prev.stepIndex < steps.length - 1) {
            return { stepIndex: prev.stepIndex + 1, elapsedSec: 0, running: true };
          }
          return { stepIndex: prev.stepIndex, elapsedSec: stepDuration, running: false };
        }
        return { ...prev, elapsedSec: next };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [drillTimer.running, activeExercise]);

  // Gentle haptic tap when in-Studio drill timer advances or completes a step
  useEffect(() => {
    if (drillTimer.stepIndex !== prevDrillStepRef.current) {
      prevDrillStepRef.current = drillTimer.stepIndex;
      void triggerLightHaptic();
      return;
    }
    if (
      activeStep &&
      !drillTimer.running &&
      drillTimer.elapsedSec >= activeStep.durationSec &&
      activeStep.durationSec > 0
    ) {
      void triggerLightHaptic();
    }
  }, [drillTimer.stepIndex, drillTimer.running, drillTimer.elapsedSec, activeStep]);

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
      setSaveError({ message: s.recordingTooShort, showSaveTitle: true });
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
      takeEpochRef.current += 1;
      await onTakeSaved(take);
      setLastTake(take);
      setSaveError(null);
    } catch {
      setSaveError({ message: s.recordingSaveError, showSaveTitle: true });
    }
  }, [targets, activeExercise, currentPrompt, onTakeSaved, s.recordingTooShort, s.recordingSaveError]);

  useEffect(() => {
    stopRecordingRef.current = handleStopRecording;
  }, [handleStopRecording]);

  useEffect(() => {
    const engine = new VoiceAudioEngine(initialTargetsRef.current, {
      onStatusChange: (nextStatus, msg, errCode) => {
        setMicStatus(nextStatus);
        setStatusMessage(msg ?? '');
        setStatusErrorCode(errCode ?? null);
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
      if (discardUndoTimerRef.current !== null) window.clearTimeout(discardUndoTimerRef.current);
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

  const handleToggleMic = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || micStatus === 'requesting') return;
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
  }, [micStatus, isListening, isRecording, handleStopRecording]);

  const handleStartRecording = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine || micStatus === 'requesting') return;
    setSaveError(null);
    takeEpochRef.current += 1;
    if (discardUndoTimerRef.current !== null) {
      window.clearTimeout(discardUndoTimerRef.current);
      discardUndoTimerRef.current = null;
    }
    discardedWasAnchorRef.current = false;
    setDiscardedTake(null);
    void triggerLightHaptic();

    const silenceOtherAudio = () => {
      if (tonePlaying || tonePreviewActiveRef.current) {
        engine.stopReferenceTone();
        tonePreviewActiveRef.current = false;
        setTonePlaying(false);
      }
      if (anchorAudioRef.current && !anchorAudioRef.current.paused) {
        anchorAudioRef.current.pause();
        setAnchorPlaying(false);
      }
      if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
        lastTakeAudioRef.current.pause();
      }
    };

    // Prevent reference tone, preview chime, pinned anchor, or prior take playback from bleeding into recording
    silenceOtherAudio();

    if (!isListening) {
      const ok = await engine.start();
      if (!ok) return;
      // Re-silence in case any tone or playback started while awaiting mic permission/resume
      silenceOtherAudio();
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
  }, [micStatus, isListening, tonePlaying]);

  const handleReferenceTone = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    void triggerLightHaptic();
    if (tonePlaying) {
      engine.stopReferenceTone();
      tonePreviewActiveRef.current = false;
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
    tonePreviewActiveRef.current = false;
    setTonePlaying(true);
    try {
      await engine.playReferenceTone(targets.referenceToneHz, 2.2, () => {
        setTonePlaying(false);
      });
    } catch {
      setTonePlaying(false);
    }
  }, [tonePlaying, anchorPlaying, targets.referenceToneHz]);

  const handleStepReferenceTone = (direction: -1 | 1) => {
    if (!onUpdateReferenceTone) return;
    const raw =
      direction > 0
        ? targets.referenceToneHz * SEMITONE_RATIO
        : targets.referenceToneHz / SEMITONE_RATIO;
    const clamped = Math.max(130, Math.min(294, Math.round(raw)));
    if (clamped === targets.referenceToneHz) return;
    void triggerLightHaptic();
    onUpdateReferenceTone(clamped);

    // Audition a short gentle preview chime immediately while not recording so users hear the pitch change
    if (!isRecording && micStatus !== 'requesting' && engineRef.current) {
      if (anchorPlaying && anchorAudioRef.current) {
        anchorAudioRef.current.pause();
        setAnchorPlaying(false);
      }
      if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
        lastTakeAudioRef.current.pause();
      }
      if (tonePlaying) {
        setTonePlaying(false);
      }
      tonePreviewActiveRef.current = true;
      void engineRef.current
        .playReferenceTone(clamped, 0.55, () => {
          tonePreviewActiveRef.current = false;
        })
        .catch(() => {
          tonePreviewActiveRef.current = false;
        });
    }
  };

  // Desktop keyboard shortcuts (strictly ignored inside inputs/textareas/selects; supports non-Latin layouts via code fallback)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const targetEl = event.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      const isAsciiKey = event.key.length === 1 && event.key.charCodeAt(0) < 128;
      const code = event.code;
      if (key === 'm' || (!isAsciiKey && code === 'KeyM')) {
        event.preventDefault();
        void handleToggleMic();
      } else if (key === 'r' || (!isAsciiKey && code === 'KeyR')) {
        event.preventDefault();
        if (isRecording) {
          void handleStopRecording();
        } else {
          void handleStartRecording();
        }
      } else if (key === 't' || (!isAsciiKey && code === 'KeyT')) {
        event.preventDefault();
        void handleReferenceTone();
      } else if (event.key === '[' || (!isAsciiKey && code === 'BracketLeft')) {
        event.preventDefault();
        setPromptIndex((i) => (i - 1 + prompts.length) % prompts.length);
      } else if (event.key === ']' || (!isAsciiKey && code === 'BracketRight')) {
        event.preventDefault();
        setPromptIndex((i) => (i + 1) % prompts.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleToggleMic,
    handleStartRecording,
    handleStopRecording,
    handleReferenceTone,
    isRecording,
    prompts.length,
  ]);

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

    if (tonePlaying || tonePreviewActiveRef.current) {
      engineRef.current?.stopReferenceTone();
      tonePreviewActiveRef.current = false;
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
        setAnchorError(s.anchorPlaybackError);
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
          ? s.logTenseNotice
          : isFinalRoutineDrill
            ? t(s.logRoutineCompleteNotice, {
                title: activeRoutine!.title,
                total: routineLength,
              })
            : s.logSavedNotice
      );
    } catch {
      setDrillLoggedTense(true);
      setDrillLogNotice(s.logErrorNotice);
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
      setSaveError(null);
    } catch {
      setLastTake(previous);
      setSaveError({ message: s.feelingUpdateError, showSaveTitle: false });
    }
  };

  const scheduleDiscardUndoExpiry = () => {
    if (discardUndoTimerRef.current !== null) {
      window.clearTimeout(discardUndoTimerRef.current);
    }
    discardUndoTimerRef.current = window.setTimeout(() => {
      discardUndoTimerRef.current = null;
      discardedWasAnchorRef.current = false;
      setDiscardedTake(null);
    }, 7000);
  };

  const handleDiscardLastTake = async () => {
    if (!lastTake || !onDeleteTake || discardingRef.current) return;
    discardingRef.current = true;
    void triggerLightHaptic();
    const toDiscard = lastTake;
    const wasAnchor = anchorTakeId === toDiscard.id || anchorTake?.id === toDiscard.id;
    const epoch = takeEpochRef.current;
    if (lastTakeAudioRef.current && !lastTakeAudioRef.current.paused) {
      lastTakeAudioRef.current.pause();
    }
    try {
      await onDeleteTake(toDiscard.id);
      if (takeEpochRef.current !== epoch) return;
      setLastTake(null);
      setSaveError(null);
      discardedWasAnchorRef.current = wasAnchor;
      setDiscardedTake(toDiscard);
      scheduleDiscardUndoExpiry();
    } catch {
      setSaveError({ message: s.discardError, showSaveTitle: false });
    } finally {
      discardingRef.current = false;
    }
  };

  const handleUndoDiscardLastTake = async () => {
    if (!discardedTake || !onRestoreTake || restoringRef.current) return;
    restoringRef.current = true;
    void triggerLightHaptic();
    if (discardUndoTimerRef.current !== null) {
      window.clearTimeout(discardUndoTimerRef.current);
      discardUndoTimerRef.current = null;
    }
    const toRestore = discardedTake;
    const restoreAnchor = discardedWasAnchorRef.current;
    const epoch = takeEpochRef.current;
    try {
      await onRestoreTake(toRestore, restoreAnchor);
      if (takeEpochRef.current !== epoch) return;
      discardedWasAnchorRef.current = false;
      setDiscardedTake(null);
      setLastTake(toRestore);
      setSaveError(null);
    } catch {
      // Keep discardedTake recoverable so the user can retry Undo
      if (takeEpochRef.current === epoch) {
        discardedWasAnchorRef.current = restoreAnchor;
        setDiscardedTake(toRestore);
        scheduleDiscardUndoExpiry();
        setSaveError({ message: s.recordingSaveError, showSaveTitle: true });
      }
    } finally {
      restoringRef.current = false;
    }
  };

  const refNote = frequencyToNote(targets.referenceToneHz);
  const rmsPercent = frame ? Math.max(0, Math.min(1, (frame.rmsDb + 64) / 56)) : 0;

  const localizedMicMessage = statusErrorCode
    ? messages.micErrors[statusErrorCode]
    : statusMessage;

  const pitchValue =
    isListening && frame?.isVoiced && frame.pitch
      ? `${Math.round(frame.pitch.frequencyHz)}\u00A0Hz`
      : mode === 'whisper'
        ? s.unvoiced
        : isListening
          ? s.waiting
          : s.off;

  const pitchMeta =
    isListening && frame?.isVoiced && frame.pitch
      ? `\u2066${frame.pitch.noteName}\u2069 (${
          frame.pitch.frequencyHz < targets.pitchMinHz
            ? s.belowTarget
            : frame.pitch.frequencyHz > targets.pitchMaxHz
              ? s.aboveTarget
              : s.inTargetBand
        })`
      : mode === 'whisper'
        ? s.pitchPausedWhisper
        : t(s.targetHzRange, { min: targets.pitchMinHz, max: targets.pitchMaxHz });

  const sizeValue =
    isListening && frame?.isActive
      ? `${Math.round(frame.formants.sizeScore)}`
      : isListening
        ? s.waiting
        : s.off;

  const sizeMeta =
    isListening && frame?.isActive
      ? effectiveSimpleReadouts
        ? sizeDescriptor(frame.formants.sizeScore, s)
        : `${sizeDescriptor(frame.formants.sizeScore, s)} (${formatFormantSummary(
            frame.formants.f1Hz,
            frame.formants.f2Hz,
            frame.formants.f3Hz,
            frame.formants.spectralCentroidHz,
            s.centroidMeta,
            t
          )})`
      : t(s.targetSizeMin, { min: targets.sizeTargetMin });

  const weightValue =
    isListening && frame?.isVoiced
      ? `${Math.round(frame.weight.weightScore)}`
      : mode === 'whisper'
        ? s.unvoiced
        : isListening
          ? s.waiting
          : s.off;

  const weightMeta =
    isListening && frame?.isVoiced
      ? `${weightDescriptor(frame.weight.weightScore, frame.weight.isBreathy, s)}${
          !effectiveSimpleReadouts && frame.weight.h1MinusH2Db !== null
            ? ` (\u2066H1*-H2* ${frame.weight.h1MinusH2Db >= 0 ? '+' : ''}${frame.weight.h1MinusH2Db.toFixed(1)}\u00A0dB\u2069)`
            : ''
        }`
      : t(s.targetWeightMax, { max: targets.weightTargetMax });

  const intonationValue =
    isListening && frame && frame.intonationSemitones > 0.1
      ? `${frame.intonationSemitones.toFixed(1)}\u00A0st`
      : isListening
        ? '0.0\u00A0st'
        : s.off;

  const intonationMeta =
    isListening && frame && frame.intonationSemitones > 0.1
      ? frame.intonationSemitones < 2.2
        ? s.intonationFlat
        : frame.intonationSemitones <= 8.5
          ? s.intonationExpressive
          : s.intonationWide
      : s.intonationDefaultMeta;

  const liveCoach = getLiveCoachMessage(isListening, frame, mode, targets, s);
  const lastTakeFeedback = lastTake ? getTakeFeedback(lastTake, s) : '';
  const isLastTakePinned = Boolean(
    lastTake && (anchorTakeId === lastTake.id || anchorTake?.id === lastTake.id)
  );

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>{s.heading}</h1>
          <p className="view-head__sub">{s.sub}</p>
        </div>

        <div className="seg" role="group" aria-label={s.analysisModeAria}>
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'voiced'}
            onClick={() => handleModeChange('voiced')}
          >
            {s.modeVoiced}
          </button>
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'whisper'}
            onClick={() => handleModeChange('whisper')}
          >
            {s.modeWhisper}
          </button>
        </div>
      </header>

      {/* Active Drill Dock (step cues + live pace timer + quick completion logging inside Studio) */}
      {activeExercise && (
        <section className="drill-dock" aria-label={s.activeDrillAria}>
          <div className="drill-dock__head">
            <div className="alert-banner__body">
              <span className="alert-banner__title">
                {t(s.activeDrillTitle, { title: activeExercise.title })}
              </span>
              {activeRoutine && routineStepIndex >= 0 && (
                <span className="stat-cell__meta">
                  {t(s.routineProgress, {
                    title: activeRoutine.title,
                    step: routineStepIndex + 1,
                    total: routineLength,
                  })}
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
                  <span>{s.nextRoutineDrill}</span>
                  <ChevronRight size={16} className="icon-dir" aria-hidden="true" />
                </button>
              )}
              <button type="button" className="btn btn--quiet" onClick={onClearExercise}>
                {s.clearDrill}
              </button>
            </div>
          </div>

          {activeStep && (
            <div className="drill-dock__step">
              <div className="drill-dock__step-meta">
                <div className="drill-dock__step-counter">
                  <span className="num">
                    {t(s.stepCounter, {
                      step: drillTimer.stepIndex + 1,
                      total: activeExercise.steps.length,
                      sec: activeStep.durationSec,
                    })}
                  </span>
                  {drillTimer.elapsedSec > 0 && (
                    <span className="drill-dock__step-elapsed num">
                      {t(messages.journal.durationSecUnit, {
                        sec: Math.min(drillTimer.elapsedSec, activeStep.durationSec),
                      })}
                    </span>
                  )}
                </div>
                <div className="toolbar-row">
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => {
                      void triggerLightHaptic();
                      setDrillTimer((prev) => {
                        const restarting = prev.elapsedSec >= activeStep.durationSec;
                        return {
                          ...prev,
                          elapsedSec: restarting ? 0 : prev.elapsedSec,
                          running: !prev.running,
                        };
                      });
                    }}
                  >
                    {drillTimer.running ? (
                      <Pause size={15} aria-hidden="true" />
                    ) : (
                      <Play size={15} aria-hidden="true" />
                    )}
                    <span>{drillTimer.running ? s.stepTimerPause : s.stepTimerStart}</span>
                  </button>
                  {(drillTimer.elapsedSec > 0 || drillTimer.running) && (
                    <button
                      type="button"
                      className="btn btn--quiet btn--icon"
                      aria-label={s.stepTimerReset}
                      onClick={() =>
                        setDrillTimer((prev) => ({ ...prev, elapsedSec: 0, running: false }))
                      }
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--quiet btn--icon"
                    aria-label={s.prevStepAria}
                    disabled={drillTimer.stepIndex === 0}
                    onClick={() =>
                      setDrillTimer((prev) => ({
                        ...prev,
                        stepIndex: Math.max(0, prev.stepIndex - 1),
                        elapsedSec: 0,
                      }))
                    }
                  >
                    <ChevronLeft size={16} className="icon-dir" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="btn btn--quiet btn--icon"
                    aria-label={s.nextStepAria}
                    disabled={drillTimer.stepIndex >= activeExercise.steps.length - 1}
                    onClick={() =>
                      setDrillTimer((prev) => ({
                        ...prev,
                        stepIndex: Math.min(activeExercise.steps.length - 1, prev.stepIndex + 1),
                        elapsedSec: 0,
                      }))
                    }
                  >
                    <ChevronRight size={16} className="icon-dir" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="drill-dock__cue">{activeStep.cue}</p>
              <p className="stat-cell__meta">
                {t(s.strainCheckPrefix, { text: activeExercise.watchFor })}
              </p>
            </div>
          )}

          <div className="drill-dock__footer">
            <span className="stat-cell__label">{s.quickCheckinLabel}</span>
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleQuickDrillLog('relaxed')}
              >
                <Check size={16} aria-hidden="true" />
                <span>{s.logRelaxed}</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleQuickDrillLog('neutral')}
              >
                <span>{s.logNeutral}</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleQuickDrillLog('tense')}
              >
                <span>{s.logTension}</span>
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
              {micStatus === 'interrupted' ? s.audioInterruptedTitle : s.micUnavailableTitle}
            </span>
            <span>{localizedMicMessage}</span>
          </div>
        </div>
      )}

      {saveError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            {saveError.showSaveTitle && (
              <span className="alert-banner__title">{s.recordingNotSavedTitle}</span>
            )}
            <span>{saveError.message}</span>
          </div>
        </div>
      )}

      {anchorError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">{s.anchorPlaybackErrorTitle}</span>
            <span>{anchorError}</span>
          </div>
        </div>
      )}

      {isListening && frame?.strainRisk && (
        <div className="alert-banner alert-banner--warn" role="status">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">{s.overfullTitle}</span>
            <span>{s.overfullBody}</span>
          </div>
        </div>
      )}

      {isListening && frame?.isVoiced && frame.weight.isBreathy && !frame.strainRisk && (
        <div className="alert-banner" role="status">
          <div className="alert-banner__body">
            <span className="alert-banner__title">{s.breathyTitle}</span>
            <span>{s.breathyBody}</span>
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
                ? s.openingMic
                : isListening
                  ? s.stopMic
                  : s.startMic}
            </span>
          </button>

          {!isRecording ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleStartRecording()}
            >
              <Circle size={16} aria-hidden="true" />
              <span>{s.recordTake}</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--secondary"
              aria-pressed="true"
              onClick={() => void handleStopRecording()}
            >
              <Square size={16} aria-hidden="true" />
              <span className="num">{t(s.stopRecording, { sec: recordElapsedSec })}</span>
            </button>
          )}

          <div className="tone-group">
            {onUpdateReferenceTone && (
              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={s.toneDownAria}
                disabled={targets.referenceToneHz <= 130}
                onClick={() => handleStepReferenceTone(-1)}
              >
                <Minus size={15} aria-hidden="true" />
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
                  ? s.stopTone
                  : t(s.toneLabel, {
                      note: refNote.noteName,
                      hz: Math.round(targets.referenceToneHz),
                    })}
              </span>
            </button>
            {onUpdateReferenceTone && (
              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={s.toneUpAria}
                disabled={targets.referenceToneHz >= 294}
                onClick={() => handleStepReferenceTone(1)}
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="studio-controls__right">
          <div
            className="mic-level"
            aria-label={t(s.inputLevelAria, {
              db: isListening && frame ? Math.round(frame.rmsDb) : -60,
            })}
          >
            <span>{s.inputLabel}</span>
            <div className="mic-level__track" aria-hidden="true">
              <div
                className="mic-level__fill"
                style={{ transform: `scaleX(${isListening ? rmsPercent : 0})` }}
              />
            </div>
            <span className="num ltr-num">
              {isListening && frame ? `${Math.round(frame.rmsDb)}\u00A0dB` : s.idle}
            </span>
          </div>
        </div>
      </div>

      {/* Pinned personal Studio Anchor / Goal clip bar for one-tap ear calibration */}
      {anchorTake && (
        <div className="anchor-bar" role="region" aria-label={s.anchorRegionAria}>
          <div className="alert-banner__body">
            <span className="alert-banner__title">
              {t(s.anchorClipTitle, { title: anchorTake.title })}
            </span>
            <span className="stat-cell__meta">{formatTakeSummaryLine(anchorTake, s, t)}</span>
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
              <span>{anchorPlaying ? s.stopAnchor : s.playAnchor}</span>
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--icon"
              aria-label={t(s.unpinAnchorAria, { title: anchorTake.title })}
              onClick={onUnpinAnchor}
            >
              <PinOff size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking Friendly First-Visit Quick-Start Guide (placed below controls so Start mic stays above the fold on mobile) */}
      {showOnboarding && !activeExercise && (
        <section className="welcome-band" aria-labelledby="welcome-heading">
          <div className="welcome-band__head">
            <div className="welcome-band__title-row">
              <Sparkles size={18} aria-hidden="true" />
              <h2 id="welcome-heading">{messages.onboarding.title}</h2>
            </div>
            {onDismissOnboarding && (
              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={messages.onboarding.dismiss}
                onClick={onDismissOnboarding}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <p className="welcome-band__sub">{messages.onboarding.subtitle}</p>

          <div className="welcome-steps">
            <div className="welcome-step">
              <strong>{messages.onboarding.step1Title}</strong>
              <p>{messages.onboarding.step1Body}</p>
            </div>
            <div className="welcome-step">
              <strong>{messages.onboarding.step2Title}</strong>
              <p>{messages.onboarding.step2Body}</p>
            </div>
            <div className="welcome-step">
              <strong>{messages.onboarding.step3Title}</strong>
              <p>{messages.onboarding.step3Body}</p>
            </div>
          </div>

          {onSelectPreset && (
            <div className="welcome-presets">
              <span className="stat-cell__label">{messages.onboarding.goalLabel}</span>
              <div className="toolbar-row" role="group" aria-label={messages.onboarding.goalLabel}>
                {localizedPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="filter-chip filter-chip--compact"
                    aria-pressed={targets.presetId === preset.id}
                    onClick={() => onSelectPreset(preset.id)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="toolbar-row">
            {onStartWarmup && (
              <button type="button" className="btn btn--secondary" onClick={onStartWarmup}>
                <Play size={16} aria-hidden="true" />
                <span>{messages.onboarding.startWarmup}</span>
              </button>
            )}
            {onDismissOnboarding && (
              <button type="button" className="btn btn--quiet" onClick={onDismissOnboarding}>
                {messages.onboarding.dismiss}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Main 2-column Signature Workspace */}
      <div className="studio-grid">
        <div>
          <FullnessMatrix
            frame={frame}
            trail={trail}
            targets={targets}
            isListening={isListening}
          />

          {/* Friendly Plain-Language Live Coaching Cue */}
          <div
            className={`coach-bar ${
              liveCoach.tone === 'ok'
                ? 'coach-bar--ok'
                : liveCoach.tone === 'warn'
                  ? 'coach-bar--warn'
                  : ''
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="coach-bar__label">{s.coachLabel}</span>
            <p className="coach-bar__text">{liveCoach.text}</p>
          </div>
        </div>

        <section className="readout-panel" aria-labelledby="readouts-heading">
          <div className="readout-panel__toolbar">
            <h2 id="readouts-heading" className="visually-hidden">
              {s.readoutsHeading}
            </h2>
            <button
              type="button"
              className="btn btn--quiet btn--compact"
              aria-expanded={showExplanations}
              onClick={() => setShowExplanations((v) => !v)}
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>{showExplanations ? s.explainMetricsHide : s.explainMetricsShow}</span>
            </button>
            <button
              type="button"
              className="btn btn--quiet btn--compact"
              aria-pressed={effectiveSimpleReadouts}
              onClick={() => {
                if (onToggleSimpleReadouts) {
                  onToggleSimpleReadouts();
                } else {
                  setLocalSimpleReadouts((v) => !v);
                }
              }}
            >
              <span>{effectiveSimpleReadouts ? s.detailedViewToggle : s.simpleViewToggle}</span>
            </button>
          </div>

          <div className="stat-grid">
            <div className="stat-cell">
              <span className="stat-cell__label">{s.pitchLabel}</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isVoiced && frame.pitch) ? 'stat-cell__value--idle' : ''}`}
              >
                <span className="ltr-num">{pitchValue}</span>
              </span>
              <span className="stat-cell__meta">{pitchMeta}</span>
              {showExplanations && <p className="stat-cell__explain">{s.pitchExplain}</p>}
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">{s.sizeLabel}</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isActive) ? 'stat-cell__value--idle' : ''}`}
              >
                <span className="ltr-num">{sizeValue}</span>
              </span>
              <span className="stat-cell__meta">{sizeMeta}</span>
              {showExplanations && <p className="stat-cell__explain">{s.sizeExplain}</p>}
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">{s.weightLabel}</span>
              <span
                className={`stat-cell__value ${!(isListening && frame?.isVoiced) ? 'stat-cell__value--idle' : ''}`}
              >
                <span className="ltr-num">{weightValue}</span>
              </span>
              <span className="stat-cell__meta">{weightMeta}</span>
              {showExplanations && <p className="stat-cell__explain">{s.weightExplain}</p>}
            </div>

            <div className="stat-cell">
              <span className="stat-cell__label">{s.intonationLabel}</span>
              <span
                className={`stat-cell__value ${!(isListening && frame && frame.intonationSemitones > 0.1) ? 'stat-cell__value--idle' : ''}`}
              >
                <span className="ltr-num">{intonationValue}</span>
              </span>
              <span className="stat-cell__meta">{intonationMeta}</span>
              {showExplanations && <p className="stat-cell__explain">{s.intonationExplain}</p>}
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

      {/* Instant playback strip + friendly feedback + quick pin + throat comfort log */}
      {lastTake && lastTakeUrl && (
        <div className="audio-bar" role="region" aria-label={s.latestTakeAria}>
          <div className="audio-bar__meta">
            <strong>{t(s.savedLocally, { title: lastTake.title })}</strong>
            <div className="stat-cell__meta">{formatTakeSummaryLine(lastTake, s, t)}</div>
            {lastTakeFeedback && <div className="stat-cell__meta">{lastTakeFeedback}</div>}
            <div className="feeling-row" role="group" aria-label={s.throatComfortAria}>
              <span className="stat-cell__label">{s.throatFeelLabel}</span>
              {(['relaxed', 'neutral', 'tense'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  className="filter-chip filter-chip--compact"
                  aria-pressed={lastTake.feeling === level}
                  onClick={() => void handleSelectLastTakeFeeling(level)}
                >
                  {level === 'relaxed'
                    ? s.feelingRelaxed
                    : level === 'neutral'
                      ? s.feelingNeutral
                      : s.feelingTense}
                </button>
              ))}
            </div>
            {lastTake.feeling === 'tense' && (
              <div className="stat-cell__meta">{s.feltTenseAdvice}</div>
            )}
          </div>
          <audio
            ref={lastTakeAudioRef}
            controls
            src={lastTakeUrl}
            preload="metadata"
            onPlay={() => {
              if (tonePlaying || tonePreviewActiveRef.current) {
                engineRef.current?.stopReferenceTone();
                tonePreviewActiveRef.current = false;
                setTonePlaying(false);
              }
              if (anchorAudioRef.current && !anchorAudioRef.current.paused) {
                anchorAudioRef.current.pause();
                setAnchorPlaying(false);
              }
            }}
          />
          <div className="toolbar-row">
            {onPinTakeAsAnchor && (
              <button
                type="button"
                className="btn btn--quiet"
                aria-pressed={isLastTakePinned}
                onClick={() => onPinTakeAsAnchor(lastTake.id)}
              >
                <Pin size={15} aria-hidden="true" />
                <span>{isLastTakePinned ? s.pinnedAsAnchor : s.pinAsAnchor}</span>
              </button>
            )}
            <button type="button" className="btn btn--quiet" onClick={onGoToJournal}>
              {s.reviewInJournal}
            </button>
            {onDeleteTake && (
              <button
                type="button"
                className="btn btn--quiet"
                aria-label={t(s.discardTakeAria, { title: lastTake.title })}
                onClick={() => void handleDiscardLastTake()}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{s.discardTake}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {!lastTake && discardedTake && (
        <div className="undo-bar" role="status">
          <span>{t(s.discardedNotice, { title: discardedTake.title })}</span>
          {onRestoreTake && (
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => void handleUndoDiscardLastTake()}
            >
              {s.undoDiscard}
            </button>
          )}
        </div>
      )}

      {/* Practice Reading Prompt Strip (with prompt counter, text size toggle & inline custom script) */}
      <section className="prompt-strip" aria-labelledby="prompt-heading">
        <div className="prompt-strip__head">
          <div className="prompt-strip__title-wrap">
            <h2 id="prompt-heading">{currentPrompt.label}</h2>
            <span className="stat-cell__meta num ltr-num">
              {t(s.promptCounter, { current: safePromptIndex + 1, total: prompts.length })}
            </span>
          </div>
          <div className="toolbar-row">
            <button
              type="button"
              className="btn btn--quiet btn--compact"
              aria-pressed={effectiveLargePrompt}
              onClick={() => {
                if (onToggleLargePromptText) {
                  onToggleLargePromptText();
                } else {
                  setLocalLargePrompt((v) => !v);
                }
              }}
            >
              <Type size={15} aria-hidden="true" />
              <span>{effectiveLargePrompt ? s.normalTextLabel : s.largeTextLabel}</span>
            </button>
            {onUpdateCustomPrompt && (
              <button
                type="button"
                className="btn btn--quiet btn--compact"
                aria-expanded={editingCustomScript}
                onClick={() => {
                  setCustomScriptDraft(customPrompt);
                  setEditingCustomScript((v) => !v);
                }}
              >
                <Pencil size={15} aria-hidden="true" />
                <span>{s.editCustomScript}</span>
              </button>
            )}
            <span className="prompt-nav-group">
              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={s.prevPromptAria}
                onClick={() => setPromptIndex((i) => (i - 1 + prompts.length) % prompts.length)}
              >
                <ChevronLeft size={18} className="icon-dir" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={s.nextPromptAria}
                onClick={() => setPromptIndex((i) => (i + 1) % prompts.length)}
              >
                <ChevronRight size={18} className="icon-dir" aria-hidden="true" />
              </button>
            </span>
          </div>
        </div>

        {editingCustomScript && onUpdateCustomPrompt ? (
          <div className="prompt-custom-editor">
            <textarea
              className="field__textarea"
              value={customScriptDraft}
              placeholder={s.customScriptPlaceholder}
              aria-label={s.editCustomScript}
              onChange={(e) => setCustomScriptDraft(e.target.value)}
            />
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  onUpdateCustomPrompt(customScriptDraft);
                  setEditingCustomScript(false);
                  if (customScriptDraft.trim()) {
                    setPromptIndex(activeExercise ? 1 : 0);
                  }
                }}
              >
                {s.saveCustomScript}
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => setEditingCustomScript(false)}
              >
                {s.cancelCustomScript}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p
              className={`prompt-strip__text ${effectiveLargePrompt ? 'prompt-strip__text--large' : ''}`}
            >
              {currentPrompt.text}
            </p>
            <p className="prompt-strip__focus">
              {t(s.focusPrefix, { focus: currentPrompt.focus })}
            </p>
          </>
        )}
      </section>
    </div>
  );
}
