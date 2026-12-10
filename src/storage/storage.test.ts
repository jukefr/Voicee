import { beforeEach, describe, expect, it } from 'vitest';
import type { PracticeLogEntry, VoiceTake } from '../audio/types';
import { encodeWavPcm16 } from '../audio/wav';
import {
  clearAllLocalData,
  deleteTake,
  exportLocalBackup,
  importLocalBackup,
  listPracticeLogs,
  listTakes,
  savePracticeLog,
  saveTake,
  type BackupPayload,
} from './db';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './settings';

function makeTake(id: string, createdAt: number, title: string): VoiceTake {
  const samples = new Float32Array(320);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(i * 0.1) * 0.4;
  return {
    id,
    createdAt,
    title,
    promptText: 'Sample prompt',
    note: 'Relaxed onset',
    summary: {
      durationSec: 2.5,
      voicedRatio: 0.8,
      medianPitchHz: 198,
      pitchRangeSemitones: 4.5,
      meanSizeScore: 64,
      meanWeightScore: 34,
      meanFullnessScore: 86,
      breathinessRatio: 0.05,
      strainRatio: 0,
      dominantQuadrant: 'small-light',
      pitchTraceHz: [190, 198, 205],
    },
    wavBuffer: encodeWavPcm16(samples, 16000),
  };
}

describe('Local storage (db + settings)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearAllLocalData();
  });

  it('persists, sorts newest-first, deletes, and exports/imports takes with WAV binary intact', async () => {
    const older = makeTake('take-1', 1000, 'Day one');
    const newer = makeTake('take-2', 2000, 'Week two');
    await saveTake(older);
    await saveTake(newer);

    const log: PracticeLogEntry = {
      id: 'log-1',
      exerciseId: 'sovt-lip-trill',
      completedAt: 1500,
      durationSec: 120,
      feeling: 'relaxed',
    };
    await savePracticeLog(log);

    const loaded = await listTakes();
    expect(loaded.map((t) => t.id)).toEqual(['take-2', 'take-1']);
    expect((await listPracticeLogs()).length).toBe(1);

    const backup = await exportLocalBackup();
    expect(backup.schemaVersion).toBe(1);
    expect(backup.takes).toHaveLength(2);

    await clearAllLocalData();
    expect(await listTakes()).toHaveLength(0);

    const restored = await importLocalBackup(backup);
    expect(restored).toEqual({ takes: 2, logs: 1 });

    const afterImport = await listTakes();
    expect(afterImport).toHaveLength(2);
    expect(afterImport[0].wavBuffer.byteLength).toBe(newer.wavBuffer.byteLength);

    await deleteTake('take-2');
    expect((await listTakes()).map((t) => t.id)).toEqual(['take-1']);
  });

  it('rejects malformed backup JSON payloads', async () => {
    await expect(
      importLocalBackup({ schemaVersion: 99 } as unknown as BackupPayload)
    ).rejects.toThrow(/not a valid Voicee backup/i);
  });

  it('sanitizes partial take summaries and skips invalid base64 entries during backup import', async () => {
    const validTake = makeTake('take-valid', 3000, 'Partial summary take');
    const backup = await (async () => {
      await saveTake(validTake);
      return exportLocalBackup();
    })();
    await clearAllLocalData();

    const noisyPayload = {
      schemaVersion: 1 as const,
      exportedAt: Date.now(),
      takes: [
        {
          id: 'take-sanitized',
          createdAt: 4000,
          title: '',
          promptText: '',
          note: '',
          summary: { meanSizeScore: 72 } as unknown as VoiceTake['summary'],
          wavBase64: backup.takes[0].wavBase64,
        },
        {
          id: 'take-bad-b64',
          createdAt: 5000,
          title: 'Corrupt',
          promptText: '',
          note: '',
          summary: {} as unknown as VoiceTake['summary'],
          wavBase64: '!!!not-valid-base64!!!',
        },
      ],
      practiceLogs: [],
    };

    const res = await importLocalBackup(noisyPayload);
    expect(res).toEqual({ takes: 1, logs: 0 });
    const loaded = await listTakes();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].title).toBe('Imported recording');
    expect(loaded[0].summary.meanSizeScore).toBe(72);
    expect(loaded[0].summary.pitchTraceHz).toEqual([]);

    // Custom localized fallback title works when importing untitled recordings
    await clearAllLocalData();
    await importLocalBackup(noisyPayload, 'Enregistrement importé');
    expect((await listTakes())[0].title).toBe('Enregistrement importé');
  });

  it('saves and loads app settings safely with fallback on corrupted JSON', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    saveSettings({
      ...DEFAULT_SETTINGS,
      theme: 'dark',
      customPrompt: 'Hi, one oat latte please.',
      anchorTakeId: 'take-anchor-1',
    });
    const loaded = loadSettings();
    expect(loaded.theme).toBe('dark');
    expect(loaded.customPrompt).toBe('Hi, one oat latte please.');
    expect(loaded.anchorTakeId).toBe('take-anchor-1');

    localStorage.setItem('voicee:settings:v1', '{broken json');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
