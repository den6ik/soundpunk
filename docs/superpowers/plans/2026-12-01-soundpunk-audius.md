# Soundpunk → Audius Playback Implementation Plan

> **Исторический документ.** Приложение переведено с Audius на публичный каталог SoundCloud; актуальное описание — в [README](../../../README.md), интеграция — в `src/data/soundcloud.ts`. План оставлен как запись раннего решения.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the static Soundpunk mockup into a working player that streams real free tracks from the Audius public API across Home, Search, Library and Player.

**Architecture:** A pure data layer (`src/data/*`) maps Audius responses to an app `Track` type and wraps the REST calls. Two React providers hold state: `LibraryProvider` (favorites + history in AsyncStorage) wraps `PlayerProvider` (one `expo-audio` `AudioPlayer`) in the root layout. Screens read data from the providers/`audius` client; a `MiniPlayer` bar sits above the tabs. Pure logic is unit-tested with Node's built-in test runner (zero dependencies); UI is verified with `tsc --noEmit` + `expo lint` + a manual Expo Go smoke pass.

**Tech Stack:** Expo SDK 58, `expo-router` (js-tabs), `expo-audio ~58`, `expo-image ~58`, `@react-native-async-storage/async-storage 2.2.0`, React 19.3. Node 26 built-in test runner (`node --test`).

**Spec:** `docs/superpowers/specs/2026-12-01-soundpunk-audius-design.md`

## Global Constraints

- Target is **Expo Go** (native iOS/Android). No dev build. **No background playback, no lock-screen controls** (`shouldPlayInBackground` stays false; do not call `setActiveForLockScreen`).
- **No new runtime dependencies.** Tests use Node's built-in `node:test` only.
- Audius base `https://api.audius.co/v1`; every request sends `app_name=soundpunk`; drop tracks whose `is_streamable !== true`; rebuild the stream URL before each `player.replace()` (links are short-lived).
- No fabricated data in the UI. Network failure → explicit error state with a Retry action, never fake rows.
- UI copy in Russian; **no em dashes** in user-visible strings (existing convention).
- Every task must end with `npx tsc --noEmit` clean; tasks that touch screens also `npx expo lint` clean. Pure-logic tasks add `node --test src`.
- Existing visual language stays: `colors`, `display`, `font`, `weight` from `src/theme.ts`; FX components from `src/components/fx.tsx`.

## Review Focus

Failure modes a person will actually hit, most likely first — each is pinned by a test or an explicit verification step in the owning task:

1. **Offline / Audius 5xx / timeout** → must show the error screen + Retry, not crash or spin forever. (Task 3 `fetchJson` timeout + throw; Task 8/9 screen error state + manual smoke.)
2. **Track not streamable or missing fields** (`is_streamable:false`, no artwork/user/genre) → filtered out, and survivors get safe defaults so no row breaks. (Task 2 `mapTrack`/`mapTracks` tests.)
3. **Zero / NaN / unknown duration** → progress bar must not divide by zero or render `NaN%`. (Task 1 `fmtDuration` guard tests; Task 9 progress guard.)
4. **Corrupted AsyncStorage JSON** for favorites/history → app still renders and storage self-heals to `[]`. (Task 5 `parseTracks` test.)
5. **Fast repeated taps on play / next** → exactly one player, no duplicated audio or queue desync. (Task 7 single-player provider; Task 9 manual smoke.)

---

### Task 1: Test runner + format helpers

**Files:**
- Modify: `package.json` (add `test` script)
- Modify: `tsconfig.json` (add `allowImportingTsExtensions`)
- Create: `src/data/format.ts`
- Test: `src/data/format.test.ts`

**Interfaces:**
- Produces: `fmtDuration(sec: number): string` → `"m:ss"` (bad/negative/NaN input → `"0:00"`); `fmtPlays(n: number): string` → integer with space thousands separators, bad input → `"0"`.

- [ ] **Step 1: Add the test script and TS flag**

In `package.json` `"scripts"`, add: `"test": "node --test src"`.
In `tsconfig.json` `"compilerOptions"`, add: `"allowImportingTsExtensions": true` (valid because the Expo base sets `noEmit: true`).

- [ ] **Step 2: Write the failing test** — `src/data/format.test.ts`

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtDuration, fmtPlays } from './format.ts';

test('fmtDuration formats seconds as m:ss', () => {
  assert.equal(fmtDuration(0), '0:00');
  assert.equal(fmtDuration(5), '0:05');
  assert.equal(fmtDuration(61), '1:01');
  assert.equal(fmtDuration(184), '3:04');
});

test('fmtDuration guards bad input', () => {
  assert.equal(fmtDuration(Number.NaN), '0:00');
  assert.equal(fmtDuration(-4), '0:00');
});

test('fmtPlays groups thousands with spaces', () => {
  assert.equal(fmtPlays(0), '0');
  assert.equal(fmtPlays(999), '999');
  assert.equal(fmtPlays(1204556), '1 204 556');
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test src/data/format.test.ts`
Expected: FAIL — cannot find module `./format.ts`.

- [ ] **Step 4: Implement** — `src/data/format.ts`

```ts
export function fmtDuration(sec: number): string {
  const total = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtPlays(n: number): string {
  const v = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test src/data/format.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json src/data/format.ts src/data/format.test.ts
git commit -m "test: add node test runner and format helpers"
```

---

### Task 2: Track type + Audius mapping

**Files:**
- Create: `src/data/types.ts`, `src/data/audius.ts`
- Test: `src/data/audius.test.ts`

**Interfaces:**
- Produces:
  - `types.ts`: `Track` = `{ id: string; title: string; artist: string; durationSec: number; plays: number; genre: string; artwork?: string; permalink: string; streamUrl: string }`; `RawAudiusTrack` = `{ id: string; title?: string; user?: { name?: string }; duration?: number; play_count?: number; genre?: string; artwork?: { '480x480'?: string; '150x150'?: string }; permalink?: string; is_streamable?: boolean }`.
  - `audius.ts`: `streamUrlFor(id: string): string`; `mapTrack(raw: RawAudiusTrack): Track | null`; `mapTracks(raws: RawAudiusTrack[]): Track[]`; `class AudiusError extends Error`.

- [ ] **Step 1: Create `src/data/types.ts`** exactly with the two types above (no imports).

- [ ] **Step 2: Write the failing test** — `src/data/audius.test.ts`

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { mapTrack, mapTracks, streamUrlFor } from './audius.ts';

const raw = {
  id: 'abc', title: 'Neon', user: { name: 'Azi' }, duration: 184,
  play_count: 1204556, genre: 'Electronic',
  artwork: { '480x480': 'https://x/480.jpg' }, permalink: '/azi/neon', is_streamable: true,
};

test('streamUrlFor builds the audius stream url', () => {
  assert.equal(streamUrlFor('abc'), 'https://api.audius.co/v1/tracks/abc/stream?app_name=soundpunk');
});

test('mapTrack maps every field', () => {
  assert.deepEqual(mapTrack(raw), {
    id: 'abc', title: 'Neon', artist: 'Azi', durationSec: 184, plays: 1204556,
    genre: 'Electronic', artwork: 'https://x/480.jpg', permalink: '/azi/neon',
    streamUrl: streamUrlFor('abc'),
  });
});

test('mapTrack drops non-streamable tracks', () => {
  assert.equal(mapTrack({ ...raw, is_streamable: false }), null);
});

test('mapTrack tolerates missing fields', () => {
  const t = mapTrack({ id: 'x', title: 'T', is_streamable: true });
  assert.equal(t?.artist, 'Неизвестный артист');
  assert.equal(t?.durationSec, 0);
  assert.equal(t?.genre, '');
  assert.equal(t?.permalink, '');
});

test('mapTracks filters out nulls', () => {
  const out = mapTracks([{ id: 'a', title: 'A', is_streamable: true }, { id: 'b', title: 'B', is_streamable: false }]);
  assert.deepEqual(out.map((t) => t.id), ['a']);
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `node --test src/data/audius.test.ts`
Expected: FAIL — cannot find module `./audius.ts`.

- [ ] **Step 4: Implement the mapping part of `src/data/audius.ts`**

```ts
import type { RawAudiusTrack, Track } from './types';

const BASE = 'https://api.audius.co/v1';
const APP_NAME = 'soundpunk';

export class AudiusError extends Error {}

export function streamUrlFor(id: string): string {
  return `${BASE}/tracks/${id}/stream?app_name=${APP_NAME}`;
}

export function mapTrack(raw: RawAudiusTrack): Track | null {
  if (!raw || raw.is_streamable !== true) return null;
  return {
    id: raw.id,
    title: raw.title?.trim() || 'Без названия',
    artist: raw.user?.name?.trim() || 'Неизвестный артист',
    durationSec: typeof raw.duration === 'number' ? raw.duration : 0,
    plays: typeof raw.play_count === 'number' ? raw.play_count : 0,
    genre: raw.genre?.trim() || '',
    artwork: raw.artwork?.['480x480'],
    permalink: raw.permalink || '',
    streamUrl: streamUrlFor(raw.id),
  };
}

export function mapTracks(raws: RawAudiusTrack[]): Track[] {
  return raws.map(mapTrack).filter((t): t is Track => t !== null);
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test src/data/audius.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 6: Typecheck + commit**

Run: `npx tsc --noEmit`
```bash
git add src/data/types.ts src/data/audius.ts src/data/audius.test.ts
git commit -m "feat: audius track types and mapping"
```

---

### Task 3: Audius network client

**Files:**
- Modify: `src/data/audius.ts` (append)

**Interfaces:**
- Consumes: `mapTrack`, `mapTracks`, `AudiusError`, `streamUrlFor`, `Track`, `RawAudiusTrack` from Task 2.
- Produces: `getTrending(limit?: number, genre?: string): Promise<Track[]>`; `searchTracks(query: string, opts?: { genre?: string; limit?: number }): Promise<Track[]>`; `getTrack(id: string): Promise<Track | null>`.

- [ ] **Step 1: Append the network layer to `src/data/audius.ts`**

```ts
async function fetchJson<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const qs = new URLSearchParams({ app_name: APP_NAME });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${BASE}${path}?${qs.toString()}`, { signal: controller.signal });
    if (!res.ok) throw new AudiusError(`Audius ${res.status}`);
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof AudiusError) throw e;
    throw new AudiusError('Не удалось связаться с Audius');
  } finally {
    clearTimeout(timer);
  }
}

export async function getTrending(limit = 20, genre?: string): Promise<Track[]> {
  const json = await fetchJson<{ data?: RawAudiusTrack[] }>('/tracks/trending', { limit, genre });
  return mapTracks(json.data ?? []);
}

export async function searchTracks(query: string, opts: { genre?: string; limit?: number } = {}): Promise<Track[]> {
  const json = await fetchJson<{ data?: RawAudiusTrack[] }>('/tracks/search', {
    query,
    genre: opts.genre,
    limit: opts.limit ?? 30,
  });
  return mapTracks(json.data ?? []);
}

export async function getTrack(id: string): Promise<Track | null> {
  const json = await fetchJson<{ data?: RawAudiusTrack }>(`/tracks/${id}`, {});
  return json.data ? mapTrack(json.data) : null;
}
```

- [ ] **Step 2: Typecheck**

Run: `npx tsc --noEmit`
Expected: no errors (confirms the endpoints/types compile; live network calls are exercised in Task 8/9 smoke).

- [ ] **Step 3: Commit**

```bash
git add src/data/audius.ts
git commit -m "feat: audius network client (trending, search, track)"
```

---

### Task 4: Genre and mix link config

**Files:**
- Create: `src/data/genres.ts`
- Test: `src/data/genres.test.ts`

**Interfaces:**
- Produces: `GenreLink` = `{ id: string; label: string; genre?: string; query?: string }`; `genreLinks: GenreLink[]` (6); `MixLink` = `{ id: string; code: string; title: string; genre?: string; query?: string }`; `mixLinks: MixLink[]` (4).

- [ ] **Step 1: Write the failing test** — `src/data/genres.test.ts`

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { genreLinks, mixLinks } from './genres.ts';

test('genre links map the six chips to audius queries', () => {
  assert.equal(genreLinks.length, 6);
  const by = Object.fromEntries(genreLinks.map((g) => [g.label, g]));
  assert.equal(by['Трэп'].genre, 'Trap');
  assert.equal(by['Драм-н-бейс'].genre, 'Drum & Bass');
  assert.equal(by['Лоу-фай'].genre, 'Lo-Fi');
  assert.equal(by['Хип-хоп'].genre, 'Hip-Hop/Rap');
  assert.equal(by['Синтвейв'].query, 'synthwave');
  assert.equal(by['Дарквейв'].query, 'darkwave');
});

test('mix links map to audius genres', () => {
  assert.equal(mixLinks.length, 4);
  const by = Object.fromEntries(mixLinks.map((m) => [m.title, m]));
  assert.equal(by['Ночной мегаполис'].genre, 'Electronic');
  assert.equal(by['Красная зона'].genre, 'Trap');
  assert.equal(by['Тихий терминал'].genre, 'Lo-Fi');
  assert.equal(by['Разгон 200+'].genre, 'Drum & Bass');
});
```

- [ ] **Step 2: Run test to verify it fails** — `node --test src/data/genres.test.ts` → FAIL (module missing).

- [ ] **Step 3: Implement `src/data/genres.ts`** (no imports)

```ts
export type GenreLink = { id: string; label: string; genre?: string; query?: string };
export type MixLink = { id: string; code: string; title: string; genre?: string; query?: string };

export const genreLinks: GenreLink[] = [
  { id: 'g1', label: 'Трэп', genre: 'Trap' },
  { id: 'g2', label: 'Синтвейв', query: 'synthwave' },
  { id: 'g3', label: 'Дарквейв', query: 'darkwave' },
  { id: 'g4', label: 'Драм-н-бейс', genre: 'Drum & Bass' },
  { id: 'g5', label: 'Лоу-фай', genre: 'Lo-Fi' },
  { id: 'g6', label: 'Хип-хоп', genre: 'Hip-Hop/Rap' },
];

export const mixLinks: MixLink[] = [
  { id: 'm1', code: '01', title: 'Ночной мегаполис', genre: 'Electronic' },
  { id: 'm2', code: '02', title: 'Красная зона', genre: 'Trap' },
  { id: 'm3', code: '03', title: 'Тихий терминал', genre: 'Lo-Fi' },
  { id: 'm4', code: '04', title: 'Разгон 200+', genre: 'Drum & Bass' },
];
```

- [ ] **Step 4: Run test to verify it passes** — `node --test src/data/genres.test.ts` → PASS (2 tests).

- [ ] **Step 5: Typecheck + commit**

```bash
npx tsc --noEmit
git add src/data/genres.ts src/data/genres.test.ts
git commit -m "feat: russian genre/mix links mapped to audius"
```

---

### Task 5: Library pure helpers (history + safe storage)

**Files:**
- Create: `src/library/history.ts`, `src/library/storage.ts`
- Test: `src/library/history.test.ts`, `src/library/storage.test.ts`

**Interfaces:**
- Consumes: `Track` from `../data/types` (type-only).
- Produces: `pushHistory(list: Track[], track: Track, max?: number): Track[]` (dedupe by id, newest first, cap); `parseTracks(raw: string | null): Track[]` (corrupt/invalid → `[]`); `serializeTracks(list: Track[]): string`.

- [ ] **Step 1: Write the failing tests**

`src/library/history.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { pushHistory } from './history.ts';
import type { Track } from '../data/types.ts';

const t = (id: string): Track => ({ id, title: id, artist: 'a', durationSec: 60, plays: 0, genre: '', permalink: '', streamUrl: '' });

test('pushHistory puts newest first', () => {
  assert.deepEqual(pushHistory([t('a')], t('b')).map((x) => x.id), ['b', 'a']);
});
test('pushHistory dedupes and moves to top', () => {
  assert.deepEqual(pushHistory([t('a'), t('b')], t('a')).map((x) => x.id), ['a', 'b']);
});
test('pushHistory caps the list', () => {
  const list = Array.from({ length: 30 }, (_, i) => t(String(i)));
  const out = pushHistory(list, t('new'), 30);
  assert.equal(out.length, 30);
  assert.equal(out[0].id, 'new');
  assert.equal(out[29].id, '28');
});
```

`src/library/storage.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTracks, serializeTracks } from './storage.ts';
import type { Track } from '../data/types.ts';

const one: Track = { id: 'a', title: 'A', artist: 'b', durationSec: 1, plays: 0, genre: '', permalink: '', streamUrl: '' };

test('parseTracks returns [] for null or corrupt json', () => {
  assert.deepEqual(parseTracks(null), []);
  assert.deepEqual(parseTracks('{not json'), []);
  assert.deepEqual(parseTracks('{"x":1}'), []);
});
test('parseTracks drops entries without id/title', () => {
  assert.deepEqual(parseTracks('[{"id":"a","title":"A"},{"foo":1}]').map((t) => t.id), ['a']);
});
test('serializeTracks round-trips', () => {
  assert.deepEqual(parseTracks(serializeTracks([one])), [one]);
});
```

- [ ] **Step 2: Run to verify fail** — `node --test src/library` → FAIL (modules missing).

- [ ] **Step 3: Implement**

`src/library/history.ts`:
```ts
import type { Track } from '../data/types';

export function pushHistory(list: Track[], track: Track, max = 30): Track[] {
  return [track, ...list.filter((x) => x.id !== track.id)].slice(0, max);
}
```

`src/library/storage.ts`:
```ts
import type { Track } from '../data/types';

function isTrack(v: unknown): v is Track {
  const o = v as Record<string, unknown>;
  return !!o && typeof o.id === 'string' && typeof o.title === 'string';
}

export function parseTracks(raw: string | null): Track[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTrack) : [];
  } catch {
    return [];
  }
}

export function serializeTracks(list: Track[]): string {
  return JSON.stringify(list);
}
```

- [ ] **Step 4: Run to verify pass** — `node --test src/library` → PASS (6 tests).

- [ ] **Step 5: Typecheck + commit**

```bash
npx tsc --noEmit
git add src/library/history.ts src/library/storage.ts src/library/history.test.ts src/library/storage.test.ts
git commit -m "feat: library pure helpers with safe storage parsing"
```

---

### Task 6: Library provider (favorites + history persistence)

**Files:**
- Create: `src/library/LibraryProvider.tsx`
- Modify: `src/app/_layout.tsx` (wrap children in `<LibraryProvider>`)

**Interfaces:**
- Consumes: `Track` (`@/data/types`), `pushHistory` (`@/library/history`), `parseTracks`, `serializeTracks` (`@/library/storage`), `AsyncStorage`.
- Produces: `LibraryProvider` component; `useLibrary(): { favorites: Track[]; history: Track[]; isFavorite(id: string): boolean; toggleFavorite(track: Track): void; pushHistoryTrack(track: Track): void }`.

- [ ] **Step 1: Implement `src/library/LibraryProvider.tsx`**

Behavior (exact):
- Keys: `FAV_KEY = 'soundpunk:favorites:v1'`, `HIST_KEY = 'soundpunk:history:v1'`.
- `useState<Track[]>` for `favorites`, `history`; `ready` boolean.
- On mount (`useEffect []`): `Promise.all([AsyncStorage.getItem(FAV_KEY), AsyncStorage.getItem(HIST_KEY)])` → `setFavorites(parseTracks(a))`, `setHistory(parseTracks(b))`, then `setReady(true)`; wrap in `try/finally` so `ready` is set even on failure.
- Persist: `useEffect([favorites, ready])` → if ready, `AsyncStorage.setItem(FAV_KEY, serializeTracks(favorites)).catch(() => {})`; same for history.
- `toggleFavorite(track)`: `setFavorites((prev) => prev.some((t) => t.id === track.id) ? prev.filter((t) => t.id !== track.id) : [track, ...prev])`.
- `pushHistoryTrack(track)`: `setHistory((prev) => pushHistory(prev, track, 30))`.
- `isFavorite(id)`: `favorites.some((t) => t.id === id)`.
- Export `useLibrary()` that throws if used outside provider.

- [ ] **Step 2: Wrap in `src/app/_layout.tsx`**

Import `LibraryProvider`; wrap the existing `<Stack>...</Stack>` inside `<LibraryProvider>` (inside `ThemeProvider`, outside `PlayerProvider` which arrives in Task 7).

- [ ] **Step 3: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/library/LibraryProvider.tsx src/app/_layout.tsx
git commit -m "feat: library provider with persisted favorites and history"
```

---

### Task 7: Player provider + mini-player + layouts

**Files:**
- Create: `src/player/PlayerProvider.tsx`, `src/components/MiniPlayer.tsx`
- Modify: `src/app/_layout.tsx` (wrap `<PlayerProvider>` inside `<LibraryProvider>`), `src/app/(tabs)/_layout.tsx` (render `<MiniPlayer />` above tabs)

**Interfaces:**
- Consumes: `Track`, `AudiusError` (`@/data/audius`), `useLibrary().pushHistoryTrack`, `useAudioPlayer`, `useAudioPlayerStatus`, `setAudioModeAsync` from `expo-audio`.
- Produces: `PlayerProvider`; `usePlayer(): { current: Track | null; queue: Track[]; isPlaying: boolean; isBuffering: boolean; position: number; duration: number; hasError: boolean; playTrack(track: Track, queue?: Track[]): void; toggle(): void; seek(seconds: number): void; next(): void; prev(): void }`.

- [ ] **Step 1: Implement `src/player/PlayerProvider.tsx`**

Key decisions (implement the body around these):
- `const player = useAudioPlayer(null, { updateInterval: 500 });`
- `const status = useAudioPlayerStatus(player);`
- State: `current: Track | null`, `queue: Track[]`, `index: number`.
- On mount: `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {})`.
- `playTrack(track, nextQueue?)`:
  ```ts
  const q = nextQueue && nextQueue.length ? nextQueue : [track];
  const i = Math.max(0, q.findIndex((t) => t.id === track.id));
  setQueue(q); setIndex(i); setCurrent(q[i]);
  try { player.replace(q[i].streamUrl); player.play(); } catch {}
  pushHistoryTrack(track);
  ```
- `loadAt(i, q)`: same replace+play+setCurrent for `q[i]` (used by next/prev).
- `next()`: if `index < queue.length - 1` → `loadAt(index + 1, queue)`; else `player.pause()`.
- `prev()`: if `status.currentTime > 3` → `player.seekTo(0)`; else if `index > 0` → `loadAt(index - 1, queue)`; else `player.seekTo(0)`.
- `toggle()`: `status.playing ? player.pause() : player.play()`.
- `seek(seconds)`: `player.seekTo(seconds)`.
- Auto-advance: keep `next` in a ref; `useEffect([status.didJustFinish])` → if `status.didJustFinish` call `nextRef.current()`.
- Derived: `isPlaying = status.playing`, `isBuffering = status.isBuffering`, `position = status.currentTime`, `duration = status.duration > 0 ? status.duration : (current?.durationSec ?? 0)`, `hasError = !!status.error`.
- Export `usePlayer()` throwing outside provider.

- [ ] **Step 2: Implement `src/components/MiniPlayer.tsx`**

Behavior:
- `const { current, isPlaying, isBuffering, position, duration, toggle, next } = usePlayer();`
- If `!current` → return `null`.
- Wrap in `SafeAreaInsetsContext`/`useSafeAreaInsets`; absolute container `bottom: insets.bottom + 58 + 6`, `left/right: 8`, `borderRadius: 8`, `borderWidth: 1`, `borderColor: 'rgba(0,229,255,0.35)'`, `backgroundColor: colors.bgElevated`, `overflow: 'hidden'`.
- Thin progress bar at top: width `${duration > 0 ? Math.min(100, (position / duration) * 100) : 0}%`.
- Row: artwork `<Image>` from `expo-image` (`current.artwork`, 40x40, borderRadius 4, fallback a colored box), title + artist, then a play/pause `Pressable` (`toggle`) and a next `Pressable` (`next`), then tapping the info area → `router.push('/player')`. Keep buttons as siblings of the tappable info so the outer press does not steal them.
- Icons from `@/components/Icon` (`pause`/`play`/`play-skip-forward`).

- [ ] **Step 3: Wire providers** — `src/app/_layout.tsx`: wrap `<Stack>` in `<PlayerProvider>` nested inside `<LibraryProvider>`.

- [ ] **Step 4: Wire mini-player** — `src/app/(tabs)/_layout.tsx`: return `<View style={{ flex: 1 }}><Tabs ... /><MiniPlayer /></View>`.

- [ ] **Step 5: Typecheck + lint + commit**

```bash
npx tsc --noEmit
npx expo lint
git add src/player/PlayerProvider.tsx src/components/MiniPlayer.tsx src/app/_layout.tsx "src/app/(tabs)/_layout.tsx"
git commit -m "feat: global player provider and mini-player bar"
```

---

### Task 8: Live data on TrackRow, Home, Search, Library

**Files:**
- Modify: `src/components/ui.tsx` (TrackRow), `src/app/(tabs)/index.tsx`, `src/app/(tabs)/search.tsx`, `src/app/(tabs)/library.tsx`
- (Leave `src/app/player.tsx` and `src/data/catalog.ts` for Task 9; catalog is still imported only by player after this task.)

**Interfaces:**
- Consumes: `Track` (`@/data/types`), `fmtDuration`/`fmtPlays` (`@/data/format`), `getTrending`, `searchTracks` (`@/data/audius`), `genreLinks`, `mixLinks` (`@/data/genres`), `usePlayer().playTrack`, `useLibrary()`, `Image` (`expo-image`).
- Produces: `TrackRow({ track, index, active, queue }: { track: Track; index: number; active?: boolean; queue?: Track[] })` (new signature; replaces the catalog-`Track` Link version).

- [ ] **Step 1: Rewrite `TrackRow` in `src/components/ui.tsx`**
- Change the `Track` import to `@/data/types`; import `fmtDuration`, `fmtPlays` from `@/data/format`; import `usePlayer` and `useRouter`.
- Remove the `Link`/`href` wrapper. `onPress` → `playTrack(track, queue ?? [track]); router.push('/player');`.
- Render a small artwork via `expo-image` `<Image source={track.artwork} ...>` when `track.artwork` exists (40x40, radius 4); otherwise a placeholder box with the `index` number (existing style).
- Title = `track.title`; subline = `${track.artist}${track.genre ? ' · ' + track.genre : ''}`; right side = `fmtDuration(track.durationSec)`; active state styling unchanged.

- [ ] **Step 2: Rewrite `src/app/(tabs)/index.tsx` (Home)**
- State `{ status: 'loading' | 'error' | 'ready'; tracks: Track[] }`; `load()` calls `getTrending(20)`, sets error on throw; `useEffect(load, [load])`.
- Remove all `@/data/catalog` imports; import `genreLinks`, `mixLinks` from `@/data/genres`.
- `featured = tracks[0]`, `fresh = tracks.slice(1)`.
- Hero: show `featured` with `expo-image` artwork as the block background (fallback to existing gradient when no artwork); «Слушать» → `playTrack(featured, tracks) + router.push('/player')`; «В избранное» → `toggleFavorite(featured)` with label/active from `isFavorite(featured.id)`.
- Reword the ticker to `ОТКРЫТЫЙ ПОТОК · AUDIUS` (no fake "24/7" broadcast claim).
- Loading → skeleton rows / `StatusCard` "Загрузка сигнала…"; Error → `StatusCard` "Нет сигнала" + `NeonButton` «Повторить» calling `load()`.
- ЖАНРЫ: map `genreLinks` to `Chip`, onPress → `router.push({ pathname: '/search', params: { label: g.label, genre: g.genre, query: g.query } })`.
- СВЕЖЕЕ: `fresh.map((t, i) => <TrackRow key={t.id} track={t} index={i} queue={fresh} />)`.
- ПОДБОРКИ: map `mixLinks` to `FeatureCard` (`code`, `title`, no fake subtitle — use the genre label or empty), onPress → `router.push({ pathname: '/search', params: { genre: m.genre, label: m.title } })`.

- [ ] **Step 3: Rewrite `src/app/(tabs)/search.tsx` (Search)**
- `const { label, genre, query: q0 } = useLocalSearchParams<{ label?: string; genre?: string; query?: string }>();`
- State: `query` (init `q0 ?? label ?? ''`), `genre` (init from param), `filter: 'Всё' | 'Треки' | 'Артисты'`, and result state `{ status, tracks }`.
- Debounced effect (~350ms, `setTimeout` + cleanup) on `[query, genre]`: if `query.trim()` or `genre` → `searchTracks(query, { genre })`; else `getTrending(20)`. Set loading/error/ready accordingly.
- Remove `@/data/catalog` import (`searchPool`). Filters row uses `['Всё','Треки','Артисты']`.
- «Всё»/«Треки» → `results.map(TrackRow, queue=results)`.
- «Артисты» → group unique `artist` names; render each as a pressable `Chip`-like row that sets `query` to that artist.
- Empty → `StatusCard` "Сигнал не найден" with an honest hint (no "1 480 треков"). Error → `StatusCard` + retry.

- [ ] **Step 4: Rewrite `src/app/(tabs)/library.tsx` (Library)**
- Use `useLibrary()`: `favorites`, `history`, `isFavorite` not needed here.
- Tabs «Избранное» / «История» / «Плейлисты».
- «Избранное» → `favorites.map(TrackRow, queue=favorites)` or empty `StatusCard`.
- «История» → `history.map(TrackRow, queue=history)` or empty `StatusCard`.
- «Плейлисты» → one derived card «Мне нравится (N)» where N = favorites.length; onPress → if favorites.length, `playTrack(favorites[0], favorites)`; note text "Свои плейлисты появятся позже."
- Stats strip: `favorites.length`, `history.length`, minutes = `Math.round(favorites.reduce((s, t) => s + t.durationSec, 0) / 60)`.
- Remove `@/data/catalog` imports (`favoriteTracks`, `historyTracks`, `playlists`).

- [ ] **Step 5: Typecheck + lint**

Run: `npx tsc --noEmit` → no errors.
Run: `npx expo lint` → no errors.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui.tsx "src/app/(tabs)/index.tsx" "src/app/(tabs)/search.tsx" "src/app/(tabs)/library.tsx"
git commit -m "feat: home, search, library and track rows use live audius data"
```

---

### Task 9: Player screen live playback + remove catalog

**Files:**
- Modify: `src/app/player.tsx`
- Delete: `src/data/catalog.ts`

**Interfaces:**
- Consumes: `usePlayer()` (Task 7), `useLibrary()` (Task 6), `getTrack` (`@/data/audius`), `fmtDuration`/`fmtPlays` (`@/data/format`), `useLocalSearchParams`, `Image` (`expo-image`), `Share` (`react-native`).
- Produces: nothing new (leaf screen).

- [ ] **Step 1: Rewrite `src/app/player.tsx` on the real player**
- Remove `featured`/`freshTracks`/`QUEUE`/`setInterval` fake timer and `useState` elapsed/playing.
- `const { current, queue, isPlaying, isBuffering, position, duration, hasError, playTrack, toggle, seek, next, prev } = usePlayer();`
- `const { isFavorite, toggleFavorite } = useLibrary();`
- `const { id } = useLocalSearchParams<{ id?: string }>();`
- Deep-link fallback: `useEffect` — if `id && (!current || current.id !== id)` → `getTrack(id).then((t) => t && playTrack(t, [t])).catch(() => {})`.
- If `!current` → show loading/`StatusCard` with back button; if `hasError` → `StatusCard` "Ошибка воспроизведения" + retry (`playTrack(current, queue)` if current) .
- Artwork block: `expo-image` `<Image source={current.artwork}>` filling the square (keep `PulseRings`/`HeroGradient` overlay decor and the "2077" `GlitchTitle`), equalizer shows `isPlaying`.
- Title block: `current.genre` as kicker, `current.title`, `${current.artist} · ${fmtPlays(current.plays)} прослушиваний`.
- Progress bar: measure width with `onLayout`; `Pressable` `onPress` → `seek((e.nativeEvent.locationX / width) * duration)` guarded by `duration > 0 && width > 0`; fill width `${duration > 0 ? Math.min(100, (position / duration) * 100) : 0}%`; labels `fmtDuration(position)` / `fmtDuration(duration)`; show a small «буферизация…» hint when `isBuffering`.
- Transport: skip-back → `prev()`, center → `toggle()` (icon by `isPlaying`), skip-forward → `next()`.
- Actions row: «В избранном/В избранное» → `toggleFavorite(current)` with state `isFavorite(current.id)`; «Очередь» → scroll a `ScrollView` ref to the queue section; «Поделиться» → `Share.share({ message: 'https://audius.co' + current.permalink })`.
- Queue section: `queue` entries after the current index (or all except current); tapping one → `playTrack(t, queue)`.
- Delete the «ОГРАНИЧЕНИЕ ВЕЩАНИЯ · Только превью: 30 секунд» block (no longer true).

- [ ] **Step 2: Delete `src/data/catalog.ts`** (no remaining importers). Run `npx tsc --noEmit`; if any file still imports it, migrate that import first.

- [ ] **Step 3: Typecheck + lint + tests**

```bash
npx tsc --noEmit
npx expo lint
node --test src
```
Expected: all clean/passing.

- [ ] **Step 4: Commit**

```bash
git add "src/app/player.tsx" src/data/catalog.ts
git commit -m "feat: real playback on player screen; remove static catalog"
```

---

### Task 10: Config cleanup + full verification

**Files:**
- Modify: `app.json` (set `expo-audio` plugin `enableBackgroundPlayback` to `false` to match Expo Go scope)

**Interfaces:** none.

- [ ] **Step 1: Update `app.json`** — in the `expo-audio` plugin options set `"enableBackgroundPlayback": false`.

- [ ] **Step 2: Full automated verification**

```bash
npx tsc --noEmit
npx expo lint
node --test src
```
Expected: no type errors, no lint errors, all tests pass.

- [ ] **Step 3: Manual Expo Go smoke (record results)**
Run `npx expo start`, open on a device/simulator, and confirm:
1. Home shows real trending tracks with artwork.
2. Tap a track → player opens and audio actually plays; play/pause works.
3. Seek by tapping the progress bar moves playback.
4. Next/prev move through the queue; a track ending auto-advances.
5. Heart a track → it appears under Library → Избранное; relaunch app → still there.
6. Played tracks appear under Library → История.
7. A genre chip and a mix card open Search pre-filtered with results.
8. Turn on airplane mode, reopen Home/Search → error screen with a working «Повторить».

- [ ] **Step 4: Commit**

```bash
git add app.json
git commit -m "chore: disable background playback for expo go scope"
```

---

## Self-Review Notes

- **Spec coverage:** data layer (T2–T5), providers (T6–T7), Home/Search/Library (T8), Player + catalog removal (T9), Expo Go config + verification (T10). Genre/mix mapping (§6.1) in T4/T8; fake-number cleanup in T8; history dedupe + stats (§6.3) in T5/T8; dead-button wiring (§6.4) in T8/T9.
- **Types:** `Track` fields used consistently across T2/T8/T9 (`durationSec`, `plays`, `genre`, `artwork`, `permalink`, `streamUrl`). `TrackRow` signature changed once in T8 and consumed the same way in T8's three screens.
- **Left to builder (§7):** artwork/mini-player proportions, loading/error copy wording, skeletons, artist-grouping visuals, cache strategy (in-memory dedupe allowed).
- **Not doing (by design):** background playback, lock screen, playlist CRUD, albums/playlists search, offline cache, `settings.tsx` behavior wiring.
