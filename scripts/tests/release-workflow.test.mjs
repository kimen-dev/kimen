// @spec:018-project-integrity-hardening
// @spec:151-release-automation
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { discoverMandatoryEvidenceIds } from '../gates/check-capabilities.mjs';
import {
  BROWSER_GATE_EVIDENCE_ID,
  RELEASE_BROWSER_ENGINES,
  RELEASE_BROWSER_SHARD_COUNT,
} from '../release/compose-gate-evidence.mjs';
import { recordPublication } from '../release/record-publication.mjs';

const releaseWorkflow = await readFile(
  new URL('../../.github/workflows/release.yml', import.meta.url),
  'utf8',
);

function readJob(source, jobName) {
  const heading = [...source.matchAll(/^ {2}([\w-]+):[ \t]*$/gmu)].find(
    ([, name]) => name === jobName,
  );
  assert.ok(heading, `release workflow must declare jobs.${jobName}`);

  const bodyStart = heading.index + heading[0].length;
  const tail = source.slice(bodyStart);
  const nextJob = tail.search(/^ {2}[a-zA-Z0-9_-]+:\s*$/m);
  return nextJob === -1 ? tail : tail.slice(0, nextJob);
}

function readYamlList(source, key) {
  const keyMatch = [...source.matchAll(/^([ \t]*)([\w-]+):[ \t]*(.*)$/gmu)].find(
    ([, , name]) => name === key,
  );
  assert.ok(keyMatch, `expected ${key} in YAML block`);

  const inlineValue = keyMatch[3].trim();
  if (inlineValue.startsWith('[') && inlineValue.endsWith(']')) {
    return inlineValue
      .slice(1, -1)
      .split(',')
      .map((value) => value.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean);
  }
  if (inlineValue !== '') {
    return [inlineValue.replace(/^['"]|['"]$/g, '')];
  }

  const keyIndent = keyMatch[1].length;
  const values = [];
  const followingLines = source.slice(keyMatch.index + keyMatch[0].length).split('\n');
  for (const line of followingLines) {
    if (line.trim() === '') continue;
    const indentation = line.length - line.trimStart().length;
    if (indentation <= keyIndent) break;
    const item = /^\s*-\s+([^#]+?)(?:\s+#.*)?$/.exec(line);
    if (!item) break;
    values.push(item[1].trim().replace(/^['"]|['"]$/g, ''));
  }
  return values;
}

function occurrenceCount(source, needle) {
  return source.split(needle).length - 1;
}

function readNestedYamlScalar(source, parentKey, childKey) {
  const lines = source.split('\n');
  const parentIndex = lines.findIndex((line) => line.trim() === `${parentKey}:`);
  assert.notEqual(parentIndex, -1, `expected ${parentKey} in YAML block`);
  const parentIndent = lines[parentIndex].length - lines[parentIndex].trimStart().length;

  for (const line of lines.slice(parentIndex + 1)) {
    if (line.trim() === '') continue;
    const indentation = line.length - line.trimStart().length;
    if (indentation <= parentIndent) break;
    const prefix = `${childKey}:`;
    if (line.trim().startsWith(prefix)) return line.trim().slice(prefix.length).trim();
  }
  return null;
}

test('@spec:018-project-integrity-hardening S10 only a completed npm publish can record a release', () => {
  const publisher = readJob(releaseWorkflow, 'publish');
  const marker = readJob(releaseWorkflow, 'record-publication');
  assert.doesNotMatch(publisher, /contents: write|record-publication\.mjs/u);
  assert.deepEqual(readYamlList(marker, 'needs'), ['publish', 'validate-core']);
  assert.match(marker, /if:.*needs\.publish\.result == 'success'/u);
  assert.match(marker, /^ {6}contents: write$/mu);
  assert.doesNotMatch(marker, /id-token: write|npm publish/u);
  assert.match(marker, /run: node scripts\/release\/record-publication\.mjs/u);
});

test('@spec:018-project-integrity-hardening S10 a publication retry only accepts the same candidate SHA', async () => {
  const sourceSha = 'a'.repeat(40);
  const ref = 'refs/tags/published/v1.3.0';
  const input = {
    repository: 'kimen-dev/kimen',
    tag: 'v1.3.0',
    sourceSha,
    token: 'fixture-token',
  };
  assert.equal(
    await recordPublication(input, async (url, options) => {
      assert.match(url, /\/repos\/kimen-dev\/kimen\/git\/refs$/u);
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), { ref, sha: sourceSha });
      return { status: 201 };
    }),
    ref,
  );

  const existing = (sha) => async (url, options) =>
    options.method === 'POST'
      ? { status: 422 }
      : {
          ok: url.endsWith('/git/ref/tags/published/v1.3.0'),
          json: async () => ({ ref, object: { type: 'commit', sha } }),
        };
  assert.equal(await recordPublication(input, existing(sourceSha)), ref);
  await assert.rejects(recordPublication(input, existing('b'.repeat(40))), /HTTP 422/u);
});

test('@spec:018-project-integrity-hardening S6 prerelease uses exactly Chromium, Firefox and WebKit', () => {
  const browserJob = readJob(releaseWorkflow, 'browser');
  const engineKey = /^\s+(engine|browser):\s*/m.exec(browserJob)?.[1];

  assert.ok(engineKey, 'browser matrix must name its engine dimension');
  assert.deepEqual(readYamlList(browserJob, engineKey), ['chromium', 'firefox', 'webkit']);
});

// The composer, the release matrix and the suite agree: the same engines, and
// the evidence ID the suite gives its browser gate.
test('@spec:018-project-integrity-hardening S6 the composer names the release matrix engines and the suite browser gate', async () => {
  const suite = await readFile(
    new URL('../../scripts/gates/gates-suite.sh', import.meta.url),
    'utf8',
  );
  const engines = /^ {8}engine: \[([^\]]+)\]$/mu
    .exec(releaseWorkflow)?.[1]
    .split(',')
    .map((engine) => engine.trim());

  assert.deepEqual(engines, [...RELEASE_BROWSER_ENGINES]);
  assert.match(
    suite,
    new RegExp(
      `^run_gate ${BROWSER_GATE_EVIDENCE_ID} bash scripts/gates/gates-browser\\.sh `,
      'mu',
    ),
  );
  assert.ok((await discoverMandatoryEvidenceIds()).includes(BROWSER_GATE_EVIDENCE_ID));
});

test('@spec:018-project-integrity-hardening S6 prerelease keeps every engine outcome after one fails', () => {
  const browserJob = readJob(releaseWorkflow, 'browser');

  assert.equal(
    readNestedYamlScalar(browserJob, 'strategy', 'fail-fast'),
    'false',
    'the browser matrix must keep running after failure',
  );
});

// The browser shards of the release, read the way governance-80-20 reads the
// PR CI shards: the matrix lists 1..n and the gate receives <index>/<n>.
function releaseBrowserShards() {
  const browserJob = readJob(releaseWorkflow, 'browser');
  const shards = /^ {8}shard: \[([^\]]+)\]$/mu.exec(browserJob)?.[1].split(',').map(Number);
  const count = Number(
    /^ {10}KIMEN_BROWSER_SHARD: \$\{\{ matrix\.shard \}\}\/(\d+)$/mu.exec(browserJob)?.[1],
  );
  return { count, shards };
}

test('@spec:018-project-integrity-hardening S6 prerelease shards the browser gate as 1..n, each passing <index>/<n>', () => {
  const { count, shards } = releaseBrowserShards();

  assert.equal(count, RELEASE_BROWSER_SHARD_COUNT, 'the matrix must match the evidence gate');
  assert.deepEqual(
    shards,
    Array.from({ length: count }, (_, index) => index + 1),
  );
  assert.ok(
    readJob(releaseWorkflow, 'browser').includes(
      `    name: browser (\${{ matrix.engine }} \${{ matrix.shard }}/${String(count)})\n`,
    ),
    'each browser job names its engine and shard',
  );
});

test('@spec:018-project-integrity-hardening S6 prerelease runs the full browser gate for every matrix engine', () => {
  const browserJob = readJob(releaseWorkflow, 'browser');
  const installEngine =
    'pnpm --filter @kimen/elements exec playwright install --with-deps "${{ matrix.engine }}"';
  const browserGate = 'bash scripts/gates/gates-browser.sh "${{ matrix.engine }}"';
  const candidateConsumer = 'node scripts/release/packed-consumer.mjs';
  const gateStep =
    /^ {6}- name: [^\n]+\n {8}env:\n {10}KIMEN_BROWSER_SHARD: [^\n]+\n {10}KIMEN_REQUIRE_ANIMATION_BASELINES: 1\n {10}KIMEN_REQUIRE_RELEASE_VISUALS: 1\n {8}run: ([^\n]+)$/mu;

  // One invocation per job, of the complete gate's own command, given its
  // shard: no narrower scope and no other gate.
  assert.equal(occurrenceCount(browserJob, browserGate), 1);
  assert.equal(gateStep.exec(browserJob)?.[1], browserGate);
  assert.doesNotMatch(browserJob, /KIMEN_GATE_SCOPE|KIMEN_AFFECTED|--plan/u);
  assert.ok(browserJob.indexOf(browserGate) > browserJob.indexOf(installEngine));
  assert.ok(!browserJob.includes(candidateConsumer));
});

test('S6 and S8 a failed ordinary WebKit shard cannot block the packed WebKit check', () => {
  const ordinary = readJob(releaseWorkflow, 'browser');
  const packed = readJob(releaseWorkflow, 'packed-browser');
  const claims = readJob(releaseWorkflow, 'capability-claims');
  const publish = readJob(releaseWorkflow, 'publish');

  assert.doesNotMatch(ordinary, /^ {4}needs:/mu);
  assert.match(ordinary, /^ {4}if: \$\{\{ !cancelled\(\) \}\}$/mu);
  assert.deepEqual(readYamlList(packed, 'needs'), ['validate-core']);
  assert.deepEqual(readYamlList(packed, 'engine'), ['chromium', 'firefox', 'webkit']);
  assert.equal(readNestedYamlScalar(packed, 'strategy', 'fail-fast'), 'false');
  assert.match(packed, /artifact-ids: \$\{\{ needs\.validate-core\.outputs\.artifact-id \}\}/u);
  assert.doesNotMatch(packed, /gates-browser\.sh|allow-chromium-userns\.sh/u);
  assert.match(packed, /node scripts\/release\/packed-consumer\.mjs/u);

  // The failed ordinary shard cannot suppress the packed job. Either failure
  // still stops capability binding and publication.
  const eligible = (job, failedJob) => !readYamlList(job, 'needs').includes(failedJob);
  assert.equal(eligible(packed, 'browser'), true);
  for (const failedJob of ['browser', 'packed-browser']) {
    assert.equal(eligible(claims, failedJob), false);
    assert.equal(eligible(publish, failedJob), false);
  }
});

test('S6 failed-job reruns retain the candidate and other jobs’ release evidence', () => {
  for (const [jobName, expectedUploads] of [
    ['validate-core', 2],
    ['browser', 1],
    ['packed-browser', 1],
  ]) {
    const uploads = readJob(releaseWorkflow, jobName)
      .split(/^ {6}- /mu)
      .filter((step) => step.includes('uses: actions/upload-artifact@'));
    assert.equal(uploads.length, expectedUploads, jobName);
    for (const step of uploads) {
      const retention = /^ {10}retention-days: (\d+)$/mu.exec(step)?.[1];
      assert.ok(Number(retention) >= 30, `${jobName} must keep artifacts through the rerun window`);
    }
  }
});

test('S6 the release guide assigns the candidate download to the independent packed consumers', async () => {
  const guide = await readFile(new URL('../../docs/releasing.md', import.meta.url), 'utf8');
  assert.match(guide, /The `packed-browser` jobs use the artifact ID/u);
  assert.match(guide, /candidate and gate evidence are retained for 30 days/u);
  assert.match(guide, /`publish` needs `validate-core`, `browser`, `packed-browser`/u);
  assert.doesNotMatch(guide, /Each shard[\s\S]{0,80}downloads by that artifact ID/u);
});

test('@spec:018-project-integrity-hardening S6 browser shards budget for Animation', () => {
  assert.match(readJob(releaseWorkflow, 'browser'), /^ {4}timeout-minutes: 60$/mu);
});

test('@spec:018-project-integrity-hardening S6 validate-core budgets for gates and candidate packaging', () => {
  assert.match(readJob(releaseWorkflow, 'validate-core'), /^ {4}timeout-minutes: 70$/mu);
});

// The shards of one engine together are its complete gate: every shard runs
// its own share of the elements files (Vitest --shard=<index>/<n> runs each
// file in exactly one). The last shard runs the additional suites for that
// engine. The gate itself says which suites a shard runs.
test('@spec:018-project-integrity-hardening S6 the shards of every engine together run its complete browser gate', () => {
  const { count, shards } = releaseBrowserShards();
  const engines = readYamlList(readJob(releaseWorkflow, 'browser'), 'engine');
  const gate = fileURLToPath(new URL('../gates/gates-browser.sh', import.meta.url));
  const environment = { ...process.env };
  delete environment.KIMEN_GATE_SCOPE;
  delete environment.KIMEN_AFFECTED_PROJECTS;

  const plan = (engine, shard) => {
    const result = spawnSync('bash', [gate, engine, '--plan'], {
      encoding: 'utf8',
      env: {
        ...environment,
        KIMEN_BROWSER_SHARD: `${String(shard)}/${String(count)}`,
        KIMEN_REQUIRE_RELEASE_VISUALS: '1',
      },
    });
    assert.equal(result.status, 0, result.stderr);
    return /^suites=(.*)$/mu.exec(result.stdout)[1].split(',').filter(Boolean);
  };
  const commonFinalSuites = ['animation'];
  const chromiumFinalSuites = [
    ...commonFinalSuites,
    'adapter-mcp-apps',
    'catalog',
    'mcp-server',
    'wrappers',
  ].sort();
  const browser = readJob(releaseWorkflow, 'browser');
  const sandboxSetup = browser.match(
    /Install exact browser engine\n[\s\S]*?name: Allow sandboxed Chromium for MCP export\n\s+if: runner\.os == 'Linux' && matrix\.engine == 'chromium' && matrix\.shard == (\d+)\n\s+run: bash scripts\/gates\/allow-chromium-userns\.sh[\s\S]*?name: Run this shard of the browser gate/u,
  );
  assert.equal(
    Number(sandboxSetup?.[1]),
    count,
    'only the Chromium shard with MCP export needs the profile',
  );

  for (const engine of engines) {
    for (const shard of shards) {
      const suites = plan(engine, shard);
      assert.ok(suites.includes('elements'), `a ${engine} shard skips the elements suite`);
      const finalSuites = engine === 'chromium' ? chromiumFinalSuites : commonFinalSuites;
      assert.deepEqual(
        suites.filter((suite) => suite !== 'elements').toSorted(),
        shard === count ? finalSuites : shard === count - 1 ? ['next-ssr'] : [],
        `${engine} shard ${String(shard)} must run its assigned additional suites`,
      );
    }
  }
});

// Only the browser jobs install a browser, so only they reach the hosts it
// comes from.
test('@spec:018-project-integrity-hardening S6 prerelease permits the runner apt sources required by Playwright where it installs a browser', () => {
  for (const jobName of [
    'validate-core',
    'browser',
    'packed-browser',
    'verify-candidate',
    'capability-claims',
  ]) {
    const job = readJob(releaseWorkflow, jobName);
    const installsBrowser = job.includes('playwright install');
    assert.equal(
      installsBrowser,
      ['browser', 'packed-browser'].includes(jobName),
      `${jobName} browser install`,
    );
    for (const endpoint of [
      /^ {12}azure\.archive\.ubuntu\.com:80$/m,
      /^ {12}dl\.google\.com:443$/m,
      /^ {12}storage\.googleapis\.com:443$/m,
    ]) {
      assert.equal(endpoint.test(job), installsBrowser, `${jobName} ${String(endpoint)}`);
    }
  }
});

// The Semgrep scan is a gate inside `gates-suite.sh`, and a hosted runner has
// no `semgrep` on PATH: the job that runs the suite has to install the engine
// first. ci.yml did; this workflow, which only runs at release, did not, so
// the first dry run after the gate was added stopped two minutes in.
//
// How it is installed matters here more than anywhere: validate-core is the
// job that builds the tarballs a release publishes. `pipx install semgrep==X`
// pins one package and lets pip choose its seventy dependencies at run time,
// so any of them could run code beside the candidate. The engine is therefore
// installed from a lock that names every package with its hashes.
test('@spec:018-project-integrity-hardening S6 every workflow installs Semgrep from the hash-locked requirements, and release validation does it before its suite', async () => {
  const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');
  const [gate, installer, lock, ciWorkflow, securityWorkflow] = await Promise.all([
    read('../gates/semgrep-scan.sh'),
    read('../gates/install-semgrep.sh'),
    read('../../.semgrep/requirements.txt'),
    read('../../.github/workflows/ci.yml'),
    read('../../.github/workflows/security.yml'),
  ]);
  const pinned = /^SEMGREP_VERSION='([0-9]+\.[0-9]+\.[0-9]+)'$/m.exec(gate);
  assert.ok(pinned, 'semgrep-scan.sh must pin one exact Semgrep version');

  // The lock carries the engine at the version the gate demands, and nothing
  // in it can be fetched without a hash to check it against.
  const entries = lock
    .split('\n')
    .filter((line) => line !== '' && !line.startsWith('#'))
    .join('\n')
    .split(/\n(?! )/u);
  assert.ok(entries.length > 1, 'the lock must list Semgrep and its dependencies');
  assert.equal(
    entries.filter((entry) => entry.startsWith(`semgrep==${pinned[1]} \\`)).length,
    1,
    `the lock must pin semgrep==${pinned[1]} exactly once`,
  );
  for (const entry of entries) {
    assert.match(entry, /^[a-z0-9][a-z0-9._-]*==[^\s;]+( ; [^\\]+)? \\\n/u, entry.slice(0, 80));
    const hashes = entry.split('\n').slice(1);
    assert.ok(hashes.length > 0, `no hash for ${entry.slice(0, 60)}`);
    for (const hash of hashes) {
      assert.match(hash, /^ {4}--hash=sha256:[a-f0-9]{64}( \\)?$/u, hash);
    }
  }

  // The installer refuses anything the lock does not vouch for: no
  // dependency resolution, no source builds, hashes required.
  assert.match(installer, /^lock='\.semgrep\/requirements\.txt'$/m);
  assert.match(
    installer,
    /-m pip install [^\n]*--require-hashes[^\n]*--no-deps[^\n]*--only-binary :all:[^\n]*-r "\$lock"$/m,
  );

  const install = 'run: bash scripts/gates/install-semgrep.sh "$RUNNER_TEMP/semgrep"';
  for (const [name, workflow] of [
    ['ci.yml', ciWorkflow],
    ['security.yml', securityWorkflow],
    ['release.yml', releaseWorkflow],
  ]) {
    assert.ok(workflow.includes(install), `${name} must run "${install}"`);
    assert.doesNotMatch(
      workflow,
      /pipx install|pip install|^\s*(?:run: |- )?uvx /mu,
      `${name} installs a Python package outside the lock`,
    );
  }

  const job = readJob(releaseWorkflow, 'validate-core');
  const installIndex = job.indexOf(install);
  const coreIndex = job.indexOf('run: bash scripts/gates/gates-core.sh');
  assert.notEqual(coreIndex, -1, 'validate-core must run the core gate');
  assert.notEqual(installIndex, -1, 'validate-core must install Semgrep');
  assert.ok(installIndex < coreIndex, 'Semgrep must be installed before the core gate runs');
  // pip downloads the locked files from PyPI, and this job blocks every
  // undeclared host.
  assert.match(job, /^ {12}pypi\.org:443$/m);
  assert.match(job, /^ {12}files\.pythonhosted\.org:443$/m);
});

test('@spec:018-project-integrity-hardening S8 release records its independent packaging result once', async (t) => {
  const validateCore = readJob(releaseWorkflow, 'validate-core');
  const coreGate = 'run: bash scripts/gates/gates-core.sh';
  const candidateBuild = 'node scripts/release/candidate-cli.mjs build';
  const core = await readFile(new URL('../gates/gates-core.sh', import.meta.url), 'utf8');

  assert.equal(occurrenceCount(core, 'run_core_gate packaging pnpm run packaging'), 1);
  assert.match(
    core,
    /if \[ "\$BUILT" = false \]; then\n {4}run_core_gate packaging pnpm run packaging\n {2}fi/u,
  );
  assert.equal(occurrenceCount(validateCore, 'pnpm run packaging'), 1);
  assert.match(
    validateCore,
    /pnpm run packaging \|\| status=red\n +printf 'core\\tpackaging\\t%s\\n' "\$status"/u,
  );
  assert.match(validateCore, /test "\$status" = green/u);
  assert.ok(validateCore.indexOf(coreGate) < validateCore.indexOf(candidateBuild));

  const step = validateCore.split(/^ {6}- /mu).find((text) => text.includes('id: packaging'));
  const [, run] = step.split(/^ {8}run: \|\n/mu);
  const root = await mkdtemp(join(tmpdir(), 'kimen-packaging-evidence-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const [packagingExit, status] of [
    [0, 'green'],
    [1, 'red'],
  ]) {
    const cache = join(root, status);
    const result = spawnSync(
      'bash',
      ['-c', `pnpm() { printf '%s\\n' "$*"; return ${packagingExit}; }\n${run}`],
      {
        encoding: 'utf8',
        env: { ...process.env, KIMEN_CACHE_ROOT: cache },
      },
    );
    assert.equal(result.status, packagingExit, result.stderr);
    assert.equal(result.stdout, 'run packaging\n');
    assert.equal(
      await readFile(join(cache, 'gate-evidence/current-run.tsv'), 'utf8'),
      `core\tpackaging\t${status}\n`,
    );
  }
});

// validate-core runs the core gates and each browser job one shard of the
// browser gate. Each keeps the current-run evidence its gate wrote, and only
// when that gate exited 0: the upload is a later step with no condition.
test('@spec:018-project-integrity-hardening S13 every release gate keeps its own current-run evidence', () => {
  const evidence = '${{ env.KIMEN_CACHE_ROOT }}/gate-evidence/current-run.tsv';
  const kept = [
    ['validate-core', 'run: bash scripts/gates/gates-core.sh', 'name: gate-evidence-core'],
    [
      'browser',
      'run: bash scripts/gates/gates-browser.sh "${{ matrix.engine }}"',
      'name: gate-evidence-browser-${{ matrix.engine }}-${{ matrix.shard }}',
    ],
    [
      'packed-browser',
      'node scripts/release/packed-consumer.mjs',
      'name: gate-evidence-packed-${{ matrix.engine }}',
    ],
  ];
  for (const [jobName, gate, artifact] of kept) {
    const steps = readJob(releaseWorkflow, jobName).split(/^ {6}- /mu);
    const gateStep = steps.findIndex((step) => step.includes(gate));
    const keepStep = steps.findIndex((step) => step.includes(artifact));
    assert.notEqual(gateStep, -1, `${jobName} must run ${gate}`);
    assert.ok(keepStep > gateStep, `${jobName} must keep its evidence after its gate`);
    assert.ok(steps[keepStep].includes(evidence), `${jobName} must keep ${evidence}`);
    const smokeStep = steps.findIndex((step) =>
      /candidate-cli\.mjs smoke|node scripts\/release\/packed-consumer\.mjs/u.test(step),
    );
    if (jobName === 'validate-core') {
      assert.ok(smokeStep > gateStep && keepStep > smokeStep, 'keep Node consumer evidence');
    }
    assert.match(steps[keepStep], /^ {8}uses: actions\/upload-artifact@[a-f0-9]{40} /mu);
    assert.match(steps[keepStep], /^ {10}overwrite: true$/mu);
    assert.doesNotMatch(steps[keepStep], /^ {8}if:/mu, 'evidence is kept only after a green gate');
  }
  const validateCore = readJob(releaseWorkflow, 'validate-core');
  const tarballEvidence = "printf 'core\\trelease-tarballs\\tgreen\\n'";
  assert.ok(
    validateCore.indexOf(tarballEvidence) > validateCore.indexOf('candidate-cli.mjs build'),
  );
  assert.ok(
    validateCore.indexOf(tarballEvidence) < validateCore.indexOf('name: gate-evidence-core'),
  );
  assert.ok(
    validateCore.includes('printf \'core\\trelease-candidate:%s\\tgreen\\n\' "$candidate_sha"'),
  );
  assert.ok(
    readJob(releaseWorkflow, 'packed-browser').includes(
      'printf \'packed-browser\\tpacked-consumer:%s:%s\\tgreen\\n\' "$KIMEN_BROWSER_ENGINE" "$CANDIDATE_SHA256"',
    ),
  );
  // The core job runs the core gates only; the browser gate runs in shards.
  const coreCommands = readJob(releaseWorkflow, 'validate-core')
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('#'))
    .join('\n');
  assert.doesNotMatch(coreCommands, /gates-suite\.sh|gates-browser\.sh|playwright install/u);
});

test('@spec:018-project-integrity-hardening S13 release binds available capability claims to green gate evidence', () => {
  const claims = readJob(releaseWorkflow, 'capability-claims');
  const browser = readJob(releaseWorkflow, 'browser');
  const manifestCheck = 'node scripts/gates/browser-evidence-manifest.mjs check';
  const compose = 'node scripts/release/compose-gate-evidence.mjs';
  const binding = 'node scripts/gates/check-capabilities.mjs';

  // It runs once every core and browser gate has run at the candidate SHA...
  assert.deepEqual(readYamlList(claims, 'needs'), [
    'validate-core',
    'browser',
    'packed-browser',
    'verify-candidate',
  ]);
  assert.match(claims, /ref: \$\{\{ needs\.validate-core\.outputs\.source-sha \}\}/u);
  assert.match(claims, /^ {10}pattern: gate-evidence-\*$/mu);
  assert.match(claims, /^ {4}permissions:\n {6}contents: read$/mu);
  assert.match(browser, /current-run\.tsv\.\*\.json/u);
  assert.ok(claims.includes('browser-evidence-manifest.mjs check "$evidence"'));
  assert.ok(
    claims.indexOf(manifestCheck) >= 0 && claims.indexOf(manifestCheck) < claims.indexOf(compose),
  );
  // ...composes the core job's evidence and every browser shard's...
  assert.equal(occurrenceCount(claims, compose), 1);
  assert.match(claims, /--core "\$evidence\/gate-evidence-core\/current-run\.tsv"/u);
  assert.match(claims, /--output "\$RUNNER_TEMP\/release-gate-evidence\.tsv"/u);
  assert.match(claims, /^ {12}"\$evidence"\/gate-evidence-browser-\*\/current-run\.tsv /mu);
  assert.match(claims, /^ {12}"\$evidence"\/gate-evidence-packed-\*\/current-run\.tsv$/mu);
  // ...and binds the claims to that composed record, failing on any error.
  assert.equal(occurrenceCount(claims, binding), 1);
  assert.equal(occurrenceCount(claims, '--write-evidence'), 1);
  assert.match(claims, /--gate-evidence "\$RUNNER_TEMP\/release-gate-evidence\.tsv"$/mu);
  assert.ok(claims.indexOf(compose) < claims.indexOf(binding));
  assert.ok(claims.indexOf(binding) < claims.indexOf('$GITHUB_STEP_SUMMARY'));
  assert.match(claims, /^ {10}set -euo pipefail$/mu);
});

test('@spec:018-project-integrity-hardening S6 packed consumers and independent verification consume validate-core output', () => {
  assert.deepEqual(readYamlList(readJob(releaseWorkflow, 'packed-browser'), 'needs'), [
    'validate-core',
  ]);
  assert.deepEqual(readYamlList(readJob(releaseWorkflow, 'verify-candidate'), 'needs'), [
    'validate-core',
  ]);
});

// Every engine and every shard is a `browser` job: needing `browser` waits for
// all of them, and any one that fails or is cancelled keeps publish from
// starting.
test('@spec:018-project-integrity-hardening S7 manually dispatching a tag still builds a dry run', () => {
  const core = readJob(releaseWorkflow, 'validate-core');
  const selectionStart = core.indexOf("mode='dry-run'");
  const selection = core.slice(selectionStart, core.indexOf('result=', selectionStart));
  const execute = (event) =>
    spawnSync('bash', ['-c', `git() { :; }; ${selection}\nprintf '%s' "$mode"`], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_REF_TYPE: 'tag',
        GITHUB_REF_NAME: 'v1.2.3',
        GITHUB_EVENT_NAME: event,
      },
    });
  const manual = execute('workflow_dispatch');
  assert.equal(manual.status, 0, manual.stderr);
  assert.equal(manual.stdout, 'dry-run');
  assert.equal(execute('push').stdout, 'release');
});

test('@spec:018-project-integrity-hardening S6 publication needs the complete prerelease evidence set', () => {
  const publish = readJob(releaseWorkflow, 'publish');

  assert.deepEqual(readYamlList(publish, 'needs'), [
    'validate-core',
    'verify-candidate',
    'browser',
    'packed-browser',
    'capability-claims',
  ]);
  assert.doesNotMatch(publish, /always\(\)|failure\(\)|cancelled\(\)|continue-on-error/u);
});

// The nightly schedule is a release dry run on main (docs/releasing.md): it
// runs every validation job and can never publish. GitHub runs a schedule on
// the default branch, never on a tag, so validate-core builds a dry-run
// candidate, and publish, which requires a tag ref besides, never starts. Only
// publish enters the npm environment or holds an OIDC token, and the workflow
// reads no secret, so a scheduled run needs neither.
test('@spec:018-project-integrity-hardening S7 the nightly release dry run validates everything and can never publish', async () => {
  const ciWorkflow = await readFile(
    new URL('../../.github/workflows/ci.yml', import.meta.url),
    'utf8',
  );
  const triggers = /^on:\n((?: {2}.*\n|\n)+?)(?=\S)/mu.exec(releaseWorkflow)?.[1] ?? '';
  const events = [...triggers.matchAll(/^ {2}([a-z_]+):/gmu)].map((match) => match[1]);
  assert.deepEqual(events, ['workflow_dispatch', 'push', 'schedule']);

  // One daily run, an hour or more away from the Chromium nightly in ci.yml.
  const crons = [...triggers.matchAll(/cron: '([^']+)'/gu)].map((match) => match[1]);
  assert.equal(crons.length, 1, 'one nightly schedule');
  assert.match(crons[0], /^\d+ \d+ \* \* \*$/u, 'the schedule runs daily');
  const minuteOfDay = (cron) => {
    const [minute, hour] = cron.split(' ').map(Number);
    return hour * 60 + minute;
  };
  const ciCron = /^ {4}- cron: '([^']+)'/mu.exec(ciWorkflow)?.[1];
  assert.ok(ciCron, 'ci.yml keeps its nightly schedule');
  const gap = Math.abs(minuteOfDay(crons[0]) - minuteOfDay(ciCron));
  assert.ok(Math.min(gap, 24 * 60 - gap) >= 60, 'the dry run is offset from the ci nightly');

  // Release mode is set in one place, and only for a run on a tag.
  const validateCore = readJob(releaseWorkflow, 'validate-core');
  assert.equal(occurrenceCount(validateCore, "mode='release'"), 1);
  assert.match(
    validateCore,
    /^ {10}mode='dry-run'\n {10}tag_arguments=\(\)\n {10}if \[\[ "\$GITHUB_EVENT_NAME" == 'push' && "\$GITHUB_REF_TYPE" == 'tag' \]\]; then\n {12}mode='release'$/mu,
  );

  // Publication needs a tag ref as well as a release manifest...
  const publish = readJob(releaseWorkflow, 'publish');
  assert.match(
    publish,
    /^ {4}if: github\.event_name == 'push' && github\.ref_type == 'tag' && needs\.validate-core\.outputs\.mode == 'release'$/mu,
  );
  assert.match(publish, /^ {4}environment:\n {6}name: npm$/mu);
  // Every validation job stays outside the npm environment and has no OIDC token.
  for (const jobName of [
    'validate-core',
    'browser',
    'packed-browser',
    'verify-candidate',
    'capability-claims',
  ]) {
    assert.doesNotMatch(readJob(releaseWorkflow, jobName), /^ {4}environment:|id-token/mu, jobName);
  }
  for (const jobName of ['packed-browser', 'verify-candidate']) {
    assert.match(
      readJob(releaseWorkflow, jobName),
      /!cancelled\(\) && needs\.validate-core\.outputs\.artifact-id != ''/u,
    );
  }
  assert.doesNotMatch(releaseWorkflow, /\$\{\{\s*secrets\./u, 'release reads no secret');
});

// `npm publish --provenance` signs the statement before it uploads anything:
// it trades the job's OIDC token for a short-lived certificate at Fulcio and
// records the signature in Rekor (the defaults of npm's bundled
// @sigstore/sign). With egress blocked, both hosts have to be declared or the
// first real release fails at its last step, which no dry run ever reaches.
// The list stays exact: the one job that holds publication authority reaches
// nothing it does not need.
test('@spec:018-project-integrity-hardening S6 publication reaches the registry and the two services that sign its provenance, and nothing else', () => {
  const publish = readJob(releaseWorkflow, 'publish');
  assert.match(publish, /npm publish .* --provenance/u);
  assert.match(publish, /^ {10}egress-policy: block$/m);

  const allowlist = /^ {10}allowed-endpoints: >-\n((?: {12}\S+\n)+)/m.exec(publish);
  assert.ok(allowlist, 'publish must declare its allowed endpoints as a folded list');

  assert.deepEqual(
    allowlist[1]
      .split('\n')
      .filter(Boolean)
      .map((line) => line.trim()),
    [
      'api.github.com:443',
      '*.actions.githubusercontent.com:443',
      '*.blob.core.windows.net:443',
      'registry.npmjs.org:443',
      'fulcio.sigstore.dev:443',
      'rekor.sigstore.dev:443',
    ],
  );
});

test('@spec:018-project-integrity-hardening S6 each candidate verifier binds the immutable digest', () => {
  const packed = readJob(releaseWorkflow, 'packed-browser');
  assert.match(
    packed,
    /^ {6}CANDIDATE_SHA256: \$\{\{ needs\.validate-core\.outputs\.candidate-sha256 \}\}$/mu,
  );
  assert.equal(occurrenceCount(packed, '--sha256 "$CANDIDATE_SHA256"'), 2);
  assert.equal(
    occurrenceCount(
      readJob(releaseWorkflow, 'verify-candidate'),
      '--sha256 "${{ needs.validate-core.outputs.candidate-sha256 }}"',
    ),
    1,
  );
});

test('@spec:018-project-integrity-hardening S8 PR and release use the same packed consumer fence', async () => {
  const ci = await readFile(new URL('../../.github/workflows/ci.yml', import.meta.url), 'utf8');
  for (const job of [readJob(ci, 'packed-consumer'), readJob(releaseWorkflow, 'packed-browser')]) {
    assert.equal(occurrenceCount(job, 'node scripts/release/packed-consumer.mjs'), 2);
    assert.doesNotMatch(job, /node scripts\/consumer-contract\.mjs/u);
    assert.equal(occurrenceCount(job, '--cache-dir "$RUNNER_TEMP/consumer-cache"'), 2);
  }
});

test('S7 each release fence expects its canonical packages and checks the installed MCP server', async () => {
  const { releasePackages } = await import('../release/release-plan.mjs');
  const list = (names) => `[${names.map((name) => `"${name}"`).join(', ')}]`;
  const independent = readJob(releaseWorkflow, 'verify-candidate');
  const publish = readJob(releaseWorkflow, 'publish');

  assert.ok(publish.includes(`const expected = ${list([...releasePackages.keys()])};`));
  assert.match(publish, /manifest\.packages\.length !== expected\.length/u);
  assert.match(independent, /node-version: 26/u);
  assert.match(independent, /node scripts\/release\/candidate-cli\.mjs verify/u);
  assert.doesNotMatch(independent, /registry\.npmjs\.org|id-token: write/u);
});

// The publisher re-reads every packed manifest from the exact bytes it is
// about to publish, so a workspace: range that reached a tarball stops the
// release there even though the candidate builder and verifiers refuse it.
test('S7 the publisher refuses a packed manifest whose runtime dependencies carry a workspace range', () => {
  const publish = readJob(releaseWorkflow, 'publish');
  const check =
    'if (["dependencies", "optionalDependencies", "peerDependencies"].some((field) => JSON.stringify(manifest[field] ?? {}).includes("workspace:"))) throw new Error("packed runtime dependencies must not carry workspace: ranges");';

  assert.equal(occurrenceCount(publish, check), 1);
  assert.ok(publish.indexOf(check) < publish.indexOf('npm publish "$package_path"'));
  assert.doesNotMatch(publish, /actions\/checkout|pnpm install|npm (?:ci|install)/u);
});

// A Node consumer failure blocks publication through validate-core, but
// does not take the already validated archive away from the packed browsers.
test('S7 validate-core smokes the immutable candidate used by the independent jobs', () => {
  const validateCore = readJob(releaseWorkflow, 'validate-core');
  const build = 'node scripts/release/candidate-cli.mjs build';
  const smoke = 'node scripts/release/candidate-cli.mjs smoke';
  const upload = 'name: Upload immutable candidate';

  assert.equal(occurrenceCount(validateCore, smoke), 1);
  assert.ok(validateCore.indexOf(build) < validateCore.indexOf(upload));
  assert.ok(validateCore.indexOf(upload) < validateCore.indexOf(smoke));
  assert.match(
    validateCore,
    /^ {10}CANDIDATE_SHA256: \$\{\{ steps\.candidate\.outputs\.candidate-sha256 \}\}$/mu,
  );
  assert.match(validateCore, /--archive "\$RUNNER_TEMP\/release-candidate\/candidate\.tar"/u);
  assert.match(validateCore, /--sha256 "\$CANDIDATE_SHA256"/u);
  assert.match(validateCore, /^ {12}registry\.npmjs\.org:443$/mu);
});

// The publisher's wait, run in bash against an npm that serves the version
// only after a number of calls.
function runRegistryWait(servedAfter, attempts) {
  const publish = readJob(releaseWorkflow, 'publish');
  const body = /^( +)wait_for_registry\(\) \{\n[\s\S]*?^\1\}$/mu.exec(publish);
  assert.ok(body, 'the publisher defines wait_for_registry');
  const script = `${body[0].replaceAll(new RegExp(`^${body[1]}`, 'gmu'), '')}
# npm runs in a command substitution, so the count lives in a file.
counter="$(mktemp)"; echo 0 >"$counter"
npm() { local calls=$(( $(cat "$counter") + 1 )); echo "$calls" >"$counter"; [ "$calls" -ge ${servedAfter} ] && echo sha512-expected; return 0; }
sleep() { :; }
REGISTRY_WAIT_ATTEMPTS=${attempts}
wait_for_registry @kimen/elements@1.2.3 sha512-expected; status=$?
echo "calls=$(cat "$counter") status=$status"; rm -f "$counter"`;
  return spawnSync('bash', ['-c', script], { encoding: 'utf8' });
}

test('@spec:151-release-automation S12 the publisher waits until npm resolves each version', () => {
  const served = runRegistryWait(3, 5);
  assert.match(served.stdout, /npm resolves @kimen\/elements@1\.2\.3/u);
  assert.match(served.stdout, /calls=3 status=0/u);
  const never = runRegistryWait(99, 4);
  assert.match(never.stdout, /calls=4 status=1/u);
  assert.match(never.stderr, /npm does not resolve @kimen\/elements@1\.2\.3/u);
});

test('@spec:151-release-automation S12 each publish waits, and a retry accepts a version still processing', () => {
  const publish = readJob(releaseWorkflow, 'publish');
  assert.match(publish, /^ {4}timeout-minutes: 60$/mu);
  const branch = publish.slice(publish.indexOf("elif grep -q 'E404'"), publish.indexOf('else\n'));
  assert.match(branch, /npm publish "\$package_path"/u);
  assert.match(branch, /cannot publish over\|previously published/u);
  assert.ok(
    branch.indexOf('wait_for_registry "$package_name@$package_version" "$package_integrity"') >
      branch.indexOf('npm publish'),
  );
});
