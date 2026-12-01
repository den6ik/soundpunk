import test from 'node:test';
import assert from 'node:assert/strict';
import { mapTrack, mapTracks, streamUrlFor } from './audius.ts';

const raw = {
  id: 'abc',
  title: 'Neon',
  user: { name: 'Azi' },
  duration: 184,
  play_count: 1204556,
  genre: 'Electronic',
  artwork: { '480x480': 'https://x/480.jpg' },
  permalink: '/azi/neon',
  is_streamable: true,
};

test('streamUrlFor builds the audius stream url', () => {
  assert.equal(streamUrlFor('abc'), 'https://api.audius.co/v1/tracks/abc/stream?app_name=soundpunk');
});

test('mapTrack maps every field', () => {
  assert.deepEqual(mapTrack(raw), {
    id: 'abc',
    title: 'Neon',
    artist: 'Azi',
    durationSec: 184,
    plays: 1204556,
    genre: 'Electronic',
    artwork: 'https://x/480.jpg',
    permalink: '/azi/neon',
    streamUrl: streamUrlFor('abc'),
  });
});

test('mapTrack drops non-streamable tracks', () => {
  assert.equal(mapTrack({ ...raw, is_streamable: false }), null);
});

test('mapTrack tolerates missing fields', () => {
  const t = mapTrack({ id: 'x', title: 'T', is_streamable: true });
  assert.equal(t?.artist, 'Неизвестный артист');
  assert.equal(t?.durationSec, 0);
  assert.equal(t?.genre, '');
  assert.equal(t?.permalink, '');
});

test('mapTracks filters out nulls', () => {
  const out = mapTracks([
    { id: 'a', title: 'A', is_streamable: true },
    { id: 'b', title: 'B', is_streamable: false },
  ]);
  assert.deepEqual(
    out.map((t) => t.id),
    ['a'],
  );
});
