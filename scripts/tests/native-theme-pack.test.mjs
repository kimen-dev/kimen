// @spec:302-native-dynamic-themes
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { themeRegistry } from '../../packages/tokens/style-dictionary.config.mjs';

const gate = fileURLToPath(new URL('../gates/check-native-package-size.mjs', import.meta.url));

test('S3 verifies the exact JavaScript and declaration inventory in a native pack', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-native-pack-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const env = { ...process.env, NPM_CONFIG_CACHE: join(root, 'npm-cache') };
  const directory = join(root, 'packages/react-native');
  const jsRoot = 'dist/theme';
  const typesRoot = 'dist/types/react-native/src/generated/tokens';
  const write = async (path, content = '') => {
    const file = join(directory, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  };
  await write(
    'package.json',
    JSON.stringify({ name: '@kimen/react-native', version: '0.0.0', files: ['dist'] }),
  );
  await write('native-components.json', JSON.stringify({ 'ki-button': {} }));
  const themes = Object.keys(themeRegistry);
  for (const theme of themes) {
    for (const entry of [theme, `${theme}/ki-button`]) {
      await write(`${jsRoot}/${entry}.js`, 'export {};\n');
      await write(`${typesRoot}/${entry}.d.ts`, 'export {};\n');
    }
  }

  const check = () => spawnSync(process.execPath, [gate], { cwd: root, env, encoding: 'utf8' });
  const clean = check();
  assert.equal(clean.status, 0, clean.stderr);

  const orphanJs = `${jsRoot}/old.js`;
  const orphanTypes = `${typesRoot}/old.d.ts`;
  await write(orphanJs);
  await write(orphanTypes);
  const [pack] = JSON.parse(
    execFileSync(
      'npm',
      ['pack', '--ignore-scripts', '--json', '--pack-destination', root, './packages/react-native'],
      { cwd: root, env, encoding: 'utf8' },
    ),
  );
  const archive = execFileSync('tar', ['-tf', join(root, pack.filename)], { encoding: 'utf8' });
  assert.ok(archive.split('\n').includes(`package/${orphanJs}`));
  assert.ok(archive.split('\n').includes(`package/${orphanTypes}`));
  const orphaned = check();
  assert.equal(orphaned.status, 1, orphaned.stdout);
  assert.match(orphaned.stderr, /orphan native theme artifacts:.*dist\/theme\/old\.js/u);
  assert.match(orphaned.stderr, /orphan native theme artifacts:.*tokens\/old\.d\.ts/u);

  await rm(join(directory, orphanJs));
  await rm(join(directory, orphanTypes));
  await rm(join(directory, jsRoot, `${themes[0]}.js`));
  await rm(join(directory, typesRoot, `${themes[0]}.d.ts`));
  const missing = check();
  assert.equal(missing.status, 1, missing.stdout);
  assert.match(missing.stderr, /missing native theme artifacts:.*dist\/theme\//u);
  assert.match(missing.stderr, /missing native theme artifacts:.*tokens\//u);
});
