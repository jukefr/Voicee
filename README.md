# Voicee

Offline transfeminine voice training app for iPhone, Android, GrapheneOS, and the web.

[![Live](https://img.shields.io/badge/Live-voicee.juke.fr-2EA44F?style=flat-square)](https://voicee.juke.fr)
![React](https://img.shields.io/badge/React-19-57CCF7?style=flat-square&logo=react&logoColor=181B24)
![Capacitor](https://img.shields.io/badge/Capacitor-7-F4A5B9?style=flat-square&logo=capacitor&logoColor=181B24)
[![License](https://img.shields.io/badge/license-GPL--3.0-181B24?style=flat-square)](https://github.com/jukefr/Voicee/blob/main/LICENSE)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white)](https://ko-fi.com/cmoswipe)

![Voicee live acoustic studio showing the vocal size by vocal weight fullness matrix, live pitch contour, and Rainbow Passage prompt](./assets/preview.png)

## Install

Use the hosted offline PWA directly at [voicee.juke.fr](https://voicee.juke.fr). On iPhone (Safari) or GrapheneOS (Vanadium), open that URL and choose Add to Home Screen to install it offline.

On Android and GrapheneOS, you can also download the sideloadable APK from [GitHub Releases](https://github.com/jukefr/Voicee/releases) or build it from source below.

To build the native iPhone app in `ios/` with Xcode:

```bash
npm install
npm run cap:ios
cd ios/App && pod install
npx cap open ios
```

To run the web app locally:

```bash
npm install
npm run dev
```

## What it does

- Tracks vocal size (LPC formants F1, F2, F3 and spectral brightness) against vocal weight (formant-compensated H1-H2 harmonic tilt and spectral slope) on a live 2D fullness matrix, with live plain-language coaching cues, simple vs. technical readouts, overfull strain and breathiness checks, and one-tap room noise calibration.
- Measures fundamental pitch (YIN F0), musical note, rolling 8-second contour, and semitone intonation spread, plus an unvoiced Whisper resonance mode for Whisper Siren and Big Dog / Small Dog exercises, an inline semitone reference tone stepper, and a Studio custom script editor.
- Includes 14 guided drills and 3 sequenced daily routines across SOVT warmups, vocal weight, vocal size, fullness, prosody, and everyday speech, with clickable pace timers, in-Studio drill timers and cues, multi-day practice streaks, and daily logged minutes.
- Saves 16 kHz mono WAV takes in local IndexedDB with pinned Studio anchor playback, throat comfort tags, renameable titles and notes, search and filters, A/B side-by-side comparison, progress snapshots, pitch/fullness/size/weight trend charts, 0.75x/1x playback speed, undoable deletion, and WAV or JSON backup export and import.
- Translated completely offline (including all 14 drills, 3 routines, reading scripts, and voice science guide, with native RTL layout for Arabic and Urdu) into the 12 most spoken languages in the world: English, Simplified Chinese, Hindi, Spanish, French, Arabic, Bengali, Portuguese, Russian, Urdu, Indonesian, and German.

## Privacy and GrapheneOS

Voicee requests microphone access only for local real-time acoustic analysis. The Android manifest declares no `INTERNET` permission, includes no Google Play Services, and disables cloud backup and device transfer (`android:allowBackup="false"`, `backup_rules.xml`, and `data_extraction_rules.xml`).

All DSP (FFT, YIN, Levinson-Durbin LPC, and PCM16 WAV encoding) runs in plain JavaScript without WebAssembly so it works cleanly in GrapheneOS Vanadium even with JIT disabled. Fonts (`Anybody`, `Archivo`, and `Archivo Narrow`) are bundled locally with zero external network calls.

## Development

```bash
npm run dev          # start Vite dev server
npm run build        # typecheck and build web/PWA bundle into dist/
npm test             # run Vitest unit and UI tests
npm run lint         # run ESLint
npm run typecheck    # run tsc --noEmit
npm run cap:android  # build web bundle and sync android/
npm run cap:ios      # build web bundle and sync ios/
./scripts/deploy.sh  # build and publish static PWA to voicee.juke.fr
```

Build the Android / GrapheneOS APK locally:

```bash
npm run cap:android
cd android && ./gradlew assembleRelease
```

The signed APK outputs to `android/app/build/outputs/apk/release/app-release.apk` (when `keystore.properties` or `VOICEE_KEYSTORE_*` env vars are set; use `./gradlew assembleDebug` for a local debug build).

## Requirements

- Node.js 22+ and npm
- Java 21 and Android SDK 35 (optional, for compiling the Android APK)
- macOS, Xcode, and CocoaPods (optional, for compiling the iOS app)

## License

GNU General Public License v3.0 or later (`GPL-3.0-or-later`). See [LICENSE](./LICENSE).
