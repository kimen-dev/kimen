import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('Gitleaks extends the defaults and only allows generic key findings on API delta digests', async () => {
  const config = await readFile(new URL('../../.gitleaks.toml', import.meta.url), 'utf8');
  const settings = config
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

  assert.deepEqual(settings, [
    '[extend]',
    'useDefault = true',
    '[[rules]]',
    'id = "generic-api-key"',
    '[[rules.allowlists]]',
    'condition = "AND"',
    'regexTarget = "line"',
    String.raw`paths = ['^changes/api/[a-z0-9][a-z0-9-]*\.json$']`,
    String.raw`regexes = ['^(?:\r?\n)?[ \t]*"/packages/@kimen~1[a-z0-9-]+/[^"\\]+": "[0-9a-f]{64}",?[ \t]*\r?$']`,
  ]);
});
