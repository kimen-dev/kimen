import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

import { animationInventory } from './inventory.mjs';
import { animationDeliveryBudget, explainerTransfers } from './scene-budgets.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireFromCatalog = createRequire(new URL('../../catalog/package.json', import.meta.url));
const { build } = requireFromCatalog('esbuild');
const metrics = (contents) => ({
  raw: contents.length,
  gzip: gzipSync(contents, { level: 9 }).length,
  brotli: brotliCompressSync(contents).length,
});
const emittedChunk = (entry) => join(root, 'dist/components', `${entry}.js`);

function bundleFiles(entry, options = {}) {
  return build({
    stdin: { contents: entry, resolveDir: root, loader: options.css ? 'css' : 'js' },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    write: false,
    external: options.external ?? [],
    ...(options.split && {
      absWorkingDir: root,
      outdir: 'size-probe',
      splitting: true,
      metafile: true,
    }),
  });
}

async function bundle(entry, options) {
  const result = await bundleFiles(entry, options);
  return metrics(Buffer.concat(result.outputFiles.map(({ contents }) => contents)));
}

async function explainerDelivery(entry) {
  const result = await bundleFiles(entry, { split: true });
  const outputs = result.metafile.outputs;
  const entryPath = Object.keys(outputs).find((path) => outputs[path].entryPoint === '<stdin>');
  const { registration, playback } = explainerTransfers(outputs, entryPath);
  const files = new Map(
    result.outputFiles.map(({ path, contents }) => [relative(root, path), metrics(contents)]),
  );
  const sum = (paths) => {
    const total = { raw: 0, gzip: 0, brotli: 0 };
    for (const path of paths) {
      const chunk = files.get(path);
      for (const metric of Object.keys(total)) total[metric] += chunk[metric];
    }
    return total;
  };
  // Measure the heaviest first render of a piece using one scene type.
  const [cold] = playback.map(sum).sort((a, b) => b.brotli - a.brotli);
  if (!cold) throw new Error('The explainer bundle is missing a lazy scene');
  return { registration: sum(registration), cold };
}

const { readAnimationSizeBudgets } = await import(
  new URL('../../../scripts/lib/size-budget-values.mjs', import.meta.url).href
);
const measure = process.argv.includes('--measure');
const budgets = measure ? {} : readAnimationSizeBudgets();
const scenes = await animationInventory();
const cssDirectory = join(root, '../tokens/dist/css');
const player = readFileSync(emittedChunk('scene-player'));
const checks = {
  engine: await bundle("export * from './dist/index.js'"),
  player: metrics(player),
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
const failures = [];
const styleCopies = player.toString('utf8').match(/\.stage\[data-playable\]/gu)?.length ?? 0;
if (styleCopies !== 1)
  failures.push(`shared player stylesheet: expected one copy, found ${String(styleCopies)}`);
for (const scene of scenes) {
  const direct = `export * from ${JSON.stringify(emittedChunk(scene.tag))}`;
  if (scene.tag === 'ki-explainer') {
    const { registration, cold } = await explainerDelivery(direct);
    checks['explainer:registration'] = registration;
    checks['explainer:cold'] = cold;
  } else checks[`${scene.id}:cold`] = await bundle(direct);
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
