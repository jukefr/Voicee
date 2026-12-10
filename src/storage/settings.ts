import { DEFAULT_TARGETS, type VoiceTargets } from '../audio/types';

export type PaperTheme = 'light' | 'dark';

export interface AppSettings {
  targets: VoiceTargets;
  theme: PaperTheme;
  customPrompt: string;
  anchorTakeId: string | null;
}

const STORAGE_KEY = 'voicee:settings:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  targets: DEFAULT_TARGETS,
  theme: 'light',
  customPrompt: '',
  anchorTakeId: null,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      targets: {
        ...DEFAULT_TARGETS,
        ...(parsed.targets ?? {}),
      },
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      customPrompt: typeof parsed.customPrompt === 'string' ? parsed.customPrompt : '',
      anchorTakeId:
        typeof parsed.anchorTakeId === 'string' && parsed.anchorTakeId.length > 0
          ? parsed.anchorTakeId
          : null,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / private mode failures
  }
}
