import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('Spec Kit feature creation matches its managed checksum', async () => {
  const path = '.specify/scripts/bash/create-new-feature.sh';
  const manifest = JSON.parse(await read('.specify/integrations/speckit.manifest.json'));
  assert.equal(
    createHash('sha256')
      .update(await read(path))
      .digest('hex'),
    manifest.files[path],
  );
});

async function specifyHook() {
  const skill = await read('.agents/skills/speckit-specify/SKILL.md');
  assert.match(skill, /hooks\.before_specify/u);
  assert.match(skill, /explicitly provided `SPECIFY_FEATURE_DIRECTORY`[^\n]*use it as-is/u);
  const config = await read('.specify/extensions.yml');
  const hook = /^ {2}before_specify:\n((?: {4,}[^\n]*\n)+)/mu.exec(config)?.[1];
  assert.ok(hook, 'the installed skill must find a before_specify hook');
  assert.match(hook, /optional: false/u);
  assert.doesNotMatch(hook, /enabled: false|condition:/u);
  const command = /command: ([\w.-]+)/u.exec(hook)?.[1];
  assert.ok(command);
  const commandPath = `.claude/commands/${command.replaceAll('.', '-')}.md`;
  const guide = await read(commandPath);
  assert.match(guide, /`SPECIFY_FEATURE_DIRECTORY`/u);
  const script = /^node (scripts\/specs\/[^ ]+\.mjs) /mu.exec(guide)?.[1];
  assert.ok(script, 'the registered command must run the repo allocator');
  return fileURLToPath(new URL(script, root));
}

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
  *'pulls?state=open&per_page=100'*)
    if [[ "$SPEC_LOOKUP" == local-refs ]]; then exit 0; fi
    if [[ "$SPEC_LOOKUP" == deadline ]]; then sleep 2; fi
    printf '741\n'
    if [[ "$SPEC_LOOKUP" == partial-list ]]; then exit 1; fi
    printf '739\n' ;;
  *'pulls/739/files?per_page=100'*) printf 'specs/278-theme/spec.md\nspecs/20261202-200000-draft/spec.md\n' ;;
  *'pulls/741/files?per_page=100'*)
    printf 'specs/278-display/spec.md\nspecs/280-another/feature.feature\ndocs/specs/999-unrelated/spec.md\n'
    if [[ "$SPEC_LOOKUP" == deadline ]]; then
      printf 'ignored-credential-marker\n' >&2
      exec sleep 9
    fi
    if [[ "$SPEC_LOOKUP" == partial ]]; then exit 1; fi ;;
  *) exit 2 ;;
esac
`,
    { mode: 0o755 },
  );
  const git = (args, input) => {
    const result = spawnSync('git', args, { cwd, encoding: 'utf8', input });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const addOriginClaim = () => {
    git(['init', '-q']);
    const blob = git(['hash-object', '-w', '--stdin'], 'feature');
    const spec = git(['mktree'], `100644 blob ${blob}\tspec.md\n`);
    const specs = git(['mktree'], `040000 tree ${spec}\t282-remote-only\n`);
    const tree = git(['mktree'], `040000 tree ${specs}\tspecs\n`);
    const commit = git([
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.test',
      'commit-tree',
      tree,
      '-m',
      'spec claim',
    ]);
    git(['update-ref', 'refs/remotes/origin/feature-without-pr', commit]);
  };
  return async (lookup, overrides = {}) => {
    if (lookup === 'local-refs') addOriginClaim();
    return spawnSync(process.execPath, [await specifyHook(), 'new-tool'], {
      cwd,
      encoding: 'utf8',
      timeout: 5700,
      env: {
        ...process.env,
        PATH: `${bin}${delimiter}${process.env.PATH}`,
        SPECIFY_INIT_DIR: cwd,
        SPECIFY_FEATURE_DIRECTORY: '',
        SPEC_LOOKUP: lookup,
        ...overrides,
      },
    });
  };
}

test('automatic numbering accounts for spec directories in open pull requests', async (t) => {
  const generate = await fixture(t);
  const result = await generate('online');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).SPECIFY_FEATURE_DIRECTORY, 'specs/281-new-tool');
  assert.equal(result.stderr, '');
});

test('automatic numbering falls back to local spec directories and warns on stderr', async (t) => {
  const generate = await fixture(t);
  const result = await generate('offline');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '278');
  assert.match(result.stderr, /warning:.*open pull requests.*local spec directories/iu);
});

test('a failed pull request lookup preserves numbers found in other pull requests', async (t) => {
  const generate = await fixture(t);
  const result = await generate('partial');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*open pull request/iu);
});

test('a failed pull request listing preserves IDs emitted by earlier pages', async (t) => {
  const generate = await fixture(t);
  const result = await generate('partial-list');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*open pull request/iu);
});

test('a local origin ref reserves the spec even without an open pull request', async (t) => {
  const generate = await fixture(t);
  const result = await generate('local-refs');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '283');
});

test('the PR deadline keeps claims received before a stalled request and returns JSON', async (t) => {
  const generate = await fixture(t);
  const result = await generate('deadline');
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*deadline/iu);
  assert.doesNotMatch(result.stdout + result.stderr, /ignored-credential-marker/u);
});

test('an explicit feature directory bypasses pull request lookup', async (t) => {
  const generate = await fixture(t);
  const result = await generate('offline', { SPECIFY_FEATURE_DIRECTORY: 'specs/303-chosen' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).SPECIFY_FEATURE_DIRECTORY, 'specs/303-chosen');
  assert.equal(result.stderr, '');
});
