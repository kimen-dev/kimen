import { readdir, rm, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
// Keep every output one directory below the package root so asset URLs
// resolve identically in the source modules and the generated chunks.
const outdir = new URL('dist/', root);

export async function bundleThemeCompiler() {
  const { outputFiles } = await build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: {
      'theme-compiler-build': 'theme-checker/compiler.mjs',
      'theme-compiler-check': 'theme-checker/checker.mjs',
      'theme-compiler-cli': 'theme-checker/command.mjs',
    },
    outdir: fileURLToPath(outdir),
    outExtension: { '.js': '.mjs' },
    chunkNames: 'theme-compiler-chunk-[hash]',
    bundle: true,
    splitting: true,
    minify: true,
    legalComments: 'none',
    platform: 'node',
    target: 'node22',
    format: 'esm',
    packages: 'external',
    external: [fileURLToPath(new URL('dist/theme-checker-data.mjs', root))],
    write: false,
  });

  const outputs = new Set(outputFiles.map(({ path }) => basename(path)));
  await Promise.all(outputFiles.map(({ path, contents }) => writeFile(path, contents)));
  // A change in the bundle can retire a hashed chunk from the previous build.
  const stale = (await readdir(outdir)).filter(
    (name) => /^theme-compiler-chunk-[A-Z0-9]+\.mjs$/u.test(name) && !outputs.has(name),
  );
  await Promise.all(stale.map((name) => rm(new URL(name, outdir), { force: true })));
}
