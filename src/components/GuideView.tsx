import { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Mic, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { VoiceAudioEngine, measureRoomAmbientDb } from '../audio/engine';
import { DEFAULT_TARGETS } from '../audio/types';
import { frequencyToNote } from '../audio/yin';
import {
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  getLocaleMeta,
  getLocalizedPresets,
  useI18n,
  type LocaleSetting,
} from '../i18n/index';
import { getRuntimePlatform, triggerLightHaptic } from '../native/capacitor';
import type { AppSettings, PaperTheme } from '../storage/settings';

interface GuideViewProps {
  settings: AppSettings;
  takesCount: number;
  logsCount: number;
  onUpdateSettings: (next: AppSettings | ((prev: AppSettings) => AppSettings)) => void;
}

export function GuideView({
  settings,
  takesCount,
  logsCount,
  onUpdateSettings,
}: GuideViewProps) {
  const { messages, t } = useI18n();
  const g = messages.guide;

  const [tonePreviewing, setTonePreviewing] = useState(false);
  const [calibratingNoise, setCalibratingNoise] = useState(false);
  const [noiseNotice, setNoiseNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [resetNotice, setResetNotice] = useState('');
  const [onboardingNotice, setOnboardingNotice] = useState('');

  const previewEngineRef = useRef<VoiceAudioEngine | null>(null);
  const calibrateAbortRef = useRef<AbortController | null>(null);
  const { targets } = settings;
  const refNote = frequencyToNote(targets.referenceToneHz);
  const platform = getRuntimePlatform();

  const localizedPresets = useMemo(() => getLocalizedPresets(messages), [messages]);
  const activePreset = localizedPresets.find((p) => p.id === targets.presetId) ?? null;
  const detectedMeta = getLocaleMeta(detectBrowserLocale());

  useEffect(() => {
    return () => {
      calibrateAbortRef.current?.abort();
      calibrateAbortRef.current = null;
      previewEngineRef.current?.dispose();
      previewEngineRef.current = null;
    };
  }, []);

  const updateTargets = (patch: Partial<AppSettings['targets']>) => {
    setResetNotice('');
    onUpdateSettings((prev) => ({
      ...prev,
      targets: {
        ...prev.targets,
        ...patch,
      },
    }));
  };

  const applyPreset = (presetId: string) => {
    const preset = localizedPresets.find((p) => p.id === presetId);
    if (!preset) return;
    void triggerLightHaptic();
    updateTargets({
      presetId: preset.id,
      pitchMinHz: preset.pitchMinHz,
      pitchMaxHz: preset.pitchMaxHz,
      sizeTargetMin: preset.sizeTargetMin,
      weightTargetMax: preset.weightTargetMax,
      referenceToneHz: preset.referenceToneHz,
    });
  };

  const setTheme = (theme: PaperTheme) => {
    void triggerLightHaptic();
    onUpdateSettings((prev) => ({ ...prev, theme }));
  };

  const setLocale = (nextLocale: LocaleSetting) => {
    void triggerLightHaptic();
    onUpdateSettings((prev) => ({ ...prev, locale: nextLocale }));
  };

  const handleTestTone = async () => {
    setTonePreviewing(true);
    try {
      if (!previewEngineRef.current) {
        previewEngineRef.current = new VoiceAudioEngine(targets, {
          onFrame: () => {},
          onStatusChange: () => {},
        });
      }
      await previewEngineRef.current.playReferenceTone(targets.referenceToneHz, 1.5, () => {
        setTonePreviewing(false);
      });
    } catch {
      setTonePreviewing(false);
    }
  };

  const handleCalibrateRoomNoise = async () => {
    void triggerLightHaptic();
    calibrateAbortRef.current?.abort();
    const controller = new AbortController();
    calibrateAbortRef.current = controller;
    setCalibratingNoise(true);
    setNoiseNotice(null);
    const ambientDb = await measureRoomAmbientDb(1400, controller.signal);
    if (controller.signal.aborted) return;
    if (calibrateAbortRef.current === controller) {
      calibrateAbortRef.current = null;
    }
    setCalibratingNoise(false);
    if (ambientDb === null) {
      setNoiseNotice({ text: g.calibrateNoiseError, error: true });
      return;
    }
    // Snap recommended noise gate to nearest even dB, +8 dB above ambient room hum
    const rawGate = Math.max(-64, Math.min(-28, ambientDb + 8));
    const snappedGate = Math.round(rawGate / 2) * 2;
    updateTargets({ noiseGateDb: snappedGate });
    setNoiseNotice({
      text: t(g.calibrateNoiseDone, { ambient: ambientDb, gate: snappedGate }),
      error: false,
    });
  };

  const handleResetTargets = () => {
    void triggerLightHaptic();
    onUpdateSettings((prev) => ({
      ...prev,
      targets: { ...DEFAULT_TARGETS },
    }));
    setResetNotice(g.resetTargetsDone);
  };

  const pitchRangeInvalid = targets.pitchMinHz >= targets.pitchMaxHz - 10;

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>{g.heading}</h1>
          <p className="view-head__sub">{g.sub}</p>
        </div>
      </header>

      <div className="settings-grid">
        {/* Column 1: Language, Personal Targets, Comfort & Appearance */}
        <div className="settings-section">
          <section className="settings-block" aria-labelledby="language-heading">
            <div className="settings-block__title-row">
              <Globe size={18} aria-hidden="true" />
              <h2 id="language-heading">{g.languageHeading}</h2>
            </div>
            <p>{g.languageIntro}</p>

            <div className="lang-grid" role="group" aria-label={g.languageGroupAria}>
              <button
                type="button"
                className="preset-btn preset-btn--lang preset-btn--lang-auto"
                aria-pressed={settings.locale === 'auto'}
                onClick={() => setLocale('auto')}
              >
                <span className="preset-btn__name">{g.languageAutoLabel}</span>
                <span className="preset-btn__range">
                  {t(g.languageAutoDetected, { lang: detectedMeta.nativeName })}
                </span>
              </button>
              {SUPPORTED_LOCALES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className="preset-btn preset-btn--lang"
                  aria-pressed={settings.locale === item.code}
                  onClick={() => setLocale(item.code)}
                >
                  <span className="preset-btn__name" lang={item.code} dir="auto">
                    {item.nativeName}
                  </span>
                  <span className="preset-btn__range" lang={item.code}>
                    {item.shortLabel}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="settings-block" aria-labelledby="targets-heading">
            <h2 id="targets-heading">{g.targetsHeading}</h2>
            <p>{g.targetsIntro}</p>

            <div className="preset-list" role="group" aria-label={g.presetsAria}>
              {localizedPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="preset-btn"
                  aria-pressed={targets.presetId === preset.id}
                  onClick={() => applyPreset(preset.id)}
                >
                  <span className="preset-btn__name">{preset.label}</span>
                  <span className="preset-btn__range">
                    {t(g.pitchRange, { min: preset.pitchMinHz, max: preset.pitchMaxHz })}
                  </span>
                </button>
              ))}
            </div>

            {activePreset && (
              <p className="field__help">{activePreset.description}</p>
            )}

            <div className="field">
              <label className="field__label" htmlFor="pitch-min">
                <span>{g.pitchFloor}</span>
                <span className="num ltr-num">{targets.pitchMinHz}&nbsp;Hz</span>
              </label>
              <input
                id="pitch-min"
                type="range"
                className="range-input"
                min={110}
                max={260}
                step={5}
                value={targets.pitchMinHz}
                aria-invalid={pitchRangeInvalid}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateTargets({
                    presetId: 'custom',
                    pitchMinHz: val,
                    pitchMaxHz: Math.max(targets.pitchMaxHz, val + 20),
                  });
                }}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="pitch-max">
                <span>{g.pitchCeiling}</span>
                <span className="num ltr-num">{targets.pitchMaxHz}&nbsp;Hz</span>
              </label>
              <input
                id="pitch-max"
                type="range"
                className="range-input"
                min={150}
                max={330}
                step={5}
                value={targets.pitchMaxHz}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateTargets({
                    presetId: 'custom',
                    pitchMaxHz: val,
                    pitchMinHz: Math.min(targets.pitchMinHz, val - 20),
                  });
                }}
              />
              <span className="field__help">{g.pitchBandHelp}</span>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="size-min">
                <span>{g.sizeGoal}</span>
                <span className="num ltr-num">
                  {t(g.sizeGoalUnit, { val: targets.sizeTargetMin })}
                </span>
              </label>
              <input
                id="size-min"
                type="range"
                className="range-input"
                min={35}
                max={80}
                step={2}
                value={targets.sizeTargetMin}
                onChange={(e) =>
                  updateTargets({ presetId: 'custom', sizeTargetMin: Number(e.target.value) })
                }
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="weight-max">
                <span>{g.weightCeiling}</span>
                <span className="num">
                  {t(g.weightCeilingUnit, { val: targets.weightTargetMax })}
                </span>
              </label>
              <input
                id="weight-max"
                type="range"
                className="range-input"
                min={20}
                max={65}
                step={2}
                value={targets.weightTargetMax}
                onChange={(e) =>
                  updateTargets({ presetId: 'custom', weightTargetMax: Number(e.target.value) })
                }
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="ref-tone">
                <span>{g.refTone}</span>
                <span className="num ltr-num">
                  {refNote.noteName} ({Math.round(targets.referenceToneHz)}&nbsp;Hz)
                </span>
              </label>
              <input
                id="ref-tone"
                type="range"
                className="range-input"
                min={130}
                max={294}
                step={1}
                value={targets.referenceToneHz}
                onChange={(e) => updateTargets({ referenceToneHz: Number(e.target.value) })}
              />
              <div className="toolbar-row">
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={tonePreviewing}
                  onClick={() => void handleTestTone()}
                >
                  <Volume2 size={16} aria-hidden="true" />
                  <span>{tonePreviewing ? g.playingTone : g.previewTone}</span>
                </button>
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="noise-gate">
                <span>{g.noiseGate}</span>
                <span className="num ltr-num">{targets.noiseGateDb}&nbsp;dBFS</span>
              </label>
              <input
                id="noise-gate"
                type="range"
                className="range-input"
                min={-64}
                max={-28}
                step={2}
                value={targets.noiseGateDb}
                onChange={(e) => updateTargets({ noiseGateDb: Number(e.target.value) })}
              />
              <span className="field__help">{g.noiseGateHelp}</span>
              <div className="toolbar-row">
                <button
                  type="button"
                  className="btn btn--quiet"
                  disabled={calibratingNoise}
                  onClick={() => void handleCalibrateRoomNoise()}
                >
                  <Mic size={16} aria-hidden="true" />
                  <span>{calibratingNoise ? g.calibrateNoiseWorking : g.calibrateNoiseBtn}</span>
                </button>
                <button type="button" className="btn btn--quiet" onClick={handleResetTargets}>
                  <RotateCcw size={16} aria-hidden="true" />
                  <span>{g.resetTargetsBtn}</span>
                </button>
              </div>
              {noiseNotice && (
                <div
                  className={`alert-banner ${noiseNotice.error ? 'alert-banner--error' : 'alert-banner--ok'}`}
                  role="status"
                >
                  <div className="alert-banner__body">
                    <span>{noiseNotice.text}</span>
                  </div>
                </div>
              )}
              {resetNotice && (
                <div className="alert-banner alert-banner--ok" role="status">
                  <div className="alert-banner__body">
                    <span>{resetNotice}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="field">
              <label className="field__label" htmlFor="custom-script">
                <span>{g.customScriptLabel}</span>
              </label>
              <textarea
                id="custom-script"
                className="field__textarea"
                value={settings.customPrompt}
                placeholder={g.customScriptPlaceholder}
                onChange={(e) => {
                  const nextPrompt = e.target.value;
                  onUpdateSettings((prev) => ({ ...prev, customPrompt: nextPrompt }));
                }}
              />
              <span className="field__help">{g.customScriptHelp}</span>
            </div>

            <div className="field">
              <span className="field__label">{g.appearanceLabel}</span>
              <div className="seg" role="group" aria-label={g.appearanceAria}>
                <button
                  type="button"
                  className="seg__btn"
                  aria-pressed={settings.theme === 'light'}
                  onClick={() => setTheme('light')}
                >
                  {g.lightStock}
                </button>
                <button
                  type="button"
                  className="seg__btn"
                  aria-pressed={settings.theme === 'dark'}
                  onClick={() => setTheme('dark')}
                >
                  {g.darkStock}
                </button>
              </div>
            </div>
          </section>

          <section className="settings-block" aria-labelledby="comfort-heading">
            <h2 id="comfort-heading">{g.comfortHeading}</h2>

            <label className="check-row" htmlFor="simple-readouts">
              <input
                id="simple-readouts"
                type="checkbox"
                checked={settings.simpleReadouts}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onUpdateSettings((prev) => ({ ...prev, simpleReadouts: checked }));
                }}
              />
              <span className="check-row__text">
                <strong>{g.simpleReadoutsLabel}</strong>
                <span className="field__help">{g.simpleReadoutsHelp}</span>
              </span>
            </label>

            <label className="check-row" htmlFor="large-prompt">
              <input
                id="large-prompt"
                type="checkbox"
                checked={settings.largePromptText}
                onChange={(e) => {
                  const checked = e.target.checked;
                  onUpdateSettings((prev) => ({ ...prev, largePromptText: checked }));
                }}
              />
              <span className="check-row__text">
                <strong>{g.largePromptLabel}</strong>
                <span className="field__help">{g.largePromptHelp}</span>
              </span>
            </label>

            <div className="toolbar-row">
              <button
                type="button"
                className="btn btn--quiet"
                onClick={() => {
                  onUpdateSettings((prev) => ({
                    ...prev,
                    onboardingDismissed: false,
                    onboardingRequested: true,
                  }));
                  setOnboardingNotice(g.showOnboardingDone);
                }}
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>{g.showOnboardingBtn}</span>
              </button>
            </div>
            {onboardingNotice && (
              <div className="alert-banner alert-banner--ok" role="status">
                <div className="alert-banner__body">
                  <span>{onboardingNotice}</span>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Column 2: Voice Science Primer, FAQ, Safety, Shortcuts & Offline Privacy */}
        <div className="settings-section">
          <section aria-labelledby="primer-heading">
            <h2 id="primer-heading">{g.primerHeading}</h2>
            <dl className="primer-dl">
              {g.primer.map((item) => (
                <div key={item.term} className="primer-dl__row">
                  <dt>{item.term}</dt>
                  <dd>{item.body}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="faq-heading">
            <h2 id="faq-heading">{g.faqHeading}</h2>
            <div className="faq-list">
              {g.faq.map((item) => (
                <details key={item.question} className="faq-item">
                  <summary className="faq-item__q">{item.question}</summary>
                  <p className="faq-item__a">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="safety-band" aria-labelledby="safety-heading">
            <h2 id="safety-heading">{g.safetyHeading}</h2>
            <p>{g.safetyP1}</p>
            <p>{g.safetyP2}</p>
          </section>

          <section aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading">{g.shortcutsHeading}</h2>
            <div className="status-kv">
              {g.shortcuts.map((sc) => (
                <div key={sc.key} className="status-kv__row">
                  <kbd className="kbd-key ltr-num">{sc.key}</kbd>
                  <span className="status-kv__val">{sc.action}</span>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="privacy-heading">
            <h2 id="privacy-heading">{g.privacyHeading}</h2>
            <div className="status-kv">
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyRuntimeKey}</span>
                <span className="status-kv__val">{g.platformLabels[platform]}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyNetworkKey}</span>
                <span className="status-kv__val">{g.privacyNetworkVal}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyDspKey}</span>
                <span className="status-kv__val">{g.privacyDspVal}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyFontsKey}</span>
                <span className="status-kv__val">{g.privacyFontsVal}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyPlayKey}</span>
                <span className="status-kv__val">{g.privacyPlayVal}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">{g.privacyLocalDataKey}</span>
                <span className="status-kv__val num">
                  {t(g.privacyLocalDataVal, { takes: takesCount, logs: logsCount })}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
