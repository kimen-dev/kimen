import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { deviceChecks, matrixRows } from '../scripts/checklists.mjs';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const manifest = JSON.parse(
  readFileSync(new URL('../../../packages/react-native/native-components.json', import.meta.url)),
);

test('a matrix device outcome needs a mapping and an existing example', () => {
  const tag = 'ki-code-block';
  const { traceability } = manifest[tag];
  const states = [{ id: 'code-caption', title: 'Caption and code traversal' }];
  const mapping = Object.fromEntries(
    [5, 7, 21].map((id) => [`127-ki-code-block S${id}`, ['code-caption']]),
  );
  assert.throws(
    () => deviceChecks(tag, traceability, workspace, states),
    /ki-code-block.*127-ki-code-block S5.*requires a device example mapping/u,
  );
  assert.throws(
    () => deviceChecks(tag, traceability, workspace, [], mapping),
    /ki-code-block.*127-ki-code-block S5.*code-caption/u,
  );
  assert.deepEqual(
    deviceChecks(tag, traceability, workspace, states, mapping).map(({ id }) => id),
    Object.keys(mapping),
  );
});

test('every previously applicable device row links to an exercise on its page', () => {
  // Inventory produced by the state-link predecessor at e84a7d1d.
  const prior = JSON.parse(
    readFileSync(new URL('./fixtures/device-rows-before-state-links.json', import.meta.url)),
  );
  assert.equal(Object.values(prior).flat().length, 155);
  const gallery = fileURLToPath(new URL('../', import.meta.url));
  execFileSync(process.execPath, ['scripts/generate.mjs', '--fixtures-only'], {
    cwd: gallery,
    stdio: 'pipe',
  });
  const pages = JSON.parse(readFileSync(new URL('../generated/pages.json', import.meta.url)));
  for (const { tag, checks } of pages) {
    for (const { id, exercises } of checks) {
      for (const { state, steps, mutation } of exercises) {
        assert.ok(mutation?.kind, `${tag}: ${id} ${state} needs a killing mutation`);
        assert.ok(steps[mutation.step], `${tag}: ${id} ${state} needs a mutation outcome`);
      }
    }
  }
  const missing = [];
  for (const [tag, ids] of Object.entries(prior)) {
    const page = pages.find((candidate) => candidate.tag === tag);
    const applicability = matrixRows(tag, manifest[tag].traceability, workspace);
    for (const id of ids) {
      const matrix = applicability.get(id);
      if (matrix?.status === 'Not applicable' && /\w/u.test(matrix.outcome)) continue;
      const row = page?.checks.find((check) => check.id === id);
      if (
        !row?.states?.length ||
        row.states.some(
          (state) =>
            !page.states.some(({ id: key }) => key === state) ||
            !row.exercises?.some((exercise) => exercise.state === state && exercise.steps.length),
        )
      )
        missing.push(`${tag}: ${id}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('generation rejects a real state that has no executable scenario outcome', () => {
  const tag = 'ki-icon';
  assert.throws(
    () =>
      deviceChecks(tag, manifest[tag].traceability, workspace, [{ id: 'alternate' }], {
        '069-ki-icon S2': ['alternate'],
      }),
    /ki-icon.*069-ki-icon S2.*no executable outcome.*alternate/u,
  );
});

test('generation rejects an explicitly declared scenario that is not applicable on native', () => {
  const tag = 'ki-icon';
  const id = '069-ki-icon S8';
  assert.throws(
    () =>
      deviceChecks(tag, manifest[tag].traceability, workspace, [{ id: 'default' }], {
        '069-ki-icon S2': ['default'],
        '069-ki-icon S12': ['default'],
        [id]: ['default'],
      }),
    /ki-icon.*069-ki-icon S8.*not applicable/iu,
  );
});
