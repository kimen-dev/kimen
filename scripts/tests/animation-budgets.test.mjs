import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { reachablePaths } from '../lib/package-contents.mjs';

import {
  animationDeliveryBudget,
  explainerTransfers,
} from '../../packages/animation/scripts/scene-budgets.mjs';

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

test('the built player delivers one shared shadow stylesheet', async () => {
  const built = new URL(
    '../../packages/animation/dist/components/scene-player.js.map',
    import.meta.url,
  );
  const sourceMap = JSON.parse(await readFile(built, 'utf8'));
  const playerSheets = sourceMap.sources.filter((source) =>
    /\/player\/scene\.css(?:\?|$)/u.test(source),
  );
  assert.equal(playerSheets.length, 1, 'scenes must share the same style module');
});

test('explainer playback transfers the chosen scene and shared chunks once', () => {
  const chunk = (...imports) => ({ imports });
  const staticImport = (path) => ({ path, kind: 'import-statement' });
  const lazyImport = (path) => ({ path, kind: 'dynamic-import' });
  const outputs = {
    'explainer.js': chunk(
      staticImport('player.js'),
      lazyImport('process.js'),
      lazyImport('graph.js'),
    ),
    'player.js': chunk(staticImport('stage.js')),
    'stage.js': chunk(),
    'process.js': chunk(staticImport('stage.js'), staticImport('layout.js')),
    'layout.js': chunk(),
    'graph.js': chunk(staticImport('stage.js')),
  };
  assert.deepEqual(explainerTransfers(outputs, 'explainer.js'), {
    registration: ['explainer.js', 'player.js', 'stage.js'],
    playback: [
      ['explainer.js', 'player.js', 'stage.js', 'process.js', 'layout.js'],
      ['explainer.js', 'player.js', 'stage.js', 'graph.js'],
    ],
  });
});

test('the compiled player shares one copy of the scene stylesheet across its tags', () => {
  const player = readFileSync(
    new URL('../../packages/animation/dist/components/scene-player.js', import.meta.url),
    'utf8',
  );
  assert.equal(player.match(/--ki-scene-font-body/gu)?.length, 1);
});

test('the published engine reaches its shared typography module', () => {
  const root = new URL('../../packages/animation/', import.meta.url);
  const bytes = (path) => readFileSync(new URL(path, root));
  const engineDirectory = new URL('dist/engine', root);
  const paths = [
    'dist/index.js',
    ...readdirSync(engineDirectory).map((name) => `dist/engine/${name}`),
  ];
  const files = new Map(paths.map((path) => [path, bytes(path)]));
  const manifest = JSON.parse(bytes('package.json').toString('utf8'));
  assert.ok(reachablePaths(files, manifest, []).has('dist/engine/metrics.js'));
});

test('the packaged Animation catalog reaches its private fit runtime', () => {
  const files = new Map([
    ['dist/animation.js', Buffer.from("import { fitLayout } from '#scene-fit';")],
    ['dist/scene-fit-runtime.js', Buffer.from('export const fitLayout = () => [];')],
    ['dist/scene-fit-runtime.d.ts', Buffer.from('export declare function fitLayout(): [];')],
  ]);
  const manifest = {
    exports: { './animation': './dist/animation.js' },
    imports: {
      '#scene-fit': {
        types: './dist/scene-fit-runtime.d.ts',
        default: './dist/scene-fit-runtime.js',
      },
    },
  };
  assert.deepEqual(reachablePaths(files, manifest, []), new Set(files.keys()));
});
