import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSwipe } from './swipe.ts';

test('horizontal swipes pick next/prev', () => {
  assert.equal(resolveSwipe(-80, 10), 'next');
  assert.equal(resolveSwipe(80, -10), 'prev');
});

test('down swipe dismisses', () => {
  assert.equal(resolveSwipe(10, 80), 'dismiss');
});

test('short and diagonal moves are ignored', () => {
  assert.equal(resolveSwipe(20, 10), null);
  assert.equal(resolveSwipe(70, 70), null);
  assert.equal(resolveSwipe(0, 0), null);
});
