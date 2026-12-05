// @spec:018-project-integrity-hardening#S8
// @spec:018-project-integrity-hardening#S6
// @spec:018-project-integrity-hardening#S13
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('../../', import.meta.url);

test('S6 and S8 the local dry run checks both consumers in the required release engines', async (t) => {
  const checkout = await mkdtemp(join(await realpath(tmpdir()), 'kimen-tarball-gate-'));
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
    ['scripts/gates/gates-tarballs.sh', '--release', unsafe, cache],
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
    join(gates, 'gates-core.sh'),
    'echo "core $KIMEN_GATE_SCOPE" >>"$FIXTURE_SUITES"\n' +
      'test -z "$KIMEN_GATE_EVIDENCE_FILE" || printf "core\\tbuild\\tgreen\\n" >"$KIMEN_GATE_EVIDENCE_FILE"\n',
  );
  await writeFile(
    join(gates, 'gates-browser.sh'),
    `echo "$1 $KIMEN_GATE_SCOPE $KIMEN_BROWSER_SHARD" >>"$FIXTURE_SUITES"
     if [ "$FIXTURE_MISSING" = suite ] && [ "$1" = firefox ]; then exit 9; fi
     if [ -n "$KIMEN_GATE_EVIDENCE_FILE" ]; then
       {
         printf 'browser\\tconfig-typecheck\\tgreen\\n'
         printf 'browser\\tbrowser-executable:%s\\tgreen\\n' "$1"
         printf 'browser\\ttest-browser:%s:%s\\tgreen\\n' "$1" "$KIMEN_BROWSER_SHARD"
         printf 'browser\\ttest-browser-animation:%s\\tgreen\\n' "$1"
         printf 'browser\\trelease-visual-plan:elements:1\\tgreen\\n'
         printf 'browser\\trelease-visual-plan:animation:1\\tgreen\\n'
         printf 'browser\\trelease-visual-spec:elements/fixture:1\\tgreen\\n'
         printf 'browser\\trelease-visual-spec:animation/scene:1\\tgreen\\n'
         if [ "$1" = webkit ] && [ "$FIXTURE_MISSING" = platform ] && [ "$KIMEN_REQUIRE_RELEASE_VISUALS" = 1 ]; then
           echo 'Linux visual baselines not verified' >&2
           printf 'browser\\trelease-visuals:webkit\\tred\\n'
         elif [ "$1" != webkit ] || [ "$FIXTURE_MISSING" != evidence ]; then
           printf 'browser\\trelease-visuals:%s\\tgreen\\n' "$1"
         fi
         if [ "$1" = chromium ]; then
           for goal in consumer-contract-browser test-browser-mcp-server:chromium test-browser-wrappers:chromium test-browser-catalog:chromium test-browser-adapter-mcp-apps:chromium; do
             printf 'browser\\t%s\\tgreen\\n' "$goal"
           done
         fi
       } >"$KIMEN_GATE_EVIDENCE_FILE"
     fi
     if [ "$FIXTURE_MISSING" = platform ] && [ "$KIMEN_REQUIRE_RELEASE_VISUALS" = 1 ] && [ "$1" = webkit ]; then exit 1; fi
     exit 0
    `,
  );
  await writeFile(
    join(gates, 'check-capabilities.mjs'),
    `import { readFileSync, writeFileSync } from 'node:fs';
     const args = process.argv.slice(2);
     if (!readFileSync(args[args.indexOf('--gate-evidence') + 1], 'utf8').includes('release\\ttest-browser\\tgreen')) process.exit(1);
     writeFileSync(args[args.indexOf('--write-evidence') + 1], 'bound');
    `,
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
        FIXTURE_MISSING: 'suite',
        KIMEN_GATE_SCOPE: 'affected',
        KIMEN_BROWSER_SHARD: '1/4',
      },
    },
  );
  assert.notEqual(releaseMode.status, 0, releaseMode.stdout);
  const workflowRelease = await readFile(new URL('.github/workflows/release.yml', root), 'utf8');
  const engines = /engine: \[([^\]]+)\]/u.exec(workflowRelease)[1].split(', ');
  assert.deepEqual((await readFile(suites, 'utf8')).trim().split('\n'), [
    'core full',
    ...engines.map((engine) => `${engine} full 1/1`),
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

  for (const [missing, expected, message] of [
    ['', 0, /Capability evidence exit 0/u],
    ['evidence', 1, /webkit.*release-visuals/u],
    ['platform', 1, /Linux visual baselines not verified/u],
  ]) {
    const result = spawnSync(
      'bash',
      ['scripts/gates/gates-tarballs.sh', '--release', join(checkout, `release-${missing}`), cache],
      { ...options, env: { ...options.env, FIXTURE_SUITES: suites, FIXTURE_MISSING: missing } },
    );
    assert.equal(result.status, expected, result.stdout + result.stderr);
    assert.match(result.stdout, message);
  }

  await writeFile(
    join(gates, 'check-release-prerequisites.sh'),
    'test "$COREPACK_ENABLE_NETWORK" = 0 && test "$UV_OFFLINE" = 1 || exit 99\n' +
      'echo "Prepare a cross-device TMPDIR" >&2\nexit 1\n',
  );
  await writeFile(calls, '');
  const blocked = spawnSync(
    'bash',
    ['scripts/gates/gates-tarballs.sh', '--release', join(checkout, 'unprepared'), cache],
    { ...options, env: { ...options.env, FIXTURE_SUITES: suites, FIXTURE_MISSING: '' } },
  );
  assert.equal(blocked.status, 1, blocked.stdout + blocked.stderr);
  assert.match(blocked.stdout, /Prepare a cross-device TMPDIR/u);
  assert.match(blocked.stdout, /Release audit not verified/u);
  assert.match(blocked.stdout, /Browser suite firefox: not run/u);
  assert.match(blocked.stdout, /Node consumer: not run/u);
  assert.equal(await readFile(calls, 'utf8'), '');
});
