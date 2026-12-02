import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const workspace = new URL('../../', import.meta.url);
const requireFromCatalog = createRequire(new URL('packages/catalog/package.json', workspace));
const { build } = requireFromCatalog('esbuild');
const emitter = fileURLToPath(new URL('packages/emitter/dist/index.js', workspace));
const animation = fileURLToPath(new URL('packages/animation', workspace));

// Spec 301. Rejecting charts without an eligible type raised bundled gzip
// growth to 647 B at the chart checkpoint. Isolating closed-tree prose then
// brought growth back within the original 600 B ceiling.
const cases = {
  bundled: { external: [], baseline: 72_011, growth: 600 },
  external: { external: ['@kimen/catalog'], baseline: 9_225, growth: 600 },
};
for (const [name, { external, baseline, growth }] of Object.entries(cases)) {
  const { outputFiles } = await build({
    stdin: { contents: `export * from ${JSON.stringify(emitter)}`, resolveDir: animation },
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    write: false,
    external,
  });
  const raw = outputFiles[0].contents;
  const gzip = gzipSync(raw, { level: 9 }).length;
  const limit = baseline + growth;
  process.stdout.write(
    `Emitter ${name} (zlib ${process.versions.zlib}): ${raw.length} B raw, ${gzip} B gzip, growth ${gzip - baseline} B / ${growth} B\n`,
  );
  if (gzip > limit) process.exitCode = 1;
}
