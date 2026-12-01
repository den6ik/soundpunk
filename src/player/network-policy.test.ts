import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldBlockForWifi } from './network-policy.ts';

test('blocks only cellular and none when enabled', () => {
  for (const t of ['CELLULAR', 'NONE']) assert.equal(shouldBlockForWifi(true, t), true);
  for (const t of ['WIFI', 'ETHERNET', 'VPN', 'OTHER', 'UNKNOWN', undefined]) {
    assert.equal(shouldBlockForWifi(true, t), false);
  }
});

test('never blocks when disabled', () => {
  assert.equal(shouldBlockForWifi(false, 'CELLULAR'), false);
  assert.equal(shouldBlockForWifi(false, 'NONE'), false);
});
