import { cp, mkdir, mkdtemp, symlink } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { tokenStylesheets } from '@kimen/elements/hydrate';

const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const source = join(packageRoot, 'tests/fixtures/next');
const require = createRequire(join(source, 'package.json'));
const dependencies = ['next', 'react', 'react-dom'].map((name) => {
  try {
    return [name, dirname(require.resolve(`${name}/package.json`))];
  } catch (error) {
    throw new Error(
      `Missing ${name} in the Next browser fixture. Run pnpm install --offline --frozen-lockfile from the workspace root.`,
      { cause: error },
    );
  }
});

const fixture = await mkdtemp(join(tmpdir(), 'kimen-next-fixture-'));
const modules = join(fixture, 'node_modules');
await Promise.all([
  ...['app', 'next.config.mjs', 'package.json'].map((file) =>
    cp(join(source, file), join(fixture, file), { recursive: true }),
  ),
  mkdir(join(modules, '@kimen'), { recursive: true }),
  ...['ssr-observed-render.mjs', 'ssr-browser-apis.mjs'].map((file) =>
    cp(resolve(packageRoot, '../elements/scripts', file), join(fixture, file)),
  ),
]);
await Promise.all([
  symlink(packageRoot, join(modules, '@kimen/react'), 'dir'),
  symlink(resolve(packageRoot, '../elements'), join(modules, '@kimen/elements'), 'dir'),
  ...dependencies.map(([name, directory]) => symlink(directory, join(modules, name), 'dir')),
]);
const tokens = join(fixture, 'public/tokens');
await mkdir(tokens, { recursive: true });
await Promise.all(
  tokenStylesheets(['ki-alert']).map((sheet) => {
    const name = `${sheet.split('/').at(-1)}.css`;
    return cp(resolve(packageRoot, '../tokens/dist/css', name), join(tokens, name));
  }),
);
process.stdout.write(fixture + '\n');
