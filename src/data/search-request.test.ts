import test from 'node:test';
import assert from 'node:assert/strict';

import { searchParamsToRequest } from './search-request.ts';

test('query navigation keeps the query', () => {
  assert.deepEqual(searchParamsToRequest({ label: 'Синтвейв', query: 'synthwave' }), { query: 'synthwave' });
});

test('legacy genre param still becomes a query', () => {
  assert.deepEqual(searchParamsToRequest({ label: 'Трэп', genre: 'Trap' }), { query: 'Trap' });
});

test('no params clears the query', () => {
  assert.deepEqual(searchParamsToRequest({}), { query: '' });
});

test('the label is never used as the query', () => {
  assert.equal(searchParamsToRequest({ label: 'Красная зона' }).query, '');
});

test('whitespace is trimmed', () => {
  assert.equal(searchParamsToRequest({ query: '  lofi  ' }).query, 'lofi');
});
