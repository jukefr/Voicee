import {
  activateNativeRecordingSession,
  deactivateNativeRecordingSession,
} from '../native/audioSession';
import { VoiceAnalyzer } from './analyzer';
import type { AcousticFrame, AnalysisMode, VoiceTargets } from './types';
import {
  RECORDING_SAMPLE_RATE,
  concatFloat32Chunks,
  encodeWavPcm16,
  resampleMono,
} from './wav';

export type MicStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'interrupted'
  | 'denied'
  | 'unsupported'
  | 'error';

export interface MicEngineCallbacks {
  onFrame: (frame: AcousticFrame) => void;
  onStatusChange: (status: MicStatus, message?: string) => void;
  onRecordingLimitReached?: () => void;
}

export const MAX_RECORDING_SECONDS = 60;
export const ANALYSIS_INTERVAL_MS = 55;

function getAudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

/**
 * Cross-platform Web Audio microphone engine tuned for:
 * - iOS Safari & WKWebView (unlocks AudioContext inside user gesture, handles 'interrupted' state)
 * - Android WebView & GrapheneOS Vanadium (works with JIT disabled, zero WASM,
 *   AnalyserNode polling for live meters + safe PCM capture for WAV clips)
 * - 16/44.1/48/96 kHz microphones (adapts FFT frame size for 96 kHz USB-C interfaces)
 * - Raw acoustic fidelity (disables speech-call DSP with automatic fallback)
 */
export class VoiceAudioEngine {
  private audioCtx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private recorderNode: ScriptProcessorNode | null = null;
  private silentGain: GainNode | null = null;

  private analyzer = new VoiceAnalyzer(2048);
  private timeBuf = new Float32Array(2048);
  private rafId: number | null = null;
  private lastTickMs = 0;
  private startEpoch = 0;

  private isRecording = false;
  private limitNotified = false;
  private recordedChunks: Float32Array[] = [];
  private recordedSamplesCount = 0;

  private targets: VoiceTargets;
  private mode: AnalysisMode = 'voiced';
  private callbacks: MicEngineCallbacks;

  // Dedicated reference tone synth context (isolated from mic teardown)
  private toneCtx: AudioContext | null = null;
  private toneOsc1: OscillatorNode | null = null;
  private toneOsc2: OscillatorNode | null = null;
  private toneGain: GainNode | null = null;
  private toneTimer: number | null = null;
  private toneCleanupTimer: number | null = null;

  constructor(initialTargets: VoiceTargets, callbacks: MicEngineCallbacks) {
    this.targets = initialTargets;
    this.callbacks = callbacks;
  }

  public updateTargets(targets: VoiceTargets): void {
    this.targets = targets;
  }

  public updateMode(mode: AnalysisMode): void {
    this.mode = mode;
    this.analyzer.reset();
  }

  public getSampleRate(): number {
    return this.audioCtx?.sampleRate ?? 44100;
  }

  public async start(): Promise<boolean> {
    if (this.stream && this.audioCtx) {
      const hasLiveTrack = this.stream
        .getAudioTracks()
        .some((track) => track.readyState !== 'ended');
      if (hasLiveTrack) {
        try {
          if ((this.audioCtx.state as string) !== 'running') {
            await this.audioCtx.resume();
          }
          if ((this.audioCtx.state as string) === 'running') {
            await activateNativeRecordingSession();
            this.callbacks.onStatusChange('listening');
            if (this.rafId === null) {
              this.scheduleLoop();
            }
            return true;
          }
        } catch {
          // Fall through to fresh stream setup if the old context could not resume
        }
      }
      this.cleanupStream();
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onStatusChange(
        'unsupported',
        'Microphone capture is unavailable in this browser context. Open Voicee over HTTPS or in the installed app.'
      );
      return false;
    }

    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) {
      this.callbacks.onStatusChange('unsupported', 'Web Audio is not supported on this device.');
      return false;
    }

    const epoch = ++this.startEpoch;
    this.callbacks.onStatusChange('requesting');

    let localCtx: AudioContext | null = null;
    let localStream: MediaStream | null = null;

    try {
      // Create & unlock AudioContext synchronously inside the click gesture (critical for iOS WKWebView)
      localCtx = new AudioCtx();
      if ((localCtx.state as string) !== 'running') {
        await localCtx.resume();
      }

      try {
        // Disable speech-call DSP that destroys glottal harmonics and erases whisper sirens
        localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 1,
          },
          video: false,
        });
      } catch (constraintErr) {
        const errName = constraintErr instanceof DOMException ? constraintErr.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          throw constraintErr;
        }
        // Fallback for devices/browsers that reject strict audio constraints
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }

      // Guard against stop() or a newer start() arriving while awaiting getUserMedia
      if (epoch !== this.startEpoch) {
        localStream.getTracks().forEach((t) => t.stop());
        void localCtx.close();
        return false;
      }

      if ((localCtx.state as string) !== 'running') {
        await localCtx.resume();
      }

      // On native iOS, activate .playAndRecord with .defaultToSpeaker only while the mic is active
      await activateNativeRecordingSession();
      if (epoch !== this.startEpoch) {
        localStream.getTracks().forEach((t) => t.stop());
        void localCtx.close();
        void deactivateNativeRecordingSession();
        return false;
      }

      // Adapt FFT window length so 96 kHz USB-C mics keep the same ~43 ms window as 48 kHz
      const fftSize = localCtx.sampleRate >= 72000 ? 4096 : 2048;
      if (this.timeBuf.length !== fftSize) {
        this.analyzer = new VoiceAnalyzer(fftSize);
        this.timeBuf = new Float32Array(fftSize);
      } else {
        this.analyzer.reset();
      }

      const source = localCtx.createMediaStreamSource(localStream);
      const analyser = localCtx.createAnalyser();
      analyser.fftSize = fftSize;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      const ctx = localCtx;
      const stream = localStream;

      // Watch for iOS audio interruptions (calls, Siri, backgrounding)
      ctx.onstatechange = () => {
        if (this.audioCtx !== ctx) return;
        const st = ctx.state as string;
        if (st === 'interrupted' || st === 'suspended') {
          this.callbacks.onStatusChange(
            'interrupted',
            'Audio session was interrupted by the system or another app. Tap Start mic to resume.'
          );
        } else if (st === 'running') {
          this.callbacks.onStatusChange('listening');
        }
      };

      // Watch for hardware disconnect or GrapheneOS microphone privacy toggle turned off
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.onended = () => {
          if (this.stream !== stream) return;
          this.cancelRecording();
          this.cleanupStream();
          this.callbacks.onStatusChange(
            'error',
            'Microphone input ended (headset disconnected or system microphone toggle turned off). Tap Start mic to reconnect.'
          );
        };
      }

      this.audioCtx = ctx;
      this.stream = stream;
      this.sourceNode = source;
      this.analyser = analyser;
      this.lastTickMs = 0;

      this.callbacks.onStatusChange('listening');
      this.scheduleLoop();
      return true;
    } catch (err) {
      // Always release local handles so failed starts never leak AudioContexts or active tracks
      localStream?.getTracks().forEach((t) => t.stop());
      if (localCtx && localCtx !== this.audioCtx) {
        void localCtx.close();
      }
      this.cleanupStream();

      if (epoch !== this.startEpoch) {
        return false;
      }

      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        this.callbacks.onStatusChange(
          'denied',
          'Microphone permission was denied. Enable Microphone for Voicee in system settings, then tap Start mic again.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        this.callbacks.onStatusChange(
          'error',
          'No microphone input was detected on this device. Connect a headset or check your system microphone toggle.'
        );
      } else {
        this.callbacks.onStatusChange(
          'error',
          'Could not start microphone capture. Check that another app is not holding the microphone.'
        );
      }
      return false;
    }
  }

  public stop(): void {
    this.startEpoch++;
    this.cancelRecording();
    this.cleanupStream();
    this.callbacks.onStatusChange('idle');
  }

  public startRecording(): boolean {
    if (!this.audioCtx || !this.sourceNode || this.isRecording) return false;

    this.recordedChunks = [];
    this.recordedSamplesCount = 0;
    this.limitNotified = false;
    this.isRecording = true;

    // ScriptProcessorNode has universal zero-worklet-URL compatibility across
    // iOS WKWebView and GrapheneOS Vanadium WebView (even with JIT disabled).
    const processor = this.audioCtx.createScriptProcessor(4096, 1, 1);
    const silent = this.audioCtx.createGain();
    silent.gain.value = 0;

    const maxSamples = Math.round(this.audioCtx.sampleRate * MAX_RECORDING_SECONDS);
    processor.onaudioprocess = (event: AudioProcessingEvent) => {
      if (!this.isRecording) return;
      const input = event.inputBuffer.getChannelData(0);
      if (this.recordedSamplesCount >= maxSamples) {
        if (!this.limitNotified) {
          this.limitNotified = true;
          this.callbacks.onRecordingLimitReached?.();
        }
        return;
      }
      const remaining = maxSamples - this.recordedSamplesCount;
      const slice =
        input.length <= remaining
          ? new Float32Array(input)
          : new Float32Array(input.subarray(0, remaining));
      this.recordedChunks.push(slice);
      this.recordedSamplesCount += slice.length;
      if (this.recordedSamplesCount >= maxSamples && !this.limitNotified) {
        this.limitNotified = true;
        this.callbacks.onRecordingLimitReached?.();
      }
    };

    this.sourceNode.connect(processor);
    processor.connect(silent);
    silent.connect(this.audioCtx.destination);

    this.recorderNode = processor;
    this.silentGain = silent;
    return true;
  }

  public stopRecording(): {
    wavBuffer: ArrayBuffer;
    samples16k: Float32Array;
    sampleRate: number;
  } | null {
    if (!this.isRecording || !this.audioCtx) return null;
    this.isRecording = false;
    this.limitNotified = false;
    const srcRate = this.audioCtx.sampleRate;
    this.detachRecorderNodes();

    const raw = concatFloat32Chunks(this.recordedChunks);
    this.recordedChunks = [];
    this.recordedSamplesCount = 0;

    if (raw.length < Math.floor(srcRate * 0.2)) {
      return null;
    }

    const samples16k = resampleMono(raw, srcRate, RECORDING_SAMPLE_RATE);
    const wavBuffer = encodeWavPcm16(samples16k, RECORDING_SAMPLE_RATE);
    return { wavBuffer, samples16k, sampleRate: RECORDING_SAMPLE_RATE };
  }

  public cancelRecording(): void {
    this.isRecording = false;
    this.limitNotified = false;
    this.recordedChunks = [];
    this.recordedSamplesCount = 0;
    this.detachRecorderNodes();
  }

  /**
   * Plays a soft, warm vocal reference pitch tone (fundamental + gentle 2nd harmonic)
   * so users can anchor their ear to a target pitch without strain.
   */
  public async playReferenceTone(
    frequencyHz: number,
    durationSec = 2.2,
    onEnded?: () => void
  ): Promise<void> {
    this.stopReferenceTone();

    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) {
      onEnded?.();
      return;
    }

    if (!this.toneCtx || (this.toneCtx.state as string) === 'closed') {
      this.toneCtx = new AudioCtx();
    }
    const ctx = this.toneCtx;
    if ((ctx.state as string) !== 'running') {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    const master = ctx.createGain();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(frequencyHz, now);

    // Gentle warm overtone like a light vocal hum
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(frequencyHz * 2, now);
    g2.gain.setValueAtTime(0.14, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(1800, frequencyHz * 5), now);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.16, now + 0.06);
    master.gain.setValueAtTime(0.16, now + Math.max(0.12, durationSec - 0.14));
    master.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.03);
    osc2.stop(now + durationSec + 0.03);

    this.toneOsc1 = osc1;
    this.toneOsc2 = osc2;
    this.toneGain = master;
    this.toneTimer = window.setTimeout(() => {
      this.toneTimer = null;
      this.disconnectToneNodes(osc1, osc2, master);
      if (this.toneOsc1 === osc1) {
        this.toneOsc1 = null;
        this.toneOsc2 = null;
        this.toneGain = null;
      }
      onEnded?.();
    }, durationSec * 1000 + 60);
  }

  public stopReferenceTone(): void {
    if (this.toneTimer !== null) {
      window.clearTimeout(this.toneTimer);
      this.toneTimer = null;
    }
    if (this.toneCleanupTimer !== null) {
      window.clearTimeout(this.toneCleanupTimer);
      this.toneCleanupTimer = null;
    }

    const osc1 = this.toneOsc1;
    const osc2 = this.toneOsc2;
    const gain = this.toneGain;
    this.toneOsc1 = null;
    this.toneOsc2 = null;
    this.toneGain = null;

    if (!osc1 && !osc2 && !gain) return;

    // Gentle 20 ms ramp-down avoids an audible speaker click on manual stop
    const ctx = this.toneCtx;
    if (ctx && gain && (ctx.state as string) === 'running') {
      try {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
        gain.gain.linearRampToValueAtTime(0.0001, now + 0.02);
        try {
          osc1?.stop(now + 0.025);
        } catch {
          // Already stopped
        }
        try {
          osc2?.stop(now + 0.025);
        } catch {
          // Already stopped
        }
        this.toneCleanupTimer = window.setTimeout(() => {
          this.toneCleanupTimer = null;
          this.disconnectToneNodes(osc1, osc2, gain);
        }, 40);
        return;
      } catch {
        // Fall through to immediate cleanup
      }
    }

    try {
      osc1?.stop();
    } catch {
      // Already stopped
    }
    try {
      osc2?.stop();
    } catch {
      // Already stopped
    }
    this.disconnectToneNodes(osc1, osc2, gain);
  }

  public dispose(): void {
    this.stop();
    this.stopReferenceTone();
    if (this.toneCtx) {
      void this.toneCtx.close();
      this.toneCtx = null;
    }
  }

  private disconnectToneNodes(
    osc1: OscillatorNode | null,
    osc2: OscillatorNode | null,
    gain: GainNode | null
  ): void {
    try {
      osc1?.disconnect();
    } catch {
      // Ignore
    }
    try {
      osc2?.disconnect();
    } catch {
      // Ignore
    }
    try {
      gain?.disconnect();
    } catch {
      // Ignore
    }
  }

  private detachRecorderNodes(): void {
    try {
      if (this.sourceNode && this.recorderNode) {
        this.sourceNode.disconnect(this.recorderNode);
      }
    } catch {
      // Already disconnected
    }
    try {
      this.recorderNode?.disconnect();
    } catch {
      // Already disconnected
    }
    try {
      this.silentGain?.disconnect();
    } catch {
      // Already disconnected
    }
    if (this.recorderNode) {
      this.recorderNode.onaudioprocess = null;
    }
    this.recorderNode = null;
    this.silentGain = null;
  }

  private cleanupStream(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachRecorderNodes();
    try {
      this.sourceNode?.disconnect();
    } catch {
      // Ignore
    }
    try {
      this.analyser?.disconnect();
    } catch {
      // Ignore
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
    }
    if (this.audioCtx) {
      this.audioCtx.onstatechange = null;
      void this.audioCtx.close();
    }
    this.sourceNode = null;
    this.analyser = null;
    this.stream = null;
    this.audioCtx = null;
    void deactivateNativeRecordingSession();
  }

  private scheduleLoop(): void {
    const tick = (now: number) => {
      if (!this.analyser || !this.audioCtx) return;

      // Throttle acoustic DSP to ~18 Hz (every 55ms): silky smooth UI + low CPU without JIT
      if (now - this.lastTickMs >= ANALYSIS_INTERVAL_MS) {
        this.lastTickMs = now;
        this.analyser.getFloatTimeDomainData(this.timeBuf);
        const frame = this.analyzer.analyzeFrame(
          this.timeBuf,
          this.audioCtx.sampleRate,
          this.targets,
          this.mode,
          Date.now()
        );
        this.callbacks.onFrame(frame);
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }
}
