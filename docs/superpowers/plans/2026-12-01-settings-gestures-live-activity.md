# Settings, Swipe Gestures & Live Activity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every settings control real and persisted, add artwork swipe gestures (down = collapse, left/right = next/prev), and add an iOS Live Activity (Dynamic Island where supported) plus Android lock-screen media controls via a development build.

**Architecture:** A new `SettingsProvider` (AsyncStorage) feeds `fx` components, the settings screen, and `PlayerProvider`. Pure helpers (settings merge, Wi-Fi policy, swipe resolution, Live Activity state) are unit-tested with Node's built-in runner. `PlayerProvider` gains Wi-Fi gating, autoplay, forced-previous, background audio, lock-screen metadata and a lazily-loaded `expo-live-activity` bridge. The player artwork gets a Pan gesture. The app moves from Expo Go to a development build; Android is the verified target, iOS Live Activity is code-only here.

**Tech Stack:** Expo SDK 58, `expo-audio ~58`, `expo-live-activity 0.4.2`, `expo-dev-client`, `expo-network`, `expo-image`, `expo-constants`, `expo-web-browser`, `react-native-gesture-handler ~3.3`, `react-native-reanimated 4.7`, AsyncStorage.

**Spec:** `docs/superpowers/specs/2026-12-01-settings-gestures-live-activity-design.md`

## Global Constraints

- **Dev build target.** Android is the verified platform; iOS Live Activity is written but not built/verified here (no macOS/Apple credentials). Do not claim iOS verification.
- **No theme picker, no stream quality, no crossfade.** Remove those controls entirely.
- **Wi-Fi-only blocks only `CELLULAR` and `NONE`.** `WIFI`, `ETHERNET`, `VPN`, `OTHER`, `UNKNOWN` must play.
- **System notification: play/pause/seek only.** Keep one `useAudioPlayer` + JS queue; do **not** migrate to `useAudioPlaylist`.
- **iOS also calls `setActiveForLockScreen`**; the Live Activity is display-only (no remote artwork).
- **Lazy-load `expo-live-activity`** via `require` in `try/catch`; web and Expo Go must still open the UI.
- Settings key `soundpunk:settings:v1`; defaults `{ glitch: true, scan: true, wifiOnly: false, autoplay: true }`.
- No new runtime deps beyond `expo-live-activity@0.4.2` and `expo-dev-client`.
- Every task ends with `npx tsc --noEmit` clean; UI tasks also `npx expo lint` clean; pure-logic tasks add `node --test <dir>`.
- Russian UI copy, no em dashes. `ios/` and `android/` are generated; never edit by hand.

## Review Focus

Failure modes a person will actually hit, most likely first — each pinned by a test or verification step in its owning task:

1. **Corrupt/partial settings JSON** → defaults, app never crashes or loses other settings. (Task 1 `mergeSettings` tests.)
2. **Wi-Fi-only on Ethernet/VPN/unknown** → must NOT block playback; only cellular/none blocks. (Task 5 `shouldBlockForWifi` test.)
3. **Blocked track leaves the previous track audible or pollutes history** → must pause, not record. (Task 6 explicit `loadAt` ordering + manual checklist.)
4. **Swipe diagonals / short moves** → wrong action or accidental collapse. (Task 5 `resolveSwipe` tests.)
5. **Live Activity math** → `0`/unknown duration must not produce `NaN` or out-of-range progress; paused subtitle is correct. (Task 5 `buildLiveState` test.)

---

### Task 1: Settings model + tests

**Files:**
- Create: `src/settings/settings.ts`
- Test: `src/settings/settings.test.ts`

**Interfaces:**
- Produces: `Settings` = `{ glitch: boolean; scan: boolean; wifiOnly: boolean; autoplay: boolean }`; `DEFAULT_SETTINGS`; `SETTINGS_KEY = 'soundpunk:settings:v1'`; `mergeSettings(raw: string | null): Settings`.

- [ ] **Step 1: Write the failing test** — `src/settings/settings.test.ts`

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, mergeSettings } from './settings.ts';

test('mergeSettings returns defaults for null/corrupt/non-object', () => {
  assert.deepEqual(mergeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(mergeSettings('{bad'), DEFAULT_SETTINGS);
  assert.deepEqual(mergeSettings('[]'), DEFAULT_SETTINGS);
});

test('mergeSettings applies valid booleans', () => {
  assert.deepEqual(mergeSettings('{"glitch":false,"scan":false,"wifiOnly":true,"autoplay":false}'), {
    glitch: false,
    scan: false,
    wifiOnly: true,
    autoplay: false,
  });
});

test('mergeSettings ignores wrong types and unknown keys', () => {
  assert.deepEqual(mergeSettings('{"glitch":"no","scan":false,"theme":"neon"}'), {
    ...DEFAULT_SETTINGS,
    scan: false,
  });
});

test('mergeSettings fills missing keys', () => {
  assert.deepEqual(mergeSettings('{"autoplay":false}'), { ...DEFAULT_SETTINGS, autoplay: false });
});
```

- [ ] **Step 2: Run test to verify it fails** — `node --test src/settings/settings.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `src/settings/settings.ts`**

```ts
export type Settings = { glitch: boolean; scan: boolean; wifiOnly: boolean; autoplay: boolean };

export const DEFAULT_SETTINGS: Settings = { glitch: true, scan: true, wifiOnly: false, autoplay: true };
export const SETTINGS_KEY = 'soundpunk:settings:v1';

export function mergeSettings(raw: string | null): Settings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ...DEFAULT_SETTINGS };
    const out = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
      if (typeof v[key] === 'boolean') out[key] = v[key];
    }
    return out;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
```

- [ ] **Step 4: Run test to verify it passes** — `node --test src/settings/settings.test.ts` → PASS (4 tests).

- [ ] **Step 5: Typecheck + commit**

```bash
npx tsc --noEmit
git add src/settings/settings.ts src/settings/settings.test.ts
git commit -m "feat: settings model with safe merge"
```

---

### Task 2: SettingsProvider + root wiring

**Files:**
- Create: `src/settings/SettingsProvider.tsx`
- Modify: `src/app/_layout.tsx`

**Interfaces:**
- Consumes: `Settings`, `DEFAULT_SETTINGS`, `SETTINGS_KEY`, `mergeSettings` (Task 1); `AsyncStorage`.
- Produces: `SettingsProvider`; `useSettings(): { settings: Settings; setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void }`.

- [ ] **Step 1: Implement `src/settings/SettingsProvider.tsx`**

Behavior (exact):
- `useState<Settings>(DEFAULT_SETTINGS)`, `ready` flag.
- On mount: `AsyncStorage.getItem(SETTINGS_KEY)` → `setSettings(mergeSettings(raw))`; on read failure set a `skipFirstWrite` ref so the empty defaults are not written over real data; `finally` set `ready`.
- Persist effect: when `ready`, skip once if the read failed, else `AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch(() => {})`.
- `setSetting(key, value)` → `setSettings((prev) => ({ ...prev, [key]: value }))`.
- `useSettings()` throws outside the provider.

- [ ] **Step 2: Wrap the app in `src/app/_layout.tsx`**

Import `SettingsProvider` and wrap the existing `<LibraryProvider>` (so `SettingsProvider` is outermost, inside `ThemeProvider`).

- [ ] **Step 3: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/settings/SettingsProvider.tsx src/app/_layout.tsx
git commit -m "feat: persisted settings provider"
```

---

### Task 3: Working settings screen + licenses screen

**Files:**
- Modify: `src/app/settings.tsx`
- Create: `src/app/licenses.tsx`
- Modify: `src/app/_layout.tsx` (register the licenses screen)

**Interfaces:**
- Consumes: `useSettings` (Task 2), `Image` from `expo-image`, `Constants` from `expo-constants`, `openBrowserAsync` from `expo-web-browser`, `Alert` from `react-native`.
- Produces: no new exports (leaf screens).

- [ ] **Step 1: Rewrite `src/app/settings.tsx`**

Remove the «Качество потока», «Плавные переходы» and «Тема» rows and their state. Keep the `Row` helper but add an optional `onPress?: () => void`; when present render the row as `ScalePressable` (already imported) with the same style, otherwise as `View`.

Wire:
- «Глитч-эффекты» → `settings.glitch` / `setSetting('glitch', v)`.
- «Скан-линии» → `settings.scan` / `setSetting('scan', v)`.
- «Только по Wi-Fi» → `settings.wifiOnly` / `setSetting('wifiOnly', v)`.
- «Автовоспроизведение» → `settings.autoplay` / `setSetting('autoplay', v)`.
- «Очистить кэш» → `onPress` async: `await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()])` then `Alert.alert('Кэш очищен', 'Обложки и миниатюры удалены.')`; on throw `Alert.alert('Не удалось', 'Кэш не очищен.')`. Hint copy: «Обложки и миниатюры», no fake megabytes.
- «Лицензии» → `router.push('/licenses')`.
- «Версия» → `Constants.expoConfig?.version ?? '—'`; if `Constants.expoConfig?.ios?.buildNumber` or `android?.versionCode` exists, show it, otherwise only the version. No fake build numbers.

- [ ] **Step 2: Create `src/app/licenses.tsx`**

A modal-style screen with a back button and a list of `{ name, license, url }` rows for Expo, React Native, `expo-audio`, `expo-live-activity`, Tektur, Audius. Tapping a row calls `openBrowserAsync(url)`. Use existing `BackdropFX`, `Kicker`, `ScreenTitle`, `HazardStripe` styling.

- [ ] **Step 3: Register the route** — in `src/app/_layout.tsx` add `<Stack.Screen name="licenses" options={{ presentation: 'modal', animation: 'fade' }} />`.

- [ ] **Step 4: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/app/settings.tsx src/app/licenses.tsx src/app/_layout.tsx
git commit -m "feat: working settings and licenses screen"
```

---

### Task 4: Wire glitch and scan settings into FX

**Files:**
- Modify: `src/components/fx.tsx`

**Interfaces:**
- Consumes: `useSettings` (Task 2).

- [ ] **Step 1: `GlitchTitle`** — call `useSettings()`; when `settings.glitch` is false, render a single plain `<Text>` with the same base style/color and skip the two ghost layers. Keep hooks unconditional.
- [ ] **Step 2: `BackdropFX`** — call `useSettings()`; when `settings.scan` is false, skip the band stripes and the animated sweep (keep the vignette). The sweep effect must return early when disabled.
- [ ] **Step 3: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/components/fx.tsx
git commit -m "feat: glitch and scan settings control fx"
```

---

### Task 5: Pure player helpers + tests

**Files:**
- Create: `src/player/network-policy.ts`, `src/player/swipe.ts`, `src/live-activity/state.ts`
- Test: `src/player/network-policy.test.ts`, `src/player/swipe.test.ts`, `src/live-activity/state.test.ts`

**Interfaces:**
- Produces:
  - `shouldBlockForWifi(wifiOnly: boolean, type: string | undefined): boolean` — true only when `wifiOnly` and type is `'CELLULAR'` or `'NONE'`.
  - `type SwipeAction = 'next' | 'prev' | 'dismiss' | null`; `resolveSwipe(dx: number, dy: number, threshold?: number): SwipeAction`.
  - `type LiveState = { title: string; subtitle: string; progressBar: { progress: number } }`; `buildLiveState(track: Track, position: number, duration: number, isPlaying: boolean): LiveState`.

- [ ] **Step 1: Write the failing tests**

`src/player/network-policy.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldBlockForWifi } from './network-policy.ts';

test('blocks only cellular and none when enabled', () => {
  for (const t of ['CELLULAR', 'NONE']) assert.equal(shouldBlockForWifi(true, t), true);
  for (const t of ['WIFI', 'ETHERNET', 'VPN', 'OTHER', 'UNKNOWN', undefined]) {
    assert.equal(shouldBlockForWifi(true, t), false);
  }
});
test('never blocks when disabled', () => {
  assert.equal(shouldBlockForWifi(false, 'CELLULAR'), false);
  assert.equal(shouldBlockForWifi(false, 'NONE'), false);
});
```

`src/player/swipe.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSwipe } from './swipe.ts';

test('horizontal swipes pick next/prev', () => {
  assert.equal(resolveSwipe(-80, 10), 'next');
  assert.equal(resolveSwipe(80, -10), 'prev');
});
test('down swipe dismisses', () => {
  assert.equal(resolveSwipe(10, 80), 'dismiss');
});
test('short and diagonal moves are ignored', () => {
  assert.equal(resolveSwipe(20, 10), null);
  assert.equal(resolveSwipe(70, 70), null);
  assert.equal(resolveSwipe(0, 0), null);
});
```

`src/live-activity/state.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveState } from './state.ts';
import type { Track } from '@/data/types.ts';

const track: Track = {
  id: 't', title: 'Neon', artist: 'Azi', durationSec: 100, plays: 0,
  genre: 'Electronic', permalink: '', streamUrl: '',
};

test('progress is clamped and safe for zero duration', () => {
  assert.equal(buildLiveState(track, 50, 100, true).progressBar.progress, 0.5);
  assert.equal(buildLiveState(track, 200, 100, true).progressBar.progress, 1);
  assert.equal(buildLiveState(track, 5, 0, true).progressBar.progress, 0);
  assert.equal(buildLiveState(track, Number.NaN, 100, true).progressBar.progress, 0);
});
test('paused subtitle is marked', () => {
  assert.equal(buildLiveState(track, 0, 100, false).subtitle, 'Azi · пауза');
  assert.equal(buildLiveState(track, 0, 100, true).subtitle, 'Azi');
});
```

- [ ] **Step 2: Run tests to verify they fail** — `node --test src/player src/live-activity` → FAIL (modules missing).

- [ ] **Step 3: Implement**

`network-policy.ts`:
```ts
export function shouldBlockForWifi(wifiOnly: boolean, type: string | undefined): boolean {
  return wifiOnly && (type === 'CELLULAR' || type === 'NONE');
}
```

`swipe.ts`:
```ts
export type SwipeAction = 'next' | 'prev' | 'dismiss' | null;

export function resolveSwipe(dx: number, dy: number, threshold = 60): SwipeAction {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax >= threshold && ax > ay) return dx < 0 ? 'next' : 'prev';
  if (dy >= threshold && ay > ax) return 'dismiss';
  return null;
}
```

`state.ts`:
```ts
import type { Track } from '@/data/types';

export type LiveState = { title: string; subtitle: string; progressBar: { progress: number } };

export function buildLiveState(track: Track, position: number, duration: number, isPlaying: boolean): LiveState {
  const raw = duration > 0 && Number.isFinite(position) ? position / duration : 0;
  return {
    title: track.title,
    subtitle: isPlaying ? track.artist : `${track.artist} · пауза`,
    progressBar: { progress: Math.min(1, Math.max(0, Number.isFinite(raw) ? raw : 0)) },
  };
}
```

- [ ] **Step 4: Run tests to verify they pass** — `node --test src/player src/live-activity` → PASS.

- [ ] **Step 5: Typecheck + commit**

```bash
npx tsc --noEmit
git add src/player/network-policy.ts src/player/network-policy.test.ts src/player/swipe.ts src/player/swipe.test.ts src/live-activity/state.ts src/live-activity/state.test.ts
git commit -m "feat: pure helpers for wifi policy, swipe and live activity state"
```

---

### Task 6: PlayerProvider — settings, Wi-Fi gating, autoplay, forced previous, background audio, lock screen

**Files:**
- Modify: `src/player/PlayerProvider.tsx`

**Interfaces:**
- Consumes: `useSettings` (Task 2), `shouldBlockForWifi` (Task 5), `Network`/`NetworkStateType` from `expo-network`.
- Produces: `usePlayer()` adds `blocked: boolean`, `retry(): void`, `previousTrack(): void`.

- [ ] **Step 1: Add settings and blocked state**
- `const { settings } = useSettings();`
- `const [blocked, setBlocked] = useState(false);`
- `const requestRef = useRef(0);`

- [ ] **Step 2: Make `loadAt` async with Wi-Fi gating and race guard**

Order inside `loadAt(i, q)`:
1. `const track = q[i]; if (!track) return;`
2. `const req = ++requestRef.current;`
3. set queue/index/current.
4. If `settings.wifiOnly`: `const net = await Network.getNetworkStateAsync(); if (req !== requestRef.current) return;` then if `shouldBlockForWifi(true, net.type)` → `player.pause(); setBlocked(true); return;` (no history).
5. If `req !== requestRef.current` return.
6. `setBlocked(false); player.replace(streamUrlFor(track.id)); player.play(); pushHistoryTrack(track);`

Dependencies include `settings.wifiOnly`, `player`, `pushHistoryTrack`.

- [ ] **Step 3: `retry()` and `previousTrack()`**
- `retry()` → `loadAt(index, queue)`.
- `previousTrack()` → if `index > 0` `loadAt(index - 1, queue)`, else `player.seekTo(0).catch(() => {})`. Keep the existing `prev()` behavior (restart if `currentTime > 3`).
- Expose both in the context value.

- [ ] **Step 4: Autoplay and background audio**
- `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })`.
- In the `didJustFinish` effect: if `settings.autoplay` call `next()`, else `player.pause()`.

- [ ] **Step 5: Lock-screen metadata**
- Effect on `[current, player]`: if `current`, call `player.setActiveForLockScreen(true, { title: current.title, artist: current.artist, albumTitle: current.genre, artworkUrl: current.artwork })` in `try/catch`.

- [ ] **Step 6: Typecheck + lint + tests + commit**

```bash
npx tsc --noEmit
npx expo lint
node --test src
git add src/player/PlayerProvider.tsx
git commit -m "feat: player respects settings, wifi policy and background audio"
```

---

### Task 7: Live Activity wrapper + integration

**Files:**
- Create: `src/live-activity/index.ts`
- Modify: `src/player/PlayerProvider.tsx`
- Modify: `package.json` (install `expo-live-activity@0.4.2`)

**Interfaces:**
- Consumes: `buildLiveState` (Task 5), `Track`.
- Produces: `startOrUpdate(track: Track, position: number, duration: number, isPlaying: boolean): void`; `stop(track: Track, position: number, duration: number): void`.

- [ ] **Step 1: Install the dependency** — `npm install expo-live-activity@0.4.2`.

- [ ] **Step 2: Implement `src/live-activity/index.ts`**
- Minimal local interface `LiveModule = { startActivity(state: LiveState): string | undefined; updateActivity(id: string, state: LiveState): void; stopActivity(id: string, state: LiveState): void }`.
- `getModule(): LiveModule | null` → `if (Platform.OS !== 'ios') return null; try { return require('expo-live-activity') as LiveModule; } catch { return null; }`.
- Module-level `activityId: string | null = null`.
- `startOrUpdate`: no module → return; `const state = buildLiveState(...)`; if no id → `activityId = mod.startActivity(state) ?? null`; else `mod.updateActivity(activityId, state)`; all in `try/catch`.
- `stop`: no module/id → return; `mod.stopActivity(id, buildLiveState(...))`; reset id; `try/catch`.

- [ ] **Step 3: Integrate in `PlayerProvider`**
- Compute `const positionTick = Math.floor(status.currentTime);`.
- Effect on `[current, status.playing, positionTick, duration]`: if `current`, `startOrUpdate(current, status.currentTime, duration, status.playing)`.
- In `next()` at the end of the queue: if `current`, call `stop(current, status.currentTime, duration)` before `player.pause()`.

- [ ] **Step 4: Typecheck + lint + tests + commit**

```bash
npx tsc --noEmit
npx expo lint
node --test src
git add package.json package-lock.json src/live-activity/index.ts src/player/PlayerProvider.tsx
git commit -m "feat: ios live activity bridge for the player"
```

---

### Task 8: Artwork swipe gestures

**Files:**
- Modify: `src/app/_layout.tsx` (GestureHandlerRootView)
- Modify: `src/app/player.tsx`

**Interfaces:**
- Consumes: `resolveSwipe` (Task 5), `usePlayer().next/previousTrack`.

- [ ] **Step 1: Wrap the root in `GestureHandlerRootView`** — import from `react-native-gesture-handler`; make it the outermost returned element in `RootLayout` with `style={{ flex: 1 }}`.

- [ ] **Step 2: Add the gesture in `player.tsx`**
- `import { Gesture, GestureDetector } from 'react-native-gesture-handler';`
- `const swipe = Gesture.Pan().runOnJS(true).onEnd((e) => { const action = resolveSwipe(e.translationX, e.translationY); if (action === 'next') next(); else if (action === 'prev') previousTrack(); else if (action === 'dismiss') router.back(); });`
- Wrap only the artwork square `<View>` in `<GestureDetector gesture={swipe}>…</GestureDetector>`.

- [ ] **Step 3: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/app/_layout.tsx src/app/player.tsx
git commit -m "feat: swipe gestures on player artwork"
```

---

### Task 9: Dev-build config, Android verification, manual checklists

**Files:**
- Modify: `app.json`
- Modify: `package.json` (install `expo-dev-client`)

- [ ] **Step 1: Install `expo-dev-client`** — `npx expo install expo-dev-client`.

- [ ] **Step 2: `app.json`**
- `expo-audio` plugin: `"enableBackgroundPlayback": true`.
- Add `["expo-live-activity", { "silentOnUnsupportedOS": true }]` to `plugins`.
- Leave `ios.bundleIdentifier` and `android.package` as they are.

- [ ] **Step 3: Automated verification**

```bash
npx tsc --noEmit
npx expo lint
node --test src
npx expo export --platform android
```
Expected: no type/lint errors, all tests pass, Android bundle exported.

- [ ] **Step 4: Android dev-build (run by the user on a machine with the SDK/device)**

```bash
npx expo prebuild --clean
npx expo run:android
# or: eas build --profile development --platform android
```
Checklist:
1. Settings open; toggling glitch hides/shows RGB ghosts.
2. Toggling scan hides/shows CRT bands and sweep.
3. Wi-Fi-only ON + mobile data → track pauses, «Нужен Wi-Fi» + «Повторить»; on Wi-Fi it plays.
4. Autoplay OFF → a track ending pauses instead of advancing.
5. Clear cache shows the success alert; licenses screen opens links.
6. Swipe down on artwork collapses the player; left/right changes track.
7. Background playback continues with the app backgrounded; Android media notification has play/pause/seek.
8. Favorites/history/settings survive a relaunch.

- [ ] **Step 5: iOS manual checklist (user, macOS/EAS + Apple credentials)**
1. Build with `eas build --profile development --platform ios` (or `npx expo run:ios`).
2. On an iPhone 14 Pro or newer (iOS 16.2+), the current track appears in the Dynamic Island; on other iOS devices it appears as a Live Activity on the lock screen.
3. Lock screen shows play/pause/seek (no next/prev from the system UI).
4. Tapping the Live Activity is display-only; controls live in the app.
5. Background audio continues.

- [ ] **Step 6: Commit**

```bash
git add app.json package.json package-lock.json
git commit -m "chore: dev-build config for live activity and background audio"
```

---

## Self-Review Notes

- **Spec coverage:** settings model/provider (T1–T2), settings + licenses + version/cache (T3), glitch/scan (T4), pure policies (T5), Wi-Fi/autoplay/blocked/forced-previous/background/lock-screen (T6), Live Activity (T7), gestures (T8), dev-build config + Android verification + iOS checklist (T9).
- **Types:** `Settings` keys used consistently; `blocked`/`retry`/`previousTrack` added once in T6 and consumed in T8; `resolveSwipe`/`shouldBlockForWifi`/`buildLiveState` defined in T5 and consumed in T6–T8.
- **Left to builder (§6):** swipe thresholds/animation, licenses visuals, «Нужен Wi-Fi» copy, Live Activity refresh frequency, build-number formatting.
- **Not doing:** theme picker, quality, crossfade, system next/prev, `useAudioPlaylist`, iOS build/verification here.
