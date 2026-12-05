import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { deviceChecks } from '../scripts/checklists.mjs';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const manifest = JSON.parse(
  readFileSync(new URL('../../../packages/react-native/native-components.json', import.meta.url)),
);

test('a declared outcome requires a state that can exercise it', () => {
  const { traceability } = manifest['ki-button'];
  assert.throws(
    () =>
      deviceChecks('ki-button', traceability, workspace, [], {
        '046-button-loading S7': ['loading'],
      }),
    /ki-button.*046-button-loading S7.*loading/u,
  );
  const checks = deviceChecks(
    'ki-button',
    traceability,
    workspace,
    [{ id: 'loading', title: 'Loading' }],
    { '046-button-loading S7': ['loading'] },
  );
  assert.deepEqual(
    checks.map(({ id, states }) => [id, states]),
    [['046-button-loading S7', ['loading']]],
  );
});
