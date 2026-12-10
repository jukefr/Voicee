import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { TARGET_PRESETS } from '../audio/types';
import {
  EXERCISES,
  PRACTICE_ROUTINES,
  type PracticeRoutine,
  type VoiceExercise,
} from '../data/exercises';
import { READING_PROMPTS, type ReadingPrompt } from '../data/prompts';
import { ar } from './locales/ar';
import { bn } from './locales/bn';
import { de } from './locales/de';
import { en } from './locales/en';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { hi } from './locales/hi';
import { id } from './locales/id';
import { pt } from './locales/pt';
import { ru } from './locales/ru';
import { ur } from './locales/ur';
import { zh } from './locales/zh';
import {
  LOCALE_CODES,
  SUPPORTED_LOCALES,
  type LocaleCode,
  type LocaleMeta,
  type LocaleSetting,
  type TranslationMessages,
} from './types';

export * from './types';

export const LOCALES: Record<LocaleCode, TranslationMessages> = {
  en,
  zh,
  hi,
  es,
  fr,
  ar,
  bn,
  pt,
  ru,
  ur,
  id,
  de,
};

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === 'string' && (LOCALE_CODES as readonly string[]).includes(value);
}

export function isLocaleSetting(value: unknown): value is LocaleSetting {
  return value === 'auto' || isLocaleCode(value);
}

export function getLocaleMeta(code: LocaleCode): LocaleMeta {
  return SUPPORTED_LOCALES.find((l) => l.code === code) ?? SUPPORTED_LOCALES[0];
}

/**
 * Maps a BCP-47 tag (e.g. "zh-CN", "pt-BR", "ar-EG", "id-ID", "in") to a supported LocaleCode.
 */
export function matchLocaleTag(tag: string): LocaleCode | null {
  const normalized = tag.trim().toLowerCase().replace(/_/g, '-');
  if (!normalized) return null;
  const primary = normalized.split('-')[0];
  // Legacy Android/Java code for Indonesian
  if (primary === 'in') return 'id';
  if (isLocaleCode(primary)) return primary;
  return null;
}

export function detectBrowserLocale(): LocaleCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates: string[] = [];
  if (Array.isArray(navigator.languages)) {
    candidates.push(...navigator.languages);
  }
  if (typeof navigator.language === 'string') {
    candidates.push(navigator.language);
  }
  for (const candidate of candidates) {
    const matched = matchLocaleTag(candidate);
    if (matched) return matched;
  }
  return 'en';
}

export function resolveLocale(setting: LocaleSetting): LocaleCode {
  if (setting !== 'auto' && isLocaleCode(setting)) {
    return setting;
  }
  return detectBrowserLocale();
}

export function formatMessage(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const val = params[key];
    return val === undefined ? match : String(val);
  });
}

export function localizeExercise(
  exercise: VoiceExercise,
  messages: TranslationMessages
): VoiceExercise {
  const tr = messages.exercises[exercise.id];
  if (!tr) return exercise;
  return {
    ...exercise,
    title: tr.title,
    goal: tr.goal,
    science: tr.science,
    watchFor: tr.watchFor,
    samplePrompt: tr.samplePrompt,
    steps: exercise.steps.map((step, idx) => ({
      ...step,
      cue: tr.steps[idx] ?? step.cue,
    })),
  };
}

export function getLocalizedExercises(messages: TranslationMessages): VoiceExercise[] {
  return EXERCISES.map((ex) => localizeExercise(ex, messages));
}

export function getLocalizedRoutines(messages: TranslationMessages): PracticeRoutine[] {
  return PRACTICE_ROUTINES.map((routine) => {
    const tr = messages.routines[routine.id];
    if (!tr) return routine;
    return {
      ...routine,
      title: tr.title,
      focus: tr.focus,
    };
  });
}

export function getLocalizedRoutineExercises(
  routine: PracticeRoutine,
  messages: TranslationMessages
): VoiceExercise[] {
  return routine.exerciseIds
    .map((id) => EXERCISES.find((ex) => ex.id === id))
    .filter((ex): ex is VoiceExercise => ex !== undefined)
    .map((ex) => localizeExercise(ex, messages));
}

export function getLocalizedPrompts(messages: TranslationMessages): ReadingPrompt[] {
  return READING_PROMPTS.map((prompt) => {
    const tr = messages.prompts[prompt.id];
    if (!tr) return prompt;
    return {
      ...prompt,
      label: tr.label,
      focus: tr.focus,
      text: tr.text,
    };
  });
}

export function getLocalizedPresets(messages: TranslationMessages) {
  return TARGET_PRESETS.map((preset) => {
    const tr = messages.presets[preset.id];
    if (!tr) return preset;
    return {
      ...preset,
      label: tr.label,
      description: tr.description,
    };
  });
}

export interface I18nContextValue {
  locale: LocaleCode;
  meta: LocaleMeta;
  dir: 'ltr' | 'rtl';
  messages: TranslationMessages;
  t: (template: string, params?: Record<string, string | number>) => string;
}

const DEFAULT_I18N: I18nContextValue = {
  locale: 'en',
  meta: getLocaleMeta('en'),
  dir: 'ltr',
  messages: en,
  t: formatMessage,
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_I18N);

export function I18nProvider({
  locale,
  children,
}: {
  locale: LocaleCode;
  children: ReactNode;
}) {
  const value = useMemo<I18nContextValue>(() => {
    const meta = getLocaleMeta(locale);
    return {
      locale,
      meta,
      dir: meta.dir,
      messages: LOCALES[locale] ?? en,
      t: formatMessage,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
