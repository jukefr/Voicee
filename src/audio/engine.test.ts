import { afterEach, describe, expect, it, vi } from 'vitest';
import * as audioSession from '../native/audioSession';
import { VoiceAudioEngine, measureRoomAmbientDb, type MicStatus } from './engine';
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

  it('measures ambient room dBFS cleanly via measureRoomAmbientDb and always tears down stream and AudioContext', async () => {
    const fakeCtx = createFakeAudioContext(48000);
    fakeCtx.createAnalyser = vi.fn(() => ({
      fftSize: 2048,
      smoothingTimeConstant: 0,
      getFloatTimeDomainData: vi.fn((arr: Float32Array) => {
        arr.fill(0.01); // -40 dBFS
      }),
      disconnect: vi.fn(),
    }));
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

    const db = await measureRoomAmbientDb(400);
    expect(db).toBe(-40);
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(fakeCtx.close).toHaveBeenCalledTimes(1);

    // Permission denied returns null without leaking AudioContext or deactivating unrelated sessions
    const deactivateSpy = vi.spyOn(audioSession, 'deactivateNativeRecordingSession');
    const fakeCtx2 = createFakeAudioContext(48000);
    window.AudioContext = vi.fn(function () {
      return fakeCtx2;
    }) as unknown as typeof AudioContext;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => {
          throw new DOMException('Denied', 'NotAllowedError');
        }),
      },
    });
    const deniedDb = await measureRoomAmbientDb(400);
    expect(deniedDb).toBeNull();
    expect(fakeCtx2.close).toHaveBeenCalledTimes(1);
    expect(deactivateSpy).not.toHaveBeenCalled();

    // AbortSignal cancels an in-flight ambient measurement immediately and cleans up
    const fakeCtx3 = createFakeAudioContext(48000);
    fakeCtx3.createAnalyser = vi.fn(() => ({
      fftSize: 2048,
      smoothingTimeConstant: 0,
      getFloatTimeDomainData: vi.fn((arr: Float32Array) => arr.fill(0.01)),
      disconnect: vi.fn(),
    }));
    window.AudioContext = vi.fn(function () {
      return fakeCtx3;
    }) as unknown as typeof AudioContext;
    const track3 = { stop: vi.fn(), onended: null as (() => void) | null };
    const stream3 = {
      getTracks: () => [track3],
      getAudioTracks: () => [track3],
    } as unknown as MediaStream;
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => stream3) },
    });

    const controller = new AbortController();
    const pendingPromise = measureRoomAmbientDb(2000, controller.signal);
    await new Promise((r) => setTimeout(r, 25));
    controller.abort();
    const abortedDb = await pendingPromise;
    expect(abortedDb).toBeNull();
    expect(track3.stop).toHaveBeenCalledTimes(1);
    expect(fakeCtx3.close).toHaveBeenCalledTimes(1);
    deactivateSpy.mockRestore();
  });

  it('aborts pending playReferenceTone when stopReferenceTone is called during AudioContext.resume()', async () => {
    const fakeCtx = createFakeAudioContext(48000);
    fakeCtx.state = 'suspended';
    let resolveResume!: () => void;
    fakeCtx.resume = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveResume = () => {
            fakeCtx.state = 'running';
            resolve();
          };
        })
    );
    window.AudioContext = vi.fn(function () {
      return fakeCtx;
    }) as unknown as typeof AudioContext;

    const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
      onFrame: () => {},
      onStatusChange: () => {},
    });

    const onEnded = vi.fn();
    const pending = engine.playReferenceTone(208, 0.55, onEnded);
    engine.stopReferenceTone();
    resolveResume();
    await pending;

    expect(fakeCtx.createOscillator).not.toHaveBeenCalled();
    expect(onEnded).not.toHaveBeenCalled();
    engine.dispose();
  });

  it('disconnects every superseded oscillator, gain, and filter chain across rapid semitone chimes and uses gentler chime gain', async () => {
    vi.useFakeTimers();
    try {
      const fakeCtx = createFakeAudioContext(48000);
      const oscs: Array<{ disconnect: ReturnType<typeof vi.fn> }> = [];
      const gains: Array<{
        gain: { linearRampToValueAtTime: ReturnType<typeof vi.fn> };
        disconnect: ReturnType<typeof vi.fn>;
      }> = [];
      const filters: Array<{ disconnect: ReturnType<typeof vi.fn> }> = [];

      fakeCtx.createOscillator = vi.fn(() => {
        const osc = {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        oscs.push(osc);
        return osc;
      });
      fakeCtx.createGain = vi.fn(() => {
        const g = {
          gain: {
            value: 0,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
        gains.push(g);
        return g;
      });
      fakeCtx.createBiquadFilter = vi.fn(() => {
        const f = {
          type: 'lowpass',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
        filters.push(f);
        return f;
      });
      window.AudioContext = vi.fn(function () {
        return fakeCtx;
      }) as unknown as typeof AudioContext;

      const engine = new VoiceAudioEngine(DEFAULT_TARGETS, {
        onFrame: () => {},
        onStatusChange: () => {},
      });

      // Three rapid semitone chimes within 20ms (faster than the 40ms fade-out cleanup delay)
      await engine.playReferenceTone(196, 0.55);
      vi.advanceTimersByTime(10);
      await engine.playReferenceTone(208, 0.55);
      vi.advanceTimersByTime(10);
      await engine.playReferenceTone(220, 0.55);

      // Short preview chime uses gentler 0.12 peak gain (first master gain is gains[0])
      expect(gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.12, expect.any(Number));

      // Advance 50ms -> BOTH superseded chains (first two chimes) must be disconnected, not dropped
      vi.advanceTimersByTime(50);
      expect(oscs[0].disconnect).toHaveBeenCalledTimes(1);
      expect(oscs[1].disconnect).toHaveBeenCalledTimes(1);
      expect(oscs[2].disconnect).toHaveBeenCalledTimes(1);
      expect(oscs[3].disconnect).toHaveBeenCalledTimes(1);
      expect(filters[0].disconnect).toHaveBeenCalledTimes(1);
      expect(filters[1].disconnect).toHaveBeenCalledTimes(1);
      expect(gains[0].disconnect).toHaveBeenCalledTimes(1);
      expect(gains[1].disconnect).toHaveBeenCalledTimes(1);
      expect(gains[2].disconnect).toHaveBeenCalledTimes(1);
      expect(gains[3].disconnect).toHaveBeenCalledTimes(1);

      // Full sustained tone uses 0.16 peak gain
      await engine.playReferenceTone(220, 2.2);
      expect(gains[6].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.16, expect.any(Number));

      // Calling dispose() immediately flushes pending cleanup without waiting 40ms
      engine.dispose();
      for (const osc of oscs) expect(osc.disconnect).toHaveBeenCalled();
      for (const f of filters) expect(f.disconnect).toHaveBeenCalled();
      for (const g of gains) expect(g.disconnect).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
