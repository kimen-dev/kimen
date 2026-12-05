// @spec:018-project-integrity-hardening#S8
// @spec:018-project-integrity-hardening#S6
// @spec:018-project-integrity-hardening#S13
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('S6 and S8 the local dry run checks both consumers in the required release engines', async (t) => {
  const checkout = await mkdtemp(join(await realpath(tmpdir()), 'kimen-tarball-gate-'));
  t.after(() => rm(checkout, { recursive: true, force: true }));
  const workflow = await readFile(new URL('.github/workflows/ci.yml', root), 'utf8');
  const step = workflow
    .split(/^ {6}- /mu)
    .find((part) => part.startsWith('name: Validate release tarballs\n'));
  const command = /^ {10}(bash scripts\/gates\/gates-tarballs\.sh [^\n]+) >"\$result"$/mu.exec(
    step ?? '',
  );
  assert.ok(command, 'required CI must run the shared tarball gate');

  const gates = join(checkout, 'scripts/gates');
  const release = join(checkout, 'scripts/release');
  await Promise.all([mkdir(gates, { recursive: true }), mkdir(release, { recursive: true })]);
  await Promise.all([
    ...['gates-suite.sh', 'gates-tarballs.sh', 'audit-output-path.mjs'].map((name) =>
      copyFile(new URL(`scripts/gates/${name}`, root), join(gates, name)),
    ),
    ...['cache-env.sh', 'gates-core.sh', 'gates-browser.sh', 'check-release-prerequisites.sh'].map(
      (name) => writeFile(join(gates, name), 'exit 0\n'),
    ),
    copyFile(
      new URL('scripts/release/compose-gate-evidence.mjs', root),
      join(release, 'compose-gate-evidence.mjs'),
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
  const bin = join(checkout, 'bin');
  await mkdir(bin);
  await writeFile(join(bin, 'pnpm'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const options = {
    cwd: checkout,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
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
      import { dirname, join } from 'node:path';
      const args = process.argv.slice(2);
      if (args[0] === 'build') {
        if (process.env.FIXTURE_OVERRUN) {
          console.error('fixture Elements budget overrun');
          process.exit(7);
        }
        const directory = args[args.indexOf('--output-directory') + 1];
        mkdirSync(directory, { recursive: true });
        const archivePath = join(directory, 'candidate.tar');
        writeFileSync(archivePath, 'candidate', { flag: 'wx' });
        console.log(JSON.stringify({ archivePath, candidateSha256: 'digest' }));
      } else if (args[0] === 'smoke') {
        appendFileSync(${JSON.stringify(calls)}, JSON.stringify(args) + '\\n');
        if (!process.env.FIXTURE_SUITES) process.exitCode = 8;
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
  await writeFile(calls, '');
  const unsafe = join(checkout, 'unignored-audit');
  const rejected = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--audit', unsafe, cache],
    options,
  );
  assert.equal(rejected.status, 1, rejected.stdout + rejected.stderr);
  assert.match(rejected.stderr, /outside the checkout or Git-ignored/u);
  await assert.rejects(readFile(join(unsafe, 'candidate.tar')), { code: 'ENOENT' });
  assert.equal(await readFile(calls, 'utf8'), '');
  await writeFile(join(checkout, '.gitignore'), '/release-*/\n/unprepared/\n/consumer-cache/\n');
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
    join(gates, 'gates-browser.sh'),
    `echo "$1 $KIMEN_GATE_SCOPE $KIMEN_BROWSER_SHARD" >>"$FIXTURE_SUITES"
     if [ "$FIXTURE_MISSING" = suite ] && [ "$1" = firefox ]; then exit 9; fi`,
  );
  await writeFile(calls, '');
  const releaseCandidate = join(checkout, 'release-candidate');
  const runAudit = (missing) =>
    spawnSync('bash', ['scripts/gates/gates-tarballs.sh', '--audit', releaseCandidate, cache], {
      ...options,
      env: {
        ...options.env,
        FIXTURE_SUITES: suites,
        FIXTURE_MISSING: missing,
        KIMEN_GATE_SCOPE: 'affected',
        KIMEN_BROWSER_SHARD: '1/4',
      },
    });
  const releaseMode = runAudit('suite');
  assert.notEqual(releaseMode.status, 0, releaseMode.stdout);
  const workflowRelease = await readFile(new URL('.github/workflows/release.yml', root), 'utf8');
  const engines = /engine: \[([^\]]+)\]/u.exec(workflowRelease)[1].split(', ');
  assert.deepEqual((await readFile(suites, 'utf8')).trim().split('\n'), [
    ...engines.map((engine) => `${engine} full 1/1`),
  ]);
  const [firstSmoke, ...firstBrowsers] = (await readFile(calls, 'utf8'))
    .trim()
    .split('\n')
    .map(JSON.parse);
  const firstArchive = firstSmoke[2];
  assert.deepEqual(
    firstBrowsers,
    engines.map((engine) => [
      engine,
      '--archive',
      firstArchive,
      '--sha256',
      'digest',
      '--cache-dir',
      cache,
    ]),
  );

  // A retry gets a new archive and leaves the first run's diagnostics intact.
  await writeFile(calls, '');
  const retried = runAudit('');
  assert.equal(retried.status, 0, retried.stdout + retried.stderr);
  const [secondSmoke, ...secondBrowsers] = (await readFile(calls, 'utf8'))
    .trim()
    .split('\n')
    .map(JSON.parse);
  const secondArchive = secondSmoke[2];
  assert.notEqual(firstArchive, secondArchive);
  for (const archivePath of [firstArchive, secondArchive]) {
    assert.equal(dirname(dirname(archivePath)), releaseCandidate);
    assert.equal(await readFile(archivePath, 'utf8'), 'candidate');
  }
  assert.deepEqual(
    secondBrowsers.map(([engine, , archive]) => [engine, archive]),
    engines.map((engine) => [engine, secondArchive]),
  );
  assert.match(
    releaseMode.stdout,
    /Browser suite chromium exit 0[\s\S]*Browser suite firefox exit 9[\s\S]*Browser suite webkit exit 0/u,
  );
  assert.match(releaseMode.stdout, /Packed consumer webkit exit 0/u);

  assert.match(releaseMode.stdout, /local audit — not release evidence/u);
  assert.doesNotMatch(releaseMode.stdout, /Capability evidence/u);

  await writeFile(
    join(gates, 'check-release-prerequisites.sh'),
    'if [ "$1" = webkit ] || [ -z "$1" ]; then echo "fixture WebKit missing library" >&2; exit 1; fi\n',
  );
  await writeFile(calls, '');
  const blocked = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--audit', join(checkout, 'unprepared'), cache],
    { ...options, env: { ...options.env, FIXTURE_SUITES: suites, FIXTURE_MISSING: '' } },
  );
  assert.equal(blocked.status, 1, blocked.stdout + blocked.stderr);
  assert.match(blocked.stdout, /fixture WebKit missing library/u);
  assert.match(blocked.stdout, /local audit — not release evidence/u);
  assert.match(blocked.stdout, /Browser suite webkit: not run \(blocked by webkit launch\)/u);
  assert.deepEqual(
    (await readFile(calls, 'utf8'))
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line)[0]),
    ['smoke', 'chromium', 'firefox'],
  );
  await writeFile(
    join(gates, 'check-release-prerequisites.sh'),
    'if [ "$1" = mcp-export ]; then echo "fixture sandbox unavailable" >&2; exit 1; fi\n',
  );
  await writeFile(
    join(gates, 'gates-browser.sh'),
    'echo "$1 ${KIMEN_LOCAL_MCP_BLOCKED:-0}" >>"$FIXTURE_SUITES"\n',
  );
  await writeFile(suites, '');
  await writeFile(calls, '');
  const sandboxBlocked = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--audit', join(checkout, 'release-mcp-blocked'), cache],
    { ...options, env: { ...options.env, FIXTURE_SUITES: suites } },
  );
  assert.equal(sandboxBlocked.status, 1, sandboxBlocked.stdout + sandboxBlocked.stderr);
  assert.match(sandboxBlocked.stdout, /fixture sandbox unavailable/u);
  assert.match(sandboxBlocked.stdout, /Packed consumer chromium exit 0/u);
  assert.deepEqual((await readFile(suites, 'utf8')).trim().split('\n'), [
    'chromium 1',
    'firefox 0',
    'webkit 0',
  ]);
  await writeFile(
    join(gates, 'check-release-prerequisites.sh'),
    'if [ "$1" = webkit ]; then echo "fixture WebKit missing library" >&2; exit 1; fi\n',
  );

  const mixed = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--audit', join(checkout, 'release-mixed'), cache],
    { ...options, env: { ...options.env, FIXTURE_SUITES: suites, FIXTURE_OVERRUN: '1' } },
  );
  assert.notEqual(mixed.status, 0);
  assert.match(mixed.stderr, /fixture Elements budget overrun/u);
  assert.match(mixed.stdout, /fixture WebKit missing library/u);
  assert.match(
    mixed.stdout,
    /Independent candidate verification: not run \(blocked by candidate build\)/u,
  );
  assert.match(mixed.stdout, /Node consumer: not run \(blocked by candidate build\)/u);
});
