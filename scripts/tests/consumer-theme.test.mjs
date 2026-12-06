// @spec:313-consumer-theme-build
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';

import { buildPackedThemeExample } from './fixtures/consumer-theme.mjs';

test('S1 S4: the published guide builds and checks a theme using the packed CLI', async (t) => {
  const { cwd, css, compiled, cli } = await buildPackedThemeExample(t);
  assert.equal(compiled.name, 'field-notes');
  assert.equal(compiled.profiles['dark/default/default']['ki-text-high-em'].value, '#f1fff8');
  assert.equal(
    compiled.profiles['light/compact/contrast-more']['ki-text-supporting'].value,
    '#001a14',
  );
  assert.equal(
    compiled.profiles['light/compact/reduced-transparency']['ki-surface-primary-tint'].value,
    '#dceee4',
  );

  const broken = css.replace(
    /^ {2}--ki-text-high-em: [^\n]+/mu,
    '  --ki-text-high-em: var(--ki-surface-s0);',
  );
  assert.notEqual(broken, css);
  await writeFile(join(cwd, 'broken.css'), broken);
  await assert.rejects(cli('check-theme', '--contrast', 'broken.css'), (error) => {
    assert.equal(error.code, 1);
    assert.match(
      error.stdout,
      /light\/default --ki-text-high-em on --ki-surface-s0: 1 \(min 4\.5\)/u,
    );
    return true;
  });
});

test('S1: build-theme accepts an optional native output directory', async (t) => {
  const { cwd, cli } = await buildPackedThemeExample(t);
  const configPath = join(cwd, 'kimen-theme.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  config.output.native = 'dist/native';
  await writeFile(configPath, JSON.stringify(config));
  await assert.rejects(cli('build-theme', 'kimen-theme.json'), (error) => {
    assert.match(error.stderr + error.stdout, /install @kimen\/react-native/i);
    return true;
  });
});
