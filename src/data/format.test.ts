import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtDuration, fmtPlays } from './format.ts';

test('fmtDuration formats seconds as m:ss', () => {
  assert.equal(fmtDuration(0), '0:00');
  assert.equal(fmtDuration(5), '0:05');
  assert.equal(fmtDuration(61), '1:01');
  assert.equal(fmtDuration(184), '3:04');
});

test('fmtDuration guards bad input', () => {
  assert.equal(fmtDuration(Number.NaN), '0:00');
  assert.equal(fmtDuration(-4), '0:00');
});

test('fmtPlays groups thousands with spaces', () => {
  assert.equal(fmtPlays(0), '0');
  assert.equal(fmtPlays(999), '999');
  assert.equal(fmtPlays(1204556), '1 204 556');
});
