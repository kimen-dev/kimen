import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { join } from 'node:path';

import { build } from 'esbuild';
import { nativeRoot, sharedAliases, checkSharedLogic, workspace } from './shared-logic.mjs';

const read = async (name) => JSON.parse(await readFile(join(nativeRoot, name), 'utf8'));
const dist = join(nativeRoot, 'dist');
const manifest = await read('native-components.json');
const pkg = await read('package.json');
const portableSources = checkSharedLogic();
const nativeSource = realpathSync(join(nativeRoot, 'src'));
const webIcons = realpathSync(join(workspace, 'packages/elements/icons'));
const glyphNames = (await readdir(webIcons)).filter((file) => /^[a-z][a-z0-9-]*\.js$/u.test(file));
const glyphSources = new Set(glyphNames.map((file) => join(webIcons, file)));
const nativeGlyph = /^\.\.\/\.\.\/elements\/icons\/([a-z][a-z0-9-]*\.js)$/u;
const entries = Object.fromEntries(
  Object.entries(manifest).map(([tag, { status }]) =>
    status === 'landed'
      ? [tag, join(nativeRoot, 'src', `${tag}.tsx`)]
      : [`contracts/${tag}`, join(nativeRoot, 'src/generated', `${tag}.ts`)],
  ),
);
entries.theme = join(nativeRoot, 'src/theme.tsx');
for (const subpath of Object.keys(pkg.exports).filter((entry) => entry.startsWith('./theme/'))) {
  const name = subpath.slice('./theme/'.length);
  entries[`theme/${name}`] = join(nativeRoot, 'src/generated/tokens', `${name}.ts`);
}
for (const [alias, file] of Object.entries(sharedAliases)) {
  entries[alias.replaceAll('#kimen-shared/', 'shared/')] = file;
}
// Keep tsc declarations and remove stale entries and chunks from earlier builds.
await mkdir(dist, { recursive: true });
for (const name of await readdir(dist)) {
  if (name !== 'types') await rm(join(dist, name), { recursive: true, force: true });
}
await build({
  absWorkingDir: nativeRoot,
  entryPoints: entries,
  outdir: dist,
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  splitting: true,
  jsx: 'automatic',
  external: Object.keys(pkg.peerDependencies),
  plugins: [
    {
      name: 'reviewed-source-boundary',
      setup(builder) {
        // Keep registration inside side-effectful public glyph files so a
        // production consumer retains it even when several entries use a glyph.
        builder.onResolve({ filter: /elements\/icons\// }, ({ path }) => {
          const glyph = nativeGlyph.exec(path)?.[1];
          if (!glyph || !glyphSources.has(join(webIcons, glyph))) {
            return { errors: [{ text: `Unreviewed native glyph ${path}` }] };
          }
          return { path: `./icons/${glyph}`, external: true };
        });
        builder.onLoad({ filter: /./, namespace: 'file' }, ({ path }) => {
          const source = realpathSync(path);
          if (source.startsWith(nativeSource + '/') || portableSources.has(source)) {
            return undefined;
          }
          return { errors: [{ text: `Unreviewed native runtime source ${path}` }] };
        });
      },
    },
  ],
  alias: sharedAliases,
});
await build({
  absWorkingDir: nativeRoot,
  entryPoints: glyphNames.map((file) => join(webIcons, file)),
  outdir: join(dist, 'icons'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  plugins: [
    {
      name: 'native-glyph-registry',
      setup(builder) {
        builder.onResolve({ filter: /^\.\/_registry\.mjs$/ }, ({ importer }) => {
          if (!glyphSources.has(importer)) {
            return { errors: [{ text: `Unreviewed native glyph source ${importer}` }] };
          }
          return { path: '../shared/icon-registry.js', external: true };
        });
        builder.onLoad({ filter: /./, namespace: 'file' }, ({ path }) => {
          if (glyphSources.has(path)) return undefined;
          return { errors: [{ text: `Unreviewed native glyph source ${path}` }] };
        });
      },
    },
  ],
});
await mkdir(join(nativeRoot, 'dist/icons'), { recursive: true });
await writeFile(join(nativeRoot, 'dist/icons/_glyph.d.ts'), 'export {};\n');
