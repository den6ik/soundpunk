import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Network from 'expo-network';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { describeError, invalidateStream, resolveStreamUrl } from '@/data/soundcloud';
import type { Track } from '@/data/types';
import { startOrUpdate, stop } from '@/live-activity';
import { useLibrary } from '@/library/LibraryProvider';
import { shouldBlockForWifi } from '@/player/network-policy';
import { useSettings } from '@/settings/SettingsProvider';

/**
 * Локскрин-контролы включаем только в нативной сборке: в Expo Go сервиса
 * AudioControlsService нет, и вызов даёт красный LogBox.
 */
const LOCKSCREEN_ENABLED = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

type PlayerContextValue = {
  current: Track | null;
  queue: Track[];
  isPlaying: boolean;
  isBuffering: boolean;
  position: number;
  duration: number;
  hasError: boolean;
  errorMessage: string | null;
  blocked: boolean;
  playTrack: (track: Track, queue?: Track[]) => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  prev: () => void;
  previousTrack: () => void;
  retry: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);
  const { pushHistoryTrack } = useLibrary();
  const { settings } = useSettings();

  const [current, setCurrent] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestRef = useRef(0);
  /** One re-resolve per track when a signed CDN URL expires. */
  const retriedRef = useRef<{ id: string; count: number } | null>(null);

  const duration = status.duration > 0 ? status.duration : (current?.durationSec ?? 0);
  const positionTick = Math.floor(status.currentTime);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  const loadAt = useCallback(
    async (i: number, q: Track[]) => {
      const track = q[i];
      if (!track) return;

      const req = ++requestRef.current;
      setQueue(q);
      setIndex(i);
      setCurrent(track);
      setErrorMessage(null);

      if (settings.wifiOnly) {
        try {
          const net = await Network.getNetworkStateAsync();
          if (req !== requestRef.current) return;
          if (shouldBlockForWifi(true, net.type)) {
            player.pause();
            setBlocked(true);
            return;
          }
        } catch {
          // a failed network probe must not stop playback
        }
      }

      if (req !== requestRef.current) return;
      setBlocked(false);

      try {
        // SoundCloud stream URLs are signed and short-lived: resolve on play,
        // never store the CDN URL in the library.
        const uri = await resolveStreamUrl(track.id);
        if (req !== requestRef.current) return;
        player.replace({ uri });
        player.play();
        pushHistoryTrack(track);
      } catch (error) {
        if (req !== requestRef.current) return;
        setErrorMessage(describeError(error, 'Не удалось воспроизвести трек.'));
      }
    },
    [player, pushHistoryTrack, settings.wifiOnly],
  );

  const playTrack = useCallback(
    (track: Track, nextQueue?: Track[]) => {
      const q = nextQueue && nextQueue.length ? nextQueue : [track];
      const i = Math.max(0, q.findIndex((t) => t.id === track.id));
      void loadAt(i, q);
    },
    [loadAt],
  );

  const toggle = useCallback(() => {
    if (!current) return;
    if (status.playing) player.pause();
    else player.play();
  }, [current, player, status.playing]);

  const seek = useCallback(
    (seconds: number) => {
      player.seekTo(seconds).catch(() => {});
    },
    [player],
  );

  const next = useCallback(() => {
    if (index < queue.length - 1) void loadAt(index + 1, queue);
    else {
      if (current) stop(current, status.currentTime, duration);
      player.pause();
    }
  }, [current, duration, index, loadAt, player, queue, status.currentTime]);

  const previousTrack = useCallback(() => {
    if (index > 0) void loadAt(index - 1, queue);
    else player.seekTo(0).catch(() => {});
  }, [index, loadAt, player, queue]);

  const retry = useCallback(() => {
    if (current) invalidateStream(current.id);
    retriedRef.current = null;
    void loadAt(index, queue);
  }, [current, index, loadAt, queue]);

  const prev = useCallback(() => {
    if (status.currentTime > 3) {
      player.seekTo(0).catch(() => {});
      return;
    }
    if (index > 0) void loadAt(index - 1, queue);
    else player.seekTo(0).catch(() => {});
  }, [index, loadAt, player, queue, status.currentTime]);

  const finishedRef = useRef(false);
  useEffect(() => {
    if (status.didJustFinish && !finishedRef.current) {
      finishedRef.current = true;
      if (settings.autoplay) {
        const id = setTimeout(next, 0);
        return () => clearTimeout(id);
      }
      player.pause();
    } else if (!status.didJustFinish) {
      finishedRef.current = false;
    }
  }, [status.didJustFinish, next, settings.autoplay, player]);

  // Signed CDN URLs expire: on a playback error re-resolve once per track.
  useEffect(() => {
    if (!status.error || !current) return;
    const previous = retriedRef.current;
    if (previous?.id === current.id && previous.count >= 1) {
      setErrorMessage(String(status.error));
      return;
    }
    retriedRef.current = { id: current.id, count: 1 };
    invalidateStream(current.id);
    void loadAt(index, queue);
  }, [status.error, current, index, queue, loadAt]);

  useEffect(() => {
    if (!status.error) retriedRef.current = null;
  }, [status.error]);

  useEffect(() => {
    if (!current || !LOCKSCREEN_ENABLED) return;
    try {
      player.setActiveForLockScreen(true, {
        title: current.title,
        artist: current.artist,
        albumTitle: current.genre,
        artworkUrl: current.artwork,
      });
    } catch {
      // lock screen controls are unavailable on some platforms
    }
  }, [current, player]);

  useEffect(() => {
    if (!current) return;
    startOrUpdate(current, positionTick, duration, status.playing);
  }, [current, duration, positionTick, status.playing]);

  const value = useMemo<PlayerContextValue>(
    () => ({
      current,
      queue,
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      position: status.currentTime,
      duration,
      hasError: !!status.error || !!errorMessage,
      errorMessage,
      blocked,
      playTrack,
      toggle,
      seek,
      next,
      prev,
      previousTrack,
      retry,
    }),
    [
      current,
      queue,
      status.playing,
      status.isBuffering,
      status.currentTime,
      status.error,
      duration,
      errorMessage,
      blocked,
      playTrack,
      toggle,
      seek,
      next,
      prev,
      previousTrack,
      retry,
    ],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
