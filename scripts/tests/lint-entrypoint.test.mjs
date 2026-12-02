import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('root lint runs Elements then the rest against the same Nx graph, even on a finding', async (t) => {
  const bin = await mkdtemp(join(tmpdir(), 'kimen-lint-'));
  t.after(() => rm(bin, { force: true, recursive: true }));
  await writeFile(
    join(bin, 'pnpm'),
    `#!/usr/bin/env bash
printf '%s' "$NX_WORKSPACE_DATA_DIRECTORY"
printf ' <%s>' "$@"
printf '\\n'
if [[ "$3" == packages/elements ]]; then exit 23; fi
`,
    { mode: 0o755 },
  );
  const { scripts } = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  const graph = join(bin, 'graph');
  const run = spawnSync('bash', ['-c', scripts.lint], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${bin}${delimiter}${process.env.PATH}`,
      NX_WORKSPACE_DATA_DIRECTORY: graph,
    },
  });
  assert.deepEqual(run.stdout.trimEnd().split('\n'), [
    `${graph} <run> <lint:eslint> <packages/elements>`,
    `${graph} <run> <lint:eslint> <.> <--ignore-pattern> <packages/elements/**>`,
  ]);
  assert.equal(run.status, 23, run.stderr);
});
