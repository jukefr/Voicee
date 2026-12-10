import { useCallback, useEffect, useMemo, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Activity, BookOpen, ChevronDown, Compass, FileAudio, Globe, Moon, Sun } from 'lucide-react';
import { TARGET_PRESETS, type PracticeLogEntry, type VoiceTake } from './audio/types';
import { GuideView } from './components/GuideView';
import { JournalView } from './components/JournalView';
import { PracticeView } from './components/PracticeView';
import { StudioView } from './components/StudioView';
import {
  type ExerciseCategory,
  type VoiceExercise,
} from './data/exercises';
import {
  I18nProvider,
  LOCALES,
  SUPPORTED_LOCALES,
  getLocaleMeta,
  getLocalizedExercises,
  getLocalizedRoutineExercises,
  getLocalizedRoutines,
  matchLocaleTag,
  resolveLocale,
  type LocaleCode,
  type LocaleSetting,
} from './i18n/index';
import { isNativeRuntime, syncNativeStatusBar, triggerLightHaptic } from './native/capacitor';
import { clearNativeExportCache } from './native/exportFile';
import {
  clearAllLocalData,
  deleteTake,
  listPracticeLogs,
  listTakes,
  savePracticeLog,
  saveTake,
} from './storage/db';
import { loadSettings, saveSettings, type AppSettings } from './storage/settings';

export type AppTab = 'studio' | 'practice' | 'journal' | 'guide';

const VALID_TABS: AppTab[] = ['studio', 'practice', 'journal', 'guide'];
const VALID_CATS: Array<ExerciseCategory | 'all'> = [
  'all',
  'warmup',
  'weight',
  'size',
  'fullness',
  'prosody',
  'integration',
];

function readUrlState(): {
  tab: AppTab;
  category: ExerciseCategory | 'all';
  lang: LocaleCode | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawTab = params.get('tab');
    const rawCat = params.get('cat');
    const rawLang = params.get('lang');
    const tab = VALID_TABS.includes(rawTab as AppTab) ? (rawTab as AppTab) : 'studio';
    const category = VALID_CATS.includes(rawCat as ExerciseCategory | 'all')
      ? (rawCat as ExerciseCategory | 'all')
      : 'all';
    const lang = rawLang ? matchLocaleTag(rawLang) : null;
    return { tab, category, lang };
  } catch {
    return { tab: 'studio', category: 'all', lang: null };
  }
}

function writeUrlState(tab: AppTab, category: ExerciseCategory | 'all'): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    if (tab === 'practice' && category !== 'all') {
      url.searchParams.set('cat', category);
    } else {
      url.searchParams.delete('cat');
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  } catch {
    // Ignore history API restrictions in embedded webviews
  }
}

function syncLangUrlParam(nextLocale: LocaleSetting): void {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('lang')) return;
    if (nextLocale === 'auto') {
      url.searchParams.delete('lang');
    } else {
      url.searchParams.set('lang', nextLocale);
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}`);
  } catch {
    // Ignore history API restrictions in embedded webviews
  }
}

export function App() {
  const initialUrl = readUrlState();
  const [tab, setTab] = useState<AppTab>(initialUrl.tab);
  const [category, setCategory] = useState<ExerciseCategory | 'all'>(initialUrl.category);
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadSettings();
    if (initialUrl.lang) {
      return { ...loaded, locale: initialUrl.lang };
    }
    return loaded;
  });
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);

  const [takes, setTakes] = useState<VoiceTake[]>([]);
  const [practiceLogs, setPracticeLogs] = useState<PracticeLogEntry[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [hasDbError, setHasDbError] = useState(false);

  const resolvedLocale = resolveLocale(settings.locale);
  const localeMeta = getLocaleMeta(resolvedLocale);
  const messages = LOCALES[resolvedLocale];

  // Sync theme, locale, dir, title, skip link, and native mobile status bar
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.lang = resolvedLocale;
    document.documentElement.dir = localeMeta.dir;
    document.title = messages.app.documentTitle;
    const skipLink = document.querySelector<HTMLAnchorElement>('.skip-link');
    if (skipLink) {
      skipLink.textContent = messages.app.skipLink;
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#131620' : '#f2f5f7');
    }
    void syncNativeStatusBar(settings.theme);
    saveSettings(settings);
  }, [settings, resolvedLocale, localeMeta.dir, messages.app.documentTitle, messages.app.skipLink]);

  // Sync tab & filter category to URL query string
  useEffect(() => {
    writeUrlState(tab, category);
  }, [tab, category]);

  // Handle browser back/forward
  useEffect(() => {
    const onPop = () => {
      const next = readUrlState();
      setTab(next.tab);
      setCategory(next.category);
      if (next.lang) {
        setSettings((s) => ({ ...s, locale: next.lang! }));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Handle Android hardware back button cleanly (return to Studio before exiting)
  useEffect(() => {
    if (!isNativeRuntime()) return;
    let removeListener: (() => Promise<void>) | null = null;
    void CapApp.addListener('backButton', () => {
      setTab((current) => {
        if (current !== 'studio') return 'studio';
        void CapApp.exitApp();
        return current;
      });
    }).then((handle) => {
      removeListener = () => handle.remove();
    });
    return () => {
      if (removeListener) void removeListener();
    };
  }, []);

  const refreshLocalData = useCallback(async () => {
    setDbLoading(true);
    setHasDbError(false);
    try {
      const [loadedTakes, loadedLogs] = await Promise.all([listTakes(), listPracticeLogs()]);
      setTakes(loadedTakes);
      setPracticeLogs(loadedLogs);
    } catch {
      setHasDbError(true);
    } finally {
      setDbLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listTakes(), listPracticeLogs()])
      .then(([loadedTakes, loadedLogs]) => {
        if (cancelled) return;
        setTakes(loadedTakes);
        setPracticeLogs(loadedLogs);
        setHasDbError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setHasDbError(true);
      })
      .finally(() => {
        if (!cancelled) setDbLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectTab = (next: AppTab) => {
    void triggerLightHaptic();
    setTab(next);
  };

  const handleSaveTake = async (take: VoiceTake) => {
    await saveTake(take);
    setTakes((prev) => [take, ...prev]);
  };

  const handleDeleteTake = async (id: string) => {
    await deleteTake(id);
    setTakes((prev) => prev.filter((t) => t.id !== id));
    setSettings((s) => (s.anchorTakeId === id ? { ...s, anchorTakeId: null } : s));
  };

  const handleRestoreTake = async (take: VoiceTake, restoreAnchor = false) => {
    await saveTake(take);
    setTakes((prev) => [take, ...prev].sort((a, b) => b.createdAt - a.createdAt));
    if (restoreAnchor) {
      setSettings((s) => ({ ...s, anchorTakeId: take.id }));
    }
  };

  const handleUpdateTakeNote = async (take: VoiceTake, note: string, title?: string) => {
    const updated: VoiceTake = {
      ...take,
      note,
      title: title && title.trim() ? title.trim() : take.title,
    };
    await saveTake(updated);
    setTakes((prev) => prev.map((t) => (t.id === take.id ? updated : t)));
  };

  const handleUpdateTakeFeeling = async (
    take: VoiceTake,
    feeling: 'relaxed' | 'neutral' | 'tense'
  ) => {
    const updated: VoiceTake = { ...take, feeling };
    await saveTake(updated);
    setTakes((prev) => prev.map((t) => (t.id === take.id ? updated : t)));
  };

  const handleToggleAnchorTake = (takeId: string) => {
    void triggerLightHaptic();
    setSettings((s) => ({
      ...s,
      anchorTakeId: s.anchorTakeId === takeId ? null : takeId,
    }));
  };

  const handleLogComplete = async (entry: PracticeLogEntry) => {
    await savePracticeLog(entry);
    setPracticeLogs((prev) => [entry, ...prev]);
  };

  const handleClearAll = async () => {
    await clearAllLocalData();
    await clearNativeExportCache();
    setTakes([]);
    setPracticeLogs([]);
    setSettings((s) => (s.anchorTakeId ? { ...s, anchorTakeId: null } : s));
  };

  const handleLaunchInStudio = (exercise: VoiceExercise, routineId: string | null = null) => {
    setActiveExerciseId(exercise.id);
    setActiveRoutineId(routineId);
    setTab('studio');
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = TARGET_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    void triggerLightHaptic();
    setSettings((s) => ({
      ...s,
      targets: {
        ...s.targets,
        presetId: preset.id,
        pitchMinHz: preset.pitchMinHz,
        pitchMaxHz: preset.pitchMaxHz,
        sizeTargetMin: preset.sizeTargetMin,
        weightTargetMax: preset.weightTargetMax,
        referenceToneHz: preset.referenceToneHz,
      },
    }));
  };

  const localizedExercises = useMemo(() => getLocalizedExercises(messages), [messages]);
  const localizedRoutines = useMemo(() => getLocalizedRoutines(messages), [messages]);

  const activeExercise = activeExerciseId
    ? (localizedExercises.find((ex) => ex.id === activeExerciseId) ?? null)
    : null;
  const activeRoutine = activeRoutineId
    ? (localizedRoutines.find((r) => r.id === activeRoutineId) ?? null)
    : null;
  const activeRoutineExercises = useMemo(
    () => (activeRoutine ? getLocalizedRoutineExercises(activeRoutine, messages) : []),
    [activeRoutine, messages]
  );
  const activeRoutineIndex =
    activeRoutine && activeExercise
      ? activeRoutineExercises.findIndex((ex) => ex.id === activeExercise.id)
      : -1;
  const nextRoutineExercise =
    activeRoutineIndex >= 0 && activeRoutineIndex + 1 < activeRoutineExercises.length
      ? activeRoutineExercises[activeRoutineIndex + 1]
      : null;

  const anchorTake = settings.anchorTakeId
    ? (takes.find((t) => t.id === settings.anchorTakeId) ?? null)
    : null;

  const navItems: Array<{ id: AppTab; label: string; Icon: typeof Activity }> = [
    { id: 'studio', label: messages.nav.studio, Icon: Activity },
    { id: 'practice', label: messages.nav.practice, Icon: Compass },
    { id: 'journal', label: messages.nav.journal, Icon: FileAudio },
    { id: 'guide', label: messages.nav.guide, Icon: BookOpen },
  ];

  const showOnboarding =
    settings.onboardingRequested ||
    (!settings.onboardingDismissed && takes.length === 0 && practiceLogs.length === 0);

  return (
    <I18nProvider locale={resolvedLocale}>
      <div className="app-shell">
        <header className="topbar">
          <div className="container topbar__inner">
            <a
              className="brand"
              href="?tab=studio"
              aria-label={messages.app.brandHomeAria}
              onClick={(e) => {
                e.preventDefault();
                handleSelectTab('studio');
              }}
            >
              <span className="brand__mark" aria-hidden="true">
                <span className="brand__pass brand__pass--sky" />
                <span className="brand__pass brand__pass--pink" />
              </span>
              <span className="brand__wordmark">VOICEE</span>
            </a>

            <nav className="topnav" aria-label={messages.app.primaryNavAria}>
              {navItems.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className="topnav__btn"
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={() => handleSelectTab(id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>

            <div className="topbar__actions">
              <label className="lang-select-wrap">
                <Globe size={16} className="lang-select-wrap__icon" aria-hidden="true" />
                <select
                  className="lang-select"
                  aria-label={messages.app.languageSelectAria}
                  value={settings.locale === 'auto' ? resolvedLocale : settings.locale}
                  onChange={(e) => {
                    const val = e.target.value as LocaleSetting;
                    void triggerLightHaptic();
                    syncLangUrlParam(val);
                    setSettings((s) => ({ ...s, locale: val }));
                  }}
                >
                  {SUPPORTED_LOCALES.map((loc) => (
                    <option key={loc.code} value={loc.code} lang={loc.code}>
                      {loc.nativeName}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="lang-select-wrap__chevron" aria-hidden="true" />
              </label>

              <button
                type="button"
                className="btn btn--quiet btn--icon"
                aria-label={
                  settings.theme === 'dark'
                    ? messages.app.switchToLight
                    : messages.app.switchToDark
                }
                onClick={() => {
                  void triggerLightHaptic();
                  setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }));
                }}
              >
                {settings.theme === 'dark' ? (
                  <Sun size={18} aria-hidden="true" />
                ) : (
                  <Moon size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="workspace">
          {tab === 'studio' && (
            <StudioView
              targets={settings.targets}
              customPrompt={settings.customPrompt}
              activeExercise={activeExercise}
              activeRoutine={activeRoutine}
              routineStepIndex={activeRoutineIndex}
              routineLength={activeRoutineExercises.length}
              hasNextRoutineExercise={nextRoutineExercise !== null}
              anchorTake={anchorTake}
              anchorTakeId={settings.anchorTakeId}
              showOnboarding={showOnboarding}
              simpleReadouts={settings.simpleReadouts}
              largePromptText={settings.largePromptText}
              onClearExercise={() => {
                setActiveExerciseId(null);
                setActiveRoutineId(null);
              }}
              onNextRoutineExercise={() => {
                if (nextRoutineExercise) {
                  setActiveExerciseId(nextRoutineExercise.id);
                }
              }}
              onUnpinAnchor={() => setSettings((s) => ({ ...s, anchorTakeId: null }))}
              onPinTakeAsAnchor={handleToggleAnchorTake}
              onDismissOnboarding={() =>
                setSettings((s) => ({
                  ...s,
                  onboardingDismissed: true,
                  onboardingRequested: false,
                }))
              }
              onSelectPreset={handleApplyPreset}
              onStartWarmup={() => {
                setActiveExerciseId('sovt-lip-trill');
                setActiveRoutineId(null);
                setSettings((s) => ({
                  ...s,
                  onboardingDismissed: true,
                  onboardingRequested: false,
                }));
              }}
              onUpdateReferenceTone={(hz) =>
                setSettings((s) => ({
                  ...s,
                  targets: { ...s.targets, referenceToneHz: hz },
                }))
              }
              onUpdateCustomPrompt={(text) =>
                setSettings((s) => ({ ...s, customPrompt: text }))
              }
              onToggleSimpleReadouts={() =>
                setSettings((s) => ({ ...s, simpleReadouts: !s.simpleReadouts }))
              }
              onToggleLargePromptText={() =>
                setSettings((s) => ({ ...s, largePromptText: !s.largePromptText }))
              }
              onTakeSaved={handleSaveTake}
              onDeleteTake={handleDeleteTake}
              onRestoreTake={handleRestoreTake}
              onUpdateTakeFeeling={handleUpdateTakeFeeling}
              onLogComplete={handleLogComplete}
              onGoToJournal={() => handleSelectTab('journal')}
            />
          )}

          {tab === 'practice' && (
            <PracticeView
              selectedCategory={category}
              onSelectCategory={setCategory}
              practiceLogs={practiceLogs}
              onLogComplete={handleLogComplete}
              onLaunchInStudio={handleLaunchInStudio}
            />
          )}

          {tab === 'journal' && (
            <JournalView
              takes={takes}
              practiceLogs={practiceLogs}
              anchorTakeId={settings.anchorTakeId}
              loading={dbLoading}
              loadError={hasDbError ? messages.app.dbError : ''}
              onRetryLoad={() => void refreshLocalData()}
              onDeleteTake={handleDeleteTake}
              onRestoreTake={handleRestoreTake}
              onUpdateTakeNote={handleUpdateTakeNote}
              onUpdateTakeFeeling={handleUpdateTakeFeeling}
              onToggleAnchorTake={handleToggleAnchorTake}
              onClearAll={handleClearAll}
              onImported={refreshLocalData}
              onGoToStudio={() => handleSelectTab('studio')}
            />
          )}

          {tab === 'guide' && (
            <GuideView
              settings={settings}
              takesCount={takes.length}
              logsCount={practiceLogs.length}
              onUpdateSettings={(updater) => {
                setSettings((prev) => {
                  const next = typeof updater === 'function' ? updater(prev) : updater;
                  if (next.locale !== prev.locale) {
                    syncLangUrlParam(next.locale);
                  }
                  return next;
                });
              }}
            />
          )}
        </main>

        <nav className="bottomnav" aria-label={messages.app.mobileNavAria}>
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className="bottomnav__btn"
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => handleSelectTab(id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>
    </I18nProvider>
  );
}

export default App;
