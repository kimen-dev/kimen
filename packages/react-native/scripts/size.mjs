import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { packedTarballSize as gzip } from '../../../scripts/lib/packed-tarball-size.mjs';
import { nativeRoot } from './shared-logic.mjs';

export { gzip as measureGzipSize };

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const pkg = read('../package.json');
const entries = Object.keys(pkg.exports);
const genUiExample = 'genui:ten-tag-app';
// Match the packed-size compressor. Rebase an exceeded cap to the measured size plus 64 B.
const shared = {
  absWorkingDir: nativeRoot,
  bundle: true,
  minify: true,
  write: false,
  format: 'esm',
  logLevel: 'silent',
  // Resolve consumer specifiers through exports, outside the workspace aliases.
  tsconfigRaw: {},
  platform: 'neutral',
  logOverride: { 'ignored-bare-import': 'silent' },
  external: Object.keys(pkg.peerDependencies),
  define: { __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
};
export function bundleNativeConsumer(contents, { metafile = false, splitting = false } = {}) {
  return buildSync({
    ...shared,
    metafile: metafile || splitting,
    ...(splitting ? { splitting, outdir: 'consumer-measurements' } : {}),
    stdin: { contents, resolveDir: nativeRoot },
  });
}

export function bundleNativeEntry(entry, options) {
  const subpath = pkg.name + entry.slice(1);
  return bundleNativeConsumer(`export * from ${JSON.stringify(subpath)};`, options);
}

function staticOutputs(outputs, root) {
  const paths = new Set([root]);
  for (const path of paths) {
    const output = outputs[path];
    if (!output) throw new Error(`Missing consumer output ${path}.`);
    for (const { external, kind, path: dependency } of output.imports) {
      if (!external && kind !== 'dynamic-import') paths.add(dependency);
    }
  }
  return paths;
}

/** Measure actual splitting-consumer files, using their logical roots or owners. */
export function measureNativeSplit(entry) {
  const { metafile, outputFiles } = bundleNativeEntry(entry, { splitting: true });
  const { outputs } = metafile;
  const entryFiles = Object.keys(outputs).filter((path) => outputs[path].entryPoint === '<stdin>');
  if (entryFiles.length !== 1) throw new Error(`Expected one consumer output for ${entry}.`);
  const initial = staticOutputs(outputs, entryFiles[0]);
  const measured = new Map(
    outputFiles.map(({ path, contents }) => [
      relative(nativeRoot, path).replaceAll(sep, '/'),
      gzip(contents),
    ]),
  );
  const roots = new Map();
  for (const { imports } of Object.values(outputs)) {
    for (const { external, kind, path } of imports) {
      if (external || kind !== 'dynamic-import' || initial.has(path)) continue;
      const module = outputs[path]?.entryPoint;
      if (!module) throw new Error(`${entry} has a deferred output without a module: ${path}`);
      roots.set(path, basename(module, '.js').replaceAll(/-[A-Z0-9]{8}$/gu, ''));
    }
  }
  const owners = [...roots].map(([path, name]) => [name, staticOutputs(outputs, path)]);
  const deferred = {};
  let initialBytes = 0;
  for (const path of Object.keys(outputs)) {
    const size = measured.get(path);
    if (size === undefined) throw new Error(`Missing gzip measurement for ${path}.`);
    if (initial.has(path)) {
      initialBytes += size;
      continue;
    }
    const parents = owners
      .filter(([, paths]) => paths.has(path))
      .map(([name]) => name)
      .sort();
    if (!parents.length) throw new Error(`${entry} has an unreachable output: ${path}`);
    const name = roots.get(path) ?? `shared:${parents.join('+')}`;
    if (Object.hasOwn(deferred, name))
      throw new Error(`${entry} has duplicate deferred output ${name}.`);
    deferred[name] = size;
  }
  return { initial: initialBytes, deferred };
}

export function measureNativeInitialSize(entry) {
  return measureNativeSplit(entry).initial;
}

function measureSizes() {
  const sizes = Object.fromEntries(
    entries
      .filter((entry) => entry !== './icons/*')
      .map((entry) => [entry, gzip(bundleNativeEntry(entry).outputFiles[0].contents)]),
  );
  const example = buildSync({
    ...shared,
    entryPoints: ['scripts/fixtures/genui-ten-tags.ts'],
  });
  sizes[genUiExample] = gzip(example.outputFiles[0].contents);
  const glyphDirectory = join(nativeRoot, 'dist/icons');
  const glyphs = readdirSync(glyphDirectory).filter((file) => file.endsWith('.js'));
  if (glyphs.length === 0) throw new Error('No built native glyph entries');
  const glyphBundles = buildSync({
    ...shared,
    entryPoints: glyphs.map((file) => ({
      in: `${pkg.name}/icons/${basename(file, '.js')}`,
      out: basename(file, '.js'),
    })),
    outdir: 'glyph-measurements',
  });
  const [largestGlyph] = glyphBundles.outputFiles
    .map(({ path, contents }) => ({ name: basename(path), size: gzip(contents) }))
    .sort((left, right) => right.size - left.size);
  sizes['./icons/*'] = largestGlyph.size;

  return { sizes, glyphs, largestGlyph };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { sizes, glyphs, largestGlyph } = measureSizes();
  if (process.argv.includes('--measure-initial')) {
    const initial = read('../initial-size-budgets.json');
    console.log(
      JSON.stringify(
        Object.fromEntries(
          Object.keys(initial).map((entry) => [entry, measureNativeInitialSize(entry)]),
        ),
        null,
        2,
      ),
    );
  } else if (process.argv.includes('--measure')) {
    console.log(JSON.stringify(sizes, null, 2));
    console.log(
      `Largest of ${glyphs.length} glyphs: ${largestGlyph.name} (${largestGlyph.size} B gzip)`,
    );
  } else {
    const budgets = read('../size-budgets.json');
    if (Object.keys(budgets).some((entry) => !Object.hasOwn(sizes, entry)))
      throw new Error('Native gzip budgets must refer to measured entries.');
    for (const [entry, size] of Object.entries(sizes)) {
      // Newly generated theme entries inherit the single-digit KB ceiling.
      // Existing entries retain their measured budgets.
      const limit = budgets[entry] ?? (entry.startsWith('./theme/') ? 9_999 : undefined);
      if (!Number.isSafeInteger(limit) || size > limit) {
        console.error(`${entry}: ${size} B gzip exceeds the budget of ${limit} B`);
        process.exitCode = 1;
      } else {
        console.log(`${entry}: ${size} / ${limit} B gzip`);
      }
    }
    console.log(`Measured ${glyphs.length} glyph entries. Largest: ${largestGlyph.name}`);
    for (const [entry, limit] of Object.entries(read('../initial-size-budgets.json'))) {
      const size = measureNativeInitialSize(entry);
      if (!Number.isSafeInteger(limit) || size > limit || size >= 10_000) {
        console.error(`${entry}: initial ${size} B gzip exceeds the ceiling (budget ${limit} B)`);
        process.exitCode = 1;
      } else {
        console.log(`${entry}: initial ${size} / ${limit} B gzip`);
      }
    }
  }
}
