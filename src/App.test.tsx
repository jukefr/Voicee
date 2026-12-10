import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { DEFAULT_TARGETS } from './audio/types';
import { encodeWavPcm16 } from './audio/wav';
import { CONTOUR_WINDOW_SEC, PitchContourChart } from './components/PitchContourChart';
import { clearAllLocalData, listPracticeLogs, listTakes, savePracticeLog, saveTake } from './storage/db';

describe('Voicee App integration flows', () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearAllLocalData();
    window.history.replaceState(null, '', '/?tab=studio');
  });

  it('renders Studio with Overprint Fullness Matrix, toggles Whisper mode, and cycles reading prompts', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: /live acoustic studio/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /fullness matrix/i })).toBeInTheDocument();
    expect(screen.getByText(/Rainbow Passage \(opening\)/i)).toBeInTheDocument();

    // Switch to Whisper resonance mode
    await user.click(screen.getByRole('button', { name: /whisper resonance/i }));
    expect(screen.getByText(/whisper resonance contour/i)).toBeInTheDocument();

    // Cycle to next reading prompt
    await user.click(screen.getByRole('button', { name: /next reading prompt/i }));
    expect(screen.getByText(/Rainbow Passage \(part two\)/i)).toBeInTheDocument();
  });

  it('filters drills in Practice, launches Whisper Siren into Studio in whisper mode, and handles tension check-in', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /^practice$/i })[0]);
    expect(screen.getByRole('heading', { name: /guided practice drills/i })).toBeInTheDocument();
    expect(window.location.search).toContain('tab=practice');

    // Filter to Vocal size
    await user.click(screen.getByRole('button', { name: /^vocal size$/i }));
    expect(window.location.search).toContain('cat=size');
    expect(screen.getByRole('button', { name: /whisper siren/i })).toBeInTheDocument();

    // Select Whisper Siren and log a Felt tension check-in
    await user.click(screen.getByRole('button', { name: /whisper siren/i }));
    await user.click(screen.getByRole('button', { name: /felt tension/i }));
    expect(
      await screen.findByText(/stop drilling for now, sip water/i)
    ).toBeInTheDocument();

    // Launch drill in Studio -> activates whisper mode automatically
    await user.click(screen.getByRole('button', { name: /open in studio/i }));
    expect(screen.getByRole('heading', { name: /live acoustic studio/i })).toBeInTheDocument();
    expect(screen.getByText(/active drill: whisper siren/i)).toBeInTheDocument();
    expect(screen.getByText(/whisper resonance contour/i)).toBeInTheDocument();
  });

  it('renders Journal empty state, full table with A/B comparison, and delete with Undo', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /^journal$/i })[0]);
    expect(await screen.findByRole('heading', { name: /no recordings saved yet/i })).toBeInTheDocument();

    // Seed two real WAV takes and reload view
    const wav = encodeWavPcm16(new Float32Array(1600), 16000);
    await saveTake({
      id: 'take-a',
      createdAt: 10000,
      title: 'Baseline day one',
      promptText: 'Rainbow',
      note: '',
      summary: {
        durationSec: 4.0,
        voicedRatio: 0.75,
        medianPitchHz: 145,
        pitchRangeSemitones: 2.8,
        meanSizeScore: 38,
        meanWeightScore: 68,
        meanFullnessScore: 42,
        breathinessRatio: 0.02,
        strainRatio: 0.05,
        dominantQuadrant: 'large-heavy',
        pitchTraceHz: [140, 145, 150],
      },
      wavBuffer: wav,
    });
    await saveTake({
      id: 'take-b',
      createdAt: 20000,
      title: 'Week three check',
      promptText: 'Rainbow',
      note: '',
      summary: {
        durationSec: 4.2,
        voicedRatio: 0.82,
        medianPitchHz: 196,
        pitchRangeSemitones: 5.4,
        meanSizeScore: 66,
        meanWeightScore: 34,
        meanFullnessScore: 88,
        breathinessRatio: 0.04,
        strainRatio: 0,
        dominantQuadrant: 'small-light',
        pitchTraceHz: [188, 196, 210],
      },
      wavBuffer: wav,
    });

    // Re-render to load seeded takes
    window.history.replaceState(null, '', '/?tab=journal');
    const { unmount } = render(<App />);

    expect(await screen.findByText('Baseline day one')).toBeInTheDocument();
    expect(screen.getByText('Week three check')).toBeInTheDocument();

    // Compare A and B
    await user.click(screen.getByRole('button', { name: /compare baseline day one/i }));
    await user.click(screen.getByRole('button', { name: /compare week three check/i }));
    expect(screen.getByRole('heading', { name: /side-by-side a\/b comparison/i })).toBeInTheDocument();
    expect(screen.getByText(/\+51\s*Hz/i)).toBeInTheDocument();

    // Delete take and undo
    await user.click(screen.getByRole('button', { name: /delete week three check/i }));
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /delete week three check/i })).not.toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /undo delete/i }));
    expect(await screen.findByRole('button', { name: /delete week three check/i })).toBeInTheDocument();

    unmount();
  });

  it('updates targets and toggles dark stock theme in Guide and Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByRole('button', { name: /^guide$/i })[0]);
    expect(screen.getByRole('heading', { name: /guide and settings/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /warm contralto/i }));
    expect(screen.getByText(/155\s*Hz/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /dark print stock/i }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('triggers audio play() synchronously inside click (iOS WKWebView safe), renders whisper takes truthfully, and allows erasing drill-only logs', async () => {
    const user = userEvent.setup();
    const playSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    const pauseSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
    const loadSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'load')
      .mockImplementation(() => {});

    const wav = encodeWavPcm16(new Float32Array(1600), 16000);
    await saveTake({
      id: 'whisper-1',
      createdAt: 30000,
      title: 'Whisper siren check',
      promptText: 'ha to hee',
      note: '',
      summary: {
        mode: 'whisper',
        durationSec: 3.0,
        voicedRatio: 0.7,
        medianPitchHz: null,
        pitchRangeSemitones: 0,
        meanSizeScore: 78,
        meanWeightScore: 50,
        meanFullnessScore: 78,
        breathinessRatio: 0,
        strainRatio: 0,
        dominantQuadrant: 'small-light',
        pitchTraceHz: [40, 65, 82],
      },
      wavBuffer: wav,
    });
    await savePracticeLog({
      id: 'log-only',
      exerciseId: 'sovt-lip-trill',
      completedAt: 31000,
      durationSec: 60,
      feeling: 'relaxed',
    });

    window.history.replaceState(null, '', '/?tab=journal');
    const { unmount } = render(<App />);

    expect(await screen.findByText('Whisper siren check')).toBeInTheDocument();
    expect(screen.getByText('Whisper resonance')).toBeInTheDocument();

    // Synchronous play() call inside user click (no setTimeout deferral)
    await user.click(screen.getByRole('button', { name: /play whisper siren check/i }));
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(loadSpy).toHaveBeenCalled();

    // Delete the only recording -> Erase all local data remains available for the practice log
    await user.click(screen.getByRole('button', { name: /delete whisper siren check/i }));
    expect(await screen.findByRole('button', { name: /erase all local data/i })).toBeInTheDocument();

    playSpy.mockRestore();
    pauseSpy.mockRestore();
    loadSpy.mockRestore();
    unmount();
  });

  it('displays truthful No voice detected and N/A for zero-voiced takes instead of 50/50 fallback', async () => {
    const user = userEvent.setup();
    const wav = encodeWavPcm16(new Float32Array(1600), 16000);
    await saveTake({
      id: 'silent-take',
      createdAt: 40000,
      title: 'Silent mic check',
      promptText: 'Rainbow',
      note: '',
      summary: {
        mode: 'voiced',
        durationSec: 2.0,
        voicedRatio: 0,
        medianPitchHz: null,
        pitchRangeSemitones: 0,
        meanSizeScore: 50,
        meanWeightScore: 50,
        meanFullnessScore: 0,
        breathinessRatio: 0,
        strainRatio: 0,
        dominantQuadrant: 'large-heavy',
        pitchTraceHz: [0, 0, 0],
      },
      wavBuffer: wav,
    });
    await saveTake({
      id: 'voiced-take',
      createdAt: 50000,
      title: 'Clear voiced take',
      promptText: 'Rainbow',
      note: '',
      summary: {
        mode: 'voiced',
        durationSec: 3.0,
        voicedRatio: 0.85,
        medianPitchHz: 205,
        pitchRangeSemitones: 4.5,
        meanSizeScore: 68,
        meanWeightScore: 32,
        meanFullnessScore: 89,
        breathinessRatio: 0.03,
        strainRatio: 0,
        dominantQuadrant: 'small-light',
        pitchTraceHz: [200, 205, 210],
      },
      wavBuffer: wav,
    });

    window.history.replaceState(null, '', '/?tab=journal');
    const { unmount } = render(<App />);

    expect(await screen.findByText('Silent mic check')).toBeInTheDocument();
    expect(screen.getAllByText(/no voice detected/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/50\s*\/\s*50/)).not.toBeInTheDocument();
    expect(screen.queryByText(/large \+ heavy/i)).not.toBeInTheDocument();

    // A/B compare with zero-voiced take must also show N/A rather than fabricated deltas
    await user.click(screen.getByRole('button', { name: /compare silent mic check/i }));
    await user.click(screen.getByRole('button', { name: /compare clear voiced take/i }));
    expect(screen.getByText(/Size \/ Weight: N\/A/i)).toBeInTheDocument();

    unmount();
  });

  it('tracks real today logged practice minutes, shows vocal-rest reminder, runs daily routines, and keeps drill cues and logging inside Studio', async () => {
    const user = userEvent.setup();
    const now = Date.now();
    // Seed 22 minutes of real practice today
    await savePracticeLog({
      id: 'today-1',
      exerciseId: 'sovt-lip-trill',
      completedAt: now - 600_000,
      durationSec: 720,
      feeling: 'relaxed',
    });
    await savePracticeLog({
      id: 'today-2',
      exerciseId: 'weight-thick-thin',
      completedAt: now - 300_000,
      durationSec: 600,
      feeling: 'neutral',
    });

    window.history.replaceState(null, '', '/?tab=practice');
    const { unmount } = render(<App />);

    expect(await screen.findByText(/22 min logged today \(2 drills\)/i)).toBeInTheDocument();
    expect(screen.getByText(/vocal rest reminder/i)).toBeInTheDocument();

    // Select Daily balanced flow routine -> jumps to first incomplete drill (Whisper siren)
    await user.click(screen.getByRole('button', { name: /daily balanced flow/i }));
    expect(screen.getByRole('list', { name: /daily balanced flow drill order/i })).toBeInTheDocument();

    // Launch into Studio -> step cues, quick completion logging, and routine advance stay visible
    await user.click(screen.getByRole('button', { name: /open in studio/i }));
    expect(screen.getByText(/active drill: whisper siren/i)).toBeInTheDocument();
    expect(screen.getByText(/step 1 of 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next drill step/i }));
    expect(screen.getByText(/step 2 of 4/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /log relaxed/i }));
    expect(await screen.findByText(/drill logged to local practice history/i)).toBeInTheDocument();
    expect((await listPracticeLogs()).length).toBe(3);

    // Advance straight to next drill in routine inside Studio
    await user.click(screen.getByRole('button', { name: /next routine drill/i }));
    expect(screen.getByText(/active drill: resonance anchor phrases/i)).toBeInTheDocument();

    unmount();
  });

  it('pins a Journal take as a Studio Anchor clip for one-tap playback and persists VoiceTake feeling', async () => {
    const user = userEvent.setup();
    const playSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    const pauseSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
    const loadSpy = vi
      .spyOn(window.HTMLMediaElement.prototype, 'load')
      .mockImplementation(() => {});

    const wav = encodeWavPcm16(new Float32Array(1600), 16000);
    await saveTake({
      id: 'anchor-take-1',
      createdAt: 60000,
      title: 'Best morning anchor',
      promptText: 'Easy street',
      note: '',
      summary: {
        mode: 'voiced',
        durationSec: 2.5,
        voicedRatio: 0.9,
        medianPitchHz: 198,
        pitchRangeSemitones: 5.0,
        meanSizeScore: 70,
        meanWeightScore: 30,
        meanFullnessScore: 91,
        breathinessRatio: 0.02,
        strainRatio: 0,
        dominantQuadrant: 'small-light',
        pitchTraceHz: [195, 198, 202],
      },
      wavBuffer: wav,
    });

    window.history.replaceState(null, '', '/?tab=journal');
    const { unmount } = render(<App />);

    expect(await screen.findByText('Best morning anchor')).toBeInTheDocument();

    // Wire VoiceTake.feeling through inline Edit in Journal
    await user.click(
      screen.getByRole('button', { name: /edit note and throat feel for best morning anchor/i })
    );
    await user.click(screen.getByRole('button', { name: /^relaxed$/i }));
    await user.click(screen.getByRole('button', { name: /save note/i }));
    expect(await screen.findByText(/throat: relaxed/i)).toBeInTheDocument();
    expect((await listTakes())[0].feeling).toBe('relaxed');

    // Pin take as Studio anchor -> deleting it clears dangling anchorTakeId, Undo restores the pin
    await user.click(screen.getByRole('button', { name: /pin best morning anchor as studio anchor/i }));
    expect(screen.getByText(/studio anchor clip/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete best morning anchor/i }));
    await waitFor(() => {
      expect(screen.queryByText('Best morning anchor')).not.toBeInTheDocument();
    });
    expect(JSON.parse(localStorage.getItem('voicee:settings:v1') ?? '{}').anchorTakeId).toBeNull();
    await user.click(screen.getByRole('button', { name: /undo delete/i }));
    expect(await screen.findByText(/studio anchor clip/i)).toBeInTheDocument();

    // Switch to Studio -> one-tap playback -> unpin
    await user.click(screen.getAllByRole('button', { name: /^studio$/i })[0]);
    expect(screen.getByText(/anchor clip: best morning anchor/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /play anchor/i }));
    expect(playSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /unpin anchor best morning anchor/i }));
    expect(screen.queryByText(/anchor clip: best morning anchor/i)).not.toBeInTheDocument();

    // Back to Journal -> play take then Erase all local data pauses audio cleanly
    await user.click(screen.getAllByRole('button', { name: /^journal$/i })[0]);
    await user.click(await screen.findByRole('button', { name: /play best morning anchor/i }));
    pauseSpy.mockClear();
    await user.click(screen.getByRole('button', { name: /erase all local data/i }));
    await user.type(screen.getByPlaceholderText('DELETE'), 'DELETE');
    await user.click(screen.getByRole('button', { name: /confirm erase/i }));
    expect(await screen.findByRole('heading', { name: /no recordings saved yet/i })).toBeInTheDocument();
    expect(pauseSpy).toHaveBeenCalled();

    playSpy.mockRestore();
    pauseSpy.mockRestore();
    loadSpy.mockRestore();
    unmount();
  });

  it('aligns PitchContourChart x-axis strictly to its displayed 8-second window and splits silent gaps', () => {
    const samples = [
      // Stale samples older than 8 s before latest (12000 ms) must be excluded
      { timeMs: 1000, value: 180 },
      { timeMs: 1055, value: 185 },
      // Segment 1 within last 8 s (4000..12000 ms)
      { timeMs: 5000, value: 190 },
      { timeMs: 5055, value: 195 },
      { timeMs: 5110, value: 200 },
      // Silent gap > 350 ms splits polyline
      { timeMs: 10000, value: 210 },
      { timeMs: 10055, value: 215 },
      { timeMs: 12000, value: null },
    ];

    const { container } = render(
      <PitchContourChart
        samples={samples}
        targets={DEFAULT_TARGETS}
        mode="voiced"
        windowSec={CONTOUR_WINDOW_SEC}
      />
    );

    expect(screen.getByText('Pitch contour (last 8 s)')).toBeInTheDocument();
    const lines = container.querySelectorAll('polyline.contour-line');
    // Only the 2 in-window segments render (the 1000 ms segment is dropped)
    expect(lines.length).toBe(2);
  });
});
