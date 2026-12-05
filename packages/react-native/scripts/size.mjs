import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';
import { nativeRoot } from './shared-logic.mjs';

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const pkg = read('../package.json');
const entries = Object.keys(pkg.exports);
const genUiExample = 'genui:ten-tag-app';
// Rebase affected caps to the observed size plus 64 B with the bundled zlib.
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
const gzip = (contents) => gzipSync(contents, { level: 9 }).length;
export function bundleNativeEntry(entry, { metafile = false, splitting = false } = {}) {
  const subpath = pkg.name + entry.slice(1);
  return buildSync({
    ...shared,
    metafile: metafile || splitting,
    ...(splitting ? { splitting, outdir: 'consumer-measurements' } : {}),
    stdin: { contents: `export * from ${JSON.stringify(subpath)};`, resolveDir: nativeRoot },
  });
}

/** Count the entry and every statically imported chunk once. */
export function measureNativeInitialSize(entry) {
  const { metafile, outputFiles } = bundleNativeEntry(entry, { splitting: true });
  const outputs = Object.entries(metafile.outputs);
  const initial = new Set(
    outputs.filter(([, output]) => output.entryPoint === '<stdin>').map(([path]) => path),
  );
  if (initial.size !== 1) throw new Error(`Expected one consumer output for ${entry}.`);
  for (const path of initial) {
    for (const dependency of metafile.outputs[path].imports) {
      if (!dependency.external && dependency.kind !== 'dynamic-import')
        initial.add(dependency.path);
    }
  }
  return outputFiles
    .filter(({ path }) => initial.has(relative(nativeRoot, path).replaceAll(sep, '/')))
    .reduce((size, { contents }) => size + gzip(contents), 0);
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
  const initialBudgets = read('../initial-size-budgets.json');
  if (process.argv.includes('--measure-initial')) {
    console.log(
      JSON.stringify(
        Object.fromEntries(
          Object.keys(initialBudgets).map((entry) => [entry, measureNativeInitialSize(entry)]),
        ),
        null,
        2,
      ),
    );
  } else {
    const { sizes, glyphs, largestGlyph } = measureSizes();
    if (process.argv.includes('--measure')) {
      console.log(JSON.stringify(sizes, null, 2));
      console.log(
        `Largest of ${glyphs.length} glyphs: ${largestGlyph.name} (${largestGlyph.size} B gzip)`,
      );
    } else {
      const budgets = read('../size-budgets.json');
      if (Object.keys(budgets).length !== entries.length + 1)
        throw new Error('Declare a gzip budget for every native entry and the GenUI example.');
      for (const [entry, size] of Object.entries(sizes)) {
        const limit = budgets[entry];
        if (!Number.isSafeInteger(limit) || size > limit) {
          console.error(`${entry}: ${size} B gzip exceeds the budget of ${limit} B`);
          process.exitCode = 1;
        } else {
          console.log(`${entry}: ${size} / ${limit} B gzip`);
        }
      }
      console.log(`Measured ${glyphs.length} glyph entries. Largest: ${largestGlyph.name}`);
      for (const [entry, limit] of Object.entries(initialBudgets)) {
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
}
