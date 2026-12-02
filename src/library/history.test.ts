import test from 'node:test';
import assert from 'node:assert/strict';

import type { Track } from '../data/types.ts';
import { pushHistory } from './history.ts';

const t = (id: string): Track => ({
  id,
  title: id,
  artist: 'a',
  durationSec: 60,
  plays: 0,
  genre: '',
  permalink: '',
  source: 'soundcloud',
});

test('pushHistory puts newest first', () => {
  assert.deepEqual(
    pushHistory([t('a')], t('b')).map((x) => x.id),
    ['b', 'a'],
  );
});

test('pushHistory dedupes and moves to top', () => {
  assert.deepEqual(
    pushHistory([t('a'), t('b')], t('a')).map((x) => x.id),
    ['a', 'b'],
  );
});

test('pushHistory caps the list', () => {
  const list = Array.from({ length: 30 }, (_, i) => t(String(i)));
  const out = pushHistory(list, t('new'), 30);
  assert.equal(out.length, 30);
  assert.equal(out[0].id, 'new');
  assert.equal(out[29].id, '28');
});
