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
