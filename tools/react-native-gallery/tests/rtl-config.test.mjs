import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import expoConfig from 'expo/config';

const { getConfig } = expoConfig;
const project = fileURLToPath(new URL('../', import.meta.url));

test('publishes the selected direction in the Expo Go manifest', (context) => {
  const previous = process.env.KIMEN_GALLERY_DIRECTION;
  context.after(() => {
    if (previous === undefined) delete process.env.KIMEN_GALLERY_DIRECTION;
    else process.env.KIMEN_GALLERY_DIRECTION = previous;
  });

  for (const [direction, supported, forced] of [
    [undefined, true, false],
    ['ltr', false, false],
    ['rtl', true, true],
  ]) {
    if (direction === undefined) delete process.env.KIMEN_GALLERY_DIRECTION;
    else process.env.KIMEN_GALLERY_DIRECTION = direction;
    const { exp } = getConfig(project, { isPublicConfig: true });
    assert.equal(exp.updates?.enabled, false);
    assert.equal(exp.extra?.supportsRTL, supported);
    assert.equal(exp.extra?.forcesRTL, forced);
  }
});
