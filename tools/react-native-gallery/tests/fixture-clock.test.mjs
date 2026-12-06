import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { collectFixtures } from '../scripts/fixtures.mjs';

test('relative-time fixtures generate identical data across build dates', async ({ mock }) => {
  const native = fileURLToPath(new URL('../../../packages/react-native/', import.meta.url));
  const elements = fileURLToPath(new URL('../../../packages/elements/', import.meta.url));
  const manifest = JSON.parse(readFileSync(`${native}/native-components.json`, 'utf8'));
  const relative = { 'ki-relative-time': manifest['ki-relative-time'] };
  const clock = mock.method(Date, 'now', () => Date.UTC(2026, 6, 5));
  const first = await collectFixtures(relative, native, elements);
  clock.mock.mockImplementation(() => Date.UTC(2027, 6, 5));
  const second = await collectFixtures(relative, native, elements);
  assert.deepEqual(first, second);
  assert.equal(first['ki-relative-time'][0].clockOffset, -9_000_000);
});
