import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const workspace = new URL('../../', import.meta.url);
const requireFromCatalog = createRequire(new URL('packages/catalog/package.json', workspace));
const { build } = requireFromCatalog('esbuild');
const emitter = fileURLToPath(new URL('packages/emitter/dist/index.js', workspace));
const animation = fileURLToPath(new URL('packages/animation', workspace));

// Spec 301. The synchronous root must honor the desktop host's filtered
// plots and action options, and describe the renderer's closed mode. Keep
// the approved 24 B margin over the measured bundled and external growth.
const cases = {
  bundled: { external: [], baseline: 72_011, growth: 833 },
  external: { external: ['@kimen/catalog'], baseline: 9_225, growth: 674 },
};
for (const [name, { external, baseline, growth }] of Object.entries(cases)) {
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
  for (const [path, { bytesInOutput }] of Object.entries(
    Object.values(metafile.outputs)[0].inputs,
  )) {
    if (
      bytesInOutput > 0 &&
      /(?:prop-aware-prompt|restricted-prompt|prop-guidance|compact)\.js$/u.test(path)
    ) {
      throw new Error(`The default Emitter includes opt-in code from ${path}`);
    }
  }
  const raw = outputFiles[0].contents;
  const gzip = gzipSync(raw, { level: 9 }).length;
  const limit = baseline + growth;
  process.stdout.write(
    `Emitter ${name} (zlib ${process.versions.zlib}): ${raw.length} B raw, ${gzip} B gzip, growth ${gzip - baseline} B / ${growth} B\n`,
  );
  if (gzip > limit) process.exitCode = 1;
}
