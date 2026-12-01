import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { build } from 'esbuild';

/** Package the already-built scene facades, shared engine and shipped theme assets. */
export async function buildAnimationAssets(packageRoot, tsExtensionPlugin) {
  const animation = resolve(packageRoot, '../animation');
  const tokens = resolve(packageRoot, '../tokens');
  const inventory = JSON.parse(
    await readFile(resolve(animation, 'generated/scene-descriptors.json'), 'utf8'),
  );
  const tags = inventory.map(({ tag, descriptor: { id } }) => {
    if (!/^[a-z][a-z\d-]*$/u.test(id) || tag !== `ki-scene-${id}`)
      throw new Error(`Invalid packaged scene ${id} (${tag})`);
    return { id, tag };
  });
  const sceneCss = await readFile(resolve(animation, 'src/player/scene.css'), 'utf8');
  const sources = {
    'kimen:animation-inventory': [
      ...tags.map(
        ({ id }, index) =>
          `import { definition as d${index} } from ${JSON.stringify(resolve(animation, `dist/scenes/${id}.js`))};`,
      ),
      `export const definitions = new Map([${tags
        .map(
          ({ id, tag }, index) =>
            `[${JSON.stringify(id)}, { tag: ${JSON.stringify(tag)}, definition: d${index} }]`,
        )
        .join(',')}]);`,
    ].join('\n'),
    'kimen:animation-elements': [
      ...tags.map(
        ({ tag }, index) =>
          `import { defineCustomElement as r${index} } from ${JSON.stringify(resolve(animation, `dist/components/${tag}.js`))};`,
      ),
      `export function registerScenes() { ${tags.map((_, index) => `r${index}();`).join(' ')} }`,
    ].join('\n'),
    'kimen:animation-css': `export const stageCss = ${JSON.stringify(sceneCss)};`,
  };
  const assetsPlugin = {
    name: 'animation-package-assets',
    setup(plugin) {
      plugin.onResolve({ filter: /^kimen:animation-/ }, ({ path }) => ({
        path,
        namespace: 'animation',
      }));
      plugin.onLoad({ filter: /.*/, namespace: 'animation' }, ({ path }) => ({
        contents: sources[path],
        resolveDir: packageRoot,
      }));
    },
  };
  const entries = [
    ['src/animation/job.ts', 'job.js', 'node', 'node22'],
    ['src/animation/page/render.ts', 'render.js', 'browser', 'chrome120'],
    ['src/animation/page/custom.ts', 'custom.js', 'browser', 'chrome120'],
    ['src/animation/page/custom-worker.ts', 'custom-worker.js', 'browser', 'chrome120'],
  ];
  const staticAssets = [
    ['styles/tokens.css', resolve(tokens, 'dist/css/tokens.css')],
    ['styles/material3.css', resolve(tokens, 'dist/css/tokens.material3.css')],
    ...['onmars', 'material3'].map((theme) => [
      `styles/${theme}-fonts.css`,
      resolve(tokens, `css/${theme}-fonts.css`),
    ]),
    ...[
      'InstrumentSansVariable.woff2',
      'NewsreaderOnmars.woff2',
      'InstrumentSans-OFL.txt',
      'Newsreader-OFL.txt',
    ].map((file) => [`fonts/${file}`, resolve(tokens, 'fonts', file)]),
  ];
  return new Map(
    await Promise.all([
      ...entries.map(async ([entry, file, platform, target]) => {
        const result = await build({
          absWorkingDir: packageRoot,
          entryPoints: [entry],
          bundle: true,
          format: 'esm',
          platform,
          target,
          minify: true,
          legalComments: 'eof',
          write: false,
          external: ['playwright-core'],
          plugins: [assetsPlugin, tsExtensionPlugin],
        });
        return [file, result.outputFiles[0].contents];
      }),
      ...staticAssets.map(async ([file, path]) => [file, await readFile(path)]),
    ]),
  );
}
