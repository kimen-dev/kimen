import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import { packedTarballSize as gzip } from '../../../scripts/lib/packed-tarball-size.mjs';
import { nativeRoot } from './shared-logic.mjs';

export { gzip as measureGzipSize };

const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const pkg = read('../package.json');
const entries = Object.keys(pkg.exports);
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
export function bundleNativeConsumer(contents, { metafile = false } = {}) {
  return buildSync({
    ...shared,
    metafile,
    stdin: { contents, resolveDir: nativeRoot },
  });
}

export function bundleNativeEntry(entry, options) {
  const subpath = pkg.name + entry.slice(1);
  return bundleNativeConsumer(`export * from ${JSON.stringify(subpath)};`, options);
}

function measureSizes() {
  const sizes = Object.fromEntries(
    entries
      .filter((entry) => entry !== './icons/*')
      .map((entry) => [entry, gzip(bundleNativeEntry(entry).outputFiles[0].contents)]),
  );
  sizes['chunk:idna'] = gzip(readFileSync(idnaChunk));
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
  if (process.argv.includes('--measure')) {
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
  }
}
