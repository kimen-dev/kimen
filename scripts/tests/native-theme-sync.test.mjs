// @spec:302-native-dynamic-themes
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

import { generatedGroups, validateGeneratedSync } from '../gates/check-generated-sync.mjs';

const packagePath = 'packages/react-native/package.json';
const sourcePath = 'packages/react-native/src/generated/tokens/onmars.ts';
const orphanPath = 'packages/react-native/src/generated/tokens/orphan.ts';
const readManifest = () => readFile(new URL(`../../${packagePath}`, import.meta.url), 'utf8');

test('S3 a repaired working manifest cannot mask indexed theme export drift', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-indexed-native-theme-sync-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
  git('init', '--quiet');
  git('config', 'maintenance.auto', 'false');
  for (const file of generatedGroups.native.required) {
    const path = join(root, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, 'generated\n');
  }
  git('add', '--', '.');
  const path = join(root, packagePath);
  const repaired = await readManifest();
  const check = () => validateGeneratedSync({ root, group: 'native' });
  const entry = './theme/onmars/ki-button';
  const orphan = './theme/orphan/ki-button';
  for (const invalid of ['missing', 'orphan']) {
    const manifest = JSON.parse(repaired);
    if (invalid === 'missing') Reflect.deleteProperty(manifest.exports, entry);
    else manifest.exports[orphan] = manifest.exports[entry];
    await writeFile(path, JSON.stringify(manifest));
    git('add', '--', packagePath);
    await writeFile(path, repaired);
    assert.throws(check, new RegExp(`${invalid} theme export`, 'u'));
  }
  git('add', '--', packagePath);
  assert.doesNotThrow(check);
});

test('S3 native sync rejects missing exports, missing outputs and orphan outputs', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'kimen-native-theme-sync-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const path = join(root, packagePath);
  await mkdir(dirname(path), { recursive: true });
  const manifest = JSON.parse(await readManifest());
  const indexed = JSON.stringify(manifest);
  const save = () => writeFile(path, JSON.stringify(manifest));
  await save();

  const tracked = new Set(generatedGroups.native.required);
  const executeGit = (_root, [command, argument, , ...paths]) => {
    if (command === 'diff') return { status: 0 };
    if (command === 'show' && argument === `:${packagePath}`) return { stdout: indexed };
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
    import: './dist/theme/orphan/ki-button.js',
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
