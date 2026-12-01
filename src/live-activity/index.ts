import { Platform } from 'react-native';

import type { Track } from '@/data/types';
import { buildLiveState, type LiveState } from './state';

type LiveModule = {
  startActivity: (state: LiveState) => string | void;
  updateActivity: (id: string, state: LiveState) => void;
  stopActivity: (id: string, state: LiveState) => void;
};

let activityId: string | null = null;

function getModule(): LiveModule | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // Lazy: the native module does not exist in Expo Go or on web.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-live-activity') as LiveModule;
  } catch {
    return null;
  }
}

export function startOrUpdate(track: Track, position: number, duration: number, isPlaying: boolean): void {
  const mod = getModule();
  if (!mod) return;
  const state = buildLiveState(track, position, duration, isPlaying);
  try {
    if (!activityId) {
      const id = mod.startActivity(state);
      activityId = typeof id === 'string' ? id : null;
    } else {
      mod.updateActivity(activityId, state);
    }
  } catch {
    activityId = null;
  }
}

export function stop(track: Track, position: number, duration: number): void {
  const mod = getModule();
  if (!mod || !activityId) return;
  try {
    mod.stopActivity(activityId, buildLiveState(track, position, duration, false));
  } catch {
    // the activity may already be gone
  }
  activityId = null;
}
