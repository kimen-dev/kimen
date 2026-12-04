// @spec:302-native-dynamic-themes
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

import { generatedGroups, validateGeneratedSync } from '../gates/check-generated-sync.mjs';

const packagePath = 'packages/react-native/package.json';
const sourcePath = 'packages/react-native/src/generated/tokens/onmars.ts';
const orphanPath = 'packages/react-native/src/generated/tokens/orphan.ts';

test('S3 native sync rejects missing exports, missing outputs and orphan outputs', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-native-theme-sync-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const path = join(root, packagePath);
  await mkdir(dirname(path), { recursive: true });
  const manifest = JSON.parse(
    await readFile(new URL(`../../${packagePath}`, import.meta.url), 'utf8'),
  );
  const save = () => writeFile(path, JSON.stringify(manifest));
  await save();

  const tracked = new Set(generatedGroups.native.required);
  const executeGit = (_root, [command, argument, , ...paths]) => {
    if (command === 'diff') return { status: 0 };
    if (argument === '--error-unmatch') return { status: tracked.has(paths[0]) ? 0 : 1 };
    if (argument === '--others') return { stdout: '' };
    return { stdout: [...tracked].join('\n') };
  };
  const check = () => validateGeneratedSync({ root, group: 'native', executeGit });
  assert.doesNotThrow(check);

  const subpath = './theme/onmars/ki-button';
  const original = manifest.exports[subpath];
  delete manifest.exports['./theme/onmars/ki-button'];
  await save();
  assert.throws(check, /missing theme export .*onmars\/ki-button/u);

  manifest.exports[subpath] = {
    ...original,
    import: original.import.replaceAll('onmars', 'orbit'),
  };
  await save();
  assert.throws(check, /invalid theme export .*onmars\/ki-button/u);

  manifest.exports[subpath] = original;
  await save();
  tracked.delete(sourcePath);
  assert.throws(check, /tokens\/onmars\.ts must be tracked/u);

  tracked.add(sourcePath);
  tracked.add(orphanPath);
  assert.throws(check, /undeclared tracked outputs: .*tokens\/orphan\.ts/u);
});
