import { describe, expect, it } from 'vitest';
import { TARGET_PRESETS } from '../audio/types';
import { EXERCISES, PRACTICE_ROUTINES } from '../data/exercises';
import { READING_PROMPTS } from '../data/prompts';
import {
  LOCALES,
  SUPPORTED_LOCALES,
  formatMessage,
  getLocaleMeta,
  getLocalizedExercises,
  getLocalizedPrompts,
  getLocalizedRoutines,
  matchLocaleTag,
  type LocaleCode,
} from './index';

function extractPlaceholders(str: string): string[] {
  const matches = str.match(/\{(\w+)\}/g) ?? [];
  return [...new Set(matches)].sort();
}

function collectLeaves(obj: unknown, prefix = ''): Array<{ path: string; value: string }> {
  if (typeof obj === 'string') {
    return [{ path: prefix, value: obj }];
  }
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectLeaves(item, `${prefix}[${idx}]`));
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectLeaves(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [];
}

describe('12-language i18n integrity and completeness', () => {
  const expectedCodes: LocaleCode[] = [
    'en',
    'zh',
    'hi',
    'es',
    'fr',
    'ar',
    'bn',
    'pt',
    'ru',
    'ur',
    'id',
    'de',
  ];

  it('ships all 12 most spoken world languages with correct RTL/LTR direction metadata', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(12);
    expect(SUPPORTED_LOCALES.map((l) => l.code)).toEqual(expectedCodes);

    for (const loc of SUPPORTED_LOCALES) {
      expect(loc.nativeName.trim().length).toBeGreaterThan(0);
      expect(loc.deleteConfirmWord.trim().length).toBeGreaterThan(0);
      if (loc.code === 'ar' || loc.code === 'ur') {
        expect(loc.dir).toBe('rtl');
      } else {
        expect(loc.dir).toBe('ltr');
      }
    }
  });

  it('has non-empty translations and matching interpolation placeholders across every key in all 12 locales', () => {
    const enLeaves = collectLeaves(LOCALES.en);
    const enMap = new Map(enLeaves.map((l) => [l.path, l.value]));
    expect(enLeaves.length).toBeGreaterThan(350);

    for (const code of expectedCodes) {
      const leaves = collectLeaves(LOCALES[code]);
      const leafMap = new Map(leaves.map((l) => [l.path, l.value]));

      expect(leaves.length, `leaf count mismatch for ${code}`).toBe(enLeaves.length);

      for (const [path, enVal] of enMap.entries()) {
        const translated = leafMap.get(path);
        expect(translated, `missing key ${path} in ${code}`).toBeDefined();
        expect(translated!.trim().length, `empty string at ${path} in ${code}`).toBeGreaterThan(0);
        expect(
          extractPlaceholders(translated!),
          `placeholder mismatch at ${path} in ${code}`
        ).toEqual(extractPlaceholders(enVal));
      }
    }
  });

  it('translates all 14 exercises (with exact step counts), 3 routines, 6 reading prompts, and 4 presets in every locale', () => {
    for (const code of expectedCodes) {
      const messages = LOCALES[code];

      // 14 exercises & exact step counts
      const localizedExercises = getLocalizedExercises(messages);
      expect(localizedExercises).toHaveLength(EXERCISES.length);
      for (const baseEx of EXERCISES) {
        const tr = messages.exercises[baseEx.id];
        expect(tr, `missing exercise ${baseEx.id} in ${code}`).toBeDefined();
        expect(tr.steps, `step count mismatch for ${baseEx.id} in ${code}`).toHaveLength(
          baseEx.steps.length
        );
      }

      // 3 routines
      const localizedRoutines = getLocalizedRoutines(messages);
      expect(localizedRoutines).toHaveLength(PRACTICE_ROUTINES.length);
      for (const r of PRACTICE_ROUTINES) {
        expect(messages.routines[r.id], `missing routine ${r.id} in ${code}`).toBeDefined();
      }

      // 6 reading prompts
      const localizedPrompts = getLocalizedPrompts(messages);
      expect(localizedPrompts).toHaveLength(READING_PROMPTS.length);
      for (const p of READING_PROMPTS) {
        expect(messages.prompts[p.id], `missing prompt ${p.id} in ${code}`).toBeDefined();
      }

      // 4 presets
      for (const preset of TARGET_PRESETS) {
        expect(messages.presets[preset.id], `missing preset ${preset.id} in ${code}`).toBeDefined();
      }
    }
  });

  it('maps BCP-47 browser language tags accurately and interpolates templates cleanly', () => {
    expect(matchLocaleTag('en-US')).toBe('en');
    expect(matchLocaleTag('zh-CN')).toBe('zh');
    expect(matchLocaleTag('zh_Hans_SG')).toBe('zh');
    expect(matchLocaleTag('hi-IN')).toBe('hi');
    expect(matchLocaleTag('es-MX')).toBe('es');
    expect(matchLocaleTag('fr-CA')).toBe('fr');
    expect(matchLocaleTag('ar-EG')).toBe('ar');
    expect(matchLocaleTag('bn-BD')).toBe('bn');
    expect(matchLocaleTag('pt-BR')).toBe('pt');
    expect(matchLocaleTag('ru-RU')).toBe('ru');
    expect(matchLocaleTag('ur-PK')).toBe('ur');
    expect(matchLocaleTag('id-ID')).toBe('id');
    expect(matchLocaleTag('in')).toBe('id');
    expect(matchLocaleTag('de-AT')).toBe('de');
    expect(matchLocaleTag('sv-SE')).toBeNull();
    expect(matchLocaleTag('')).toBeNull();

    expect(getLocaleMeta('ar').dir).toBe('rtl');
    expect(getLocaleMeta('ur').dir).toBe('rtl');
    expect(formatMessage('Step {step} of {total}', { step: 2, total: 4 })).toBe('Step 2 of 4');
    expect(formatMessage('Hello {missing}', {})).toBe('Hello {missing}');
  });

  it('contains zero em-dashes, en-dashes, double-dash separators, or middle-dot meta separators across all 12 locales', () => {
    for (const code of expectedCodes) {
      const leaves = collectLeaves(LOCALES[code]);
      for (const { path, value } of leaves) {
        expect(value, `em/en-dash found at ${code}:${path}`).not.toMatch(/[\u2014\u2013]/);
        expect(value, `double-hyphen separator found at ${code}:${path}`).not.toMatch(/\w\s--\s\w/);
        expect(value, `middle-dot meta separator found at ${code}:${path}`).not.toMatch(/\s[·•]\s/);
      }
    }
  });
});
