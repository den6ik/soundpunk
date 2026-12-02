import type { Track } from '../data/types';

/**
 * `source` is required on purpose: entries saved by the old Audius build have
 * ids that SoundCloud cannot resolve, so they are dropped instead of surfacing
 * as broken rows in favorites and history.
 */
function isTrack(v: unknown): v is Track {
  const o = v as Record<string, unknown>;
  return (
    !!o &&
    typeof o.id === 'string' &&
    typeof o.title === 'string' &&
    o.source === 'soundcloud'
  );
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
