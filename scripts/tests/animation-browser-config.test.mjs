import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createVitest } from 'vitest/node';

// The animation suite reuses the Elements browser harness, but only the
// Elements test-browser script prepares the server-rendered fixtures. A pull
// request that changes Animation alone runs this suite without them.
test('the animation browser suite starts without the Elements SSR fixtures', async (t) => {
  const root = fileURLToPath(new URL('../../packages/animation/', import.meta.url));
  const vitest = await createVitest('test', {
    root,
    config: 'vitest.browser.config.ts',
    watch: false,
  });
  t.after(() => vitest.close());
  const plugins = vitest.vite.config.plugins.map(({ name }) => name);
  assert.equal(
    plugins.includes('kimen-ssr-fixtures'),
    false,
    'animation must not serve, or require, the Elements SSR fixtures',
  );
});
