import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';
import { packedTarballSize as gzip } from '../../../scripts/lib/packed-tarball-size.mjs';
import { nativeRoot } from './shared-logic.mjs';

export { gzip as measureGzipSize };

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const pkg = read('../package.json');
// The Node compiler has its own tarball check and no native startup entry.
const entries = Object.keys(pkg.exports).filter((entry) => entry !== './build-theme');
const genUiExample = 'genui:ten-tag-app';
const idnaChunk = join(nativeRoot, 'dist/chunks/idna.js');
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
  // Include the synchronous loader in every startup measurement. Budget the
  // module reached by its conditional require once, as a separate chunk.
  external: [...Object.keys(pkg.peerDependencies), idnaChunk],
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

export function staticOutputs(outputs, root) {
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
export function measureNativeSplit(entry, compress = gzip) {
  const { metafile, outputFiles } = bundleNativeEntry(entry, { splitting: true });
  const { outputs } = metafile;
  const entryFiles = Object.keys(outputs).filter((path) => outputs[path].entryPoint === '<stdin>');
  if (entryFiles.length !== 1) throw new Error(`Expected one consumer output for ${entry}.`);
  const initial = staticOutputs(outputs, entryFiles[0]);
  const measured = new Map(
    outputFiles.map(({ path, contents }) => [
      relative(nativeRoot, path).replaceAll(sep, '/'),
      compress(contents),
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

export function deferredBudgetErrors(deferred, budgets) {
  const errors = [];
  for (const [name, size] of Object.entries(deferred)) {
    const limit = budgets[name];
    if (!Number.isSafeInteger(limit)) errors.push(`${name}: missing deferred budget`);
    else if (size > limit) errors.push(`${name}: ${size} B gzip exceeds the budget of ${limit} B`);
  }
  for (const name of Object.keys(budgets)) {
    if (!Object.hasOwn(deferred, name)) errors.push(`${name}: deferred budget has no output`);
  }
  return errors;
}

function measureComponentSplits(initialBudgets, compress) {
  return Object.fromEntries(
    entries
      .filter((entry) => entry.startsWith('./ki-'))
      .map((entry) => [entry, measureNativeSplit(entry, compress)])
      .filter(
        ([entry, split]) =>
          Object.hasOwn(initialBudgets, entry) || Object.keys(split.deferred).length > 0,
      ),
  );
}

export function measureSizes(compress = gzip) {
  const sizes = Object.fromEntries(
    entries
      .filter((entry) => entry !== './icons/*')
      .map((entry) => [entry, compress(bundleNativeEntry(entry).outputFiles[0].contents)]),
  );
  sizes['chunk:idna'] = gzip(readFileSync(idnaChunk));
  const example = buildSync({
    ...shared,
    entryPoints: ['scripts/fixtures/genui-ten-tags.ts'],
  });
  sizes[genUiExample] = compress(example.outputFiles[0].contents);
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
    .map(({ path, contents }) => ({ name: basename(path), size: compress(contents) }))
    .sort((left, right) => right.size - left.size);
  sizes['./icons/*'] = largestGlyph.size;

  return { sizes, glyphs, largestGlyph };
}

function verifyComplete({ sizes, glyphs, largestGlyph }, budgets) {
  if (Object.keys(budgets).some((entry) => !Object.hasOwn(sizes, entry)))
    throw new Error('Native gzip budgets must refer to measured entries.');
  for (const [entry, size] of Object.entries(sizes)) {
    // Newly generated theme entries inherit the single-digit KB ceiling.
    const limit = budgets[entry] ?? (entry.startsWith('./theme/') ? 9_999 : undefined);
    if (!Number.isSafeInteger(limit) || size > limit) {
      console.error(`${entry}: ${size} B gzip exceeds the budget of ${limit} B`);
      process.exitCode = 1;
    } else {
      console.log(`${entry}: ${size} / ${limit} B gzip`);
    }
  }
  console.log(`Measured ${glyphs.length} glyph entries. Largest: ${largestGlyph.name}`);
}

function verifySplits(splits, initialBudgets, deferredBudgets) {
  for (const entry of [...Object.keys(initialBudgets), ...Object.keys(deferredBudgets)]) {
    if (!Object.hasOwn(splits, entry)) throw new Error(`Unmeasured native split entry: ${entry}.`);
  }
  for (const [entry, { initial, deferred }] of Object.entries(splits)) {
    const limit = initialBudgets[entry];
    // The startup ceiling was 10,000 B, then 10,560 B after the 0.12 locale registry (#863).
    // The 0.15 native design fixes bring the largest entry, ki-filter-bar, to 10,566 B.
    if (!Number.isSafeInteger(limit) || initial > limit || initial >= 10_752) {
      console.error(`${entry}: initial ${initial} B gzip exceeds the ceiling (budget ${limit} B)`);
      process.exitCode = 1;
    } else {
      console.log(`${entry}: initial ${initial} / ${limit} B gzip`);
    }
    const budgets = deferredBudgets[entry] ?? {};
    for (const error of deferredBudgetErrors(deferred, budgets)) {
      console.error(`${entry}: ${error}`);
      process.exitCode = 1;
    }
    for (const [name, size] of Object.entries(deferred)) {
      console.log(`${entry} / ${name}: deferred ${size} / ${budgets[name]} B gzip`);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const compress = process.argv.includes('--bundled-zlib')
    ? (contents) => gzipSync(contents, { level: 9 }).length
    : gzip;
  const initialBudgets = read('../initial-size-budgets.json');
  if (process.argv.includes('--measure-split') || process.argv.includes('--measure-initial')) {
    const splits = measureComponentSplits(initialBudgets, compress);
    const result = process.argv.includes('--measure-initial')
      ? Object.fromEntries(Object.entries(splits).map(([entry, split]) => [entry, split.initial]))
      : splits;
    console.log(JSON.stringify(result, null, 2));
  } else {
    const complete = measureSizes(compress);
    if (process.argv.includes('--measure')) {
      console.log(JSON.stringify(complete.sizes, null, 2));
      console.log(
        `Largest of ${complete.glyphs.length} glyphs: ${complete.largestGlyph.name} (${complete.largestGlyph.size} B gzip)`,
      );
    } else {
      verifyComplete(complete, read('../size-budgets.json'));
      verifySplits(
        measureComponentSplits(initialBudgets, compress),
        initialBudgets,
        read('../deferred-size-budgets.json'),
      );
    }
  }
}
