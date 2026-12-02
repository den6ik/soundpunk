import test from 'node:test';
import assert from 'node:assert/strict';

import { bigArtwork, mapTrack, mapTracks, pickTranscoding } from './soundcloud.ts';

const raw = {
  id: 123,
  title: 'Neon',
  user: { username: 'Azi', avatar_url: 'https://i1.sndcdn.com/avatars-0001-large.jpg' },
  duration: 184_000,
  playback_count: 1_204_556,
  genre: 'Electronic',
  artwork_url: 'https://i1.sndcdn.com/artworks-0001-large.jpg',
  permalink_url: 'https://soundcloud.com/azi/neon',
  streamable: true,
  policy: 'ALLOW' as const,
};

test('mapTrack maps SoundCloud fields into the app track shape', () => {
  assert.deepEqual(mapTrack(raw), {
    id: '123',
    title: 'Neon',
    artist: 'Azi',
    durationSec: 184,
    plays: 1_204_556,
    genre: 'Electronic',
    artwork: 'https://i1.sndcdn.com/artworks-0001-t500x500.jpg',
    permalink: 'https://soundcloud.com/azi/neon',
    preview: false,
    source: 'soundcloud',
  });
});

test('mapTrack falls back to the user avatar and flags SNIP previews', () => {
  const track = mapTrack({
    id: 7,
    title: 'Clip',
    duration: 90_000,
    policy: 'SNIP',
    user: { username: 'Dj', avatar_url: 'https://i1.sndcdn.com/avatars-0002-large.png' },
  });

  assert.equal(track?.artwork, 'https://i1.sndcdn.com/avatars-0002-t500x500.png');
  assert.equal(track?.preview, true);
});

test('mapTrack drops denied, blocked and non-streamable tracks', () => {
  assert.equal(mapTrack({ ...raw, policy: 'DENY' }), null);
  assert.equal(mapTrack({ ...raw, policy: 'BLOCK' }), null);
  assert.equal(mapTrack({ ...raw, streamable: false }), null);
});

test('mapTrack drops tracks that expose no transcodings', () => {
  assert.equal(mapTrack({ ...raw, media: { transcodings: [] } }), null);
  assert.notEqual(mapTrack({ ...raw, media: { transcodings: [{ url: 'u' }] } }), null);
});

test('mapTrack tolerates missing fields', () => {
  const track = mapTrack({ id: 9 });
  assert.equal(track?.title, 'Без названия');
  assert.equal(track?.artist, 'Неизвестный артист');
  assert.equal(track?.durationSec, 0);
  assert.equal(track?.genre, '');
  assert.equal(track?.permalink, '');
  assert.equal(track?.artwork, undefined);
});

test('mapTracks filters out nulls', () => {
  const tracks = mapTracks([
    { id: 1, title: 'A' },
    { id: 2, title: 'B', policy: 'DENY' },
    { id: 3, title: 'C' },
  ]);

  assert.deepEqual(
    tracks.map((track) => track.id),
    ['1', '3'],
  );
});

test('bigArtwork upgrades the default -large suffix', () => {
  assert.equal(bigArtwork('https://x/art-large.jpg'), 'https://x/art-t500x500.jpg');
  assert.equal(bigArtwork('https://x/art-t200x200.png', 't200x200'), 'https://x/art-t200x200.png');
  assert.equal(bigArtwork('https://x/no-suffix.jpg'), 'https://x/no-suffix.jpg');
  assert.equal(bigArtwork(null), undefined);
});

test('pickTranscoding prefers progressive mp3, then HLS', () => {
  const hls = { url: 'hls', format: { protocol: 'hls' as const } };
  const mp3 = { url: 'mp3', preset: 'mp3_0_1', format: { protocol: 'progressive' as const } };
  const aac = { url: 'aac', preset: 'aac_160k', format: { protocol: 'progressive' as const } };

  assert.equal(pickTranscoding([hls, aac, mp3]), mp3);
  assert.equal(pickTranscoding([aac, hls]), hls);
  assert.equal(pickTranscoding([aac]), aac);
  assert.equal(pickTranscoding([]), null);
});
