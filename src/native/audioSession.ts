import { Capacitor, registerPlugin } from '@capacitor/core';

interface VoiceeAudioSessionPlugin {
  activateRecordingSession(): Promise<void>;
  deactivateRecordingSession(): Promise<void>;
}

const VoiceeAudioSession = registerPlugin<VoiceeAudioSessionPlugin>('VoiceeAudioSession');

/**
 * On native iOS, configures AVAudioSession for .playAndRecord with .defaultToSpeaker
 * ONLY while the microphone is active so background audio and Bluetooth A2DP headphones
 * are never degraded during non-mic usage (reading Guide, browsing Journal, or idle launch).
 */
export async function activateNativeRecordingSession(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'ios') return;
  try {
    await VoiceeAudioSession.activateRecordingSession();
  } catch {
    // Ignore if plugin is unavailable
  }
}

/**
 * Releases the iOS .playAndRecord session back to non-mic playback / ambient state
 * and notifies background audio apps that they can resume.
 */
export async function deactivateNativeRecordingSession(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'ios') return;
  try {
    await VoiceeAudioSession.deactivateRecordingSession();
  } catch {
    // Ignore if plugin is unavailable
  }
}
