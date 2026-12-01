import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { streamUrlFor } from '@/data/audius';
import type { Track } from '@/data/types';
import { useLibrary } from '@/library/LibraryProvider';

type PlayerContextValue = {
  current: Track | null;
  queue: Track[];
  isPlaying: boolean;
  isBuffering: boolean;
  position: number;
  duration: number;
  hasError: boolean;
  playTrack: (track: Track, queue?: Track[]) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  prev: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const { pushHistoryTrack } = useLibrary();

  const [current, setCurrent] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  const loadAt = useCallback(
    (i: number, q: Track[]) => {
      const track = q[i];
      if (!track) return;
      setQueue(q);
      setIndex(i);
      setCurrent(track);
      try {
        player.replace(streamUrlFor(track.id));
        player.play();
      } catch {
        // player may be mid-release; the next status update reports the error
      }
      pushHistoryTrack(track);
    },
    [player, pushHistoryTrack],
  );

  const playTrack = useCallback(
    (track: Track, nextQueue?: Track[]) => {
      const q = nextQueue && nextQueue.length ? nextQueue : [track];
      const i = Math.max(0, q.findIndex((t) => t.id === track.id));
      loadAt(i, q);
    },
    [loadAt],
  );

  const toggle = useCallback(() => {
    if (status.playing) player.pause();
    else player.play();
  }, [player, status.playing]);

  const seek = useCallback(
    (seconds: number) => {
      player.seekTo(seconds).catch(() => {});
    },
    [player],
  );

  const next = useCallback(() => {
    if (index < queue.length - 1) loadAt(index + 1, queue);
    else player.pause();
  }, [index, loadAt, player, queue]);

  const prev = useCallback(() => {
    if (status.currentTime > 3) {
      player.seekTo(0).catch(() => {});
      return;
    }
    if (index > 0) loadAt(index - 1, queue);
    else player.seekTo(0).catch(() => {});
  }, [index, loadAt, player, queue, status.currentTime]);

  const finishedRef = useRef(false);
  useEffect(() => {
    if (status.didJustFinish && !finishedRef.current) {
      finishedRef.current = true;
      next();
    } else if (!status.didJustFinish) {
      finishedRef.current = false;
    }
  }, [status.didJustFinish, next]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      current,
      queue,
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      position: status.currentTime,
      duration: status.duration > 0 ? status.duration : (current?.durationSec ?? 0),
      hasError: !!status.error,
      playTrack,
      toggle,
      seek,
      next,
      prev,
    }),
    [
      current,
      queue,
      status.playing,
      status.isBuffering,
      status.currentTime,
      status.duration,
      status.error,
      playTrack,
      toggle,
      seek,
      next,
      prev,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
