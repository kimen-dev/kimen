import assert from 'node:assert/strict';
import test from 'node:test';

import { animationDeliveryBudget } from '../../packages/animation/scripts/scene-budgets.mjs';

const base = { raw: 100, gzip: 50, brotli: 40 };
const catalogScene = {
  tag: 'ki-scene-catalog',
  metadata: {
    catalog: true,
    sizeBudget: {
      inventory: {
        loader: { raw: 90, gzip: 10, brotli: 8 },
        catalogOptIn: { raw: 200, gzip: 50, brotli: 30 },
        tarballs: { '@kimen/animation': { packed: 10, unpacked: 20 } },
      },
    },
  },
};
const directScene = {
  tag: 'ki-scene-direct',
  metadata: {
    catalog: false,
    sizeBudget: {
      inventory: {
        loader: { raw: 75, gzip: 8, brotli: 6 },
        tarballs: { '@kimen/animation': { packed: 10, unpacked: 20 } },
      },
    },
  },
};

test('a second scene extends the loader and applicable catalog and tarball budgets', () => {
  const scenes = [catalogScene, directScene];
  assert.deepEqual(animationDeliveryBudget(scenes, 'loader', base), {
    raw: 265,
    gzip: 68,
    brotli: 54,
  });
  assert.deepEqual(animationDeliveryBudget(scenes, 'catalogOptIn', base), {
    raw: 300,
    gzip: 100,
    brotli: 70,
  });
  assert.deepEqual(
    animationDeliveryBudget(scenes, 'tarballs', { packed: 100, unpacked: 200 }, '@kimen/animation'),
    {
      packed: 120,
      unpacked: 240,
    },
  );
  assert.deepEqual(base, { raw: 100, gzip: 50, brotli: 40 });
});

test('missing and non-integer inventory allowances fail enforcement', () => {
  assert.throws(
    () => animationDeliveryBudget([catalogScene], 'adapterOptIn', base),
    /ki-scene-catalog.*adapterOptIn/,
  );
  assert.throws(
    () =>
      animationDeliveryBudget(
        [
          {
            ...catalogScene,
            metadata: { sizeBudget: { inventory: { loader: { ...base, gzip: -1 } } } },
          },
        ],
        'loader',
        base,
      ),
    /ki-scene-catalog.*loader/,
  );
});

test('all animation facades share one emitted shadow stylesheet', async () => {
  const { readFile } = await import('node:fs/promises');
  const map = JSON.parse(
    await readFile(
      new URL('../../packages/animation/dist/components/scene-player.js.map', import.meta.url),
      'utf8',
    ),
  );
  assert.equal(
    map.sources.filter((source) => /\/player\/scene\.css(?:\?|$)/u.test(source)).length,
    1,
  );
});
