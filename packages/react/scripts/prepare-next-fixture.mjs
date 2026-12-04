import { cp, mkdir, mkdtemp, realpath, symlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const nextPackage = process.argv[2]
  ? resolve(process.argv[2])
  : dirname(require.resolve('next/package.json'));
await realpath(join(nextPackage, 'dist/bin/next'));

const fixture = await mkdtemp(join(tmpdir(), 'kimen-next-fixture-'));
const modules = join(fixture, 'node_modules');
await cp(join(packageRoot, 'tests/fixtures/next'), fixture, { recursive: true });
await mkdir(join(modules, '@kimen'), { recursive: true });
await Promise.all([
  symlink(packageRoot, join(modules, '@kimen/react'), 'dir'),
  symlink(resolve(packageRoot, '../elements'), join(modules, '@kimen/elements'), 'dir'),
  symlink(nextPackage, join(modules, 'next'), 'dir'),
  ...['react', 'react-dom'].map((name) =>
    symlink(dirname(require.resolve(`${name}/package.json`)), join(modules, name), 'dir'),
  ),
]);
const { tokenStylesheets } = await import('../../elements/dist/hydrate/index.mjs');
const tokens = join(fixture, 'public/tokens');
await mkdir(tokens, { recursive: true });
await Promise.all(
  tokenStylesheets(['ki-alert']).map((sheet) => {
    const name = `${sheet.split('/').at(-1)}.css`;
    return cp(resolve(packageRoot, '../tokens/dist/css', name), join(tokens, name));
  }),
);
process.stdout.write(fixture + '\n');
