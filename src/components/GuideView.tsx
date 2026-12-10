import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { VoiceAudioEngine } from '../audio/engine';
import { TARGET_PRESETS } from '../audio/types';
import { frequencyToNote } from '../audio/yin';
import { getRuntimePlatform } from '../native/capacitor';
import type { AppSettings, PaperTheme } from '../storage/settings';

interface GuideViewProps {
  settings: AppSettings;
  takesCount: number;
  logsCount: number;
  onUpdateSettings: (next: AppSettings) => void;
}

export function GuideView({
  settings,
  takesCount,
  logsCount,
  onUpdateSettings,
}: GuideViewProps) {
  const [tonePreviewing, setTonePreviewing] = useState(false);
  const previewEngineRef = useRef<VoiceAudioEngine | null>(null);
  const { targets } = settings;
  const refNote = frequencyToNote(targets.referenceToneHz);
  const platform = getRuntimePlatform();

  useEffect(() => {
    return () => {
      previewEngineRef.current?.dispose();
      previewEngineRef.current = null;
    };
  }, []);

  const updateTargets = (patch: Partial<AppSettings['targets']>) => {
    onUpdateSettings({
      ...settings,
      targets: {
        ...settings.targets,
        ...patch,
      },
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = TARGET_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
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
    onUpdateSettings({ ...settings, theme });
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

  const pitchRangeInvalid = targets.pitchMinHz >= targets.pitchMaxHz - 10;

  return (
    <div className="container">
      <header className="view-head">
        <div className="view-head__copy">
          <h1>Guide and settings</h1>
          <p className="view-head__sub">
            Tune personal targets, review voice training fundamentals, and inspect offline device behavior.
          </p>
        </div>
      </header>

      <div className="settings-grid">
        {/* Column 1: Personal Targets & Appearance */}
        <section className="settings-section" aria-labelledby="targets-heading">
          <h2 id="targets-heading">Personal voice targets</h2>
          <p>
            No single pitch defines a feminine voice. Choose a comfortable starting band and adjust it as your coordination develops.
          </p>

          <div className="preset-list" role="group" aria-label="Target presets">
            {TARGET_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="preset-btn"
                aria-pressed={targets.presetId === preset.id}
                onClick={() => applyPreset(preset.id)}
              >
                <span className="preset-btn__name">{preset.label}</span>
                <span className="preset-btn__range">
                  {preset.pitchMinHz} to {preset.pitchMaxHz}&nbsp;Hz
                </span>
              </button>
            ))}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="pitch-min">
              <span>Target pitch floor</span>
              <span className="num">{targets.pitchMinHz}&nbsp;Hz</span>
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
              <span>Target pitch ceiling</span>
              <span className="num">{targets.pitchMaxHz}&nbsp;Hz</span>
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
            <span className="field__help">
              Used for the target band in Studio contour charts.
            </span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="size-min">
              <span>Vocal size goal (brightness threshold)</span>
              <span className="num">{targets.sizeTargetMin}+ / 100</span>
            </label>
            <input
              id="size-min"
              type="range"
              className="range-input"
              min={35}
              max={80}
              step={2}
              value={targets.sizeTargetMin}
              onChange={(e) => updateTargets({ presetId: 'custom', sizeTargetMin: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="weight-max">
              <span>Vocal weight ceiling (lower is lighter)</span>
              <span className="num">Under {targets.weightTargetMax} / 100</span>
            </label>
            <input
              id="weight-max"
              type="range"
              className="range-input"
              min={20}
              max={65}
              step={2}
              value={targets.weightTargetMax}
              onChange={(e) => updateTargets({ presetId: 'custom', weightTargetMax: Number(e.target.value) })}
            />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="ref-tone">
              <span>Reference anchor tone</span>
              <span className="num">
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
                <span>{tonePreviewing ? 'Playing tone…' : 'Preview anchor tone'}</span>
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="noise-gate">
              <span>Room noise gate</span>
              <span className="num">{targets.noiseGateDb}&nbsp;dBFS</span>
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
            <span className="field__help">
              Raise toward -34 dB in noisy rooms; lower toward -58 dB for quiet whisper drills.
            </span>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="custom-script">
              <span>Custom reading script for Studio</span>
            </label>
            <textarea
              id="custom-script"
              className="field__textarea"
              value={settings.customPrompt}
              placeholder="Write a real sentence you say often, such as your greeting or coffee order."
              onChange={(e) =>
                onUpdateSettings({ ...settings, customPrompt: e.target.value })
              }
            />
            <span className="field__help">
              Saved locally and pinned as the first reading prompt in Studio.
            </span>
          </div>

          <div className="field">
            <span className="field__label">Paper stock appearance</span>
            <div className="seg" role="group" aria-label="Paper stock theme">
              <button
                type="button"
                className="seg__btn"
                aria-pressed={settings.theme === 'light'}
                onClick={() => setTheme('light')}
              >
                Light cotton stock
              </button>
              <button
                type="button"
                className="seg__btn"
                aria-pressed={settings.theme === 'dark'}
                onClick={() => setTheme('dark')}
              >
                Dark print stock
              </button>
            </div>
          </div>
        </section>

        {/* Column 2: Evidence-Based Voice Science Primer & Privacy/GrapheneOS Info */}
        <div className="settings-section">
          <section aria-labelledby="primer-heading">
            <h2 id="primer-heading">Voice feminization science</h2>
            <dl className="primer-dl">
              <div className="primer-dl__row">
                <dt>Vocal size (resonance and tract length)</dt>
                <dd>
                  Resonance shapes how large or small the vocal tract sounds by shifting formant frequencies (F1, F2, F3) upward. A shorter vocal tract and slightly higher forward tongue position brighten every vowel without forcing pitch uncomfortably high.
                </dd>
              </div>
              <div className="primer-dl__row">
                <dt>Vocal weight (glottal fold mass)</dt>
                <dd>
                  Weight is how thickly your vocal folds close on each vibration cycle. Heavy weight produces dense low buzz; light thin weight sounds agile and clear. Aim for thin clean closure rather than leaky breathiness.
                </dd>
              </div>
              <div className="primer-dl__row">
                <dt>Fullness (the balance between size and weight)</dt>
                <dd>
                  Gender perception listens to size and weight together. Large + light sounds hollow or hooty. Small + heavy sounds pressed and risks vocal strain. Small + light is the natural balanced feminine configuration.
                </dd>
              </div>
              <div className="primer-dl__row">
                <dt>Pitch and prosody</dt>
                <dd>
                  Pitch is supportive rather than primary. A relaxed voice at 175 Hz with small size, light weight, and expressive pitch-led word emphasis reads far more naturally than a strained monotone at 230 Hz.
                </dd>
              </div>
            </dl>
          </section>

          <section className="safety-band" aria-labelledby="safety-heading">
            <h2 id="safety-heading">Vocal safety and rest protocol</h2>
            <p>
              Practice in short five to fifteen minute sessions rather than long marathons. Keep water nearby, warm up with lip trills or straw hums, and stop right away if you feel throat tightness, scratchiness, pain, or hoarseness that lasts past an hour.
            </p>
            <p>
              If persistent discomfort occurs, rest your voice and consider working with a licensed gender-affirming speech-language pathologist (SLP).
            </p>
          </section>

          <section aria-labelledby="privacy-heading">
            <h2 id="privacy-heading">Offline privacy and platform status</h2>
            <div className="status-kv">
              <div className="status-kv__row">
                <span className="status-kv__key">Runtime platform</span>
                <span className="status-kv__val">{platform}</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">Network usage</span>
                <span className="status-kv__val">Zero requests, 100% offline</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">DSP engine</span>
                <span className="status-kv__val">Pure JavaScript (no WASM, JIT-free safe)</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">Fonts and assets</span>
                <span className="status-kv__val">Bundled locally (no external CDN)</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">Google Play Services</span>
                <span className="status-kv__val">Not required (GrapheneOS native)</span>
              </div>
              <div className="status-kv__row">
                <span className="status-kv__key">Local data on device</span>
                <span className="status-kv__val num">
                  {takesCount} recordings, {logsCount} drill logs
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
