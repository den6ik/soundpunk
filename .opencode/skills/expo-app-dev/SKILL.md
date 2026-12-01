---
name: Expo App Dev
description: Build, run and debug this Expo/React Native music app on this Windows machine - portable Node/Git paths, Expo Go over LAN, expo-router navigation, expo-audio playback, AsyncStorage persistence, and EAS cloud builds without Android Studio. Use for any app/ or src/ change, "not loading on phone", metro, bundling or build questions.
---

# Expo App Dev (this machine)

## Toolchain layout

Portable installs, no admin rights, no Android Studio, no emulator (virtualization is off):

| Tool | Path | Notes |
| --- | --- | --- |
| Node.js 26.13.1 + npm 11 | `D:\tools\node` | on user PATH |
| Git 2.56.1 (MinGit) | `D:\tools\git\cmd` | on user PATH |
| VS Code | `%LOCALAPPDATA%\Programs\Microsoft VS Code` | |

A terminal opened **before** the PATH change won't see `node`/`git`. In PowerShell: `$env:Path = 'D:\tools\node;D:\tools\git\cmd;' + $env:Path`.

## Daily loop

```powershell
npm run start          # expo start, prints QR
# phone: Expo Go -> scan QR (same Wi-Fi as PC)
```

- Phone and PC must be on the same network. If the QR loads but the bundle hangs: `npx expo start --tunnel` (needs `@expo/ngrok`), or allow `node.exe` through Windows Firewall for private networks.
- `npm run android` / `npm run ios` need a device or emulator — not available here. Use Expo Go.
- Clear a broken cache with `npx expo start -c`.

## Stack conventions

- Expo SDK with **expo-router** (file-based). Routes: `app/(tabs)/index.tsx` (Главная), `app/(tabs)/search.tsx`, `app/(tabs)/library.tsx`, `app/player.tsx` (modal full player).
- TypeScript strict. Path alias `@/*` → project root.
- Audio: **`expo-audio`** (`useAudioPlayer`, `createAudioPlayer`, `setAudioModeAsync`). `expo-av` is deprecated — do not add it.
- Persistence: `@react-native-async-storage/async-storage`. No Redux; React context + hooks is enough at this size.
- Styling: plain `StyleSheet` + a small `src/theme.ts` token file. No UI kit until the layout is stable.

## Audio specifics

- One global player instance in `src/lib/player.tsx` (context). Never create a player per list row — memory leaks and overlapping audio.
- `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })` once at startup.
- Background playback on iOS needs `UIBackgroundModes: ["audio"]` in `app.json`; Android needs a foreground service via `expo-audio`'s built-in support, plus the notification controls.
- Lock-screen/notification controls: `expo-audio` exposes them on Android; on iOS use `MPNowPlayingInfoCenter` via `expo-audio`'s `setActiveForLockScreen`.
- **Expo Go caveat:** config plugins are not applied there, so `setActiveForLockScreen` throws `service binding failed` (red LogBox) and background audio stops after ~3 min. `src/lib/player.tsx` guards this with `Constants.executionEnvironment === ExecutionEnvironment.StoreClient`. Do not "fix" it by removing the guard — verify lock-screen work in a development/standalone build instead.
- Always release: on unmount `player.remove()`.
- `player.play()` is fire-and-forget; watch `useAudioPlayerStatus(player)` for `isLoaded`, `playing`, `currentTime`, `duration`, `didJustFinish`.

## Lists

- `FlatList` (not `ScrollView`) for tracks; `keyExtractor={t => String(t.id)}`, `removeClippedSubviews`, `initialNumToRender={8}`.
- Images: `expo-image` with `cachePolicy="disk"` and a blurhash/placeholder.

## Env vars

- `EXPO_PUBLIC_*` are inlined into the bundle at build time. Never put a secret there. The SoundCloud `client_id` is not a secret in this project's threat model, but keep it out of git: `.env` is git-ignored, `.env.example` is committed.
- Restart Metro after editing `.env`.

## Builds

- APK for a friend / store: `npx eas-cli build --platform android --profile preview` (cloud, free tier, no Android Studio). Requires an Expo account and `eas login`.
- Local native build is **not** possible here: no JDK, no Android SDK, no emulator. Don't try `npx expo run:android`.

## Definition of done for a change

1. `npx tsc --noEmit` clean.
2. `npx expo-doctor` clean (or the warning is explained).
3. Manual check in Expo Go: search → play → pause → next → background audio → kill app and reopen (state restored).
