import { afterEach, describe, expect, it, vi } from 'vitest';

const pluginMocks = vi.hoisted(() => ({
  shareFile: vi.fn(async () => {}),
  clearExportCache: vi.fn(async () => {}),
  activateRecordingSession: vi.fn(async () => {}),
  deactivateRecordingSession: vi.fn(async () => {}),
  isNativePlatform: vi.fn(() => false),
  getPlatform: vi.fn(() => 'web'),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: pluginMocks.isNativePlatform,
    getPlatform: pluginMocks.getPlatform,
  },
  registerPlugin: vi.fn((name: string) => {
    if (name === 'VoiceeExport') {
      return {
        shareFile: pluginMocks.shareFile,
        clearExportCache: pluginMocks.clearExportCache,
      };
    }
    if (name === 'VoiceeAudioSession') {
      return {
        activateRecordingSession: pluginMocks.activateRecordingSession,
        deactivateRecordingSession: pluginMocks.deactivateRecordingSession,
      };
    }
    return {};
  }),
}));

import {
  activateNativeRecordingSession,
  deactivateNativeRecordingSession,
} from './audioSession';
import { clearNativeExportCache, exportLocalFile } from './exportFile';

describe('Native iOS & Android Capacitor bridges', () => {
  afterEach(() => {
    vi.clearAllMocks();
    pluginMocks.isNativePlatform.mockReturnValue(false);
    pluginMocks.getPlatform.mockReturnValue('web');
  });

  it('uses native VoiceeExport plugin on both iOS and Android without touching browser download links', async () => {
    for (const platform of ['ios', 'android'] as const) {
      pluginMocks.isNativePlatform.mockReturnValue(true);
      pluginMocks.getPlatform.mockReturnValue(platform);

      const outcome = await exportLocalFile('{"ok":true}', 'voicee-backup.json', 'application/json');
      expect(outcome).toBe('shared');
      expect(pluginMocks.shareFile).toHaveBeenCalledWith(
        expect.objectContaining({
          filename: 'voicee-backup.json',
          mimeType: 'application/json',
        })
      );

      await clearNativeExportCache();
      expect(pluginMocks.clearExportCache).toHaveBeenCalled();
      vi.clearAllMocks();
    }
  });

  it('activates and deactivates AVAudioSession on demand only on native iOS', async () => {
    // Web: no-op
    await activateNativeRecordingSession();
    await deactivateNativeRecordingSession();
    expect(pluginMocks.activateRecordingSession).not.toHaveBeenCalled();
    expect(pluginMocks.deactivateRecordingSession).not.toHaveBeenCalled();

    // Android: no-op
    pluginMocks.isNativePlatform.mockReturnValue(true);
    pluginMocks.getPlatform.mockReturnValue('android');
    await activateNativeRecordingSession();
    await deactivateNativeRecordingSession();
    expect(pluginMocks.activateRecordingSession).not.toHaveBeenCalled();
    expect(pluginMocks.deactivateRecordingSession).not.toHaveBeenCalled();

    // iOS: activates and deactivates cleanly
    pluginMocks.getPlatform.mockReturnValue('ios');
    await activateNativeRecordingSession();
    await deactivateNativeRecordingSession();
    expect(pluginMocks.activateRecordingSession).toHaveBeenCalledTimes(1);
    expect(pluginMocks.deactivateRecordingSession).toHaveBeenCalledTimes(1);
  });
});
