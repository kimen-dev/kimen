import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('a tarball validation failure stops the local suite and the required CI step', async (t) => {
  const checkout = await mkdtemp(join(tmpdir(), 'kimen-tarball-gate-'));
  t.after(() => rm(checkout, { recursive: true, force: true }));
  const workflow = await readFile(new URL('.github/workflows/ci.yml', root), 'utf8');
  const step = workflow
    .split(/^ {6}- /mu)
    .find((part) => part.startsWith('name: Validate release tarballs\n'));
  const command = /^ {8}run: (bash scripts\/gates\/gates-tarballs\.sh .+)$/mu.exec(step ?? '');
  assert.ok(command, 'required CI must run the shared tarball gate');

  const gates = join(checkout, 'scripts/gates');
  const release = join(checkout, 'scripts/release');
  await Promise.all([mkdir(gates, { recursive: true }), mkdir(release, { recursive: true })]);
  await Promise.all([
    ...['gates-suite.sh', 'gates-tarballs.sh'].map((name) =>
      copyFile(new URL(`scripts/gates/${name}`, root), join(gates, name)),
    ),
    ...['cache-env.sh', 'gates-core.sh', 'gates-browser.sh'].map((name) =>
      writeFile(join(gates, name), 'exit 0\n'),
    ),
    writeFile(
      join(release, 'candidate-cli.mjs'),
      'console.error("oversized tarball"); process.exitCode = 7;\n',
    ),
  ]);
  execFileSync('git', ['init', '-q'], { cwd: checkout });
  execFileSync(
    'git',
    [
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.invalid',
      'commit',
      '--allow-empty',
      '-qm',
      'Fixture',
    ],
    { cwd: checkout },
  );
  const options = {
    cwd: checkout,
    encoding: 'utf8',
    env: {
      ...process.env,
      KIMEN_CACHE_ENV_READY: '1',
      KIMEN_WORKTREE_CACHE_ROOT: '',
      KIMEN_CACHE_ROOT: join(checkout, 'cache'),
      RUNNER_TEMP: join(checkout, 'runner'),
    },
  };
  const ci = spawnSync('bash', ['-c', command[1]], options);
  assert.equal(ci.status, 7, ci.stderr);
  assert.match(ci.stderr, /oversized tarball/u);

  const local = spawnSync('bash', ['scripts/gates/gates-suite.sh'], options);
  assert.equal(local.status, 1, local.stdout);
  assert.match(local.stderr, /oversized tarball/u);
  assert.doesNotMatch(local.stdout, /── GATE test-browser/u);
  const evidence = await readFile(join(checkout, 'cache/gate-evidence/current-run.tsv'), 'utf8');
  assert.match(evidence, /^suite\trelease-tarballs\tred$/mu);
});
