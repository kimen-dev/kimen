// @spec:018-project-integrity-hardening#S8
// @spec:018-project-integrity-hardening#S6
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('S6 and S8 the local dry run checks both consumers in the required release engines', async (t) => {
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
      KIMEN_CONSUMER_CACHE_DIR: join(checkout, 'consumer-cache'),
      RUNNER_TEMP: join(checkout, 'runner'),
      TMPDIR: checkout,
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

  const calls = join(checkout, 'calls.jsonl');
  await writeFile(
    join(release, 'candidate-cli.mjs'),
    `import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
      import { join } from 'node:path';
      const args = process.argv.slice(2);
      if (args[0] === 'build') {
        const directory = args[args.indexOf('--output-directory') + 1];
        mkdirSync(directory, { recursive: true });
        const archivePath = join(directory, 'candidate.tar');
        writeFileSync(archivePath, 'candidate');
        console.log(JSON.stringify({ archivePath, candidateSha256: 'digest' }));
      } else {
        appendFileSync(${JSON.stringify(calls)}, JSON.stringify(args) + '\\n');
        process.exitCode = 8;
      }`,
  );
  await writeFile(
    join(release, 'packed-consumer.mjs'),
    `import { appendFileSync } from 'node:fs';
      const engine = process.env.KIMEN_BROWSER_ENGINE;
      appendFileSync(${JSON.stringify(calls)}, JSON.stringify([engine, ...process.argv.slice(2)]) + '\\n');
      `,
  );
  const cache = options.env.KIMEN_CONSUMER_CACHE_DIR;
  const offline = spawnSync('bash', ['scripts/gates/gates-suite.sh'], options);
  assert.equal(offline.status, 1, offline.stdout);
  const [clean, chromium] = (await readFile(calls, 'utf8')).trim().split('\n').map(JSON.parse);
  const archive = clean[2];
  assert.equal(await readFile(archive, 'utf8'), 'candidate');
  assert.deepEqual(clean, [
    'smoke',
    '--archive',
    archive,
    '--sha256',
    'digest',
    '--npm-cache',
    join(cache, 'npm'),
  ]);
  assert.deepEqual(chromium, [
    'chromium',
    '--archive',
    archive,
    '--sha256',
    'digest',
    '--cache-dir',
    cache,
  ]);
  assert.doesNotMatch(offline.stdout, /── GATE test-browser/u);

  // S6 checks the same immutable archive even after the regular Firefox suite fails.
  const suites = join(checkout, 'suites');
  await writeFile(
    join(gates, 'gates-core.sh'),
    'echo "core $KIMEN_GATE_SCOPE" >>"$FIXTURE_SUITES"\n',
  );
  await writeFile(
    join(gates, 'gates-browser.sh'),
    'echo "$1 $KIMEN_GATE_SCOPE ${KIMEN_BROWSER_SHARD:-all}" >>"$FIXTURE_SUITES"\n' +
      '[ "$1" != firefox ] || exit 9\n',
  );
  await writeFile(calls, '');
  const releaseCandidate = join(checkout, 'release-candidate');
  const releaseMode = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--release', releaseCandidate, cache],
    {
      ...options,
      env: {
        ...options.env,
        FIXTURE_SUITES: suites,
        KIMEN_GATE_SCOPE: 'affected',
        KIMEN_BROWSER_SHARD: '1/4',
      },
    },
  );
  assert.equal(releaseMode.status, 9, releaseMode.stderr);
  const workflowRelease = await readFile(new URL('.github/workflows/release.yml', root), 'utf8');
  const engines = /engine: \[([^\]]+)\]/u.exec(workflowRelease)[1].split(', ');
  assert.deepEqual((await readFile(suites, 'utf8')).trim().split('\n'), [
    'core full',
    ...engines.map((engine) => `${engine} full all`),
  ]);
  assert.deepEqual(
    (await readFile(calls, 'utf8')).trim().split('\n').map(JSON.parse).slice(1),
    engines.map((engine) => [
      engine,
      '--archive',
      join(releaseCandidate, 'candidate.tar'),
      '--sha256',
      'digest',
      '--cache-dir',
      cache,
    ]),
  );
  assert.match(
    releaseMode.stdout,
    /Browser suite chromium exit 0[\s\S]*Browser suite firefox exit 9[\s\S]*Browser suite webkit exit 0/u,
  );
  assert.match(releaseMode.stdout, /Packed consumer webkit exit 0/u);
});
