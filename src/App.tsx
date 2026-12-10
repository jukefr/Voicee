import { useCallback, useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Activity, BookOpen, Compass, FileAudio, Moon, Sun } from 'lucide-react';
import type { PracticeLogEntry, VoiceTake } from './audio/types';
import { GuideView } from './components/GuideView';
import { JournalView } from './components/JournalView';
import { PracticeView } from './components/PracticeView';
import { StudioView } from './components/StudioView';
import {
  PRACTICE_ROUTINES,
  getRoutineExercises,
  type ExerciseCategory,
  type VoiceExercise,
} from './data/exercises';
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

function readUrlState(): { tab: AppTab; category: ExerciseCategory | 'all' } {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawTab = params.get('tab');
    const rawCat = params.get('cat');
    const tab = VALID_TABS.includes(rawTab as AppTab) ? (rawTab as AppTab) : 'studio';
    const category = VALID_CATS.includes(rawCat as ExerciseCategory | 'all')
      ? (rawCat as ExerciseCategory | 'all')
      : 'all';
    return { tab, category };
  } catch {
    return { tab: 'studio', category: 'all' };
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

const NAV_ITEMS: Array<{ id: AppTab; label: string; Icon: typeof Activity }> = [
  { id: 'studio', label: 'Studio', Icon: Activity },
  { id: 'practice', label: 'Practice', Icon: Compass },
  { id: 'journal', label: 'Journal', Icon: FileAudio },
  { id: 'guide', label: 'Guide', Icon: BookOpen },
];

export function App() {
  const initialUrl = readUrlState();
  const [tab, setTab] = useState<AppTab>(initialUrl.tab);
  const [category, setCategory] = useState<ExerciseCategory | 'all'>(initialUrl.category);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeExercise, setActiveExercise] = useState<VoiceExercise | null>(null);
  const [activeRoutineId, setActiveRoutineId] = useState<string | null>(null);

  const [takes, setTakes] = useState<VoiceTake[]>([]);
  const [practiceLogs, setPracticeLogs] = useState<PracticeLogEntry[]>([]);
  const [dbLoading, setDbLoading] = useState(true);
  const [dbError, setDbError] = useState('');

  // Sync theme to document root & native mobile status bar
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#131620' : '#f2f5f7');
    }
    void syncNativeStatusBar(settings.theme);
    saveSettings(settings);
  }, [settings]);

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
    setDbError('');
    try {
      const [loadedTakes, loadedLogs] = await Promise.all([listTakes(), listPracticeLogs()]);
      setTakes(loadedTakes);
      setPracticeLogs(loadedLogs);
    } catch {
      setDbError('Local browser storage is currently unavailable. Retry or check storage permissions.');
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
        setDbError('');
      })
      .catch(() => {
        if (cancelled) return;
        setDbError(
          'Local browser storage is currently unavailable. Retry or check storage permissions.'
        );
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

  const handleUpdateTakeNote = async (take: VoiceTake, note: string) => {
    const updated = { ...take, note };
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
    setActiveExercise(exercise);
    setActiveRoutineId(routineId);
    setTab('studio');
  };

  const activeRoutine = activeRoutineId
    ? (PRACTICE_ROUTINES.find((r) => r.id === activeRoutineId) ?? null)
    : null;
  const activeRoutineExercises = activeRoutine ? getRoutineExercises(activeRoutine) : [];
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

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar__inner">
          <a
            className="brand"
            href="?tab=studio"
            aria-label="Voicee home"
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

          <nav className="topnav" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, Icon }) => (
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
            <button
              type="button"
              className="btn btn--quiet btn--icon"
              aria-label={
                settings.theme === 'dark' ? 'Switch to light stock' : 'Switch to dark stock'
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
            onClearExercise={() => {
              setActiveExercise(null);
              setActiveRoutineId(null);
            }}
            onNextRoutineExercise={() => {
              if (nextRoutineExercise) {
                setActiveExercise(nextRoutineExercise);
              }
            }}
            onUnpinAnchor={() => setSettings((s) => ({ ...s, anchorTakeId: null }))}
            onTakeSaved={handleSaveTake}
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
            loadError={dbError}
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
            onUpdateSettings={setSettings}
          />
        )}
      </main>

      <nav className="bottomnav" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => (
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
  );
}

export default App;
