---
name: SoundCloud API
description: Work with SoundCloud's HTTP API from this app - client_id handling, search, resolve, track objects, progressive/HLS stream resolution, SNIP previews, caching and rate limits. Use when editing anything in src/lib/soundcloud* or debugging playback/404/401 from SoundCloud.
---

# SoundCloud API

## Legal reality check (read first)

- Official app registration at <https://soundcloud.com/you/apps> is closed since 2019. No new `client_id` is issued.
- This project uses a **public web-player `client_id`** extracted at runtime. That violates the SoundCloud ToS.
- Consequences to keep in mind while coding:
  - Personal/learning use only. Do **not** publish to Play Store / App Store under this approach.
  - Never ship a hard-coded `client_id` in git. It rotates and gets banned.
  - Always implement graceful degradation: if the API returns 401/403, show a "reconnect SoundCloud" state, not a crash.
- Keep the API layer swappable: everything goes through `src/lib/soundcloud.ts`. If official credentials ever appear, only that file changes.

## Getting a client_id

`npm run sc:client-id` runs `scripts/get-client-id.mjs`, which:

1. `GET https://soundcloud.com/` and reads the HTML.
2. Finds `<script crossorigin src="https://a-v2.sndcdn.com/assets/*.js">` bundles.
3. Regexes `client_id:"([a-zA-Z0-9]{32})"` (also `client_id=`, `clientId`) out of them.
4. Writes `EXPO_PUBLIC_SC_CLIENT_ID` into `.env` (git-ignored).

Fallback if extraction fails: open DevTools on soundcloud.com, Network tab, any `api-v2.soundcloud.com` request, copy `client_id` from the query string.

`client_id` lives ~months, then 401s. Re-run the script.

## Endpoints used by the app

Base: `https://api-v2.soundcloud.com`. All requests need `client_id`; most need `app_version` too (e.g. `app_version=1755000000`, any recent epoch works, but a stale one can 400).

| Purpose | Request |
| --- | --- |
| Search tracks | `GET /search/tracks?q=<query>&limit=20&offset=0&client_id=…` |
| Search playlists | `GET /search/playlists?q=…&limit=20&client_id=…` |
| Trending / charts | `GET /charts?kind=trending&genre=soundcloud:genres:all-music&limit=20&offset=0&client_id=…` |
| Track details | `GET /tracks/{id}?client_id=…` |
| Resolve URL | `GET /resolve?url=https://soundcloud.com/<user>/<track>&client_id=…` |
| Related tracks | `GET /tracks/{id}/related?limit=20&client_id=…` |
| Stream | `GET /tracks/{id}/stream?client_id=…` → 302 to CDN |

Legacy `api.soundcloud.com` still answers for some endpoints but is being retired; prefer `api-v2`.

## Track object fields we rely on

```jsonc
{
  "id": 123,
  "title": "…",
  "duration": 214000,          // ms
  "full_duration": 214000,
  "streamable": true,
  "policy": "ALLOW",           // ALLOW | SNIP | DENY
  "monetization_model": "NOT_APPLICABLE",
  "genre": "…",
  "artwork_url": "https://i1.sndcdn.com/artworks-…-t500x500.jpg", // often null -> use user.avatar_url
  "user": { "username": "…", "avatar_url": "…", "permalink_url": "…" },
  "media": {
    "transcodings": [
      { "url": "https://api-v2.soundcloud.com/media/soundcloud:tracks:123/…/stream/progressive",
        "preset": "mp3_0_1", "format": { "protocol": "progressive", "mime_type": "audio/mpeg" } },
      { "url": "…/stream/hls", "preset": "hls_aac_160k",
        "format": { "protocol": "hls", "mime_type": "audio/mp4" } }
    ]
  }
}
```

Normalization: `artwork_url` → replace `-large`/`-t500x500` suffix with `-t500x500`; null → `user.avatar_url`; null → placeholder.

`policy === "SNIP"` → only 30 s preview. Mark it in UI (`preview` badge) instead of pretending it plays fully. `policy === "DENY"` / `streamable === false` → not playable at all, filter out or grey it.

## Проверено вживую (2026-11-29, client_id из веб-плеера)

| Что | Результат |
| --- | --- |
| `/search/tracks?q=…` | 200, работает |
| `/charts?kind=trending&genre=soundcloud:genres:all-music` | 200, работает, поддерживает `limit`/`offset` |
| `/charts` с `region=…` | 400 на любой регион — **регион не передавать** |
| `/charts` с другим genre URN (`electronic`, `hiphoprap`, …) | 404 — жанровые подборки делать через поиск |
| `/genres` | 404, такого эндпоинта нет |
| транскодинги треков | только `hls_aac_160k` / `hls_aac_96k`, **progressive MP3 больше не отдаётся** |

Следствия для кода:

- Плеер обязан играть HLS (`.m3u8`): ExoPlayer и AVPlayer это умеют из коробки, отдельный парсер не нужен.
- Жанровые чипы на главной → `/search/tracks?q=<жанр>`; общий тренд → `/charts`.
- Прогрессивный MP3 оставляем в приоритете на будущее, но фактически всегда выберется HLS.

## Resolving a playable URL

1. Pick a transcoding: prefer `format.protocol === "progressive"` with `preset` starting `mp3`; else `protocol === "hls"`.
2. `GET <transcoding.url>?client_id=…` → JSON `{ "url": "https://cf-media.sndcdn.com/…" }`.
3. That CDN URL is time-limited (minutes) and signed. Never cache it in storage; cache only the *track*, re-resolve on play.
4. HLS: the `url` is an `.m3u8`. `expo-audio`/ExoPlayer (Android) and AVPlayer (iOS) play it natively — pass it straight to the player. Do **not** parse segments manually.
5. CDN URLs sometimes 403 when the `User-Agent` is exotic. React Native's default UA is fine; a custom UA in `fetch` can break it.

Playback must fail soft: on 403/404, clear cached stream URL, re-resolve once, then show "Не удалось воспроизвести".

## Rate limits & caching

- Unofficial limit is roughly 15k requests/day per client_id, plus per-IP throttling. 429 means back off for minutes, not retry immediately.
- Cache in memory + AsyncStorage: search results 5 min, track objects 1 h, `client_id` until 401.
- Debounce search input (350 ms). Cancel in-flight requests with `AbortController` when the query changes.
- Artwork: let `expo-image` cache on disk; don't download to the JS heap.

## Error mapping

| Status | Meaning | UI |
| --- | --- | --- |
| 401 / 403 | client_id dead or geo-blocked | "Переподключить SoundCloud" (re-extract id) |
| 404 | track removed | drop from list |
| 429 | throttled | "Слишком много запросов, подождите" |
| 5xx | SoundCloud down | retry once with backoff |

## Never do

- Don't scrape the HTML player page for audio; use the JSON API.
- Don't proxy/download tracks to a server (that's distribution, not playback).
- Don't put `client_id` into `app.json`, README, commits or screenshots.
