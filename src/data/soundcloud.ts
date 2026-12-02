/**
 * Тонкий клиент SoundCloud API.
 *
 * Все сетевые вызовы приложения идут через этот файл, поэтому источник можно
 * заменить (официальный API / мок / демо-режим) без правки экранов.
 *
 * Внимание: используется публичный client_id веб-плеера SoundCloud
 * (см. .opencode/skills/soundcloud-api/SKILL.md). Только для личного прототипа:
 * официальная регистрация приложений закрыта с 2019 года.
 *
 * Официальные ключи (если появятся) подставляются сюда же через env — экраны
 * ничего не знают о транспорте.
 */

import type { RawSoundCloudTrack, RawTranscoding, Track } from './types';

const API = 'https://api-v2.soundcloud.com';

export type ScPolicy = 'ALLOW' | 'SNIP' | 'DENY' | 'BLOCK';

export class ScError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ScError';
    this.status = status;
  }

  get needsReconnect(): boolean {
    return this.status === 401 || this.status === 403;
  }

  get throttled(): boolean {
    return this.status === 429;
  }
}

const clientId = (): string => process.env.EXPO_PUBLIC_SC_CLIENT_ID?.trim() ?? '';
const appVersion = (): string => process.env.EXPO_PUBLIC_SC_APP_VERSION?.trim() ?? '';

export function hasClientId(): boolean {
  return clientId().length >= 20;
}

/* ------------------------------------------------------------------ cache */

type CacheEntry = { value: unknown; expires: number };

const cache = new Map<string, CacheEntry>();

function cacheGet<T>(key: string): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expires < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function cacheSet(key: string, value: unknown, ttlMs: number): void {
  if (cache.size > 300) cache.clear();
  cache.set(key, { value, expires: Date.now() + ttlMs });
}

export function clearCache(): void {
  cache.clear();
}

/** Drop only signed stream URLs (they expire in minutes). */
export function invalidateStream(trackId?: string): void {
  if (trackId !== undefined) {
    cache.delete(`stream:${trackId}`);
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith('stream:')) cache.delete(key);
  }
}

/* --------------------------------------------------------------- requests */

type Query = Record<string, string | number | undefined>;

function buildUrl(path: string, params: Query): string {
  const base = path.startsWith('http') ? path : API + path;
  const qs: string[] = [];

  if (clientId()) qs.push(`client_id=${encodeURIComponent(clientId())}`);
  if (appVersion()) qs.push(`app_version=${encodeURIComponent(appVersion())}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      qs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }

  return `${base}${base.includes('?') ? '&' : '?'}${qs.join('&')}`;
}

/** Простая защита от 429 при частом переключении жанров. */
let throttleUntil = 0;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function request<T>(path: string, params: Query = {}, signal?: AbortSignal): Promise<T> {
  if (!hasClientId()) {
    throw new ScError(401, 'SoundCloud client_id не задан. Запустите: npm run sc:client-id');
  }
  if (Date.now() < throttleUntil) {
    throw new ScError(429, 'Слишком много запросов к SoundCloud. Подождите минуту.');
  }

  let res: Response | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(buildUrl(path, params), {
        signal,
        headers: { accept: 'application/json' },
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      throw new ScError(0, 'Не удалось связаться с SoundCloud. Проверьте сеть.');
    }

    if (res.status >= 500 && attempt === 0) {
      await delay(400);
      continue;
    }
    break;
  }

  if (!res) {
    throw new ScError(0, 'Не удалось связаться с SoundCloud. Проверьте сеть.');
  }

  if (!res.ok) {
    if (res.status === 429) {
      throttleUntil = Date.now() + 60_000;
      throw new ScError(429, 'Слишком много запросов к SoundCloud. Подождите минуту.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new ScError(res.status, 'SoundCloud отклонил client_id. Запустите: npm run sc:client-id');
    }
    if (res.status === 404) {
      throw new ScError(404, 'SoundCloud не нашёл трек: он удалён или закрыт.');
    }
    throw new ScError(res.status, `SoundCloud вернул ошибку ${res.status}. Попробуйте ещё раз.`);
  }

  try {
    return (await res.json()) as T;
  } catch {
    throw new ScError(502, 'SoundCloud вернул некорректный ответ. Попробуйте ещё раз.');
  }
}

/* ------------------------------------------------------------ normalizing */

const ARTWORK_SIZE = /-(?:large|t67x67|t200x200|t500x500|crop)(?=\.(?:jpe?g|png))/i;

/**
 * SoundCloud отдаёт -large (100x100) по умолчанию — карточки получаются мылом.
 * Максимум, который реально доступен: -t500x500.
 */
export function bigArtwork(url?: string | null, size: 't500x500' | 't200x200' = 't500x500'): string | undefined {
  if (!url) return undefined;
  return ARTWORK_SIZE.test(url) ? url.replace(ARTWORK_SIZE, `-${size}`) : url;
}

export function mapTrack(raw: RawSoundCloudTrack): Track | null {
  if (!raw || typeof raw.id !== 'number') return null;

  const policy = raw.policy ?? 'ALLOW';
  if (raw.streamable === false || policy === 'DENY' || policy === 'BLOCK') return null;

  // Чарты отдают заблокированные треки без транскодингов — в списке они
  // выглядят рабочими, но падают при нажатии. Отсекаем заранее.
  if (raw.media && !(raw.media.transcodings ?? []).length) return null;

  const durationMs = raw.duration ?? raw.full_duration ?? 0;

  return {
    id: String(raw.id),
    title: raw.title?.trim() || 'Без названия',
    artist: raw.user?.username?.trim() || 'Неизвестный артист',
    durationSec: Math.max(0, Math.round(durationMs / 1000)),
    plays: typeof raw.playback_count === 'number' ? raw.playback_count : 0,
    genre: raw.genre?.trim() || '',
    artwork: bigArtwork(raw.artwork_url) ?? bigArtwork(raw.user?.avatar_url),
    permalink: raw.permalink_url || '',
    preview: policy === 'SNIP',
    source: 'soundcloud',
  };
}

export function mapTracks(raws: RawSoundCloudTrack[]): Track[] {
  return raws.map(mapTrack).filter((track): track is Track => track !== null);
}

/** Progressive MP3 first (plays everywhere), then HLS (native on iOS/Android). */
export function pickTranscoding(transcodings: RawTranscoding[]): RawTranscoding | null {
  if (!transcodings.length) return null;

  const progressive = transcodings.find(
    (item) => item.format?.protocol === 'progressive' && (item.preset ?? '').startsWith('mp3'),
  );
  if (progressive) return progressive;

  return transcodings.find((item) => item.format?.protocol === 'hls') ?? transcodings[0];
}

/* ------------------------------------------------------------------- API */

type TrackList = { collection?: RawSoundCloudTrack[] };
type ChartList = { collection?: { track?: RawSoundCloudTrack }[] };

/**
 * Транскодинги трека не меняются между проигрываниями, поэтому метаданные
 * держим отдельно от подписанной CDN-ссылки: иначе каждый повторный play
 * тратит лишний запрос и приближает 429.
 */
async function getRawTrack(numeric: number, signal?: AbortSignal): Promise<RawSoundCloudTrack> {
  const key = `raw:${numeric}`;
  const cached = cacheGet<RawSoundCloudTrack>(key);
  if (cached) return cached;

  const raw = await request<RawSoundCloudTrack>(`/tracks/${numeric}`, {}, signal);
  cacheSet(key, raw, 10 * 60_000);
  return raw;
}

export async function getTrending(limit = 20, signal?: AbortSignal): Promise<Track[]> {
  const key = `charts:all:${limit}`;
  const cached = cacheGet<Track[]>(key);
  if (cached) return cached;

  // Проверено вживую: /charts принимает только genre=soundcloud:genres:all-music
  // и не принимает region (400). Жанровые подборки идут через поиск.
  const data = await request<ChartList>(
    '/charts',
    { kind: 'trending', genre: 'soundcloud:genres:all-music', limit, offset: 0 },
    signal,
  );

  const tracks = (data.collection ?? [])
    .map((item) => item.track)
    .filter((item): item is RawSoundCloudTrack => Boolean(item))
    .map(mapTrack)
    .filter((track): track is Track => track !== null);

  cacheSet(key, tracks, 15 * 60_000);
  return tracks;
}

export async function searchTracks(
  query: string,
  opts: { limit?: number; offset?: number; signal?: AbortSignal } = {},
): Promise<Track[]> {
  const q = query.trim();
  if (!q) return [];

  const limit = opts.limit ?? 30;
  const offset = opts.offset ?? 0;
  const key = `search:${q}:${limit}:${offset}`;
  const cached = cacheGet<Track[]>(key);
  if (cached) return cached;

  const data = await request<TrackList>('/search/tracks', { q, limit, offset }, opts.signal);
  const tracks = mapTracks(data.collection ?? []);

  cacheSet(key, tracks, 5 * 60_000);
  return tracks;
}

export async function getTrack(id: string, signal?: AbortSignal): Promise<Track | null> {
  const numeric = Number(id);
  if (!Number.isInteger(numeric) || numeric <= 0) return null;

  const key = `track:${numeric}`;
  const cached = cacheGet<Track>(key);
  if (cached) return cached;

  const raw = await getRawTrack(numeric, signal);
  const track = mapTrack(raw);
  if (track) cacheSet(key, track, 60 * 60_000);
  return track;
}

/**
 * Возвращает прямой URL для плеера.
 *
 * CDN-ссылка подписана и живёт минуты, поэтому кэшируем только сам track,
 * а поток перерезолвим на каждом запуске (и один раз при ошибке).
 */
export async function resolveStreamUrl(trackId: string, signal?: AbortSignal): Promise<string> {
  const numeric = Number(trackId);
  if (!Number.isInteger(numeric) || numeric <= 0) {
    throw new ScError(404, 'Некорректный идентификатор трека.');
  }

  const key = `stream:${numeric}`;
  const cached = cacheGet<string>(key);
  if (cached) return cached;

  const raw = await getRawTrack(numeric, signal);
  const chosen = pickTranscoding(raw.media?.transcodings ?? []);
  if (!chosen) {
    throw new ScError(404, 'У трека нет доступного потока: удалён или закрыт правообладателем.');
  }

  const media = await request<{ url?: string }>(chosen.url, {}, signal);
  if (!media.url) {
    throw new ScError(404, 'SoundCloud не отдал ссылку на поток.');
  }

  // Держим недолго: ссылка быстро протухает.
  cacheSet(key, media.url, 4 * 60_000);
  return media.url;
}

export function describeError(error: unknown, fallback = 'Не удалось связаться с SoundCloud.'): string {
  if (error instanceof ScError) return error.message;
  if (error instanceof Error) {
    if (error.name === 'AbortError') return 'Запрос отменён.';
    if (error.message) return error.message;
  }
  return fallback;
}
