import type { Track } from '../data/types';

export function pushHistory(list: Track[], track: Track, max = 30): Track[] {
  return [track, ...list.filter((x) => x.id !== track.id)].slice(0, max);
}
