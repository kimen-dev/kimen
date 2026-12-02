import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const requireFromRoot = createRequire(import.meta.url);
const { parse: parseYaml } = createRequire(requireFromRoot.resolve('nx/package.json'))('yaml');
const readExtensions = async () => parseYaml(await read('.specify/extensions.yml'));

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

test('Spec Kit loads the Kimen pre-specify, pre-plan and pre-implement hooks', async () => {
  const { extensions, hooks } = await readExtensions();
  assert.ok(extensions['kimen-gates'].description);
  for (const [event, command] of [
    ['before_specify', 'kimen.gates.pre-specify'],
    ['before_plan', 'kimen.gates.pre-plan'],
    ['before_implement', 'kimen.gates.pre-implement'],
  ]) {
    const hook = hooks[event]?.find((entry) => entry.command === command);
    assert.ok(hook, `${event} must dispatch ${command}`);
    assert.equal(hook.extension, 'kimen-gates');
    assert.equal(hook.optional, false);
    assert.equal(hook.enabled, true);
    assert.equal(hook.condition, undefined);
  }
});

async function specifyHook() {
  const skill = await read('.agents/skills/speckit-specify/SKILL.md');
  assert.match(skill, /hooks\.before_specify/u);
  assert.match(skill, /explicitly provided `SPECIFY_FEATURE_DIRECTORY`[^\n]*use it as-is/u);
  const config = await readExtensions().catch(() => undefined);
  const hook = config?.hooks?.before_specify?.find(
    (entry) => entry.optional === false && entry.enabled !== false && !entry.condition,
  );
  if (!hook) return undefined;
  const commandPath = `.claude/commands/${hook.command.replaceAll('.', '-')}.md`;
  const guide = await read(commandPath);
  assert.match(guide, /`SPECIFY_FEATURE_DIRECTORY`/u);
  const script = /^```sh\n([^\n]+)\n```/mu.exec(guide)?.[1];
  assert.ok(script, 'the registered command must run the repo allocator');
  return script.replaceAll("'<short-name>'", '"$1"');
}

async function fixture(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'kimen-spec-number-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const bin = join(cwd, 'bin');
  await Promise.all([
    mkdir(bin),
    mkdir(join(cwd, '.specify', 'templates', 'overrides'), { recursive: true }),
    mkdir(join(cwd, 'specs', '277-existing'), { recursive: true }),
    cp(new URL('scripts/specs/', root), join(cwd, 'scripts', 'specs'), { recursive: true }),
  ]);
  const template = '.specify/templates/overrides/spec-template.md';
  await copyFile(new URL(template, root), join(cwd, template));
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
  const runHook = async (lookup, overrides = {}) => {
    if (lookup === 'local-refs') addOriginClaim();
    const command = await specifyHook();
    if (!command) return { status: 0, stdout: '', stderr: '' };
    return spawnSync('/bin/bash', ['-c', command, 'hook', 'new-tool'], {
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

  async function createSpec(lookup, overrides) {
    const result = await runHook(lookup, overrides);
    assert.equal(result.status, 0, result.stderr);
    const directories = await readdir(join(cwd, 'specs'));
    const highest = Math.max(0, ...directories.map((entry) => Number(entry.split('-')[0])));
    const fallback = `specs/${String(highest + 1).padStart(3, '0')}-new-tool`;
    const featureDirectory = result.stdout
      ? JSON.parse(result.stdout).SPECIFY_FEATURE_DIRECTORY
      : fallback;

    // Replay the installed skill's creation and state steps with its template resolver.
    const common = fileURLToPath(new URL('.specify/scripts/bash/common.sh', root));
    const resolved = spawnSync(
      '/bin/bash',
      ['-c', 'source "$1" && resolve_template spec-template "$PWD"', 'resolve', common],
      {
        cwd,
        encoding: 'utf8',
      },
    );
    assert.equal(resolved.status, 0, resolved.stderr);
    await mkdir(join(cwd, featureDirectory));
    await copyFile(resolved.stdout.trim(), join(cwd, featureDirectory, 'spec.md'));
    const state = { feature_directory: featureDirectory };
    await writeFile(join(cwd, '.specify', 'feature.json'), JSON.stringify(state));
    return { featureDirectory, stderr: result.stderr };
  }

  return { cwd, runHook, createSpec };
}

test('automatic numbering accounts for spec directories in open pull requests', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('online');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).SPECIFY_FEATURE_DIRECTORY, 'specs/281-new-tool');
  assert.equal(result.stderr, '');
});

test('the installed specify flow creates spec 281 and persists it when 278 and 280 are claimed', async (t) => {
  const { cwd, createSpec } = await fixture(t);
  const { featureDirectory } = await createSpec('online');
  assert.equal(featureDirectory, 'specs/281-new-tool');
  assert.equal(
    await readFile(join(cwd, featureDirectory, 'spec.md'), 'utf8'),
    await read('.specify/templates/overrides/spec-template.md'),
  );
  assert.deepEqual(JSON.parse(await readFile(join(cwd, '.specify', 'feature.json'), 'utf8')), {
    feature_directory: featureDirectory,
  });
});

for (const [failure, probe] of [
  ['the allocator fails', 'exit 17'],
  ['the allocator prints invalid JSON', "printf 'invalid JSON\\n'"],
  ['Node is missing', null],
]) {
  test(`spec creation falls back to local numbering when ${failure}`, async (t) => {
    const { cwd, createSpec } = await fixture(t);
    const bin = join(cwd, 'bin');
    if (probe) {
      await writeFile(
        join(bin, 'node'),
        `#!/bin/bash
case "$1" in
  *allocate.mjs) ${probe}; exit ;;
esac
exec "$SPEC_TEST_NODE" "$@"
`,
        { mode: 0o755 },
      );
    } else await symlink('/bin/bash', join(bin, 'bash'));
    const result = await createSpec('online', {
      PATH: probe ? `${bin}${delimiter}${process.env.PATH}` : bin,
      SPEC_TEST_NODE: process.execPath,
    });
    assert.match(result.stderr, /warning:.*normal.*directory resolution/iu);
    assert.equal(result.featureDirectory, 'specs/278-new-tool');
    assert.equal(
      await readFile(join(cwd, result.featureDirectory, 'spec.md'), 'utf8'),
      await read('.specify/templates/overrides/spec-template.md'),
    );
    assert.deepEqual(JSON.parse(await readFile(join(cwd, '.specify', 'feature.json'), 'utf8')), {
      feature_directory: result.featureDirectory,
    });
  });
}

test('automatic numbering falls back to local spec directories and warns on stderr', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('offline');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '278');
  assert.match(result.stderr, /warning:.*open pull requests.*local spec directories/iu);
});

test('a failed pull request lookup preserves numbers found in other pull requests', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('partial');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*open pull request/iu);
});

test('a failed pull request listing preserves IDs emitted by earlier pages', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('partial-list');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*open pull request/iu);
});

test('a local origin ref reserves the spec even without an open pull request', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('local-refs');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '283');
});

test('the PR deadline keeps claims received before a stalled request and returns JSON', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('deadline');
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).FEATURE_NUM, '281');
  assert.match(result.stderr, /warning:.*deadline/iu);
  assert.doesNotMatch(result.stdout + result.stderr, /ignored-credential-marker/u);
});

test('an explicit feature directory bypasses pull request lookup', async (t) => {
  const { runHook: generate } = await fixture(t);
  const result = await generate('offline', { SPECIFY_FEATURE_DIRECTORY: 'specs/303-chosen' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).SPECIFY_FEATURE_DIRECTORY, 'specs/303-chosen');
  assert.equal(result.stderr, '');
});
