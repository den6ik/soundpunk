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
