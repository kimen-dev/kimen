// @spec:309-web-ssr-progressive-enhancement
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

import { packageContentRules, packageContentViolation } from '../lib/package-contents.mjs';
import { packedTarballSize } from '../lib/packed-tarball-size.mjs';
import { stageReleasePackage } from '../release/stage-package.mjs';

test('S18: the real React release tarball includes compact server types within its budget', async (t) => {
  const source = fileURLToPath(new URL('../../packages/react/', import.meta.url));
  const manifest = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'));
  const root = await mkdtemp(join(tmpdir(), 'kimen-react-pack-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const staged = await stageReleasePackage(
    source,
    join(root, 'staged'),
    manifest,
    manifest.version,
  );
  const stdout = execFileSync('npm', ['pack', '--offline', '--ignore-scripts', '--json'], {
    cwd: staged,
    encoding: 'utf8',
    env: { ...process.env, npm_config_cache: join(root, 'cache') },
  });
  const [tarball] = JSON.parse(stdout);
  assert.ok(tarball.files.some(({ path }) => path === 'dist/next.d.ts'));
  const { packed, unpacked } = packageContentRules[manifest.name].budget;
  const packedSize = packedTarballSize(gunzipSync(await readFile(join(staged, tarball.filename))));
  t.diagnostic(`React tarball: ${packedSize} B packed, ${tarball.unpackedSize} B unpacked`);
  assert.ok(
    tarball.unpackedSize <= unpacked,
    `${tarball.unpackedSize} B unpacked exceeds ${unpacked} B`,
  );
  assert.ok(packedSize <= packed, `${packedSize} B packed exceeds ${packed} B`);

  const unpackedDirectory = join(root, 'unpacked');
  await mkdir(unpackedDirectory);
  execFileSync('tar', ['-xzf', join(staged, tarball.filename), '-C', unpackedDirectory]);
  const entries = await Promise.all(
    tarball.files.map(async ({ path }) => ({
      name: `package/${path}`,
      type: '0',
      bytes: await readFile(join(unpackedDirectory, 'package', path)),
    })),
  );
  assert.equal(packageContentViolation(manifest.name, entries, packedSize), undefined);
});
