import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTracks, serializeTracks } from './storage.ts';
import type { Track } from '../data/types.ts';

const one: Track = {
  id: 'a',
  title: 'A',
  artist: 'b',
  durationSec: 1,
  plays: 0,
  genre: '',
  permalink: '',
  streamUrl: '',
};

test('parseTracks returns [] for null or corrupt json', () => {
  assert.deepEqual(parseTracks(null), []);
  assert.deepEqual(parseTracks('{not json'), []);
  assert.deepEqual(parseTracks('{"x":1}'), []);
});

test('parseTracks drops entries without id/title', () => {
  assert.deepEqual(
    parseTracks('[{"id":"a","title":"A"},{"foo":1}]').map((t) => t.id),
    ['a'],
  );
});

test('serializeTracks round-trips', () => {
  assert.deepEqual(parseTracks(serializeTracks([one])), [one]);
});
