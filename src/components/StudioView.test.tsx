import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MicEngineCallbacks } from '../audio/engine';
import { DEFAULT_TARGETS, type AcousticFrame, type VoiceTake } from '../audio/types';
import { encodeWavPcm16 } from '../audio/wav';

const mockState = vi.hoisted(() => ({
  callbacks: null as MicEngineCallbacks | null,
  stopSamples: new Float32Array(16000),
  playReferenceTone: vi.fn(
    async (_freqHz?: number, _durationSec?: number, _onEnded?: () => void) => {}
  ),
  stopReferenceTone: vi.fn(),
}));

vi.mock('../audio/engine', () => ({
  MAX_RECORDING_SECONDS: 60,
  ANALYSIS_INTERVAL_MS: 55,
  VoiceAudioEngine: class MockVoiceAudioEngine {
    constructor(_targets: unknown, callbacks: MicEngineCallbacks) {
      mockState.callbacks = callbacks;
    }
    updateTargets() {}
    updateMode() {}
    async start() {
      mockState.callbacks?.onStatusChange('listening');
      return true;
    }
    stop() {
      mockState.callbacks?.onStatusChange('idle');
    }
    startRecording() {
      return true;
    }
    stopRecording() {
      return {
        wavBuffer: encodeWavPcm16(mockState.stopSamples, 16000),
        samples16k: mockState.stopSamples,
        sampleRate: 16000,
      };
    }
    cancelRecording() {}
    async playReferenceTone(freqHz?: number, durationSec?: number, onEnded?: () => void) {
      return mockState.playReferenceTone(freqHz, durationSec, onEnded);
    }
    stopReferenceTone() {
      mockState.stopReferenceTone();
    }
    dispose() {}
  },
}));

import { StudioView } from './StudioView';

describe('StudioView live readouts & post-take feeling flow', () => {
  afterEach(() => {
    mockState.callbacks = null;
    mockState.stopSamples = new Float32Array(16000);
    mockState.playReferenceTone.mockClear();
    mockState.stopReferenceTone.mockClear();
  });

  it('shows F3 alongside F1 and F2 in Vocal Size readout, stops reference tone before recording, and preserves audio Blob URL when updating throat feel', async () => {
    const user = userEvent.setup();
    const savedTakes: VoiceTake[] = [];
    const updatedFeelings: Array<{ id: string; feeling: string }> = [];
    const createUrlSpy = vi.spyOn(URL, 'createObjectURL');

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
        onTakeSaved={async (take) => {
          savedTakes.push(take);
        }}
        onUpdateTakeFeeling={async (take, feeling) => {
          updatedFeelings.push({ id: take.id, feeling });
        }}
        onLogComplete={async () => {}}
        onGoToJournal={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: /start mic/i }));

    const sampleFrame: AcousticFrame = {
      timestampMs: 1000,
      rmsDb: -24,
      isActive: true,
      isVoiced: true,
      mode: 'voiced',
      pitch: { frequencyHz: 196, clarity: 0.96, noteName: 'G3', centsOffset: 0 },
      formants: {
        f1Hz: 640,
        f2Hz: 1980,
        f3Hz: 2980,
        poles: [
          { freqHz: 640, bandwidthHz: 75 },
          { freqHz: 1980, bandwidthHz: 100 },
          { freqHz: 2980, bandwidthHz: 140 },
        ],
        spectralCentroidHz: 1650,
        sizeScore: 74,
        confidence: 0.96,
      },
      weight: {
        weightScore: 31,
        h1MinusH2Db: 10.2,
        spectralTiltDb: -13.4,
        breathiness: 0.12,
        isBreathy: false,
      },
      fullnessScore: 91,
      quadrant: 'small-light',
      strainRisk: false,
      intonationSemitones: 4.2,
    };

    act(() => {
      mockState.callbacks?.onFrame(sampleFrame);
    });

    expect(screen.getByText(/F1 640, F2 1980, F3 2980\s*Hz/i)).toBeInTheDocument();

    // Start reference tone then begin recording -> reference tone must be stopped so it does not bleed in
    await user.click(screen.getByRole('button', { name: /tone g3/i }));
    mockState.stopSamples = new Float32Array(16000);
    await user.click(screen.getByRole('button', { name: /record take/i }));
    expect(mockState.stopReferenceTone).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: /stop \(/i }));

    expect(await screen.findByText(/no voice detected above noise gate/i)).toBeInTheDocument();
    expect(screen.queryByText(/size 50, weight 50/i)).not.toBeInTheDocument();

    const urlCallsBeforeFeeling = createUrlSpy.mock.calls.length;
    await user.click(screen.getByRole('button', { name: /^tense$/i }));
    expect(updatedFeelings).toEqual([{ id: savedTakes[0].id, feeling: 'tense' }]);
    expect(screen.getByText(/pause, sip water, and rest your throat/i)).toBeInTheDocument();
    // Updating feeling must NOT recreate/revoke the playback Blob URL and cut off listening
    expect(createUrlSpy.mock.calls.length).toBe(urlCallsBeforeFeeling);
    createUrlSpy.mockRestore();
  });

  it('auditions a short preview chime on semitone step when idle, suppresses chime while recording, and stops preview chime before recording', async () => {
    const user = userEvent.setup();
    const updatedHz: number[] = [];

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
        onUpdateReferenceTone={(hz) => updatedHz.push(hz)}
        onTakeSaved={async () => {}}
        onUpdateTakeFeeling={async () => {}}
        onLogComplete={async () => {}}
        onGoToJournal={() => {}}
      />
    );

    // Stepping up while idle auditions a short 0.55s chime at the new semitone (~208 Hz)
    await user.click(screen.getByRole('button', { name: /raise reference tone one semitone/i }));
    expect(updatedHz).toEqual([208]);
    expect(mockState.playReferenceTone).toHaveBeenCalledTimes(1);
    expect(mockState.playReferenceTone.mock.calls[0][0]).toBe(208);
    expect(mockState.playReferenceTone.mock.calls[0][1]).toBeCloseTo(0.55, 2);

    // Starting recording while preview chime is active MUST stop the chime so it does not bleed in
    await user.click(screen.getByRole('button', { name: /record take/i }));
    expect(mockState.stopReferenceTone).toHaveBeenCalledTimes(1);

    // Stepping while recording updates pitch target WITHOUT playing a chime
    mockState.playReferenceTone.mockClear();
    await user.click(screen.getByRole('button', { name: /lower reference tone one semitone/i }));
    expect(updatedHz[updatedHz.length - 1]).toBe(185);
    expect(mockState.playReferenceTone).not.toHaveBeenCalled();
  });

  it('discards a quick test take from Studio playback bar with reversible Undo and handles delete failure cleanly', async () => {
    const user = userEvent.setup();
    const deletedIds: string[] = [];
    const restoredTakes: Array<{ id: string; restoreAnchor?: boolean }> = [];
    let failNextDelete = true;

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
        onDeleteTake={async (id) => {
          if (failNextDelete) {
            failNextDelete = false;
            throw new Error('storage error');
          }
          deletedIds.push(id);
        }}
        onRestoreTake={async (take, restoreAnchor) => {
          restoredTakes.push({ id: take.id, restoreAnchor });
        }}
        onUpdateTakeFeeling={async () => {}}
        onLogComplete={async () => {}}
        onGoToJournal={() => {}}
      />
    );

    await user.click(screen.getByRole('button', { name: /record take/i }));
    await user.click(screen.getByRole('button', { name: /stop \(/i }));
    expect(await screen.findByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();

    // Error path: failed deletion keeps the take visible and surfaces error notice WITHOUT false "Recording not saved" title
    await user.click(screen.getByRole('button', { name: /discard/i }));
    expect(await screen.findByText(/could not delete this take/i)).toBeInTheDocument();
    expect(screen.queryByText(/recording not saved/i)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();

    // Success path: discards take cleanly and offers Undo
    await user.click(screen.getByRole('button', { name: /discard/i }));
    expect(deletedIds).toHaveLength(1);
    expect(screen.queryByRole('region', { name: /latest recorded take/i })).not.toBeInTheDocument();
    expect(screen.getByText(/discarded .* from local storage/i)).toBeInTheDocument();

    // Undo restores the take right back to Studio's playback bar
    await user.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(restoredTakes).toEqual([{ id: deletedIds[0], restoreAnchor: false }]);
    expect(await screen.findByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();
  });

  it('guards rapid Discard double-click, keeps Undo retryable on restore error, expires Undo after 7s, and stops chime on Tone toggle or take playback', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      let resolveDelete!: () => void;
      const deleteMock = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveDelete = resolve;
          })
      );
      let failRestoreOnce = true;
      const restoreMock = vi.fn(async () => {
        if (failRestoreOnce) {
          failRestoreOnce = false;
          throw new Error('temporary IDB error');
        }
      });

      const { container } = render(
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
          onUpdateReferenceTone={() => {}}
          onTakeSaved={async () => {}}
          onDeleteTake={deleteMock}
          onRestoreTake={restoreMock}
          onUpdateTakeFeeling={async () => {}}
          onLogComplete={async () => {}}
          onGoToJournal={() => {}}
        />
      );

      // Rapid semitone + followed immediately by center Tone button switches cleanly into active Tone state
      await user.click(screen.getByRole('button', { name: /raise reference tone one semitone/i }));
      expect(mockState.playReferenceTone).toHaveBeenCalledTimes(1);
      await user.click(screen.getByRole('button', { name: /tone g3/i }));
      expect(mockState.playReferenceTone).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('button', { name: /stop tone/i })).toBeInTheDocument();
      // Stop tone cleanly before recording
      await user.click(screen.getByRole('button', { name: /stop tone/i }));

      // Record a quick take
      await user.click(screen.getByRole('button', { name: /record take/i }));
      await user.click(screen.getByRole('button', { name: /stop \(/i }));
      expect(await screen.findByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();

      // Playing the recorded take stops an active semitone preview chime so audio streams never overlap
      mockState.stopReferenceTone.mockClear();
      await user.click(screen.getByRole('button', { name: /raise reference tone one semitone/i }));
      const audioEl = container.querySelector('.audio-bar audio') as HTMLAudioElement;
      expect(audioEl).toBeTruthy();
      fireEvent.play(audioEl);
      expect(mockState.stopReferenceTone).toHaveBeenCalledTimes(1);

      // Rapid double-click on Discard only triggers onDeleteTake once while in-flight
      const discardBtn = screen.getByRole('button', { name: /discard/i });
      fireEvent.click(discardBtn);
      fireEvent.click(discardBtn);
      expect(deleteMock).toHaveBeenCalledTimes(1);
      await act(async () => {
        resolveDelete();
      });
      expect(await screen.findByRole('button', { name: /^undo$/i })).toBeInTheDocument();

      // Undo failure preserves the Undo button so the user can retry without losing the take
      await user.click(screen.getByRole('button', { name: /^undo$/i }));
      expect(restoreMock).toHaveBeenCalledTimes(1);
      expect(await screen.findByText(/could not save this recording/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^undo$/i })).toBeInTheDocument();

      // Retry Undo succeeds and restores the take
      await user.click(screen.getByRole('button', { name: /^undo$/i }));
      expect(restoreMock).toHaveBeenCalledTimes(2);
      expect(await screen.findByRole('region', { name: /latest recorded take/i })).toBeInTheDocument();

      // Discard again and verify the 7-second Undo timer auto-dismisses the Undo bar
      deleteMock.mockImplementationOnce(async () => {});
      await user.click(screen.getByRole('button', { name: /discard/i }));
      expect(await screen.findByRole('button', { name: /^undo$/i })).toBeInTheDocument();
      await act(async () => {
        vi.advanceTimersByTime(7100);
      });
      expect(screen.queryByRole('button', { name: /^undo$/i })).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
