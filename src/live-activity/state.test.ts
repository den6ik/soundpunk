import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLiveState } from './state.ts';
import type { Track } from '@/data/types.ts';

const track: Track = {
  id: 't',
  title: 'Neon',
  artist: 'Azi',
  durationSec: 100,
  plays: 0,
  genre: 'Electronic',
  permalink: '',
  source: 'soundcloud',
};

test('progress is clamped and safe for zero duration', () => {
  assert.equal(buildLiveState(track, 50, 100, true).progressBar.progress, 0.5);
  assert.equal(buildLiveState(track, 200, 100, true).progressBar.progress, 1);
  assert.equal(buildLiveState(track, 5, 0, true).progressBar.progress, 0);
  assert.equal(buildLiveState(track, Number.NaN, 100, true).progressBar.progress, 0);
});

test('paused subtitle is marked', () => {
  assert.equal(buildLiveState(track, 0, 100, false).subtitle, 'Azi · пауза');
  assert.equal(buildLiveState(track, 0, 100, true).subtitle, 'Azi');
});
