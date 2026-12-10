import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { MicEngineCallbacks } from './audio/engine';
import * as audioEngine from './audio/engine';
import { DEFAULT_TARGETS, type AcousticFrame, type VoiceTake } from './audio/types';
import { encodeWavPcm16 } from './audio/wav';
import { StudioView } from './components/StudioView';
import {
  clearAllLocalData,
  listTakes,
  savePracticeLog,
  saveTake,
} from './storage/db';

function makeVoicedTake(
  id: string,
  createdAt: number,
  title: string,
  pitchHz: number,
  sizeScore: number,
  weightScore: number,
  fullnessScore: number,
  feeling?: 'relaxed' | 'neutral' | 'tense'
): VoiceTake {
  return {
    id,
    createdAt,
    title,
    promptText: 'Rainbow',
    note: '',
    feeling,
    summary: {
      mode: 'voiced',
      durationSec: 3.5,
      voicedRatio: 0.85,
      medianPitchHz: pitchHz,
      pitchRangeSemitones: 4.5,
      meanSizeScore: sizeScore,
      meanWeightScore: weightScore,
      meanFullnessScore: fullnessScore,
      breathinessRatio: 0.02,
      strainRatio: 0,
      dominantQuadrant: sizeScore >= 50 && weightScore <= 50 ? 'small-light' : 'large-heavy',
      pitchTraceHz: [pitchHz - 4, pitchHz, pitchHz + 5],
    },
    wavBuffer: encodeWavPcm16(new Float32Array(1600), 16000),
  };
}

describe('Voicee 12-language localization & friendliness flows', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearAllLocalData();
    window.history.replaceState(null, '', '/?tab=studio');
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
  });

  it('switches live between English, Arabic (RTL), and Chinese (LTR) via topbar selector and updates exercises & prompts', async () => {
    const user = userEvent.setup();
    render(<App />);

    const select = screen.getByRole('combobox', { name: /app language/i });
    await user.selectOptions(select, 'ar');

    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading', { name: 'استوديو الصوت المباشر' })).toBeInTheDocument();
    expect(screen.getByText('نص قوس قزح (البداية)')).toBeInTheDocument();

    // Navigate to Practice in Arabic -> localized drill titles
    await user.click(screen.getAllByRole('button', { name: 'التدريب' })[0]);
    expect(screen.getByRole('heading', { name: 'تمارين صوتية موجهة' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /انزلاق الطبقة برفرفة الشفاه/i })).toBeInTheDocument();

    // Switch to Simplified Chinese -> back to LTR
    const arSelect = screen.getByRole('combobox', { name: 'لغة التطبيق' });
    await user.selectOptions(arSelect, 'zh');

    expect(document.documentElement.lang).toBe('zh');
    expect(document.documentElement.dir).toBe('ltr');
    expect(screen.getByRole('heading', { name: '引导式发声练习' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /颤唇音高滑音/i })).toBeInTheDocument();
  });

  it('honors ?lang=fr URL parameter on initial load and switches languages from Guide grid', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=guide&lang=fr');
    render(<App />);

    expect(document.documentElement.lang).toBe('fr');
    expect(screen.getByRole('heading', { name: 'Guide et réglages' })).toBeInTheDocument();

    // Pick Urdu from the 12-language grid -> sets RTL immediately and syncs ?lang=ur
    await user.click(screen.getByRole('button', { name: /اردو/i }));
    expect(document.documentElement.lang).toBe('ur');
    expect(document.documentElement.dir).toBe('rtl');
    expect(window.location.search).toContain('lang=ur');
    expect(screen.getByRole('heading', { name: 'گائیڈ اور سیٹنگز' })).toBeInTheDocument();
  });

  it('auto-advances the in-Studio drill pace timer cleanly without skipping steps under StrictMode', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<App />);

    await user.click(screen.getByRole('button', { name: /start 2-min warmup/i }));
    expect(screen.getByText(/step 1 of 4 \(15s\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /start pace/i }));
    await act(async () => {
      vi.advanceTimersByTime(15_000);
    });
    // Must land on step 2 (not skip to step 3!)
    expect(screen.getByText(/step 2 of 4 \(30s\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /pause pace/i }));
    expect(screen.getByRole('button', { name: /start pace/i })).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('supports onboarding quick-start dismissal, warmup launch, and re-enabling from Guide', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).toBeInTheDocument();

    // Dismiss onboarding
    await user.click(screen.getAllByRole('button', { name: /got it, hide tips/i })[0]);
    expect(
      screen.queryByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).not.toBeInTheDocument();

    // Re-show from Guide
    await user.click(screen.getAllByRole('button', { name: /^guide$/i })[0]);
    await user.click(screen.getByRole('button', { name: /show quick-start guide in studio/i }));
    await user.click(screen.getAllByRole('button', { name: /^studio$/i })[0]);

    expect(
      screen.getByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).toBeInTheDocument();

    // Click Start 2-min warmup -> launches Lip trill pitch glides inside Studio
    await user.click(screen.getByRole('button', { name: /start 2-min warmup/i }));
    expect(screen.getByText(/active drill: lip trill pitch glides/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start pace/i })).toBeInTheDocument();
  });

  it('supports Studio tone stepper, metric glossary, simple readouts, inline custom script, large text, and keyboard shortcuts', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Reference tone starts at 196 Hz (G3); step up one semitone -> ~208 Hz
    expect(screen.getByRole('button', { name: /tone g3 196 hz/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /raise reference tone one semitone/i }));
    expect(screen.getByRole('button', { name: /208 hz/i })).toBeInTheDocument();

    // Toggle metric explanations
    await user.click(screen.getByRole('button', { name: /what do these mean\?/i }));
    expect(screen.getByText(/how bright and compact your vocal tract sounds/i)).toBeInTheDocument();

    // Toggle larger reading text
    await user.click(screen.getByRole('button', { name: /larger text/i }));
    expect(screen.getByRole('button', { name: /standard text/i })).toBeInTheDocument();

    // Keyboard shortcut ']' advances reading prompt; typing inside custom script textarea does NOT fire shortcuts
    expect(screen.getByText(/Rainbow Passage \(opening\)/i)).toBeInTheDocument();
    await user.keyboard(']');
    expect(screen.getByText(/Rainbow Passage \(part two\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /custom script/i }));
    const textarea = screen.getByPlaceholderText(/write a real line you say often/i);
    await user.type(textarea, 'Good morning, one oat latte please [[]');
    await user.click(screen.getByRole('button', { name: /save script/i }));

    expect(screen.getByText('Good morning, one oat latte please []')).toBeInTheDocument();
  });

  it('allows clicking any drill step in Practice to jump the timer and displays multi-day streaks', async () => {
    const user = userEvent.setup();
    const now = Date.now();
    await savePracticeLog({
      id: 'streak-today',
      exerciseId: 'sovt-lip-trill',
      completedAt: now,
      durationSec: 120,
      feeling: 'relaxed',
    });
    await savePracticeLog({
      id: 'streak-yesterday',
      exerciseId: 'sovt-straw-hum',
      completedAt: now - 24 * 60 * 60 * 1000,
      durationSec: 120,
      feeling: 'relaxed',
    });

    window.history.replaceState(null, '', '/?tab=practice');
    render(<App />);

    expect(await screen.findByText(/2-day streak/i)).toBeInTheDocument();
    expect(screen.getByText(/2 in last 7 days/i)).toBeInTheDocument();

    // Click step 3 of Lip trill pitch glides (starts at 15 + 30 = 45s -> 0:45)
    await user.click(screen.getByRole('button', { name: /glide slowly up five semitones/i }));
    expect(screen.getByText('0:45 / 2:00')).toBeInTheDocument();
  });

  it('supports Journal progress snapshot, extra trends toggle, search & filter, title rename, playback speed, and localized delete confirmation', async () => {
    const user = userEvent.setup();
    await saveTake(makeVoicedTake('t-1', 10_000, 'Day one baseline', 142, 40, 68, 45, 'neutral'));
    await saveTake(makeVoicedTake('t-2', 20_000, 'Morning resonance win', 196, 68, 32, 90, 'relaxed'));
    await saveTake({
      id: 't-3',
      createdAt: 30_000,
      title: 'Whisper siren check',
      promptText: 'ha to hee',
      note: 'soft airflow',
      summary: {
        mode: 'whisper',
        durationSec: 3.0,
        voicedRatio: 0.75,
        medianPitchHz: null,
        pitchRangeSemitones: 0,
        meanSizeScore: 76,
        meanWeightScore: 50,
        meanFullnessScore: 76,
        breathinessRatio: 0,
        strainRatio: 0,
        dominantQuadrant: 'small-light',
        pitchTraceHz: [50, 70, 80],
      },
      wavBuffer: encodeWavPcm16(new Float32Array(1600), 16000),
    });

    window.history.replaceState(null, '', '/?tab=journal');
    render(<App />);

    // Progress snapshot shows earliest-to-latest voiced delta (+54 Hz)
    expect(await screen.findByRole('heading', { name: /progress snapshot/i })).toBeInTheDocument();
    expect(screen.getByText(/\+54\s*Hz/i)).toBeInTheDocument();

    // Toggle Size & Weight trend charts
    await user.click(screen.getByRole('button', { name: /show size & weight trends/i }));
    expect(screen.getByRole('heading', { name: /vocal size across takes/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /vocal weight across takes/i })).toBeInTheDocument();

    // Search & filter
    await user.click(screen.getByRole('button', { name: /^whisper$/i }));
    expect(screen.getByText('Whisper siren check')).toBeInTheDocument();
    expect(screen.queryByText('Day one baseline')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^all$/i }));
    const search = screen.getByPlaceholderText(/search recordings or notes/i);
    await user.type(search, 'resonance');
    expect(screen.getByText('Morning resonance win')).toBeInTheDocument();
    expect(screen.queryByText('Day one baseline')).not.toBeInTheDocument();
    await user.clear(search);

    // Inline rename title + save note
    await user.click(
      screen.getByRole('button', { name: /edit note and throat feel for morning resonance win/i })
    );
    const titleInput = screen.getByRole('textbox', { name: /edit recording title/i });
    await user.clear(titleInput);
    await user.type(titleInput, 'Week two breakthrough');
    await user.click(screen.getByRole('button', { name: /save note/i }));
    expect(await screen.findByText('Week two breakthrough')).toBeInTheDocument();
    expect((await listTakes()).some((item) => item.title === 'Week two breakthrough')).toBe(true);

    // Switch to French and test localized delete confirmation word ("SUPPRIMER")
    const pauseSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
    await user.selectOptions(screen.getByRole('combobox', { name: /app language/i }), 'fr');
    await user.click(screen.getByRole('button', { name: /effacer toutes les données locales/i }));
    const confirmInput = screen.getByPlaceholderText('SUPPRIMER');
    await user.type(confirmInput, 'SUPPRIMER');
    await user.click(screen.getByRole('button', { name: /confirmer l’effacement/i }));
    expect(
      await screen.findByRole('heading', { name: /aucun enregistrement pour l’instant/i })
    ).toBeInTheDocument();
    pauseSpy.mockRestore();
  });

  it('calibrates room noise gate and resets targets in Guide', async () => {
    const user = userEvent.setup();
    const ambientSpy = vi.spyOn(audioEngine, 'measureRoomAmbientDb').mockResolvedValue(-54);

    window.history.replaceState(null, '', '/?tab=guide');
    render(<App />);

    await user.click(screen.getByRole('button', { name: /measure quiet room/i }));
    expect(
      await screen.findByText(/room measured at -54 dbfs\. noise gate set to -46 dbfs\./i)
    ).toBeInTheDocument();
    expect(ambientSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /reset targets to default/i }));
    expect(screen.getByText(/targets reset to feminine balanced defaults/i)).toBeInTheDocument();

    // Error path when mic unavailable during calibration
    ambientSpy.mockResolvedValueOnce(null);
    await user.click(screen.getByRole('button', { name: /measure quiet room/i }));
    expect(
      await screen.findByText(/could not access the microphone to measure room noise/i)
    ).toBeInTheDocument();

    ambientSpy.mockRestore();
  });

  it('updates live coaching cue and hides F1/F2/F3 when Simple readouts mode is enabled', async () => {
    let capturedCallbacks: MicEngineCallbacks | null = null;
    const startSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'start')
      .mockImplementation(async function (this: unknown) {
        capturedCallbacks = (this as { callbacks: MicEngineCallbacks }).callbacks;
        capturedCallbacks.onStatusChange('listening');
        return true;
      });
    const stopSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'stop')
      .mockImplementation(() => {});

    const user = userEvent.setup();
    render(
      <StudioView
        targets={DEFAULT_TARGETS}
        customPrompt=""
        activeExercise={null}
        activeRoutine={null}
        routineStepIndex={-1}
        routineLength={0}
        hasNextRoutineExercise={false}
        anchorTake={null}
        onClearExercise={() => {}}
        onNextRoutineExercise={() => {}}
        onUnpinAnchor={() => {}}
        onTakeSaved={async () => {}}
        onUpdateTakeFeeling={async () => {}}
        onLogComplete={async () => {}}
        onGoToJournal={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: /start mic/i }));

    const inTargetFrame: AcousticFrame = {
      timestampMs: 2000,
      rmsDb: -22,
      isActive: true,
      isVoiced: true,
      mode: 'voiced',
      pitch: { frequencyHz: 198, clarity: 0.96, noteName: 'G3', centsOffset: 0 },
      formants: {
        f1Hz: 620,
        f2Hz: 2020,
        f3Hz: 3010,
        poles: [],
        spectralCentroidHz: 1700,
        sizeScore: 72,
        confidence: 0.95,
      },
      weight: {
        weightScore: 30,
        h1MinusH2Db: 10.5,
        spectralTiltDb: -13,
        breathiness: 0.1,
        isBreathy: false,
      },
      fullnessScore: 93,
      quadrant: 'small-light',
      strainRisk: false,
      intonationSemitones: 5.0,
    };

    act(() => {
      capturedCallbacks?.onFrame(inTargetFrame);
    });

    expect(screen.getByText(/right inside your balanced small \+ light zone/i)).toBeInTheDocument();
    expect(screen.getByText(/^in target$/i)).toBeInTheDocument();
    expect(screen.getByText(/F1 620, F2 2020, F3 3010\s*Hz/i)).toBeInTheDocument();

    // Switch to Simple readouts -> hides F1/F2/F3 and H1*-H2* technical jargon
    await user.click(screen.getByRole('button', { name: /simple readouts/i }));
    expect(screen.queryByText(/F1 620/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/H1\*-H2\*/i)).not.toBeInTheDocument();

    // Hollow frame coaching cue
    act(() => {
      capturedCallbacks?.onFrame({
        ...inTargetFrame,
        timestampMs: 2100,
        formants: { ...inTargetFrame.formants, sizeScore: 35 },
        weight: { ...inTargetFrame.weight, weightScore: 32 },
        quadrant: 'large-light',
      });
    });
    expect(screen.getByText(/light weight, roomy resonance/i)).toBeInTheDocument();

    startSpy.mockRestore();
    stopSpy.mockRestore();
  });

  it('restores Quick-Start guide from Guide even when user already has saved takes and practice logs', async () => {
    const user = userEvent.setup();
    await saveTake(makeVoicedTake('existing-1', 10_000, 'Existing take', 190, 62, 34, 86));
    await savePracticeLog({
      id: 'existing-log',
      exerciseId: 'sovt-lip-trill',
      completedAt: Date.now(),
      durationSec: 120,
      feeling: 'relaxed',
    });

    window.history.replaceState(null, '', '/?tab=studio');
    render(<App />);

    // Hidden by default for returning users with data
    expect(await screen.findByRole('heading', { name: /live acoustic studio/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).not.toBeInTheDocument();

    // Restore explicitly from Guide -> MUST actually appear in Studio
    await user.click(screen.getAllByRole('button', { name: /^guide$/i })[0]);
    await user.click(screen.getByRole('button', { name: /show quick-start guide in studio/i }));
    await user.click(screen.getAllByRole('button', { name: /^studio$/i })[0]);
    expect(
      screen.getByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).toBeInTheDocument();

    // Dismissing hides it again
    await user.click(screen.getAllByRole('button', { name: /got it, hide tips/i })[0]);
    expect(
      screen.queryByRole('heading', { name: /welcome to voicee: start in 3 easy steps/i })
    ).not.toBeInTheDocument();
  });

  it('resolves regional & uppercase ?lang= URL tags (e.g. ?lang=zh-CN), supports non-Latin keyboard shortcuts, Practice step 1 highlight, and Journal Enter/Escape + concurrent calibration safety', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=studio&lang=zh-CN');
    const first = render(<App />);

    expect(document.documentElement.lang).toBe('zh');
    expect(screen.getByRole('heading', { name: '实时声学工作室' })).toBeInTheDocument();

    // Non-Latin keyboard shortcut via physical key code (BracketRight with non-ASCII key)
    expect(screen.getByText('彩虹段落（开头）')).toBeInTheDocument();
    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: '】', code: 'BracketRight', bubbles: true })
      );
    });
    expect(screen.getByText('彩虹段落（第二段）')).toBeInTheDocument();

    // Practice view: clicking Step 1 highlights Step 1 with aria-current="step" & localized seconds
    await user.click(screen.getAllByRole('button', { name: '练习' })[0]);
    const step1Btn = screen.getByRole('button', { name: /放松双肩和下巴/i });
    expect(step1Btn).not.toHaveAttribute('aria-current', 'step');
    await user.click(step1Btn);
    expect(step1Btn).toHaveAttribute('aria-current', 'step');
    expect(step1Btn).toHaveTextContent('15 秒');
    first.unmount();

    // Journal inline edit: Escape cancels, Enter saves
    await saveTake(makeVoicedTake('edit-1', 50_000, '原始录音', 195, 65, 34, 88));
    window.history.replaceState(null, '', '/?tab=journal&lang=fr');
    const { unmount } = render(<App />);

    expect(await screen.findByText('原始录音')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /modifier la note/i }));
    const titleBox = screen.getByRole('textbox', { name: /modifier le titre/i });
    await user.type(titleBox, ' brouillon{Escape}');
    expect(screen.queryByRole('textbox', { name: /modifier le titre/i })).not.toBeInTheDocument();
    expect(screen.getByText('原始录音')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /modifier la note/i }));
    const titleBox2 = screen.getByRole('textbox', { name: /modifier le titre/i });
    await user.clear(titleBox2);
    await user.type(titleBox2, 'Prise renommée{Enter}');
    expect(await screen.findByText('Prise renommée')).toBeInTheDocument();

    // Guide async room calibration does not clobber concurrent theme changes
    let resolveAmbient!: (v: number | null) => void;
    const ambientSpy = vi.spyOn(audioEngine, 'measureRoomAmbientDb').mockImplementation(
      () =>
        new Promise((res) => {
          resolveAmbient = res;
        })
    );
    await user.click(screen.getAllByRole('button', { name: /^guide$/i })[0]);
    await user.click(screen.getByRole('button', { name: /mesurer le bruit ambiant/i }));
    // Toggle dark mode while calibration is still awaiting
    await user.click(screen.getByRole('button', { name: /papier encre sombre/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await act(async () => {
      resolveAmbient(-52);
    });
    expect(await screen.findByText(/-52 dBFS/i)).toBeInTheDocument();
    // Theme must STILL be dark (not overwritten by stale settings!)
    expect(document.documentElement.dataset.theme).toBe('dark');
    ambientSpy.mockRestore();

    unmount();
  });

  it('keeps SVG charts direction="ltr" under Arabic RTL and persists Studio discard + Undo cleanly against local storage', async () => {
    const loadSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'load')
      .mockImplementation(() => {});
    const pauseSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
    const startSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'start')
      .mockImplementation(async function (this: unknown) {
        (this as { callbacks: MicEngineCallbacks }).callbacks.onStatusChange('listening');
        return true;
      });
    const recStartSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'startRecording')
      .mockReturnValue(true);
    const recStopSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'stopRecording')
      .mockImplementation(() => ({
        wavBuffer: encodeWavPcm16(new Float32Array(16000), 16000),
        samples16k: new Float32Array(16000),
        sampleRate: 16000,
      }));
    const stopSpy = vi
      .spyOn(audioEngine.VoiceAudioEngine.prototype, 'stop')
      .mockImplementation(() => {});

    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?tab=studio&lang=ar');
    const { container, unmount } = render(<App />);

    expect(document.documentElement.dir).toBe('rtl');
    const svgs = container.querySelectorAll('svg.matrix-svg, svg.contour-svg');
    expect(svgs.length).toBeGreaterThanOrEqual(2);
    svgs.forEach((svg) => {
      expect(svg).toHaveAttribute('direction', 'ltr');
    });

    // Switch back to English and test end-to-end record -> pin -> discard -> Undo against IndexedDB/storage
    await user.selectOptions(screen.getByRole('combobox', { name: 'لغة التطبيق' }), 'en');
    await user.click(screen.getByRole('button', { name: /record take/i }));
    await user.click(screen.getByRole('button', { name: /stop \(/i }));
    expect(await screen.findByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();
    expect(await listTakes()).toHaveLength(1);

    // Pin as anchor then discard -> clears both storage & anchorTakeId
    await user.click(screen.getByRole('button', { name: /pin as anchor/i }));
    expect(screen.getByText(/anchor clip:/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /discard/i }));
    expect(await listTakes()).toHaveLength(0);
    expect(screen.queryByText(/anchor clip:/i)).not.toBeInTheDocument();
    expect(screen.getByText(/discarded .* from local storage/i)).toBeInTheDocument();

    // Undo restores both the take in storage AND the anchor pin
    await user.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(await listTakes()).toHaveLength(1);
    expect(await screen.findByText(/anchor clip:/i)).toBeInTheDocument();

    unmount();
    startSpy.mockRestore();
    recStartSpy.mockRestore();
    recStopSpy.mockRestore();
    stopSpy.mockRestore();
    loadSpy.mockRestore();
    pauseSpy.mockRestore();
  });
});
