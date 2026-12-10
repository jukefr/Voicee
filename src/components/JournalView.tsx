import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  GitCompare,
  Mic,
  Pause,
  Pin,
  Play,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PracticeLogEntry, VoiceTake } from '../audio/types';
import { useI18n, type TranslationMessages } from '../i18n/index';
import { exportLocalFile } from '../native/exportFile';
import {
  exportLocalBackup,
  importLocalBackup,
  type BackupPayload,
} from '../storage/db';

interface JournalViewProps {
  takes: VoiceTake[];
  practiceLogs: PracticeLogEntry[];
  anchorTakeId: string | null;
  loading: boolean;
  loadError: string;
  onRetryLoad: () => void;
  onDeleteTake: (id: string) => Promise<void>;
  onRestoreTake: (take: VoiceTake, restoreAnchor?: boolean) => Promise<void>;
  onUpdateTakeNote: (take: VoiceTake, note: string, title?: string) => Promise<void>;
  onUpdateTakeFeeling: (take: VoiceTake, feeling: 'relaxed' | 'neutral' | 'tense') => Promise<void>;
  onToggleAnchorTake: (takeId: string) => void;
  onClearAll: () => Promise<void>;
  onImported: () => Promise<void>;
  onGoToStudio: () => void;
}

type TakeFilter = 'all' | 'voiced' | 'whisper' | 'relaxed' | 'pinned';

function formatDate(ts: number, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  }
}

function formatDelta(val: number, unit = ''): string {
  const rounded = Math.round(val);
  const sign = rounded > 0 ? '+' : '';
  return `\u2066${sign}${rounded}${unit}\u2069`;
}

function formatFeelingLabel(
  feeling: VoiceTake['feeling'],
  j: TranslationMessages['journal']
): string {
  if (feeling === 'relaxed') return j.throatRelaxed;
  if (feeling === 'neutral') return j.throatNeutral;
  if (feeling === 'tense') return j.throatTense;
  return '';
}

function isVoicedTakeWithVoice(take: VoiceTake): boolean {
  return (
    take.summary.mode !== 'whisper' &&
    take.summary.voicedRatio > 0 &&
    take.summary.medianPitchHz !== null
  );
}

function hasMeasuredSize(take: VoiceTake): boolean {
  if (take.summary.mode === 'whisper') {
    return take.summary.voicedRatio > 0;
  }
  return isVoicedTakeWithVoice(take);
}

interface MiniTrendProps {
  title: string;
  values: number[];
  yMin: number;
  yMax: number;
  unit: string;
  ariaLabel: string;
}

function MiniTrendChart({ title, values, yMin, yMax, unit, ariaLabel }: MiniTrendProps) {
  const w = 360;
  const h = 120;
  const padL = 48;
  const padR = 12;
  const padT = 12;
  const padB = 18;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const mapY = (v: number) => {
    const n = Math.max(0, Math.min(1, (v - yMin) / (yMax - yMin)));
    return padT + (1 - n) * plotH;
  };

  const points = values
    .map((v, idx) => {
      const x = padL + (values.length > 1 ? (idx / (values.length - 1)) * plotW : plotW / 2);
      const y = mapY(v);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const ticks = [yMin, Math.round((yMin + yMax) / 2), yMax];

  return (
    <div className="trend-card">
      <h3>{title}</h3>
      <svg
        className="contour-svg contour-svg--trend"
        direction="ltr"
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={ariaLabel}
      >
        {ticks.map((tVal) => {
          const y = mapY(tVal);
          return (
            <g key={tVal}>
              <line className="matrix-gridline" x1={padL} y1={y} x2={padL + plotW} y2={y} />
              <text className="contour-axis-text" x={padL - 6} y={y + 4} textAnchor="end">
                {tVal}
                {unit}
              </text>
            </g>
          );
        })}
        <polyline className="contour-line" points={points} />
      </svg>
    </div>
  );
}

export function JournalView({
  takes,
  practiceLogs,
  anchorTakeId,
  loading,
  loadError,
  onRetryLoad,
  onDeleteTake,
  onRestoreTake,
  onUpdateTakeNote,
  onUpdateTakeFeeling,
  onToggleAnchorTake,
  onClearAll,
  onImported,
  onGoToStudio,
}: JournalViewProps) {
  const { locale, meta, messages, t } = useI18n();
  const j = messages.journal;

  const [selectedAudioId, setSelectedAudioId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1>(1);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [showMoreTrends, setShowMoreTrends] = useState(false);

  // Search and quick filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<TakeFilter>('all');

  // Reversible delete with 7-second Undo bar
  const [pendingUndoTake, setPendingUndoTake] = useState<VoiceTake | null>(null);
  const pendingUndoWasAnchorRef = useRef(false);
  const undoTimerRef = useRef<number | null>(null);

  // Irreversible clear-all confirmation
  const [showClearBox, setShowClearBox] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState('');
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const stopAndClearAudio = () => {
    const audio = audioElRef.current;
    if (audio) {
      audio.pause();
      if (audio.getAttribute('src')) {
        audio.removeAttribute('src');
        audio.load();
      }
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setSelectedAudioId(null);
    setPlayingId(null);
  };

  // Unmount-only cleanup so playing audio never cancels an active undo timer
  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, selectedAudioId]);

  const handlePlayToggle = (take: VoiceTake) => {
    const audio = audioElRef.current;
    if (!audio) return;
    setBackupError('');

    if (playingId === take.id) {
      audio.pause();
      setPlayingId(null);
      return;
    }

    // Load and trigger play() synchronously inside the user click gesture (required by iOS Safari & WKWebView)
    if (selectedAudioId !== take.id || !audioUrlRef.current) {
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(new Blob([take.wavBuffer], { type: 'audio/wav' }));
      audioUrlRef.current = nextUrl;
      audio.src = nextUrl;
      audio.load();
      setSelectedAudioId(take.id);
    }

    audio.playbackRate = playbackRate;
    setPlayingId(take.id);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setPlayingId(null);
        setBackupError(j.playbackError);
      });
    }
  };

  const handleDownloadWav = async (take: VoiceTake) => {
    setBackupError('');
    setBackupMessage('');
    const filename = `voicee-${new Date(take.createdAt).toISOString().slice(0, 10)}-${take.id.slice(-4)}.wav`;
    try {
      const outcome = await exportLocalFile(take.wavBuffer, filename, 'audio/wav');
      setBackupMessage(
        outcome === 'shared'
          ? t(j.wavShared, { filename })
          : t(j.wavSaved, { filename })
      );
    } catch {
      setBackupError(j.wavExportError);
    }
  };

  const handleDeleteWithUndo = async (take: VoiceTake) => {
    if (selectedAudioId === take.id) {
      stopAndClearAudio();
    }
    if (editingNoteId === take.id) {
      setEditingNoteId(null);
    }
    const wasAnchor = anchorTakeId === take.id;
    setCompareIds((prev) => prev.filter((id) => id !== take.id));
    await onDeleteTake(take.id);
    pendingUndoWasAnchorRef.current = wasAnchor;
    setPendingUndoTake(take);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      undoTimerRef.current = null;
      pendingUndoWasAnchorRef.current = false;
      setPendingUndoTake(null);
    }, 7000);
  };

  const handleUndoDelete = async () => {
    if (!pendingUndoTake) return;
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const toRestore = pendingUndoTake;
    const restoreAnchor = pendingUndoWasAnchorRef.current;
    pendingUndoWasAnchorRef.current = false;
    setPendingUndoTake(null);
    await onRestoreTake(toRestore, restoreAnchor);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleExportBackup = async () => {
    setBackupError('');
    setBackupMessage('');
    try {
      const payload = await exportLocalBackup();
      const filename = `voicee-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const outcome = await exportLocalFile(
        JSON.stringify(payload),
        filename,
        'application/json'
      );
      setBackupMessage(
        outcome === 'shared'
          ? t(j.backupShared, {
              takes: payload.takes.length,
              logs: payload.practiceLogs.length,
            })
          : t(j.backupExported, {
              takes: payload.takes.length,
              logs: payload.practiceLogs.length,
            })
      );
    } catch {
      setBackupError(j.backupCreateError);
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError('');
    setBackupMessage('');
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      const result = await importLocalBackup(parsed, j.importedFallbackTitle);
      await onImported();
      setBackupMessage(t(j.backupImported, { takes: result.takes, logs: result.logs }));
    } catch {
      setBackupError(j.backupInvalidError);
    } finally {
      event.target.value = '';
    }
  };

  const compareTakes = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const a = takes.find((tItem) => tItem.id === compareIds[0]);
    const b = takes.find((tItem) => tItem.id === compareIds[1]);
    if (!a || !b) return null;
    return a.createdAt <= b.createdAt ? [a, b] : [b, a];
  }, [compareIds, takes]);

  const singleCompareTake = useMemo(() => {
    if (compareIds.length !== 1) return null;
    return takes.find((tItem) => tItem.id === compareIds[0]) ?? null;
  }, [compareIds, takes]);

  const chronologicalTakes = useMemo(
    () => [...takes].sort((a, b) => a.createdAt - b.createdAt),
    [takes]
  );
  const voicedChronological = useMemo(
    () => chronologicalTakes.filter((take) => isVoicedTakeWithVoice(take)),
    [chronologicalTakes]
  );

  const pitchTrend = useMemo(
    () =>
      voicedChronological
        .map((take) => take.summary.medianPitchHz)
        .filter((v): v is number => v !== null),
    [voicedChronological]
  );
  const fullnessTrend = useMemo(
    () => voicedChronological.map((take) => Math.round(take.summary.meanFullnessScore)),
    [voicedChronological]
  );
  const sizeTrend = useMemo(
    () => voicedChronological.map((take) => Math.round(take.summary.meanSizeScore)),
    [voicedChronological]
  );
  const weightTrend = useMemo(
    () => voicedChronological.map((take) => Math.round(take.summary.meanWeightScore)),
    [voicedChronological]
  );

  const progressSnapshot = useMemo(() => {
    if (voicedChronological.length < 2) return null;
    const first = voicedChronological[0];
    const latest = voicedChronological[voicedChronological.length - 1];
    return {
      first,
      latest,
      count: voicedChronological.length,
      pitchDelta: (latest.summary.medianPitchHz ?? 0) - (first.summary.medianPitchHz ?? 0),
      sizeDelta: latest.summary.meanSizeScore - first.summary.meanSizeScore,
      weightDelta: latest.summary.meanWeightScore - first.summary.meanWeightScore,
      fullnessDelta: latest.summary.meanFullnessScore - first.summary.meanFullnessScore,
    };
  }, [voicedChronological]);

  const filteredTakes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return takes.filter((take) => {
      if (activeFilter === 'voiced' && take.summary.mode === 'whisper') return false;
      if (activeFilter === 'whisper' && take.summary.mode !== 'whisper') return false;
      if (activeFilter === 'relaxed' && take.feeling !== 'relaxed') return false;
      if (activeFilter === 'pinned' && take.id !== anchorTakeId) return false;
      if (q) {
        const hay = `${take.title} ${take.note} ${take.promptText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [takes, searchQuery, activeFilter, anchorTakeId]);

  const selectedAudioTake = takes.find((take) => take.id === selectedAudioId) ?? null;
  const hasAnyLocalData = takes.length > 0 || practiceLogs.length > 0;

  const confirmWord = meta.deleteConfirmWord;
  const clearConfirmValid = (() => {
    const trimmed = clearConfirmText.trim();
    if (!trimmed) return false;
    return (
      trimmed.toUpperCase() === 'DELETE' ||
      trimmed.toLowerCase() === confirmWord.toLowerCase()
    );
  })();

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>{j.heading}</h1>
          <p className="view-head__sub">{j.sub}</p>
        </div>

        <div className="toolbar-row">
          <button type="button" className="btn btn--quiet" onClick={() => void handleExportBackup()}>
            <Download size={16} aria-hidden="true" />
            <span>{j.exportBackup}</span>
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            <span>{j.importBackup}</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            tabIndex={-1}
            aria-label={j.importAria}
            onChange={(e) => void handleImportFile(e)}
          />
        </div>
      </header>

      {backupMessage && (
        <div className="alert-banner alert-banner--ok" role="status">
          <div className="alert-banner__body">
            <span>{backupMessage}</span>
          </div>
        </div>
      )}

      {backupError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div className="alert-banner__body">
            <span>{backupError}</span>
          </div>
        </div>
      )}

      {pendingUndoTake && (
        <div className="undo-bar" role="status">
          <span>{t(j.undoRemoved, { title: pendingUndoTake.title })}</span>
          <button type="button" className="btn btn--quiet" onClick={() => void handleUndoDelete()}>
            {j.undoDelete}
          </button>
        </div>
      )}

      {/* Persistent audio element so iOS WKWebView play() runs synchronously inside the tap gesture */}
      <div
        className="audio-bar"
        role="region"
        aria-label={j.playbackAria}
        hidden={!selectedAudioTake}
      >
        <strong>
          {playingId ? j.playingPrefix : j.readyPrefix}
          {selectedAudioTake?.title ?? j.selectedFallback}
        </strong>
        <audio
          ref={audioElRef}
          controls
          onPlay={() => {
            if (selectedAudioId) setPlayingId(selectedAudioId);
          }}
          onPause={() => setPlayingId(null)}
          onEnded={() => setPlayingId(null)}
        />
        <div className="seg" role="group" aria-label={j.speedAria}>
          {([0.75, 1] as const).map((rate) => (
            <button
              key={rate}
              type="button"
              className="seg__btn seg__btn--compact num ltr-num"
              aria-pressed={playbackRate === rate}
              onClick={() => setPlaybackRate(rate)}
            >
              {rate}×
            </button>
          ))}
        </div>
      </div>

      {/* State 1: Loading skeleton */}
      {loading && (
        <div className="skeleton-list" aria-busy="true" aria-label={j.loadingAria}>
          <div className="skeleton-row" />
          <div className="skeleton-row" />
          <div className="skeleton-row" />
        </div>
      )}

      {/* State 2: Error state */}
      {!loading && loadError && (
        <div className="alert-banner alert-banner--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div className="alert-banner__body">
            <span className="alert-banner__title">{j.loadErrorTitle}</span>
            <span>{loadError}</span>
          </div>
          <button type="button" className="btn btn--secondary" onClick={onRetryLoad}>
            {j.retry}
          </button>
        </div>
      )}

      {/* State 3: Empty state */}
      {!loading && !loadError && takes.length === 0 && (
        <section className="empty-state" aria-labelledby="empty-journal-heading">
          <h2 id="empty-journal-heading">{j.emptyHeading}</h2>
          <p>{j.emptyBody}</p>
          {practiceLogs.length > 0 && (
            <p className="stat-cell__meta">
              {practiceLogs.length === 1
                ? j.emptyLogsNoteOne
                : t(j.emptyLogsNoteMany, { count: practiceLogs.length })}
            </p>
          )}
          <button type="button" className="btn btn--primary" onClick={onGoToStudio}>
            <Mic size={18} aria-hidden="true" />
            <span>{j.openStudioToRecord}</span>
          </button>
        </section>
      )}

      {/* State 4: Full state */}
      {!loading && !loadError && takes.length > 0 && (
        <>
          {/* Progress snapshot when >= 2 real voiced takes exist (yields space to active A/B comparison) */}
          {progressSnapshot && !compareTakes && (
            <section className="progress-banner" aria-labelledby="progress-heading">
              <div className="progress-banner__head">
                <h2 id="progress-heading">{j.progressTitle}</h2>
                <p className="stat-cell__meta">
                  {t(j.progressSub, {
                    first: progressSnapshot.first.title,
                    latest: progressSnapshot.latest.title,
                    count: progressSnapshot.count,
                  })}
                </p>
              </div>
              <div className="progress-metrics">
                <div className="progress-metric">
                  <span className="stat-cell__label">{j.progressPitch}</span>
                  <span className="progress-metric__val">
                    <span className="ltr-num">
                      {formatDelta(progressSnapshot.pitchDelta, '\u00A0Hz')}
                    </span>
                  </span>
                </div>
                <div className="progress-metric">
                  <span className="stat-cell__label">{j.progressSize}</span>
                  <span className="progress-metric__val">
                    <span className="ltr-num">{formatDelta(progressSnapshot.sizeDelta)}</span>
                  </span>
                </div>
                <div className="progress-metric">
                  <span className="stat-cell__label">{j.progressWeight}</span>
                  <span className="progress-metric__val">
                    <span className="ltr-num">{formatDelta(progressSnapshot.weightDelta)}</span>
                  </span>
                </div>
                <div className="progress-metric">
                  <span className="stat-cell__label">{j.progressFullness}</span>
                  <span className="progress-metric__val">
                    <span className="ltr-num">
                      {formatDelta(progressSnapshot.fullnessDelta, '%')}
                    </span>
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Trend small-multiples only when >= 2 real voiced recordings exist */}
          {(pitchTrend.length >= 2 || fullnessTrend.length >= 2) && (
            <div className="trends-section">
              <div className="trend-grid">
                {pitchTrend.length >= 2 && (
                  <MiniTrendChart
                    title={j.trendPitch}
                    values={pitchTrend}
                    yMin={100}
                    yMax={300}
                    unit=" Hz"
                    ariaLabel={t(j.trendAria, { title: j.trendPitch, count: pitchTrend.length })}
                  />
                )}
                {fullnessTrend.length >= 2 && (
                  <MiniTrendChart
                    title={j.trendFullness}
                    values={fullnessTrend}
                    yMin={0}
                    yMax={100}
                    unit="%"
                    ariaLabel={t(j.trendAria, {
                      title: j.trendFullness,
                      count: fullnessTrend.length,
                    })}
                  />
                )}
                {showMoreTrends && sizeTrend.length >= 2 && (
                  <MiniTrendChart
                    title={j.trendSize}
                    values={sizeTrend}
                    yMin={0}
                    yMax={100}
                    unit=""
                    ariaLabel={t(j.trendAria, { title: j.trendSize, count: sizeTrend.length })}
                  />
                )}
                {showMoreTrends && weightTrend.length >= 2 && (
                  <MiniTrendChart
                    title={j.trendWeight}
                    values={weightTrend}
                    yMin={0}
                    yMax={100}
                    unit=""
                    ariaLabel={t(j.trendAria, { title: j.trendWeight, count: weightTrend.length })}
                  />
                )}
              </div>
              {sizeTrend.length >= 2 && (
                <div className="trends-toggle">
                  <button
                    type="button"
                    className="btn btn--quiet"
                    aria-expanded={showMoreTrends}
                    onClick={() => setShowMoreTrends((v) => !v)}
                  >
                    {showMoreTrends ? j.hideMoreTrends : j.showMoreTrends}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Friendly prompt when 1 of 2 takes is selected for A/B compare */}
          {singleCompareTake && (
            <div className="alert-banner alert-banner--ok" role="status">
              <div className="alert-banner__body">
                <span>{t(j.comparePickOneMore, { title: singleCompareTake.title })}</span>
              </div>
              <button type="button" className="btn btn--quiet" onClick={() => setCompareIds([])}>
                {j.clearCompare}
              </button>
            </div>
          )}

          {/* Side-by-side A/B take comparison */}
          {compareTakes && (
            <section className="compare-panel" aria-labelledby="compare-heading">
              <div className="toolbar-row">
                <h2 id="compare-heading">{j.compareHeading}</h2>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => setCompareIds([])}
                >
                  {j.clearCompare}
                </button>
              </div>
              <div className="compare-grid">
                {[
                  { take: compareTakes[0], label: j.earlierTakeA, slot: 'A' },
                  { take: compareTakes[1], label: j.newerTakeB, slot: 'B' },
                ].map(({ take, label, slot }) => {
                  const isWhisper = take.summary.mode === 'whisper';
                  const hasVoiced = isVoicedTakeWithVoice(take);
                  const hasSize = hasMeasuredSize(take);
                  return (
                    <div key={take.id} className="compare-col">
                      <span className="stat-cell__label">{label}</span>
                      <strong>{take.title}</strong>
                      <span className="stat-cell__meta">{formatDate(take.createdAt, locale)}</span>
                      {take.feeling && (
                        <span className="stat-cell__meta">
                          {formatFeelingLabel(take.feeling, j)}
                        </span>
                      )}
                      <span className="num">
                        {t(j.pitchField, {
                          value: isWhisper
                            ? j.whisperTag
                            : hasVoiced
                              ? `\u2066${Math.round(take.summary.medianPitchHz!)}\u00A0Hz\u2069`
                              : j.noVoiceDetected,
                        })}
                      </span>
                      <span className="num">
                        {isWhisper
                          ? hasSize
                            ? t(j.sizeField, {
                                value: `${Math.round(take.summary.meanSizeScore)} (${j.whisperTag})`,
                              })
                            : t(j.sizeField, { value: j.naNoSignal })
                          : hasVoiced
                            ? `${t(j.sizeField, { value: Math.round(take.summary.meanSizeScore) })} / ${t(j.weightField, { value: Math.round(take.summary.meanWeightScore) })}`
                            : t(j.sizeWeightField, { value: j.na })}
                      </span>
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => handlePlayToggle(take)}
                      >
                        {playingId === take.id
                          ? t(j.pauseSlot, { slot })
                          : t(j.playSlot, { slot })}
                      </button>
                    </div>
                  );
                })}

                <div className="compare-col">
                  <span className="stat-cell__label">{j.measuredShift}</span>
                  <span className="num">
                    {t(j.pitchField, {
                      value:
                        isVoicedTakeWithVoice(compareTakes[0]) &&
                        isVoicedTakeWithVoice(compareTakes[1])
                          ? formatDelta(
                              compareTakes[1].summary.medianPitchHz! -
                                compareTakes[0].summary.medianPitchHz!,
                              '\u00A0Hz'
                            )
                          : j.na,
                    })}
                  </span>
                  <span className="num">
                    {t(j.sizeField, {
                      value:
                        hasMeasuredSize(compareTakes[0]) && hasMeasuredSize(compareTakes[1])
                          ? t(j.higherBrighter, {
                              delta: formatDelta(
                                compareTakes[1].summary.meanSizeScore -
                                  compareTakes[0].summary.meanSizeScore
                              ),
                            })
                          : j.na,
                    })}
                  </span>
                  <span className="num">
                    {t(j.weightField, {
                      value:
                        compareTakes[0].summary.mode === 'whisper' ||
                        compareTakes[1].summary.mode === 'whisper'
                          ? j.naWhisper
                          : isVoicedTakeWithVoice(compareTakes[0]) &&
                              isVoicedTakeWithVoice(compareTakes[1])
                            ? t(j.lowerLighter, {
                                delta: formatDelta(
                                  compareTakes[1].summary.meanWeightScore -
                                    compareTakes[0].summary.meanWeightScore
                                ),
                              })
                            : j.na,
                    })}
                  </span>
                  <span className="num">
                    {t(j.fullnessField, {
                      value:
                        compareTakes[0].summary.mode === 'whisper' ||
                        compareTakes[1].summary.mode === 'whisper'
                          ? j.naWhisper
                          : isVoicedTakeWithVoice(compareTakes[0]) &&
                              isVoicedTakeWithVoice(compareTakes[1])
                            ? formatDelta(
                                compareTakes[1].summary.meanFullnessScore -
                                  compareTakes[0].summary.meanFullnessScore,
                                '%'
                              )
                            : j.na,
                    })}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Search & quick filter strip when multiple takes exist */}
          {takes.length >= 2 && (
            <div className="journal-filter-bar">
              <div className="search-field">
                <Search size={16} className="search-field__icon" aria-hidden="true" />
                <input
                  type="search"
                  className="field__input search-field__input"
                  value={searchQuery}
                  placeholder={j.searchPlaceholder}
                  aria-label={j.searchAria}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="toolbar-row" role="group" aria-label={j.searchAria}>
                {(
                  [
                    { id: 'all', label: j.filterAll },
                    { id: 'voiced', label: j.filterVoiced },
                    { id: 'whisper', label: j.filterWhisper },
                    { id: 'relaxed', label: j.filterRelaxed },
                    { id: 'pinned', label: j.filterPinned },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="filter-chip filter-chip--compact"
                    aria-pressed={activeFilter === item.id}
                    onClick={() => setActiveFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredTakes.length === 0 ? (
            <div className="empty-state">
              <p>{j.noFilterMatches}</p>
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
              >
                {j.clearFilters}
              </button>
            </div>
          ) : (
            /* Ruled takes table (stacks cleanly on mobile in all 12 languages) */
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{j.colRecording}</th>
                    <th scope="col">{j.colDuration}</th>
                    <th scope="col">{j.colPitch}</th>
                    <th scope="col">{j.colSizeWeight}</th>
                    <th scope="col">{j.colFullness}</th>
                    <th scope="col">{j.colActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTakes.map((take) => {
                    const isPlaying = playingId === take.id;
                    const isCompared = compareIds.includes(take.id);
                    const isAnchor = anchorTakeId === take.id;
                    const isEditing = editingNoteId === take.id;
                    const isWhisperTake = take.summary.mode === 'whisper';
                    const hasVoiced = isVoicedTakeWithVoice(take);
                    const hasWhisper = isWhisperTake && take.summary.voicedRatio > 0;
                    return (
                      <tr key={take.id}>
                        <td
                          data-label={j.colRecording}
                          className="data-table__cell--primary"
                        >
                          <div>
                            <strong>{take.title}</strong>
                            <div className="stat-cell__meta">
                              {formatDate(take.createdAt, locale)}
                            </div>
                            {isAnchor && <div className="take-badge">{j.anchorBadge}</div>}
                            {take.feeling && !isEditing && (
                              <div className="stat-cell__meta">
                                {formatFeelingLabel(take.feeling, j)}
                              </div>
                            )}
                            {!isEditing && take.note && (
                              <div className="stat-cell__meta">
                                {t(j.notePrefix, { note: take.note })}
                              </div>
                            )}
                            {isEditing && (
                              <form
                                className="take-edit-box"
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  setBackupError('');
                                  try {
                                    const cleanTitle = titleDraft.trim() || take.title;
                                    await onUpdateTakeNote(take, noteDraft.trim(), cleanTitle);
                                    setEditingNoteId(null);
                                  } catch {
                                    setBackupError(j.saveNoteError);
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') {
                                    e.stopPropagation();
                                    setEditingNoteId(null);
                                  }
                                }}
                              >
                                <input
                                  type="text"
                                  className="field__input"
                                  value={titleDraft}
                                  aria-label={j.editTitleAria}
                                  placeholder={j.editTitlePlaceholder}
                                  onChange={(e) => setTitleDraft(e.target.value)}
                                />
                                <div className="toolbar-row take-edit-box__row">
                                  <input
                                    type="text"
                                    className="field__input"
                                    value={noteDraft}
                                    aria-label={j.editNoteAria}
                                    placeholder={j.editNotePlaceholder}
                                    onChange={(e) => setNoteDraft(e.target.value)}
                                  />
                                  <button type="submit" className="btn btn--secondary">
                                    {j.saveNote}
                                  </button>
                                </div>
                                <div
                                  className="feeling-row"
                                  role="group"
                                  aria-label={t(j.throatComfortForAria, { title: take.title })}
                                >
                                  <span className="stat-cell__label">{j.throatFeelLabel}</span>
                                  {(['relaxed', 'neutral', 'tense'] as const).map((level) => (
                                    <button
                                      key={level}
                                      type="button"
                                      className="filter-chip filter-chip--compact"
                                      aria-pressed={take.feeling === level}
                                      onClick={async () => {
                                        setBackupError('');
                                        try {
                                          await onUpdateTakeFeeling(take, level);
                                        } catch {
                                          setBackupError(j.updateFeelingError);
                                        }
                                      }}
                                    >
                                      {level === 'relaxed'
                                        ? messages.studio.feelingRelaxed
                                        : level === 'neutral'
                                          ? messages.studio.feelingNeutral
                                          : messages.studio.feelingTense}
                                    </button>
                                  ))}
                                </div>
                              </form>
                            )}
                          </div>
                        </td>
                        <td data-label={j.colDuration} className="num">
                          {t(j.durationSecUnit, { sec: take.summary.durationSec.toFixed(1) })}
                        </td>
                        <td data-label={j.colPitch} className="num">
                          {isWhisperTake ? (
                            j.whisperTag
                          ) : hasVoiced ? (
                            <span className="ltr-num">
                              {Math.round(take.summary.medianPitchHz!)}&nbsp;Hz
                            </span>
                          ) : (
                            j.noVoiceDetected
                          )}
                        </td>
                        <td data-label={j.colSizeWeight} className="num">
                          <div className="table-cell-stack">
                            {isWhisperTake ? (
                              hasWhisper ? (
                                <>
                                  <span className="ltr-num">
                                    <bdi>{Math.round(take.summary.meanSizeScore)}</bdi> /{' '}
                                    <bdi>{j.na}</bdi>
                                  </span>
                                  <div className="stat-cell__meta">{j.whisperResonance}</div>
                                </>
                              ) : (
                                <>
                                  <span>{j.na}</span>
                                  <div className="stat-cell__meta">{j.noSignalDetected}</div>
                                </>
                              )
                            ) : hasVoiced ? (
                              <>
                                <span className="ltr-num">
                                  {Math.round(take.summary.meanSizeScore)} /{' '}
                                  {Math.round(take.summary.meanWeightScore)}
                                </span>
                                <div className="stat-cell__meta">
                                  {messages.quadrants[take.summary.dominantQuadrant].label}
                                </div>
                              </>
                            ) : (
                              <>
                                <span>{j.na}</span>
                                <div className="stat-cell__meta">{j.noVoiceDetected}</div>
                              </>
                            )}
                          </div>
                        </td>
                        <td data-label={j.colFullness} className="num">
                          {isWhisperTake || !hasVoiced ? (
                            j.na
                          ) : (
                            <span className="ltr-num">
                              {Math.round(take.summary.meanFullnessScore)}%
                            </span>
                          )}
                        </td>
                        <td
                          data-label={j.colActions}
                          className="data-table__cell--actions"
                        >
                          <div className="take-actions">
                            <button
                              type="button"
                              className="btn btn--secondary btn--icon"
                              aria-label={
                                isPlaying
                                  ? t(j.pauseAria, { title: take.title })
                                  : t(j.playAria, { title: take.title })
                              }
                              onClick={() => handlePlayToggle(take)}
                            >
                              {isPlaying ? (
                                <Pause size={16} aria-hidden="true" />
                              ) : (
                                <Play size={16} aria-hidden="true" />
                              )}
                            </button>

                            <button
                              type="button"
                              className="btn btn--quiet btn--icon"
                              aria-pressed={isAnchor}
                              aria-label={
                                isAnchor
                                  ? t(j.unpinAria, { title: take.title })
                                  : t(j.pinAria, { title: take.title })
                              }
                              onClick={() => onToggleAnchorTake(take.id)}
                            >
                              <Pin size={16} aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              className="btn btn--quiet btn--icon"
                              aria-pressed={isCompared}
                              aria-label={t(j.compareAria, { title: take.title })}
                              onClick={() => toggleCompare(take.id)}
                            >
                              <GitCompare size={16} aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              className="btn btn--quiet"
                              aria-expanded={isEditing}
                              aria-label={
                                isEditing
                                  ? t(j.closeEditAria, { title: take.title })
                                  : t(j.editAria, { title: take.title })
                              }
                              onClick={() => {
                                setEditingNoteId(isEditing ? null : take.id);
                                setTitleDraft(take.title);
                                setNoteDraft(take.note);
                              }}
                            >
                              {isEditing ? j.doneBtn : j.editBtn}
                            </button>

                            <button
                              type="button"
                              className="btn btn--quiet btn--icon"
                              aria-label={t(j.downloadAria, { title: take.title })}
                              onClick={() => void handleDownloadWav(take)}
                            >
                              <Download size={16} aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              className="btn btn--quiet btn--icon"
                              aria-label={t(j.deleteAria, { title: take.title })}
                              onClick={() => void handleDeleteWithUndo(take)}
                            >
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Destructive wipe-all confirmation available whenever takes OR drill logs exist */}
      {!loading && !loadError && hasAnyLocalData && (
        <div className="safety-band">
          <h3>{j.eraseHeading}</h3>
          <p>{j.eraseBody}</p>
          {!showClearBox ? (
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => setShowClearBox(true)}
            >
              {j.eraseBtn}
            </button>
          ) : (
            <div className="field">
              <label className="field__label" htmlFor="confirm-wipe">
                {t(j.eraseConfirmLabel, {
                  word: confirmWord,
                  takes: takes.length,
                  logs: practiceLogs.length,
                })}
              </label>
              <div className="toolbar-row">
                <input
                  id="confirm-wipe"
                  type="text"
                  className="field__input"
                  value={clearConfirmText}
                  placeholder={confirmWord}
                  onChange={(e) => setClearConfirmText(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={!clearConfirmValid}
                  onClick={async () => {
                    stopAndClearAudio();
                    if (undoTimerRef.current !== null) {
                      window.clearTimeout(undoTimerRef.current);
                      undoTimerRef.current = null;
                    }
                    pendingUndoWasAnchorRef.current = false;
                    setPendingUndoTake(null);
                    setCompareIds([]);
                    setEditingNoteId(null);
                    await onClearAll();
                    setShowClearBox(false);
                    setClearConfirmText('');
                  }}
                >
                  {j.confirmErase}
                </button>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => {
                    setShowClearBox(false);
                    setClearConfirmText('');
                  }}
                >
                  {j.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
