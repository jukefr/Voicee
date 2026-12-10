import { DEFAULT_TARGETS, type VoiceTargets } from '../audio/types';
import { isLocaleSetting, type LocaleSetting } from '../i18n/index';

export type PaperTheme = 'light' | 'dark';

export interface AppSettings {
  targets: VoiceTargets;
  theme: PaperTheme;
  locale: LocaleSetting;
  customPrompt: string;
  anchorTakeId: string | null;
  onboardingDismissed: boolean;
  onboardingRequested: boolean;
  simpleReadouts: boolean;
  largePromptText: boolean;
}

const STORAGE_KEY = 'voicee:settings:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  targets: DEFAULT_TARGETS,
  theme: 'light',
  locale: 'auto',
  customPrompt: '',
  anchorTakeId: null,
  onboardingDismissed: false,
  onboardingRequested: false,
  simpleReadouts: false,
  largePromptText: false,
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
      locale: isLocaleSetting(parsed.locale) ? parsed.locale : 'auto',
      customPrompt: typeof parsed.customPrompt === 'string' ? parsed.customPrompt : '',
      anchorTakeId:
        typeof parsed.anchorTakeId === 'string' && parsed.anchorTakeId.length > 0
          ? parsed.anchorTakeId
          : null,
      onboardingDismissed: Boolean(parsed.onboardingDismissed),
      onboardingRequested: Boolean(parsed.onboardingRequested),
      simpleReadouts: Boolean(parsed.simpleReadouts),
      largePromptText: Boolean(parsed.largePromptText),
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
