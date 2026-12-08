// @spec:017-agent-surfaces
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
// Requirement, specification and research identifiers belong to this
// repository. A published description must read on its own.
const internal = /\b(?:spec \d{3}|FR-\d{3}|SC-\d{3}|research D\d+)\b/u;

function descriptions(value, path, found) {
  if (Array.isArray(value))
    value.forEach((entry, index) => descriptions(entry, `${path}/${index}`, found));
  else if (value !== null && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      if (typeof entry === 'string' && /description|whenToUse|whenNotToUse|summary/u.test(key)) {
        if (internal.test(entry)) found.push(`${path}/${key}: ${entry.match(internal)[0]}`);
      } else descriptions(entry, `${path}/${key}`, found);
    }
  }
  return found;
}

test('S14 published component manifests cite no internal reference', async () => {
  for (const manifest of [
    'packages/elements/generated/custom-elements.json',
    'packages/animation/generated/custom-elements.json',
  ]) {
    const found = descriptions(
      JSON.parse(await readFile(join(root, manifest), 'utf8')),
      manifest,
      [],
    );
    assert.deepEqual(found, []);
  }
});

test('S14 agent documents cite no internal reference', async () => {
  const directory = join(root, 'packages/elements/llms');
  const found = [];
  for (const file of await readdir(directory)) {
    const text = await readFile(join(directory, file), 'utf8');
    if (internal.test(text)) found.push(`${file}: ${text.match(internal)[0]}`);
  }
  assert.deepEqual(found, []);
});
