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
