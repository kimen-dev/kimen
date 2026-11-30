import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { cssFilesBelow } from '../gates/check-tokens.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

test('component styles avoid :has() inside :host(), which Chromium rejects', async () => {
  const files = await cssFilesBelow(join(root, 'packages/elements/src/components'));
  assert.ok(files.length > 0);
  const offenders = [];
  for (const file of files) {
    const css = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//gu, '');
    if (/:host\(\s*:has\(/iu.test(css)) offenders.push(relative(root, file));
  }
  assert.deepEqual(offenders, [], 'Invalid selector drops its entire rule in Chromium');
});
