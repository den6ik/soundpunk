import test from 'node:test';
import assert from 'node:assert/strict';

import type { Track } from '../data/types.ts';
import { parseTracks, serializeTracks } from './storage.ts';

const one: Track = {
  id: 'a',
  title: 'A',
  artist: 'b',
  durationSec: 1,
  plays: 0,
  genre: '',
  permalink: '',
  source: 'soundcloud',
};

test('parseTracks returns [] for null or corrupt json', () => {
  assert.deepEqual(parseTracks(null), []);
  assert.deepEqual(parseTracks('{not json'), []);
  assert.deepEqual(parseTracks('{"x":1}'), []);
});

test('parseTracks drops entries without id/title', () => {
  assert.deepEqual(
    parseTracks('[{"id":"a","title":"A","source":"soundcloud"},{"foo":1}]').map((t) => t.id),
    ['a'],
  );
});

test('parseTracks drops legacy entries without a SoundCloud source', () => {
  assert.deepEqual(parseTracks('[{"id":"abc","title":"Old audius track"}]'), []);
});

test('serializeTracks round-trips', () => {
  assert.deepEqual(parseTracks(serializeTracks([one])), [one]);
});
