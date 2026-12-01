import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { Track } from '@/data/types';
import { pushHistory } from '@/library/history';
import { parseTracks, serializeTracks } from '@/library/storage';

const FAV_KEY = 'soundpunk:favorites:v1';
const HIST_KEY = 'soundpunk:history:v1';

type LibraryContextValue = {
  favorites: Track[];
  history: Track[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (track: Track) => void;
  pushHistoryTrack: (track: Track) => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Track[]>([]);
  const [history, setHistory] = useState<Track[]>([]);
  const [ready, setReady] = useState(false);
  // If the initial read fails we must not immediately persist the empty state
  // over data that may still be on disk.
  const skipFavWrite = useRef(false);
  const skipHistWrite = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [favRaw, histRaw] = await Promise.all([AsyncStorage.getItem(FAV_KEY), AsyncStorage.getItem(HIST_KEY)]);
        if (!alive) return;
        setFavorites(parseTracks(favRaw));
        setHistory(parseTracks(histRaw));
      } catch {
        skipFavWrite.current = true;
        skipHistWrite.current = true;
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (skipFavWrite.current) {
      skipFavWrite.current = false;
      return;
    }
    AsyncStorage.setItem(FAV_KEY, serializeTracks(favorites)).catch(() => {});
  }, [favorites, ready]);

  useEffect(() => {
    if (!ready) return;
    if (skipHistWrite.current) {
      skipHistWrite.current = false;
      return;
    }
    AsyncStorage.setItem(HIST_KEY, serializeTracks(history)).catch(() => {});
  }, [history, ready]);

  const isFavorite = useCallback((id: string) => favorites.some((t) => t.id === id), [favorites]);

  const toggleFavorite = useCallback((track: Track) => {
    setFavorites((prev) =>
      prev.some((t) => t.id === track.id) ? prev.filter((t) => t.id !== track.id) : [track, ...prev],
    );
  }, []);

  const pushHistoryTrack = useCallback((track: Track) => {
    setHistory((prev) => pushHistory(prev, track, 30));
  }, []);

  const value = useMemo(
    () => ({ favorites, history, isFavorite, toggleFavorite, pushHistoryTrack }),
    [favorites, history, isFavorite, toggleFavorite, pushHistoryTrack],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used inside LibraryProvider');
  return ctx;
}
