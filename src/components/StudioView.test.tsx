import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MicEngineCallbacks } from '../audio/engine';
import { DEFAULT_TARGETS, type AcousticFrame, type VoiceTake } from '../audio/types';
import { encodeWavPcm16 } from '../audio/wav';

const mockState = vi.hoisted(() => ({
  callbacks: null as MicEngineCallbacks | null,
  stopSamples: new Float32Array(16000),
  playReferenceTone: vi.fn(async () => {}),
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
    async playReferenceTone() {
      return mockState.playReferenceTone();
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
});
