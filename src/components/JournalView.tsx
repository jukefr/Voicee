import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  GitCompare,
  Mic,
  Pause,
  Pin,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { quadrantLabel } from '../audio/analyzer';
import type { PracticeLogEntry, VoiceTake } from '../audio/types';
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
  onUpdateTakeNote: (take: VoiceTake, note: string) => Promise<void>;
  onUpdateTakeFeeling: (take: VoiceTake, feeling: 'relaxed' | 'neutral' | 'tense') => Promise<void>;
  onToggleAnchorTake: (takeId: string) => void;
  onClearAll: () => Promise<void>;
  onImported: () => Promise<void>;
  onGoToStudio: () => void;
}

function formatDate(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

function formatDelta(val: number, unit = ''): string {
  const rounded = Math.round(val);
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded}${unit}`;
}

function formatFeelingLabel(feeling: VoiceTake['feeling']): string {
  if (feeling === 'relaxed') return 'Throat: relaxed';
  if (feeling === 'neutral') return 'Throat: neutral';
  if (feeling === 'tense') return 'Throat: tense';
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
}

function MiniTrendChart({ title, values, yMin, yMax, unit }: MiniTrendProps) {
  const w = 360;
  const h = 120;
  const padL = 42;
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
        className="contour-svg"
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`${title} across ${values.length} recorded takes.`}
      >
        {ticks.map((t) => {
          const y = mapY(t);
          return (
            <g key={t}>
              <line className="matrix-gridline" x1={padL} y1={y} x2={padL + plotW} y2={y} />
              <text className="contour-axis-text" x={padL - 6} y={y + 4} textAnchor="end">
                {t}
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
  const [selectedAudioId, setSelectedAudioId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Reversible delete with 7-second Undo bar (interaction-and-states.md)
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

    setPlayingId(take.id);
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setPlayingId(null);
        setBackupError('Could not play this recording. Check device mute switch or audio output.');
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
          ? `Opened system export sheet for ${filename}.`
          : `Saved ${filename} to your downloads.`
      );
    } catch {
      setBackupError('Could not export WAV recording on this device.');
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
          ? `Opened system export sheet for ${payload.takes.length} takes and ${payload.practiceLogs.length} logs.`
          : `Exported ${payload.takes.length} takes and ${payload.practiceLogs.length} practice logs.`
      );
    } catch {
      setBackupError('Could not create local backup file.');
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
      const result = await importLocalBackup(parsed);
      await onImported();
      setBackupMessage(`Imported ${result.takes} takes and ${result.logs} practice logs.`);
    } catch (err) {
      setBackupError(
        err instanceof Error
          ? err.message
          : 'Could not read that backup file. Select a Voicee JSON export.'
      );
    } finally {
      event.target.value = '';
    }
  };

  const compareTakes = useMemo(() => {
    if (compareIds.length !== 2) return null;
    const a = takes.find((t) => t.id === compareIds[0]);
    const b = takes.find((t) => t.id === compareIds[1]);
    if (!a || !b) return null;
    // Order chronologically so A = earlier, B = newer
    return a.createdAt <= b.createdAt ? [a, b] : [b, a];
  }, [compareIds, takes]);

  const chronologicalTakes = useMemo(() => [...takes].reverse(), [takes]);
  const pitchTrend = useMemo(
    () =>
      chronologicalTakes
        .filter((t) => isVoicedTakeWithVoice(t))
        .map((t) => t.summary.medianPitchHz)
        .filter((v): v is number => v !== null),
    [chronologicalTakes]
  );
  const fullnessTrend = useMemo(
    () =>
      chronologicalTakes
        .filter((t) => isVoicedTakeWithVoice(t))
        .map((t) => Math.round(t.summary.meanFullnessScore)),
    [chronologicalTakes]
  );

  const selectedAudioTake = takes.find((t) => t.id === selectedAudioId) ?? null;
  const hasAnyLocalData = takes.length > 0 || practiceLogs.length > 0;

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>Voice journal</h1>
          <p className="view-head__sub">
            Private on-device recordings and acoustic history. Audio stays in local IndexedDB and never leaves your phone.
          </p>
        </div>

        <div className="toolbar-row">
          <button type="button" className="btn btn--quiet" onClick={() => void handleExportBackup()}>
            <Download size={16} aria-hidden="true" />
            <span>Export backup</span>
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => importInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Import backup</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            tabIndex={-1}
            aria-label="Import Voicee JSON backup"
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
          <span>Removed recording “{pendingUndoTake.title}”.</span>
          <button type="button" className="btn btn--quiet" onClick={() => void handleUndoDelete()}>
            Undo delete
          </button>
        </div>
      )}

      {/* Persistent audio element so iOS WKWebView play() runs synchronously inside the tap gesture */}
      <div
        className="audio-bar"
        role="region"
        aria-label="Active recording playback"
        hidden={!selectedAudioTake}
      >
        <strong>
          {playingId ? 'Playing: ' : 'Ready: '}
          {selectedAudioTake?.title ?? 'Selected recording'}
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
      </div>

      {/* State 1: Loading skeleton */}
      {loading && (
        <div className="skeleton-list" aria-busy="true" aria-label="Loading local voice journal">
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
            <span className="alert-banner__title">Could not read local recordings</span>
            <span>{loadError}</span>
          </div>
          <button type="button" className="btn btn--secondary" onClick={onRetryLoad}>
            Retry
          </button>
        </div>
      )}

      {/* State 3: Empty state */}
      {!loading && !loadError && takes.length === 0 && (
        <section className="empty-state" aria-labelledby="empty-journal-heading">
          <h2 id="empty-journal-heading">No recordings saved yet</h2>
          <p>
            Bone conduction makes your voice sound darker inside your own head than it sounds to listeners.
            Recording a ten-second take in Studio is the fastest way to hear your real size, weight, and progress over weeks.
          </p>
          {practiceLogs.length > 0 && (
            <p className="stat-cell__meta">
              You have completed {practiceLogs.length} guided drill{practiceLogs.length === 1 ? '' : 's'} on this device.
            </p>
          )}
          <button type="button" className="btn btn--primary" onClick={onGoToStudio}>
            <Mic size={18} aria-hidden="true" />
            <span>Open Studio to record</span>
          </button>
        </section>
      )}

      {/* State 4: Full state */}
      {!loading && !loadError && takes.length > 0 && (
        <>
          {/* Trend small-multiples only when >= 2 real voiced recordings exist */}
          {(pitchTrend.length >= 2 || fullnessTrend.length >= 2) && (
            <div className="trend-grid">
              {pitchTrend.length >= 2 && (
                <MiniTrendChart
                  title="Median pitch across takes"
                  values={pitchTrend}
                  yMin={100}
                  yMax={300}
                  unit=" Hz"
                />
              )}
              {fullnessTrend.length >= 2 && (
                <MiniTrendChart
                  title="Fullness balance across takes"
                  values={fullnessTrend}
                  yMin={0}
                  yMax={100}
                  unit="%"
                />
              )}
            </div>
          )}

          {/* Side-by-side A/B take comparison */}
          {compareTakes && (
            <section className="compare-panel" aria-labelledby="compare-heading">
              <div className="toolbar-row">
                <h2 id="compare-heading">Side-by-side A/B comparison</h2>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => setCompareIds([])}
                >
                  Clear comparison
                </button>
              </div>
              <div className="compare-grid">
                {[
                  { take: compareTakes[0], label: 'Earlier take (A)', slot: 'A' },
                  { take: compareTakes[1], label: 'Newer take (B)', slot: 'B' },
                ].map(({ take, label, slot }) => {
                  const isWhisper = take.summary.mode === 'whisper';
                  const hasVoiced = isVoicedTakeWithVoice(take);
                  const hasSize = hasMeasuredSize(take);
                  return (
                    <div key={take.id} className="compare-col">
                      <span className="stat-cell__label">{label}</span>
                      <strong>{take.title}</strong>
                      <span className="stat-cell__meta">{formatDate(take.createdAt)}</span>
                      {take.feeling && (
                        <span className="stat-cell__meta">{formatFeelingLabel(take.feeling)}</span>
                      )}
                      <span className="num">
                        Pitch:{' '}
                        {isWhisper
                          ? 'Whisper'
                          : hasVoiced
                            ? `${Math.round(take.summary.medianPitchHz!)}\u00A0Hz`
                            : 'No voice detected'}
                      </span>
                      <span className="num">
                        {isWhisper
                          ? hasSize
                            ? `Size: ${Math.round(take.summary.meanSizeScore)} (whisper)`
                            : 'Size: N/A (no signal)'
                          : hasVoiced
                            ? `Size: ${Math.round(take.summary.meanSizeScore)} / Weight: ${Math.round(take.summary.meanWeightScore)}`
                            : 'Size / Weight: N/A'}
                      </span>
                      <button
                        type="button"
                        className="btn btn--secondary"
                        onClick={() => handlePlayToggle(take)}
                      >
                        {playingId === take.id ? `Pause ${slot}` : `Play ${slot}`}
                      </button>
                    </div>
                  );
                })}

                <div className="compare-col">
                  <span className="stat-cell__label">Measured shift (A to B)</span>
                  <span className="num">
                    Pitch:{' '}
                    {isVoicedTakeWithVoice(compareTakes[0]) && isVoicedTakeWithVoice(compareTakes[1])
                      ? formatDelta(
                          compareTakes[1].summary.medianPitchHz! -
                            compareTakes[0].summary.medianPitchHz!,
                          '\u00A0Hz'
                        )
                      : 'N/A'}
                  </span>
                  <span className="num">
                    Size:{' '}
                    {hasMeasuredSize(compareTakes[0]) && hasMeasuredSize(compareTakes[1])
                      ? `${formatDelta(compareTakes[1].summary.meanSizeScore - compareTakes[0].summary.meanSizeScore)} (higher is brighter)`
                      : 'N/A'}
                  </span>
                  <span className="num">
                    Weight:{' '}
                    {compareTakes[0].summary.mode === 'whisper' ||
                    compareTakes[1].summary.mode === 'whisper'
                      ? 'N/A (whisper)'
                      : isVoicedTakeWithVoice(compareTakes[0]) &&
                          isVoicedTakeWithVoice(compareTakes[1])
                        ? `${formatDelta(compareTakes[1].summary.meanWeightScore - compareTakes[0].summary.meanWeightScore)} (lower is lighter)`
                        : 'N/A'}
                  </span>
                  <span className="num">
                    Fullness:{' '}
                    {compareTakes[0].summary.mode === 'whisper' ||
                    compareTakes[1].summary.mode === 'whisper'
                      ? 'N/A (whisper)'
                      : isVoicedTakeWithVoice(compareTakes[0]) &&
                          isVoicedTakeWithVoice(compareTakes[1])
                        ? formatDelta(
                            compareTakes[1].summary.meanFullnessScore -
                              compareTakes[0].summary.meanFullnessScore,
                            '%'
                          )
                        : 'N/A'}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Ruled takes table (stacks cleanly on mobile) */}
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Recording</th>
                  <th scope="col">Duration</th>
                  <th scope="col">Median pitch</th>
                  <th scope="col">Size / Weight</th>
                  <th scope="col">Fullness</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {takes.map((take) => {
                  const isPlaying = playingId === take.id;
                  const isCompared = compareIds.includes(take.id);
                  const isAnchor = anchorTakeId === take.id;
                  const isEditing = editingNoteId === take.id;
                  const isWhisperTake = take.summary.mode === 'whisper';
                  const hasVoiced = isVoicedTakeWithVoice(take);
                  const hasWhisper = isWhisperTake && take.summary.voicedRatio > 0;
                  return (
                    <tr key={take.id}>
                      <td data-label="Recording">
                        <div>
                          <strong>{take.title}</strong>
                          <div className="stat-cell__meta">{formatDate(take.createdAt)}</div>
                          {isAnchor && <div className="take-badge">Studio anchor clip</div>}
                          {take.feeling && !isEditing && (
                            <div className="stat-cell__meta">{formatFeelingLabel(take.feeling)}</div>
                          )}
                          {!isEditing && take.note && (
                            <div className="stat-cell__meta">Note: {take.note}</div>
                          )}
                          {isEditing && (
                            <div className="take-edit-box">
                              <div className="toolbar-row">
                                <input
                                  type="text"
                                  className="field__input"
                                  value={noteDraft}
                                  aria-label="Edit recording note"
                                  placeholder="Relaxed, bright start"
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                />
                                <button
                                  type="button"
                                  className="btn btn--secondary"
                                  onClick={async () => {
                                    setBackupError('');
                                    try {
                                      await onUpdateTakeNote(take, noteDraft.trim());
                                      setEditingNoteId(null);
                                    } catch {
                                      setBackupError('Could not save recording note to local storage.');
                                    }
                                  }}
                                >
                                  Save note
                                </button>
                              </div>
                              <div
                                className="feeling-row"
                                role="group"
                                aria-label={`Throat comfort for ${take.title}`}
                              >
                                <span className="stat-cell__label">Throat feel</span>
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
                                        setBackupError('Could not update throat comfort in local storage.');
                                      }
                                    }}
                                  >
                                    {level === 'relaxed'
                                      ? 'Relaxed'
                                      : level === 'neutral'
                                        ? 'Neutral'
                                        : 'Tense'}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td data-label="Duration" className="num">
                        {take.summary.durationSec.toFixed(1)} s
                      </td>
                      <td data-label="Median pitch" className="num">
                        {isWhisperTake
                          ? 'Whisper'
                          : hasVoiced
                            ? `${Math.round(take.summary.medianPitchHz!)}\u00A0Hz`
                            : 'No voice detected'}
                      </td>
                      <td data-label="Size / Weight" className="num">
                        <div className="table-cell-stack">
                          {isWhisperTake ? (
                            hasWhisper ? (
                              <>
                                <span>{Math.round(take.summary.meanSizeScore)} / N/A</span>
                                <div className="stat-cell__meta">Whisper resonance</div>
                              </>
                            ) : (
                              <>
                                <span>N/A</span>
                                <div className="stat-cell__meta">No signal detected</div>
                              </>
                            )
                          ) : hasVoiced ? (
                            <>
                              <span>
                                {Math.round(take.summary.meanSizeScore)} /{' '}
                                {Math.round(take.summary.meanWeightScore)}
                              </span>
                              <div className="stat-cell__meta">
                                {quadrantLabel(take.summary.dominantQuadrant)}
                              </div>
                            </>
                          ) : (
                            <>
                              <span>N/A</span>
                              <div className="stat-cell__meta">No voice detected</div>
                            </>
                          )}
                        </div>
                      </td>
                      <td data-label="Fullness" className="num">
                        {isWhisperTake || !hasVoiced
                          ? 'N/A'
                          : `${Math.round(take.summary.meanFullnessScore)}%`}
                      </td>
                      <td data-label="Actions">
                        <div className="take-actions">
                          <button
                            type="button"
                            className="btn btn--secondary btn--icon"
                            aria-label={isPlaying ? `Pause ${take.title}` : `Play ${take.title}`}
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
                                ? `Unpin ${take.title} as Studio anchor`
                                : `Pin ${take.title} as Studio anchor`
                            }
                            onClick={() => onToggleAnchorTake(take.id)}
                          >
                            <Pin size={16} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            className="btn btn--quiet btn--icon"
                            aria-pressed={isCompared}
                            aria-label={`Compare ${take.title}`}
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
                                ? `Close editor for ${take.title}`
                                : `Edit note and throat feel for ${take.title}`
                            }
                            onClick={() => {
                              setEditingNoteId(isEditing ? null : take.id);
                              setNoteDraft(take.note);
                            }}
                          >
                            {isEditing ? 'Done' : 'Edit'}
                          </button>

                          <button
                            type="button"
                            className="btn btn--quiet btn--icon"
                            aria-label={`Download WAV for ${take.title}`}
                            onClick={() => void handleDownloadWav(take)}
                          >
                            <Download size={16} aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            className="btn btn--quiet btn--icon"
                            aria-label={`Delete ${take.title}`}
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
        </>
      )}

      {/* Destructive wipe-all confirmation available whenever takes OR drill logs exist */}
      {!loading && !loadError && hasAnyLocalData && (
        <div className="safety-band">
          <h3>Erase local data</h3>
          <p>
            Everything is stored solely on this device. If you want a fresh start, you can permanently erase all recordings and drill logs.
          </p>
          {!showClearBox ? (
            <button
              type="button"
              className="btn btn--quiet"
              onClick={() => setShowClearBox(true)}
            >
              Erase all local data
            </button>
          ) : (
            <div className="field">
              <label className="field__label" htmlFor="confirm-wipe">
                Type DELETE to confirm erasing {takes.length} recordings and {practiceLogs.length} drill logs
              </label>
              <div className="toolbar-row">
                <input
                  id="confirm-wipe"
                  type="text"
                  className="field__input"
                  value={clearConfirmText}
                  placeholder="DELETE"
                  onChange={(e) => setClearConfirmText(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={clearConfirmText.trim() !== 'DELETE'}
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
                  Confirm erase
                </button>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={() => {
                    setShowClearBox(false);
                    setClearConfirmText('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
