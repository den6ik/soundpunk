import test from 'node:test';
import assert from 'node:assert/strict';
import { searchParamsToRequest } from './search-request.ts';

test('genre-only navigation keeps the query empty', () => {
  assert.deepEqual(searchParamsToRequest({ label: 'Трэп', genre: 'Trap' }), { query: '', genre: 'Trap' });
});

test('query-only navigation keeps the genre empty', () => {
  assert.deepEqual(searchParamsToRequest({ label: 'Синтвейв', query: 'synthwave' }), {
    query: 'synthwave',
    genre: '',
  });
});

test('no params clears both', () => {
  assert.deepEqual(searchParamsToRequest({}), { query: '', genre: '' });
});

test('the label is never used as the query', () => {
  assert.equal(searchParamsToRequest({ label: 'Красная зона', genre: 'Trap' }).query, '');
});
