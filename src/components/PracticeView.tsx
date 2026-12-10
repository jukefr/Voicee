import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, ChevronRight, Mic, Pause, Play, RotateCcw } from 'lucide-react';
import type { PracticeLogEntry } from '../audio/types';
import {
  getRoutineDurationSec,
  type ExerciseCategory,
  type VoiceExercise,
} from '../data/exercises';
import {
  getLocalizedExercises,
  getLocalizedRoutineExercises,
  getLocalizedRoutines,
  useI18n,
  type TranslationMessages,
} from '../i18n/index';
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

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isSameLocalDay(timestampMs: number, reference: Date): boolean {
  const d = new Date(timestampMs);
  return (
    d.getFullYear() === reference.getFullYear() &&
    d.getMonth() === reference.getMonth() &&
    d.getDate() === reference.getDate()
  );
}

/**
 * Counts real consecutive local days with at least one logged drill, ending today or yesterday.
 */
function computeStreakDays(logs: PracticeLogEntry[], now: Date): number {
  if (logs.length === 0) return 0;
  const days = new Set<string>();
  for (const entry of logs) {
    days.add(localDayKey(new Date(entry.completedAt)));
  }
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(localDayKey(cursor))) return 0;
  }
  let streak = 0;
  while (days.has(localDayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function formatTodayLogged(
  todaySeconds: number,
  todayCount: number,
  p: TranslationMessages['practice'],
  t: (template: string, params?: Record<string, string | number>) => string
): string {
  if (todayCount === 0 || todaySeconds <= 0) {
    return p.todayNone;
  }
  const drills =
    todayCount === 1 ? p.drillSingular : t(p.drillPlural, { count: todayCount });
  if (todaySeconds < 60) {
    return t(p.todayUnderMin, { drills });
  }
  const mins = Math.round(todaySeconds / 60);
  return t(p.todayMins, { mins, drills });
}

export function PracticeView({
  selectedCategory,
  onSelectCategory,
  practiceLogs,
  onLogComplete,
  onLaunchInStudio,
}: PracticeViewProps) {
  const { messages, t } = useI18n();
  const p = messages.practice;

  const localizedExercises = useMemo(() => getLocalizedExercises(messages), [messages]);
  const localizedRoutines = useMemo(() => getLocalizedRoutines(messages), [messages]);

  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(null);

  const activeRoutine = useMemo(
    () => localizedRoutines.find((r) => r.id === selectedRoutineId) ?? null,
    [localizedRoutines, selectedRoutineId]
  );

  const routineExercises = useMemo(
    () => (activeRoutine ? getLocalizedRoutineExercises(activeRoutine, messages) : []),
    [activeRoutine, messages]
  );

  const filteredExercises = useMemo(
    () =>
      selectedCategory === 'all'
        ? localizedExercises
        : localizedExercises.filter((ex) => ex.category === selectedCategory),
    [localizedExercises, selectedCategory]
  );

  const [selectedId, setSelectedId] = useState<string>(localizedExercises[0].id);
  const activeExercise =
    filteredExercises.find((ex) => ex.id === selectedId) ??
    filteredExercises[0] ??
    localizedExercises[0];

  const [prevExerciseId, setPrevExerciseId] = useState<string>(activeExercise.id);
  const [timer, setTimer] = useState<{ running: boolean; elapsedSec: number; engaged: boolean }>({
    running: false,
    elapsedSec: 0,
    engaged: false,
  });
  const { running, elapsedSec, engaged } = timer;
  const [tensionNotice, setTensionNotice] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const prevStepRef = useRef<number>(0);

  // Reset timer state synchronously when switching drills (avoids cascading effect renders)
  if (activeExercise.id !== prevExerciseId) {
    setPrevExerciseId(activeExercise.id);
    setTimer({ running: false, elapsedSec: 0, engaged: false });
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
      setTimer((prev) => {
        if (!prev.running) return prev;
        const next = Math.min(prev.elapsedSec + 1, totalSec);
        return {
          elapsedSec: next,
          running: next < totalSec,
          engaged: true,
        };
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

  // Real today's logged practice totals + 7-day consistency derived strictly from stored PracticeLogEntry records
  const todayStats = useMemo(() => {
    const now = new Date();
    const weekCutoffMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
    let totalSeconds = 0;
    let count = 0;
    let tenseCount = 0;
    let weekCount = 0;
    const completedIds = new Set<string>();
    for (const entry of practiceLogs) {
      if (entry.completedAt >= weekCutoffMs) {
        weekCount++;
      }
      if (isSameLocalDay(entry.completedAt, now)) {
        totalSeconds += Math.max(0, entry.durationSec);
        count++;
        completedIds.add(entry.exerciseId);
        if (entry.feeling === 'tense') {
          tenseCount++;
        }
      }
    }
    const streakDays = computeStreakDays(practiceLogs, now);
    return { totalSeconds, count, tenseCount, weekCount, streakDays, completedIds };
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
    const routine = localizedRoutines.find((r) => r.id === routineId);
    if (!routine) return;
    setSelectedRoutineId(routineId);
    if (selectedCategory !== 'all') {
      onSelectCategory('all');
    }
    const items = getLocalizedRoutineExercises(routine, messages);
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
      setSavedNotice(feeling === 'tense' ? p.loggedTenseNotice : p.loggedOkNotice);
    } catch {
      setTensionNotice(true);
      setSavedNotice(p.logErrorNotice);
    }
  };

  const needsVocalRestReminder =
    todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS || todayStats.tenseCount > 0;
  const todayMinutes = Math.round(todayStats.totalSeconds / 60);

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>{p.heading}</h1>
          <p className="view-head__sub">{p.sub}</p>
        </div>

        <div className="practice-summary-pills">
          <div className="practice-today num" role="status" aria-live="polite">
            {formatTodayLogged(todayStats.totalSeconds, todayStats.count, p, t)}
          </div>
          {todayStats.streakDays >= 2 && (
            <div className="practice-today practice-today--accent num">
              {t(p.streakDays, { days: todayStats.streakDays })}
            </div>
          )}
          {todayStats.weekCount > 0 && (
            <div className="practice-today num">
              {t(p.weekSessions, { count: todayStats.weekCount })}
            </div>
          )}
        </div>
      </header>

      {/* Truthful vocal-rest reminder based purely on real logged practice today */}
      {needsVocalRestReminder && (
        <div className="alert-banner alert-banner--warn" role="status">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">{p.restReminderTitle}</span>
            <span>
              {todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS && todayStats.tenseCount > 0
                ? t(p.restBoth, { mins: todayMinutes })
                : todayStats.totalSeconds >= DAILY_REST_REMINDER_SECONDS
                  ? t(p.restTime, { mins: todayMinutes })
                  : p.restTense}
            </span>
          </div>
        </div>
      )}

      {/* Structured Daily Practice Routines */}
      <section className="routine-band" aria-labelledby="routines-heading">
        <div className="routine-band__head">
          <h2 id="routines-heading">{p.routinesHeading}</h2>
          {activeRoutine && (
            <div className="toolbar-row">
              {routineExercises[0] && (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() =>
                    onLaunchInStudio(
                      routineExercises.find((ex) => ex.id === activeExercise.id) ??
                        routineExercises[0],
                      activeRoutine.id
                    )
                  }
                >
                  <Mic size={15} aria-hidden="true" />
                  <span>{p.launchRoutineInStudio}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => setSelectedRoutineId(null)}
              >
                {p.closeRoutine}
              </button>
            </div>
          )}
        </div>

        <div className="routine-grid" role="group" aria-label={p.chooseRoutineAria}>
          {localizedRoutines.map((routine) => {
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
                  {t(p.routineMeta, { count: routine.exerciseIds.length, mins: totalMin })}
                  {doneToday > 0 ? t(p.routineDoneSuffix, { done: doneToday }) : ''}
                </span>
              </button>
            );
          })}
        </div>

        {activeRoutine && routineExercises.length > 0 && (
          <>
            <p className="routine-focus">{activeRoutine.focus}</p>
            <ol
              className="routine-steps"
              aria-label={t(p.routineOrderAria, { title: activeRoutine.title })}
            >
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
                        <span className="routine-step-btn__done" aria-label={p.routineDoneAria}>
                          <Check size={14} aria-hidden="true" />
                          <span>{p.routineDoneLabel}</span>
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
      <div className="filter-bar" role="group" aria-label={p.filterAria}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className="filter-chip"
            aria-pressed={selectedCategory === cat}
            onClick={() => onSelectCategory(cat)}
          >
            {p.categories[cat]}
          </button>
        ))}
      </div>

      <div className="practice-layout">
        {/* Left: Ruled exercise listing */}
        <section className="ruled-list" aria-label={p.exerciseListAria}>
          {filteredExercises.map((ex) => {
            const count = completionCounts.get(ex.id) ?? 0;
            const isSelected = ex.id === activeExercise.id;
            const showStarterTag = practiceLogs.length === 0 && ex.id === 'sovt-lip-trill';
            return (
              <button
                key={ex.id}
                type="button"
                className="drill-row"
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => setSelectedId(ex.id)}
              >
                <span className="drill-row__title-wrap">
                  <span className="drill-row__title">{ex.title}</span>
                  {showStarterTag && (
                    <span className="take-badge">{p.recommendedBadge}</span>
                  )}
                </span>
                <span className="drill-row__meta">
                  <span>{p.categories[ex.category]}</span>
                  <span className="num ltr-num">{formatClock(ex.durationSec)}</span>
                  {count > 0 && <span className="num ltr-num">{count}×</span>}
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
              <span>{p.categories[activeExercise.category]}</span>
              <span>{p.levels[activeExercise.level]}</span>
              <span>{p.modeLabel[activeExercise.mode]}</span>
            </div>
            <p>{activeExercise.goal}</p>
          </div>

          <div className="runner-timer">
            <div>
              <div className="stat-cell__label">{p.paceTimerLabel}</div>
              <div className="runner-timer__clock ltr-num" aria-live="off">
                {formatClock(elapsedSec)} / {formatClock(totalSec)}
              </div>
            </div>
            <div className="runner-timer__actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  void triggerLightHaptic();
                  setTimer((prev) => ({
                    elapsedSec: prev.elapsedSec >= totalSec ? 0 : prev.elapsedSec,
                    running: !prev.running,
                    engaged: true,
                  }));
                }}
              >
                {running ? (
                  <Pause size={18} aria-hidden="true" />
                ) : (
                  <Play size={18} aria-hidden="true" />
                )}
                <span>
                  {running
                    ? p.pause
                    : elapsedSec > 0 && elapsedSec < totalSec
                      ? p.resume
                      : p.startTimer}
                </span>
              </button>

              <button
                type="button"
                className="btn btn--quiet"
                disabled={elapsedSec === 0 && !running && !engaged}
                onClick={() => setTimer({ running: false, elapsedSec: 0, engaged: false })}
              >
                <RotateCcw size={16} aria-hidden="true" />
                <span>{p.reset}</span>
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => onLaunchInStudio(activeExercise, activeRoutine?.id ?? null)}
              >
                <Mic size={16} aria-hidden="true" />
                <span>{p.openInStudio}</span>
              </button>
            </div>
          </div>

          <p className="step-list__hint">{p.jumpStepHint}</p>
          <ol className="step-list" aria-label={p.stepsAria}>
            {stepBounds.map((step, idx) => {
              const isCurrent = (running || elapsedSec > 0 || engaged) && idx === currentStepIndex;
              return (
                <li key={`${activeExercise.id}-step-${idx}`}>
                  <button
                    type="button"
                    className={`step-list__item step-list__btn ${isCurrent ? 'step-list__item--active' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => {
                      void triggerLightHaptic();
                      setTimer((prev) => ({ ...prev, elapsedSec: step.start, engaged: true }));
                    }}
                  >
                    <span className="step-list__num">{idx + 1}</span>
                    <span>{step.cue}</span>
                    <span className="step-list__sec">
                      {t(messages.journal.durationSecUnit, { sec: step.durationSec })}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="runner-note">
            <div>
              <h3>{p.practiceCue}</h3>
              <p>{activeExercise.samplePrompt}</p>
            </div>
            <div>
              <h3>{p.whyWorks}</h3>
              <p>{activeExercise.science}</p>
            </div>
            <div>
              <h3>{p.strainCheck}</h3>
              <p>{activeExercise.watchFor}</p>
            </div>
          </div>

          <div className="runner-checkin">
            <h3>{p.checkinHeading}</h3>
            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => void handleLog('relaxed')}
              >
                <Check size={16} aria-hidden="true" />
                <span>{p.relaxed}</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleLog('neutral')}
              >
                <span>{p.neutral}</span>
              </button>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => void handleLog('tense')}
              >
                <span>{p.feltTension}</span>
              </button>
              {nextRoutineExercise && (
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => setSelectedId(nextRoutineExercise.id)}
                >
                  <span>{p.nextInRoutine}</span>
                  <ChevronRight size={16} className="icon-dir" aria-hidden="true" />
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
