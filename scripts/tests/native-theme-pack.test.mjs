// @spec:302-native-dynamic-themes
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';

import { themeRegistry } from '../../packages/tokens/style-dictionary.config.mjs';

const gate = fileURLToPath(new URL('../gates/check-native-package-size.mjs', import.meta.url));

async function nativePackFixture(t) {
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

  const check = (environment = {}) =>
    spawnSync(process.execPath, [gate], {
      cwd: root,
      env: { ...env, ...environment },
      encoding: 'utf8',
    });
  return { root, directory, jsRoot, typesRoot, themes, write, env, check };
}

function packNativeFixture(root, env) {
  const [pack] = JSON.parse(
    execFileSync(
      'npm',
      ['pack', '--ignore-scripts', '--json', '--pack-destination', root, './packages/react-native'],
      { cwd: root, env, encoding: 'utf8' },
    ),
  );
  return pack;
}

test('S3 verifies the exact JavaScript and declaration inventory in a native pack', async (t) => {
  const { root, directory, jsRoot, typesRoot, themes, write, env, check } =
    await nativePackFixture(t);
  const clean = check();
  assert.equal(clean.status, 0, clean.stderr);

  const orphanJs = `${jsRoot}/old.js`;
  const orphanTypes = `${typesRoot}/old.d.ts`;
  await write(orphanJs);
  await write(orphanTypes);
  const pack = packNativeFixture(root, env);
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

test('identical native tar data has one budget measurement across gzip encodings', async (t) => {
  const { root, env, check } = await nativePackFixture(t);
  const pack = packNativeFixture(root, env);
  const archive = gunzipSync(await readFile(join(root, pack.filename)));
  const bin = join(root, 'bin');
  await mkdir(bin);
  await writeFile(
    join(bin, 'npm'),
    `#!/usr/bin/env node
      const { copyFileSync } = require('node:fs');
      const { basename, join } = require('node:path');
      const { KIMEN_TEST_PACK, KIMEN_TEST_PACK_REPORT } = process.env;
      const destination = process.argv.indexOf('--pack-destination');
      if (destination !== -1) {
        copyFileSync(KIMEN_TEST_PACK, join(process.argv[destination + 1], basename(KIMEN_TEST_PACK)));
      }
      process.stdout.write(KIMEN_TEST_PACK_REPORT);
    `,
    { mode: 0o755 },
  );
  const encode = async (level) => {
    const bytes = gzipSync(archive, { level });
    const filename = `level-${level}.tgz`;
    const file = join(root, filename);
    await writeFile(file, bytes);
    const result = check({
      PATH: bin + delimiter + env.PATH,
      KIMEN_TEST_PACK: file,
      KIMEN_TEST_PACK_REPORT: JSON.stringify([{ ...pack, filename, size: bytes.length }]),
    });
    assert.equal(result.status, 0, result.stderr);
    return { size: bytes.length, stdout: result.stdout };
  };
  const stored = await encode(0);
  const compressed = await encode(9);
  assert.notEqual(stored.size, compressed.size);
  assert.equal(stored.stdout, compressed.stdout);
});
