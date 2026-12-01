import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { declaredNames, unresolvedReferences } from './component-sheets.mjs';

const readCss = (name) => readFile(new URL(`../dist/css/${name}.css`, import.meta.url), 'utf8');

test('the full and compact installs expose the same scene token surface', async () => {
  const full = await readCss('tokens');
  const compact = await readCss('ki-scene');
  const core = await readCss('core');
  const sceneNames = [...declaredNames(full)].filter((name) => name.startsWith('--ki-scene-'));
  assert.ok(sceneNames.length >= 30);
  const names = declaredNames(compact);
  for (const name of sceneNames) assert.ok(names.has(name), name);
  for (const source of ['button', 'icon-button', 'slider', 'alert']) {
    assert.ok(
      [...names].some((name) => name.startsWith(`--ki-${source}-`)),
      source,
    );
  }
  assert.deepEqual(unresolvedReferences(compact, new Set([...declaredNames(core), ...names])), []);
  const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(
    manifest.exports['./css/ki-*'].default.replaceAll('*', 'scene'),
    './dist/css/ki-scene.css',
  );
  assert.equal(manifest.exports['./css/ki-*'].default, './dist/css/ki-*.css');
});
