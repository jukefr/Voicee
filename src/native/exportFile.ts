import { Capacitor, registerPlugin } from '@capacitor/core';
import { arrayBufferToBase64 } from '../storage/db';

interface VoiceeExportPlugin {
  shareFile(options: { filename: string; mimeType: string; base64: string }): Promise<void>;
  clearExportCache(): Promise<void>;
}

const VoiceeExport = registerPlugin<VoiceeExportPlugin>('VoiceeExport');

/**
 * Purges any temporary exported WAV or JSON backup files stored in the native
 * private cache directory on Android / GrapheneOS or iOS.
 */
export async function clearNativeExportCache(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await VoiceeExport.clearExportCache();
  } catch {
    // Ignore if native plugin is unavailable
  }
}

/**
 * Exports a local file cleanly across every platform:
 * - Native Android / GrapheneOS Capacitor app: zero-permission FileProvider chooser
 * - Native iOS Capacitor app: native UIActivityViewController share/save sheet
 * - Mobile web browsers (Safari / Vanadium PWA): Web Share API file sheet when supported
 * - Desktop web browsers: standard Blob anchor download
 */
export async function exportLocalFile(
  data: ArrayBuffer | string,
  filename: string,
  mimeType: string
): Promise<'shared' | 'downloaded'> {
  const bytes: ArrayBuffer =
    typeof data === 'string'
      ? (new TextEncoder().encode(data).buffer as ArrayBuffer)
      : data;

  // 1. Native Android / GrapheneOS and native iOS Capacitor apps via VoiceeExport plugin
  if (Capacitor.isNativePlatform()) {
    await VoiceeExport.shareFile({
      filename,
      mimeType,
      base64: arrayBufferToBase64(bytes),
    });
    return 'shared';
  }

  const blob = new Blob([bytes], { type: mimeType });

  // 2. iOS WKWebView / iOS Safari / mobile browsers with File Web Share support
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([blob], filename, { type: mimeType });
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      }
    } catch (err) {
      // If user explicitly dismissed the native share sheet, do not fall through to a failed download
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  // 3. Desktop web / standard browser download
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
