// @spec:295-react-native-expo-gallery
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { stripVTControlCharacters } from 'node:util';

const require = createRequire(import.meta.url);

test('S1 a rendered fixture failure reports warnings and errors together', () => {
  // Run the intentionally failing fixture with the gallery's Jest setup.
  const result = spawnSync(
    process.execPath,
    [
      require.resolve('jest/bin/jest'),
      '--runInBand',
      '--no-cache',
      '--runTestsByPath',
      'tests/fixtures/diagnostics.probe.tsx',
      '--testMatch=**/fixtures/diagnostics.probe.tsx',
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  );
  // CI forces colour, so Jest interleaves ANSI codes inside the failure title.
  const output = stripVTControlCharacters(result.stdout + result.stderr);
  assert.equal(result.status, 1, output);
  assert.match(output, /● reports diagnostics from a successful fixture render/u);
  assert.match(output, /probe render warning/u, output);
  assert.match(output, /probe render error/u, output);
});
