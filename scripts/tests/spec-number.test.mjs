import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const generator = fileURLToPath(
  new URL('../../.specify/scripts/bash/create-new-feature.sh', import.meta.url),
);

async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'kimen-spec-number-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const bin = join(cwd, 'bin');
  await Promise.all([
    mkdir(bin),
    mkdir(join(cwd, '.specify')),
    mkdir(join(cwd, 'specs', '277-existing'), { recursive: true }),
  ]);
  await writeFile(
    join(bin, 'gh'),
    `#!/usr/bin/env bash
if [[ "$SPEC_LOOKUP" == offline ]]; then exit 1; fi
case "$*" in
  *'pulls?state=open&per_page=100'*) printf '739\n741\n' ;;
  *'pulls/739/files?per_page=100'*) printf 'specs/278-theme/spec.md\nspecs/20261202-200000-draft/spec.md\n' ;;
  *'pulls/741/files?per_page=100'*)
    if [[ "$SPEC_LOOKUP" == partial ]]; then exit 1; fi
    printf 'specs/278-display/spec.md\nspecs/280-another/feature.feature\ndocs/specs/999-unrelated/spec.md\n' ;;
  *) exit 2 ;;
esac
`,
    { mode: 0o755 },
  );
  return (lookup, ...args) =>
    spawnSync('bash', [generator, '--dry-run', '--json', 'New tool', ...args], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        PATH: `${bin}${delimiter}${process.env.PATH}`,
        SPECIFY_INIT_DIR: cwd,
        SPEC_LOOKUP: lookup,
      },
    });
}

test('automatic numbering accounts for spec directories in open pull requests', async (t) => {
  const generate = await fixture(t);
  const result = generate('online');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.equal(result.stderr, '');
});

test('automatic numbering falls back to local spec directories and warns on stderr', async (t) => {
  const generate = await fixture(t);
  const result = generate('offline');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '278');
  assert.match(result.stderr, /warning:.*open pull requests.*local spec directories/iu);
});

test('a failed pull request lookup preserves numbers found in other pull requests', async (t) => {
  const generate = await fixture(t);
  const result = generate('partial');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '279');
  assert.match(result.stderr, /warning:.*open pull request/iu);
});

test('an explicit spec number bypasses pull request lookup', async (t) => {
  const generate = await fixture(t);
  const result = generate('offline', '--number', '303');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '303');
  assert.equal(result.stderr, '');
});
