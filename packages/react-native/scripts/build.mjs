import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build, transform } from 'esbuild';
import {
  nativeRoot,
  sharedAliases,
  checkSharedLogic,
  isSharedSchemaSource,
  sharedSchemaEntry,
  workspace,
} from './shared-logic.mjs';
import { publishDeclarations } from './published-declarations.mjs';
import { toPosixPath } from './tokens/paths.mjs';

const read = async (name) => JSON.parse(await readFile(join(nativeRoot, name), 'utf8'));
const dist = join(nativeRoot, 'dist');
const manifest = await read('native-components.json');
const pkg = await read('package.json');
const portableSources = checkSharedLogic();
const nativeSource = realpathSync(join(nativeRoot, 'src'));
const webIcons = realpathSync(join(workspace, 'packages/elements/icons'));
const glyphNames = (await readdir(webIcons)).filter((file) => /^[a-z][a-z0-9-]*\.js$/u.test(file));
const glyphSources = new Set(glyphNames.map((file) => join(webIcons, file)));
const entries = Object.fromEntries(
  Object.entries(manifest).map(([tag, { status }]) =>
    status === 'landed'
      ? [tag, join(nativeRoot, 'src', `${tag}.tsx`)]
      : [`contracts/${tag}`, join(nativeRoot, 'src/generated', `${tag}.ts`)],
  ),
);
entries.genui = join(nativeRoot, 'src/genui.tsx');
entries['genui/all'] = join(nativeRoot, 'src/generated/genui-all.ts');
entries['genui-inventory'] = join(nativeRoot, 'src/generated/genui-inventory.ts');
entries.theme = join(nativeRoot, 'src/theme.tsx');
for (const file of glyphNames) entries[`icons/${file.slice(0, -3)}`] = join(webIcons, file);
for (const [alias, file] of Object.entries(sharedAliases)) {
  // The subdivision validator belongs to the opt-in entry.
  if (alias === '#kimen-shared/ki-date-picker-subdivisions') continue;
  entries[alias.replaceAll('#kimen-shared/', 'shared/')] = file;
}
// Place independent theme data after runtime entries so theme discovery does
// not move the runtime entries in the bundler's input order.
for (const subpath of Object.keys(pkg.exports).filter((entry) => entry.startsWith('./theme/'))) {
  const name = subpath.slice('./theme/'.length);
  entries[`theme/${name}`] = join(nativeRoot, 'src/generated/tokens', `${name}.ts`);
}
// Append optional data after the existing entries to preserve their chunk layout.
entries['locale-subdivisions'] = join(nativeRoot, 'src/locale-subdivisions.ts');
entries['genui-offer'] = join(nativeRoot, 'src/genui-offer.ts');
entries.locale = join(nativeRoot, 'src/locale.ts');
entries['locales/es'] = join(nativeRoot, 'src/locales/es.ts');
const idnaSource = join(workspace, 'packages/elements/src/components/ki-sources/idna.ts');
const buildOptions = {
  absWorkingDir: nativeRoot,
  entryPoints: entries,
  bundle: true,
  metafile: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  splitting: true,
  // Splitting can put a glyph's top-level registration in a shared chunk.
  // Keep this path covered by the package's sideEffects patterns.
  chunkNames: 'chunks/[name]-[hash]',
  jsx: 'automatic',
  external: Object.keys(pkg.peerDependencies),
  plugins: [
    {
      name: 'reviewed-source-boundary',
      setup(builder) {
        builder.onResolve({ filter: /\/url-scheme(?:\.js)?$/ }, ({ importer }) => {
          // Resolve the platform variant for reviewed relative imports,
          // including the catalog's generated copy of the shared policy.
          const nativePolicy = sharedAliases['#kimen-shared/url-scheme'];
          if (!portableSources.has(importer) || importer === nativePolicy) return;
          return { path: nativePolicy };
        });
        builder.onResolve({ filter: /^#kimen-glyph\/[a-z][a-z0-9-]*$/ }, ({ path }) => {
          const glyph = join(webIcons, `${path.slice('#kimen-glyph/'.length)}.js`);
          return glyphSources.has(glyph)
            ? { path: glyph }
            : { errors: [{ text: `Unknown native glyph ${path}` }] };
        });
        builder.onResolve({ filter: /^\.\/_registry\.mjs$/ }, ({ importer }) =>
          glyphSources.has(importer)
            ? { path: sharedAliases['#kimen-shared/icon-registry'] }
            : undefined,
        );
        builder.onResolve({ filter: /^zod\// }, ({ path, importer }) => {
          const schema = sharedSchemaEntry(path, importer);
          if (schema) return { path: schema };
          return { errors: [{ text: `Unreviewed native runtime dependency ${path}` }] };
        });
        builder.onLoad({ filter: /./, namespace: 'file' }, ({ path }) => {
          const source = realpathSync(path);
          if (
            source.startsWith(nativeSource + sep) ||
            portableSources.has(source) ||
            glyphSources.has(source) ||
            isSharedSchemaSource(source)
          ) {
            return undefined;
          }
          return { errors: [{ text: `Unreviewed native runtime source ${path}` }] };
        });
      },
    },
  ],
  alias: sharedAliases,
};

const isSharedOutput = (file, outdir) =>
  resolve(nativeRoot, file).startsWith(join(resolve(outdir), 'shared') + sep);

export async function bundleNativePackage({ outdir = dist, plugins = [] } = {}) {
  const loaderImport = './idna-loader.cjs';
  const loader = resolve(outdir, 'chunks', loaderImport);
  const idna = join(outdir, 'chunks/idna.js');
  const deferredIdna = {
    name: 'deferred-native-idna',
    setup(builder) {
      builder.onResolve({ filter: /\/idna\.js$/ }, ({ importer }) =>
        importer === sharedAliases['#kimen-shared/sources-hostname']
          ? { path: loaderImport, external: true }
          : undefined,
      );
    },
  };
  await mkdir(join(outdir, 'chunks'), { recursive: true });
  const [result] = await Promise.all([
    build({
      ...buildOptions,
      outdir,
      plugins: [...plugins, deferredIdna, ...buildOptions.plugins],
    }),
    // Metro must see a literal require inside the callable CommonJS bridge.
    writeFile(
      loader,
      "exports.domainToAscii = (domain) => require('./idna.js').domainToAscii(domain);\n",
    ),
    build({
      ...buildOptions,
      entryPoints: [idnaSource],
      outfile: idna,
      splitting: false,
      minify: true,
    }),
  ]);
  // The host parser is shared by multiple entries and lives in chunks/.
  // Check that every emitted reference can resolve after the package is moved.
  for (const [file, { imports }] of Object.entries(result.metafile.outputs)) {
    if (
      imports.some(({ path }) => path === loaderImport) &&
      resolve(nativeRoot, dirname(file), loaderImport) !== loader
    ) {
      throw new Error(`The native IDNA loader is unreachable from ${file}`);
    }
    // The package leaves dist/shared out: only this repository's tests read it.
    const shared = imports.find(({ path, external }) => !external && isSharedOutput(path, outdir));
    if (shared && !isSharedOutput(file, outdir)) {
      throw new Error(`${file} imports ${shared.path}, which the package does not publish`);
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Keep tsc declarations and remove stale entries and chunks from earlier builds.
  await mkdir(dist, { recursive: true });
  for (const name of await readdir(dist)) {
    if (name !== 'types') await rm(join(dist, name), { recursive: true, force: true });
  }
  const result = await bundleNativePackage();
  // Compact data entries and large emitted modules in place. Small runtime
  // modules keep the original source markers used by the bundle diagnostics.
  for (const [file, { bytes }] of Object.entries(result.metafile.outputs)) {
    if (bytes < 6144 && !/^dist\/(?:theme|icons)\//u.test(toPosixPath(file))) continue;
    const path = join(nativeRoot, file);
    const { code } = await transform(await readFile(path, 'utf8'), {
      target: 'es2022',
      minifyWhitespace: true,
    });
    await writeFile(path, code);
  }
  // Follow the core entry's emitted chunks. A registry or view import here would
  // make every app pay for components it hasn't offered.
  const pending = ['dist/genui.js'];
  const visited = new Set();
  const outputs = new Map(
    Object.entries(result.metafile.outputs).map(([path, output]) => [toPosixPath(path), output]),
  );
  while (pending.length > 0) {
    const path = pending.pop();
    if (visited.has(path)) continue;
    visited.add(path);
    const output = outputs.get(path);
    if (!output) throw new Error(`Unresolved GenUI core chunk ${path}`);
    const view = Object.keys(output.inputs).find((input) =>
      /^src\/ki-[a-z0-9-]+\.tsx$/u.test(toPosixPath(input)),
    );
    if (view) throw new Error(`GenUI core bundles native view ${view}`);
    pending.push(
      ...output.imports.filter(({ external }) => !external).map(({ path }) => toPosixPath(path)),
    );
  }
  // Use Style Dictionary's pinned color transform without including its build
  // engine, filesystem backends or CLI in the optional Node entry.
  const tokensRequire = createRequire(join(workspace, 'packages/tokens/package.json'));
  const styleDictionary = dirname(tokensRequire.resolve('style-dictionary'));
  await build({
    absWorkingDir: nativeRoot,
    alias: {
      '#kimen-build/style-dictionary-color': join(
        styleDictionary,
        'common/transform-utils/colors.js',
      ),
    },
    entryPoints: {
      'native-theme-builder': 'scripts/tokens/consumer-theme.mjs',
      'native-theme-runtime': 'scripts/tokens/consumer-theme-runtime.mjs',
    },
    outdir: dist,
    outExtension: { '.js': '.mjs' },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
  });
  await copyFile(
    join(nativeRoot, 'scripts/tokens/consumer-theme.d.mts'),
    join(dist, 'native-theme-builder.d.mts'),
  );
  await writeFile(join(dist, 'icons/_glyph.d.ts'), 'export {};\n');
  await publishDeclarations(nativeRoot, pkg);
}
