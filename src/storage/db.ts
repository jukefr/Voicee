import type { FullnessQuadrant, PracticeLogEntry, TakeSummary, VoiceTake } from '../audio/types';

const DB_NAME = 'voicee-local-db';
const DB_VERSION = 1;
const TAKES_STORE = 'takes';
const LOGS_STORE = 'practice_logs';

// Graceful in-memory fallback when IndexedDB is unavailable (e.g. strict test/sandbox environments)
const memoryTakes = new Map<string, VoiceTake>();
const memoryLogs = new Map<string, PracticeLogEntry>();

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TAKES_STORE)) {
        const takes = db.createObjectStore(TAKES_STORE, { keyPath: 'id' });
        takes.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(LOGS_STORE)) {
        const logs = db.createObjectStore(LOGS_STORE, { keyPath: 'id' });
        logs.createIndex('completedAt', 'completedAt', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      cachedDbPromise = null;
      reject(req.error ?? new Error('Could not open local IndexedDB'));
    };
    req.onblocked = () => {
      cachedDbPromise = null;
      reject(new Error('Local database upgrade is blocked by another open tab'));
    };
  });

  return cachedDbPromise;
}

export async function listTakes(): Promise<VoiceTake[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryTakes.values()).sort((a, b) => b.createdAt - a.createdAt);
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TAKES_STORE, 'readonly');
    const req = tx.objectStore(TAKES_STORE).getAll();
    req.onsuccess = () => {
      const rows = (req.result as VoiceTake[]).sort((a, b) => b.createdAt - a.createdAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error ?? new Error('Could not read voice takes'));
    tx.onabort = () => reject(tx.error ?? new Error('Reading voice takes was aborted'));
  });
}

export async function saveTake(take: VoiceTake): Promise<void> {
  if (!hasIndexedDb()) {
    memoryTakes.set(take.id, take);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TAKES_STORE, 'readwrite');
    tx.objectStore(TAKES_STORE).put(take);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save voice take'));
    tx.onabort = () => reject(tx.error ?? new Error('Saving voice take was aborted (device storage may be full)'));
  });
}

export async function deleteTake(id: string): Promise<void> {
  if (!hasIndexedDb()) {
    memoryTakes.delete(id);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(TAKES_STORE, 'readwrite');
    tx.objectStore(TAKES_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not delete voice take'));
    tx.onabort = () => reject(tx.error ?? new Error('Deleting voice take was aborted'));
  });
}

export async function listPracticeLogs(): Promise<PracticeLogEntry[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryLogs.values()).sort((a, b) => b.completedAt - a.completedAt);
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOGS_STORE, 'readonly');
    const req = tx.objectStore(LOGS_STORE).getAll();
    req.onsuccess = () => {
      const rows = (req.result as PracticeLogEntry[]).sort((a, b) => b.completedAt - a.completedAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error ?? new Error('Could not read practice logs'));
    tx.onabort = () => reject(tx.error ?? new Error('Reading practice logs was aborted'));
  });
}

export async function savePracticeLog(entry: PracticeLogEntry): Promise<void> {
  if (!hasIndexedDb()) {
    memoryLogs.set(entry.id, entry);
    return;
  }
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOGS_STORE, 'readwrite');
    tx.objectStore(LOGS_STORE).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not save practice log'));
    tx.onabort = () => reject(tx.error ?? new Error('Saving practice log was aborted'));
  });
}

export async function clearAllLocalData(): Promise<void> {
  memoryTakes.clear();
  memoryLogs.clear();
  if (!hasIndexedDb()) return;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([TAKES_STORE, LOGS_STORE], 'readwrite');
    tx.objectStore(TAKES_STORE).clear();
    tx.objectStore(LOGS_STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Could not clear local database'));
    tx.onabort = () => reject(tx.error ?? new Error('Clearing local database was aborted'));
  });
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const parts: string[] = [];
  // Keep chunk size well below JavaScriptCore / V8 argument limits (8192 bytes)
  const chunkSize = 0x2000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(''));
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

const VALID_QUADRANTS: FullnessQuadrant[] = [
  'small-light',
  'large-light',
  'small-heavy',
  'large-heavy',
];

function finiteNum(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function sanitizeSummary(raw: unknown): TakeSummary {
  const s = (raw && typeof raw === 'object' ? raw : {}) as Partial<TakeSummary>;
  const voicedRatio = Math.max(0, Math.min(1, finiteNum(s.voicedRatio, 0)));
  return {
    mode: s.mode === 'whisper' ? 'whisper' : 'voiced',
    durationSec: Math.max(0, finiteNum(s.durationSec, 0)),
    voicedRatio,
    medianPitchHz:
      typeof s.medianPitchHz === 'number' && Number.isFinite(s.medianPitchHz)
        ? s.medianPitchHz
        : null,
    pitchRangeSemitones: Math.max(0, finiteNum(s.pitchRangeSemitones, 0)),
    meanSizeScore: Math.max(0, Math.min(100, finiteNum(s.meanSizeScore, 50))),
    meanWeightScore: Math.max(0, Math.min(100, finiteNum(s.meanWeightScore, 50))),
    meanFullnessScore: Math.max(
      0,
      Math.min(100, finiteNum(s.meanFullnessScore, voicedRatio > 0 ? 50 : 0))
    ),
    breathinessRatio: Math.max(0, Math.min(1, finiteNum(s.breathinessRatio, 0))),
    strainRatio: Math.max(0, Math.min(1, finiteNum(s.strainRatio, 0))),
    dominantQuadrant: VALID_QUADRANTS.includes(s.dominantQuadrant as FullnessQuadrant)
      ? (s.dominantQuadrant as FullnessQuadrant)
      : 'large-heavy',
    pitchTraceHz: Array.isArray(s.pitchTraceHz)
      ? s.pitchTraceHz.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).slice(0, 120)
      : [],
  };
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: number;
  takes: Array<Omit<VoiceTake, 'wavBuffer'> & { wavBase64: string }>;
  practiceLogs: PracticeLogEntry[];
}

export async function exportLocalBackup(): Promise<BackupPayload> {
  const [takes, practiceLogs] = await Promise.all([listTakes(), listPracticeLogs()]);
  return {
    schemaVersion: 1,
    exportedAt: Date.now(),
    takes: takes.map(({ wavBuffer, ...rest }) => ({
      ...rest,
      wavBase64: arrayBufferToBase64(wavBuffer),
    })),
    practiceLogs,
  };
}

export async function importLocalBackup(
  payload: BackupPayload,
  fallbackTitle = 'Imported recording'
): Promise<{ takes: number; logs: number }> {
  if (!payload || payload.schemaVersion !== 1 || !Array.isArray(payload.takes)) {
    throw new Error('This file is not a valid Voicee backup.');
  }

  let importedTakes = 0;
  for (const item of payload.takes) {
    if (!item || typeof item.id !== 'string' || !item.id || typeof item.wavBase64 !== 'string') {
      continue;
    }
    let wavBuffer: ArrayBuffer;
    try {
      wavBuffer = base64ToArrayBuffer(item.wavBase64);
    } catch {
      continue;
    }
    if (wavBuffer.byteLength < 44) continue;

    await saveTake({
      id: item.id,
      createdAt: finiteNum(item.createdAt, Date.now()),
      title: typeof item.title === 'string' && item.title.trim() ? item.title : fallbackTitle,
      promptText: typeof item.promptText === 'string' ? item.promptText : '',
      exerciseId: typeof item.exerciseId === 'string' ? item.exerciseId : undefined,
      note: typeof item.note === 'string' ? item.note : '',
      feeling:
        item.feeling === 'relaxed' || item.feeling === 'neutral' || item.feeling === 'tense'
          ? item.feeling
          : undefined,
      summary: sanitizeSummary(item.summary),
      wavBuffer,
    });
    importedTakes++;
  }

  let importedLogs = 0;
  if (Array.isArray(payload.practiceLogs)) {
    for (const log of payload.practiceLogs) {
      if (!log || typeof log.id !== 'string' || !log.id || typeof log.exerciseId !== 'string') {
        continue;
      }
      await savePracticeLog({
        id: log.id,
        exerciseId: log.exerciseId,
        completedAt: finiteNum(log.completedAt, Date.now()),
        durationSec: Math.max(0, finiteNum(log.durationSec, 0)),
        feeling:
          log.feeling === 'relaxed' || log.feeling === 'neutral' || log.feeling === 'tense'
            ? log.feeling
            : 'neutral',
      });
      importedLogs++;
    }
  }

  return { takes: importedTakes, logs: importedLogs };
}
