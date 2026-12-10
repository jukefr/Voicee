import { afterEach, describe, expect, it, vi } from 'vitest';
import * as audioSession from '../native/audioSession';
import { VoiceAudioEngine, type MicStatus } from './engine';
import { DEFAULT_TARGETS } from './types';

function createFakeAudioContext(sampleRate = 48000) {
  const ctx = {
    sampleRate,
    state: 'running' as string,
    currentTime: 0,
    destination: {},
    onstatechange: null as (() => void) | null,
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    close: vi.fn(async () => {
      ctx.state = 'closed';
    }),
    createMediaStreamSource: vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createAnalyser: vi.fn(() => ({
      fftSize: 2048,
      smoothingTimeConstant: 0,
      getFloatTimeDomainData: vi.fn(),
      disconnect: vi.fn(),
    })),
    createScriptProcessor: vi.fn(() => ({
      onaudioprocess: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createGain: vi.fn(() => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
    createOscillator: vi.fn(() => ({
      type: 'sine',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass',
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      disconnect: vi.fn(),
    })),
  };
  return ctx;
}

describe('VoiceAudioEngine lifecycle & hardware resilience', () => {
  const originalAudioContext = window.AudioContext;
  const originalMediaDevices = navigator.mediaDevices;

  afterEach(() => {
    window.AudioContext = originalAudioContext;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.restoreAllMocks();
  });

  it('closes AudioContext cleanly when microphone permission is denied (prevents iOS context leak)', async () => {
    const fakeCtx = createFakeAudioContext(48000);
    window.AudioContext = vi.fn(function () {
      return fakeCtx;
    }) as unknown as typeof AudioContext;

    const denied = new DOMException('Denied', 'NotAllowedError');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => { throw denied; }) },
    });

    const statuses: MicStatus[] = [];
    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: (s) => statuses.push(s),
    });

    const ok = await engine.start();
    expect(ok).toBe(false);
    expect(statuses).toContain('denied');
    expect(fakeCtx.close).toHaveBeenCalledTimes(1);
    engine.dispose();
  });

  it('stops late-resolving MediaStream tracks if stop() is called while getUserMedia is pending', async () => {
    const fakeCtx = createFakeAudioContext(48000);
    window.AudioContext = vi.fn(function () {
      return fakeCtx;
    }) as unknown as typeof AudioContext;

    let resolveStream!: (stream: MediaStream) => void;
    const track = { stop: vi.fn(), onended: null as (() => void) | null };
    const stream = {
      getTracks: () => [track],
      getAudioTracks: () => [track],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(
          () =>
            new Promise<MediaStream>((resolve) => {
              resolveStream = resolve;
            })
        ),
      },
    });

    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: () => {},
    });

    const pending = engine.start();
    engine.stop();
    resolveStream(stream);
    const ok = await pending;

    expect(ok).toBe(false);
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(fakeCtx.close).toHaveBeenCalledTimes(1);
    engine.dispose();
  });

  it('adapts FFT window to 4096 at 96 kHz and detects iOS audio interruptions & GrapheneOS mic track-end', async () => {
    const fakeCtx = createFakeAudioContext(96000);
    const createdAnalysers: Array<{ fftSize: number }> = [];
    fakeCtx.createAnalyser = vi.fn(() => {
      const a = {
        fftSize: 2048,
        smoothingTimeConstant: 0,
        getFloatTimeDomainData: vi.fn(),
        disconnect: vi.fn(),
      };
      createdAnalysers.push(a);
      return a;
    });
    window.AudioContext = vi.fn(function () {
      return fakeCtx;
    }) as unknown as typeof AudioContext;

    const track = { stop: vi.fn(), onended: null as (() => void) | null };
    const stream = {
      getTracks: () => [track],
      getAudioTracks: () => [track],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => stream) },
    });

    const statuses: MicStatus[] = [];
    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: (s) => statuses.push(s),
    });

    const ok = await engine.start();
    expect(ok).toBe(true);
    expect(createdAnalysers[0].fftSize).toBe(4096);

    // Simulate iOS 'interrupted' AudioContext state
    fakeCtx.state = 'interrupted';
    fakeCtx.onstatechange?.();
    expect(statuses[statuses.length - 1]).toBe('interrupted');

    // Simulate GrapheneOS mic privacy toggle or headset disconnect
    track.onended?.();
    expect(statuses[statuses.length - 1]).toBe('error');

    engine.dispose();
  });

  it('activates native iOS recording audio session only while mic is running and deactivates on stop', async () => {
    const activateSpy = vi
      .spyOn(audioSession, 'activateNativeRecordingSession')
      .mockResolvedValue();
    const deactivateSpy = vi
      .spyOn(audioSession, 'deactivateNativeRecordingSession')
      .mockResolvedValue();

    const fakeCtx = createFakeAudioContext(48000);
    window.AudioContext = vi.fn(function () {
      return fakeCtx;
    }) as unknown as typeof AudioContext;

    const track = { stop: vi.fn(), onended: null as (() => void) | null };
    const stream = {
      getTracks: () => [track],
      getAudioTracks: () => [track],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => stream) },
    });

    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: () => {},
    });

    expect(activateSpy).not.toHaveBeenCalled();
    const ok = await engine.start();
    expect(ok).toBe(true);
    expect(activateSpy).toHaveBeenCalledTimes(1);

    engine.stop();
    expect(deactivateSpy).toHaveBeenCalledTimes(1);
    engine.dispose();
  });

  it('re-acquires a fresh MediaStream instead of resuming a zombie stream with ended audio tracks', async () => {
    const firstCtx = createFakeAudioContext(48000);
    const secondCtx = createFakeAudioContext(48000);
    let ctxCount = 0;
    window.AudioContext = vi.fn(function () {
      ctxCount++;
      return ctxCount === 1 ? firstCtx : secondCtx;
    }) as unknown as typeof AudioContext;

    const firstTrack = { stop: vi.fn(), onended: null as (() => void) | null, readyState: 'live' };
    const secondTrack = { stop: vi.fn(), onended: null as (() => void) | null, readyState: 'live' };
    const firstStream = {
      getTracks: () => [firstTrack],
      getAudioTracks: () => [firstTrack],
    } as unknown as MediaStream;
    const secondStream = {
      getTracks: () => [secondTrack],
      getAudioTracks: () => [secondTrack],
    } as unknown as MediaStream;

    const getUserMediaMock = vi
      .fn()
      .mockResolvedValueOnce(firstStream)
      .mockResolvedValueOnce(secondStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: () => {},
    });

    expect(await engine.start()).toBe(true);
    expect(getUserMediaMock).toHaveBeenCalledTimes(1);

    // Simulate OS killing the mic track silently while suspended in background
    firstCtx.state = 'suspended';
    firstTrack.readyState = 'ended';

    expect(await engine.start()).toBe(true);
    expect(getUserMediaMock).toHaveBeenCalledTimes(2);
    expect(firstCtx.close).toHaveBeenCalledTimes(1);
    engine.dispose();
  });
});
