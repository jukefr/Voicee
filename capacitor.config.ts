import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.voicee.trainer',
  appName: 'Voicee',
  webDir: 'dist',
  server: {
    // Secure local origins so getUserMedia works on Android (including GrapheneOS Vanadium) and iOS WKWebView
    androidScheme: 'https',
    iosScheme: 'capacitor',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Respect Android 15 (API 35 / GrapheneOS) edge-to-edge status bar, cutout, and gesture bar insets
    adjustMarginsForEdgeToEdge: 'auto',
  },
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: true,
  },
};

export default config;
