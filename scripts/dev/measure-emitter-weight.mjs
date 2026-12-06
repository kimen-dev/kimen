import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const workspace = new URL('../../', import.meta.url);
const requireFromCatalog = createRequire(new URL('packages/catalog/package.json', workspace));
const { build } = requireFromCatalog('esbuild');
const animation = fileURLToPath(new URL('packages/animation', workspace));

// Spec 301. Each limit reserves 64 B over the measured artifact using Node
// with bundled zlib. The root includes its catalog diagnostic and the
// subpaths carry restricted derivation. Measure each with Catalog bundled
// and external.
// The ToolCall and clipboard merge brings the Catalog-bundled entries to
// 72,608 B, 72,160 B, and 59,144 B gzip.
// With spec 294 merged, the Catalog-bundled entries measure 72,763 B,
// 72,305 B, and 59,152 B. The external entries keep their existing limits.
// The merged Dialog catalog measures 72,824 B, 72,360 B, and 59,208 B bundled.
// The integrated Catalog validation and host guidance are included in these caps.
const entries = [
  { entry: '.', file: 'index', baseline: [72_014, 9_225], limits: [73_660, 9_718] },
  {
    entry: './prompt',
    file: 'prop-aware-prompt',
    limits: [73_016, 8_751],
  },
  {
    entry: './compact',
    file: 'compact',
    limits: [60_454, 5_776],
  },
];
const checkReserve = process.argv.includes('--check-reserve');
const catalogModes = [
  { mode: 'bundled', external: [] },
  { mode: 'external', external: ['@kimen/catalog'] },
];
const hostModules =
  /(?:prop-aware-prompt|restricted-prompt|host-prompt|host-catalog|prop-guidance|compact)\.js$/u;
for (const { entry, file, baseline, limits } of entries) {
  const emitter = fileURLToPath(new URL(`packages/emitter/dist/${file}.js`, workspace));
  for (const [index, { mode, external }] of catalogModes.entries()) {
    const { outputFiles, metafile } = await build({
      stdin: { contents: `export * from ${JSON.stringify(emitter)}`, resolveDir: animation },
      bundle: true,
      minify: true,
      metafile: true,
      format: 'esm',
      platform: 'browser',
      write: false,
      external,
    });
    if (entry === '.') {
      for (const [path, { bytesInOutput }] of Object.entries(
        Object.values(metafile.outputs)[0].inputs,
      )) {
        if (bytesInOutput > 0 && hostModules.test(path)) {
          throw new Error(`The default Emitter includes opt-in code from ${path}`);
        }
      }
    }
    const raw = outputFiles[0].contents;
    const gzip = gzipSync(raw, { level: 9 }).length;
    const limit = limits[index];
    const budget =
      baseline === undefined
        ? `limit ${limit} B`
        : `growth ${gzip - baseline[index]} B / ${limit - baseline[index]} B`;
    process.stdout.write(
      `Emitter ${entry} ${mode} (zlib ${process.versions.zlib}): ${raw.length} B raw, ${gzip} B gzip, ${budget}\n`,
    );
    if (gzip > limit || (checkReserve && limit - gzip !== 64)) process.exitCode = 1;
  }
}
