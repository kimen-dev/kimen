import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const workspace = new URL('../../', import.meta.url);
const requireFromCatalog = createRequire(new URL('packages/catalog/package.json', workspace));
const { build } = requireFromCatalog('esbuild');
const emitter = fileURLToPath(new URL('packages/emitter/dist/index.js', workspace));
const animation = fileURLToPath(new URL('packages/animation', workspace));

// Spec 301. The existing chart resolver now rejects charts with no eligible
// type. After isolating prompt authoring, bundled gzip grew 647 B from the
// 72,011 B merge base. The approved ceiling includes a further 24 B.
const cases = {
  bundled: { external: [], baseline: 72_011, growth: 671 },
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
