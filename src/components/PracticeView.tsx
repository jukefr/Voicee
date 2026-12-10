import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronRight, Mic, Pause, Play, RotateCcw } from 'lucide-react';
import type { PracticeLogEntry } from '../audio/types';
import {
  CATEGORY_LABELS,
  EXERCISES,
  PRACTICE_ROUTINES,
  getRoutineDurationSec,
  getRoutineExercises,
  type ExerciseCategory,
  type VoiceExercise,
} from '../data/exercises';
import { triggerLightHaptic } from '../native/capacitor';

interface PracticeViewProps {
  selectedCategory: ExerciseCategory | 'all';
  onSelectCategory: (cat: ExerciseCategory | 'all') => void;
  practiceLogs: PracticeLogEntry[];
  onLogComplete: (entry: PracticeLogEntry) => Promise<void>;
  onLaunchInStudio: (exercise: VoiceExercise, routineId?: string | null) => void;
}

const CATEGORIES: Array<ExerciseCategory | 'all'> = [
  'all',
  'warmup',
  'weight',
  'size',
  'fullness',
  'prosody',
  'integration',
];

const DAILY_REST_REMINDER_SECONDS = 20 * 60;

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function isSameLocalDay(timestampMs: number, reference: Date): boolean {
  const d = new Date(timestampMs);
  return (
    d.getFullYear() === reference.getFullYear() &&
    d.getMonth() === reference.getMonth() &&
    d.getDate() === reference.getDate()
  );
}

function formatTodayLogged(todaySeconds: number, todayCount: number): string {
  if (todayCount === 0 || todaySeconds <= 0) {
    return '0 min logged today';
  }
  const drillLabel = todayCount === 1 ? '1 drill' : `${todayCount} drills`;
  if (todaySeconds < 60) {
    return `Under 1 min logged today (${drillLabel})`;
  }
  const mins = Math.round(todaySeconds / 60);
  return `${mins} min logged today (${drillLabel})`;
}

export function PracticeView({
  selectedCategory,
  onSelectCategory,
  practiceLogs,
  onLogComplete,
  onLaunchInStudio,
}: PracticeViewProps) {
  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);

  const activeRoutine = useMemo(
    () => PRACTICE_ROUTINES.find((r) => r.id === selectedRoutineId) ?? null,
    [selectedRoutineId]
  );

  const routineExercises = useMemo(
    () => (activeRoutine ? getRoutineExercises(activeRoutine) : []),
    [activeRoutine]
  );

  const filteredExercises = useMemo(
    () =>
      selectedCategory === 'all'
        ? EXERCISES
        : EXERCISES.filter((ex) => ex.category === selectedCategory),
    [selectedCategory]
  );

  const [selectedId, setSelectedId] = useState<string>(EXERCISES[0].id);
  const activeExercise =
    filteredExercises.find((ex) => ex.id === selectedId) ?? filteredExercises[0] ?? EXERCISES[0];

  const [prevExerciseId, setPrevExerciseId] = useState<string>(activeExercise.id);
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [tensionNotice, setTensionNotice] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const prevStepRef = useRef<number>(0);

  // Reset timer state synchronously when switching drills (avoids cascading effect renders)
  if (activeExercise.id !== prevExerciseId) {
    setPrevExerciseId(activeExercise.id);
    setRunning(false);
    setElapsedSec(0);
    setTensionNotice(false);
    setSavedNotice('');
  }

  useEffect(() => {
    prevStepRef.current = 0;
  }, [activeExercise.id]);

  // Step boundaries for current drill (pure accumulation, zero closure mutation)
  const stepBounds = useMemo(() => {
    const bounds: Array<{ cue: string; durationSec: number; start: number; end: number }> = [];
    let cursor = 0;
    for (const step of activeExercise.steps) {
      const start = cursor;
      cursor += step.durationSec;
      bounds.push({ ...step, start, end: cursor });
    }
    return bounds;
  }, [activeExercise]);

  const totalSec =
    stepBounds.length > 0 ? stepBounds[stepBounds.length - 1].end : activeExercise.durationSec;

  const currentStepIndex = useMemo(() => {
    const idx = stepBounds.findIndex((s) => elapsedSec >= s.start && elapsedSec < s.end);
    return idx === -1 ? Math.max(0, stepBounds.length - 1) : idx;
  }, [stepBounds, elapsedSec]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = Math.min(prev + 1, totalSec);
        if (next >= totalSec) {
          setRunning(false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, totalSec]);

  // Haptic feedback at step boundaries and drill completion
  useEffect(() => {
    if (elapsedSec > 0 && elapsedSec >= totalSec) {
      void triggerLightHaptic();
      return;
    }
    if (running && currentStepIndex !== prevStepRef.current) {
      prevStepRef.current = currentStepIndex;
      if (elapsedSec > 0) {
        void triggerLightHaptic();
      }
    }
  }, [elapsedSec, running, totalSec, currentStepIndex]);

  const completionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of practiceLogs) {
      counts.set(entry.exerciseId, (counts.get(entry.exerciseId) ?? 0) + 1);
    }
    return counts;
  }, [practiceLogs]);

  // Real today's logged practice totals derived strictly from stored PracticeLogEntry records
  const todayStats = useMemo(() => {
    const now = new Date();
    let totalSeconds = 0;
    let count = 0;
    let tenseCount = 0;
    const completedIds = new Set<string>();
    for (const entry of practiceLogs) {
      if (isSameLocalDay(entry.completedAt, now)) {
        totalSeconds += Math.max(0, entry.durationSec);
        count++;
        completedIds.add(entry.exerciseId);
        if (entry.feeling === 'tense') {
          tenseCount++;
        }
      }
    }
    return { totalSeconds, count, tenseCount, completedIds };
  }, [practiceLogs]);

  const activeRoutineIndex = activeRoutine
    ? routineExercises.findIndex((ex) => ex.id === activeExercise.id)
    : -1;
  const nextRoutineExercise =
    activeRoutineIndex >= 0 && activeRoutineIndex + 1 < routineExercises.length
      ? routineExercises[activeRoutineIndex + 1]
      : null;

  const handleSelectRoutine = (routineId: string) => {
    void triggerLightHaptic();
    if (selectedRoutineId === routineId) {
      setSelectedRoutineId(null);
      return;
    }
    const routine = PRACTICE_ROUTINES.find((r) => r.id === routineId);
    if (!routine) return;
    setSelectedRoutineId(routineId);
    if (selectedCategory !== 'all') {
      onSelectCategory('all');
    }
    const items = getRoutineExercises(routine);
    const firstPending = items.find((ex) => !todayStats.completedIds.has(ex.id)) ?? items[0];
    if (firstPending) {
      setSelectedId(firstPending.id);
    }
  };

  const handleLog = async (feeling: 'relaxed' | 'neutral' | 'tense') => {
    void triggerLightHaptic();
    const entry: PracticeLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: activeExercise.id,
      completedAt: Date.now(),
      durationSec: Math.max(elapsedSec, 15),
      feeling,
    };
    try {
      await onLogComplete(entry);
      setTensionNotice(feeling === 'tense');
      setSavedNotice(
        feeling === 'tense'
          ? 'Logged. Stop drilling for now, sip water, and do a gentle silent-laugh release before speaking again.'
          : 'Session logged to your local device history.'
      );
    } catch {
      setTensionNotice(true);
      setSavedNotice('Could not save this practice session to local storage.');
    }
  };

  const needsVocalRestReminder =
    todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS || todayStats.tenseCount > 0;
  const todayMinutes = Math.round(todayStats.totalSeconds / 60);

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>Guided practice drills</h1>
          <p className="view-head__sub">
            Short, structured sessions across SOVT warmup, vocal weight, vocal size, fullness, and prosody.
          </p>
        </div>

        <div className="practice-today num" role="status" aria-live="polite">
          {formatTodayLogged(todayStats.totalSeconds, todayStats.count)}
        </div>
      </header>

      {/* Truthful vocal-rest reminder based purely on real logged practice today */}
      {needsVocalRestReminder && (
        <div className="alert-banner alert-banner--warn" role="status">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">Vocal rest reminder</span>
            <span>
              {todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS && todayStats.tenseCount > 0
                ? `You have logged ${todayMinutes} minutes and throat tension today. Pause active drilling, hydrate, and rest your voice before continuing.`
                : todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS
                  ? `You have logged ${todayMinutes} minutes of practice today. Short 5 to 15 minute blocks protect vocal fold endurance; hydrate and rest before doing more.`
                  : 'You logged throat tension earlier today. Keep remaining work to gentle SOVT warmups or rest your voice and hydrate.'}
            </span>
          </div>
        </div>
      )}

      {/* Structured Daily Practice Routines */}
      <section className="routine-band" aria-labelledby="routines-heading">
        <div className="routine-band__head">
          <h2 id="routines-heading">Daily practice routines</h2>
          {activeRoutine && (
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => setSelectedRoutineId(null)}
            >
              Close routine
            </button>
          )}
        </div>

        <div className="routine-grid" role="group" aria-label="Choose a guided daily routine">
          {PRACTICE_ROUTINES.map((routine) => {
            const isSelected = routine.id === selectedRoutineId;
            const totalMin = Math.round(getRoutineDurationSec(routine) / 60);
            const doneToday = routine.exerciseIds.filter((id) =>
              todayStats.completedIds.has(id)
            ).length;
            return (
              <button
                key={routine.id}
                type="button"
                className="routine-btn"
                aria-pressed={isSelected}
                onClick={() => handleSelectRoutine(routine.id)}
              >
                <span className="routine-btn__title">{routine.title}</span>
                <span className="routine-btn__meta num">
                  {routine.exerciseIds.length} drills ({totalMin} min)
                  {doneToday > 0 ? `, ${doneToday} done` : ''}
                </span>
              </button>
            );
          })}
        </div>

        {activeRoutine && routineExercises.length > 0 && (
          <>
            <p className="routine-focus">{activeRoutine.focus}</p>
            <ol className="routine-steps" aria-label={`${activeRoutine.title} drill order`}>
              {routineExercises.map((ex, idx) => {
                const isCurrent = ex.id === activeExercise.id;
                const isDoneToday = todayStats.completedIds.has(ex.id);
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      className="routine-step-btn"
                      aria-current={isCurrent ? 'step' : undefined}
                      onClick={() => {
                        if (selectedCategory !== 'all') onSelectCategory('all');
                        setSelectedId(ex.id);
                      }}
                    >
                      <span className="num">{idx + 1}.</span>
                      <span>{ex.title}</span>
                      {isDoneToday && (
                        <span className="routine-step-btn__done" aria-label="Completed today">
                          <Check size={14} aria-hidden="true" />
                          <span>Done</span>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>

      {/* URL-synced category filter bar */}
      <div className="filter-bar" role="group" aria-label="Filter drills by training pillar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className="filter-chip"
            aria-pressed={selectedCategory === cat}
            onClick={() => onSelectCategory(cat)}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="practice-layout">
        {/* Left: Ruled exercise listing */}
        <section className="ruled-list" aria-label="Exercise list">
          {filteredExercises.map((ex) => {
            const count = completionCounts.get(ex.id) ?? 0;
            const isSelected = ex.id === activeExercise.id;
            return (
              <button
                key={ex.id}
                type="button"
                className="drill-row"
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => setSelectedId(ex.id)}
              >
                <span className="drill-row__title">{ex.title}</span>
                <span className="drill-row__meta">
                  <span>{CATEGORY_LABELS[ex.category]}</span>
                  <span className="num">{formatClock(ex.durationSec)}</span>
                  {count > 0 && <span className="num">{count}x</span>}
                </span>
              </button>
            );
          })}
        </section>

        {/* Right: Inline Guided Drill Runner */}
        <section className="runner-panel" aria-labelledby="runner-title">
          <div className="runner-panel__head">
            <h2 id="runner-title">{activeExercise.title}</h2>
            <div className="runner-meta">
              <span>{CATEGORY_LABELS[activeExercise.category]}</span>
              <span>{activeExercise.level}</span>
              <span>
                {activeExercise.mode === 'whisper' ? 'Whisper resonance mode' : 'Voiced speech mode'}
              </span>
            </div>
            <p>{activeExercise.goal}</p>
          </div>

          <div className="runner-timer">
            <div>
              <div className="stat-cell__label">Guided pace timer</div>
              <div className="runner-timer__clock" aria-live="off">
                {formatClock(elapsedSec)} / {formatClock(totalSec)}
              </div>
            </div>
            <div className="runner-timer__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  void triggerLightHaptic();
                  if (elapsedSec >= totalSec) setElapsedSec(0);
                  setRunning((r) => !r);
                }}
              >
                {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                <span>
                  {running ? 'Pause' : elapsedSec > 0 && elapsedSec < totalSec ? 'Resume' : 'Start timer'}
                </span>
              </button>

              <button
                type="button"
                className="btn btn--quiet"
                disabled={elapsedSec === 0 && !running}
                onClick={() => {
                  setRunning(false);
                  setElapsedSec(0);
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => onLaunchInStudio(activeExercise, activeRoutine?.id ?? null)}
              >
                <Mic size={16} aria-hidden="true" />
                <span>Open in Studio</span>
              </button>
            </div>
          </div>

          <ol className="step-list" aria-label="Drill steps">
            {stepBounds.map((step, idx) => {
              const isCurrent = running && idx === currentStepIndex;
              return (
                <li
                  key={step.cue}
                  className={`step-list__item ${isCurrent ? 'step-list__item--active' : ''}`}
                >
                  <span className="step-list__num">{idx + 1}</span>
                  <span>{step.cue}</span>
                  <span className="step-list__sec">{step.durationSec}s</span>
                </li>
              );
            })}
          </ol>

          <div className="runner-note">
            <div>
              <h3>Practice cue</h3>
              <p>{activeExercise.samplePrompt}</p>
            </div>
            <div>
              <h3>Why this works</h3>
              <p>{activeExercise.science}</p>
            </div>
            <div>
              <h3>Strain check</h3>
              <p>{activeExercise.watchFor}</p>
            </div>
          </div>

          <div className="runner-checkin">
            <h3>How did your throat feel after this drill?</h3>
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleLog('relaxed')}
              >
                <Check size={16} aria-hidden="true" />
                <span>Relaxed</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleLog('neutral')}
              >
                <span>Neutral</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleLog('tense')}
              >
                <span>Felt tension</span>
              </button>
              {nextRoutineExercise && (
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => setSelectedId(nextRoutineExercise.id)}
                >
                  <span>Next in routine</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>

            {savedNotice && (
              <div
                className={`alert-banner ${tensionNotice ? 'alert-banner--warn' : 'alert-banner--ok'}`}
                role="status"
              >
                <div className="alert-banner__body">
                  <span>{savedNotice}</span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
