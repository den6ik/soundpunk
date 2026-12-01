import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, mergeSettings } from './settings.ts';

test('mergeSettings returns defaults for null/corrupt/non-object', () => {
  assert.deepEqual(mergeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(mergeSettings('{bad'), DEFAULT_SETTINGS);
  assert.deepEqual(mergeSettings('[]'), DEFAULT_SETTINGS);
});

test('mergeSettings applies valid booleans', () => {
  assert.deepEqual(mergeSettings('{"glitch":false,"scan":false,"wifiOnly":true,"autoplay":false}'), {
    glitch: false,
    scan: false,
    wifiOnly: true,
    autoplay: false,
  });
});

test('mergeSettings ignores wrong types and unknown keys', () => {
  assert.deepEqual(mergeSettings('{"glitch":"no","scan":false,"theme":"neon"}'), {
    ...DEFAULT_SETTINGS,
    scan: false,
  });
});

test('mergeSettings fills missing keys', () => {
  assert.deepEqual(mergeSettings('{"autoplay":false}'), { ...DEFAULT_SETTINGS, autoplay: false });
});
