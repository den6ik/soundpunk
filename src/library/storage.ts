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
