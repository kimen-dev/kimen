import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

import { animationInventory } from './inventory.mjs';
import { animationDeliveryBudget } from './scene-budgets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireFromCatalog = createRequire(new URL('../../catalog/package.json', import.meta.url));
const { build } = requireFromCatalog('esbuild');
const metrics = (contents) => ({
  raw: contents.length,
  gzip: gzipSync(contents, { level: 9 }).length,
  brotli: brotliCompressSync(contents).length,
});
const emittedChunk = (entry) => join(root, 'dist/components', `${entry}.js`);

const preserveLazyImports = {
  name: 'animation-lazy-imports',
  setup(plugin) {
    plugin.onResolve({ filter: /./ }, ({ kind, path }) =>
      kind === 'dynamic-import' ? { path, external: true } : undefined,
    );
  },
};

async function bundle(entry, options = {}) {
  const result = await build({
    stdin: { contents: entry, resolveDir: root, loader: options.css ? 'css' : 'js' },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    write: false,
    external: options.external ?? [],
    plugins: options.lazy ? [preserveLazyImports] : [],
  });
  return metrics(Buffer.concat(result.outputFiles.map(({ contents }) => contents)));
}

const scenes = await animationInventory();
const cssDirectory = join(root, '../tokens/dist/css');
const checks = {
  engine: await bundle("export * from './dist/index.js'"),
  player: metrics(readFileSync(join(root, 'dist/components/scene-player.js'))),
  loader: metrics(readFileSync(join(root, 'loader/index.js'))),
  sceneSheet: metrics(readFileSync(join(cssDirectory, 'ki-scene.css'))),
  compactCss: await bundle(
    "@import '../tokens/dist/css/core.css'; @import '../tokens/dist/css/ki-scene.css';",
    { css: true },
  ),
  catalogOptIn: await bundle("export * from '../catalog/dist/animation.js'", {
    external: ['zod/*', 'zod'],
  }),
  adapterOptIn: await bundle(
    "export * from '../adapter-a2ui/dist/index.js'; export { animationCatalog } from '../catalog/dist/animation.js'",
    { external: ['zod/*', 'zod'] },
  ),
};
const budgetsPath = join(root, 'size-budgets.json');
const measure = process.argv.includes('--measure');
const budgets =
  measure || !existsSync(budgetsPath) ? {} : JSON.parse(readFileSync(budgetsPath, 'utf8'));
const failures = [];
for (const scene of scenes) {
  const direct = `export * from ${JSON.stringify(emittedChunk(scene.tag))}`;
  checks[`${scene.id}:cold`] = await bundle(direct, { lazy: scene.tag === 'ki-explainer' });
  checks[`${scene.id}:marginal`] = metrics(readFileSync(emittedChunk(scene.tag)));
  for (const [kind, field] of [
    ['cold', 'worstCase'],
    ['marginal', 'marginal'],
  ]) {
    const limit = scene.metadata.sizeBudget?.[field]?.brotli;
    const value = checks[`${scene.id}:${kind}`].brotli;
    if (!measure && (!Number.isSafeInteger(limit) || value > limit))
      failures.push(`${scene.tag} ${kind}: ${value} > ${String(limit)} B Brotli`);
  }
}
for (const [name, value] of Object.entries(checks)) {
  if (name.includes(':') || measure) continue;
  const base = budgets[name];
  const limit =
    base &&
    (['loader', 'catalogOptIn', 'adapterOptIn'].includes(name)
      ? animationDeliveryBudget(scenes, name, base)
      : base);
  if (
    !limit ||
    Object.keys(value).some(
      (metric) => !Number.isSafeInteger(limit[metric]) || value[metric] > limit[metric],
    )
  )
    failures.push(`${name} needs a budget for ${JSON.stringify(value)}`);
}
console.log(JSON.stringify(checks, null, 2));
for (const message of failures) console.error(message);
if (failures.length) process.exitCode = 1;
