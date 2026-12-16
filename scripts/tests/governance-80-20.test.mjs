import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { access, lstat, mkdtemp, readFile, readdir, readlink, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const repositoryRoot = new URL('../../', import.meta.url);
const requireFromRoot = createRequire(new URL('package.json', repositoryRoot));
const { parse: parseYaml } = createRequire(requireFromRoot.resolve('nx/package.json'))('yaml');
const readRepositoryFile = (path) => readFile(new URL(path, repositoryRoot), 'utf8');
const isMissing = async (path) => {
  await assert.rejects(access(new URL(path, repositoryRoot)), /ENOENT/u);
};

test('PR quality is one required result without mutation or containment', async () => {
  const [workflow, ruleset] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    readRepositoryFile('.github/rulesets/main.json').then(JSON.parse),
  ]);
  const requiredChecks = ruleset.rules
    .find(({ type }) => type === 'required_status_checks')
    .parameters.required_status_checks.map(({ context }) => context);

  assert.match(workflow, /^ {2}quality:$/mu);
  assert.doesNotMatch(workflow, /^ {2}(?:mutation|containment):$/gmu);
  assert.doesNotMatch(workflow, /KIMEN_MUTATION/u);
  assert.deepEqual(requiredChecks, ['quality']);
});

test('PR Chromium wrapper coverage runs the complete wrapper suite with pinned React 18', async () => {
  const { jobs } = parseYaml(await readRepositoryFile('.github/workflows/ci.yml'));
  const browser = jobs.browser.steps;
  const react18Name = 'React 18 wrapper and hydration coverage';
  const planIndex = browser.findIndex(({ id }) => id === 'plan');
  const installIndex = browser.findIndex(({ name }) => name === 'Install Chromium');
  const stepIndex = browser.findIndex(({ name }) => name === react18Name);
  const gateIndex = browser.findIndex(({ name }) => name === 'Browser quality');

  assert.ok(stepIndex >= 0, 'React 18 must run in the job that produces its shard plan');
  assert.equal(
    jobs.core.steps.some(({ name }) => name === react18Name),
    false,
  );
  assert.ok(
    planIndex >= 0 && planIndex < installIndex && installIndex < stepIndex && stepIndex < gateIndex,
  );
  const step = browser[stepIndex];
  const plan = browser[planIndex];
  assert.match(plan.run, /gates-browser\.sh chromium --plan/u);
  assert.match(plan.run, /"\$GITHUB_OUTPUT"/u);
  const condition = /^contains\(steps\.plan\.outputs\.suites, '([^']+)'\)$/u.exec(step.if);
  assert.ok(condition, 'schedule the test from the browser plan in the current job');

  const scheduledShards = [1, 2, 3, 4].filter((shard) => {
    const output = execFileSync('bash', ['scripts/gates/gates-browser.sh', 'chromium', '--plan'], {
      cwd: repositoryRoot,
      encoding: 'utf8',
      env: { ...process.env, KIMEN_GATE_SCOPE: 'full', KIMEN_BROWSER_SHARD: `${shard}/4` },
    });
    return output.trim().slice('suites='.length).split(',').includes(condition[1]);
  });
  assert.deepEqual(scheduledShards, [4]);
  assert.match(step.run, /pnpm exec nx run @kimen\/react:build/u);
  assert.match(step.run, /react@18\.3\.1 react-dom@18\.3\.1/u);
  assert.equal(browser.filter(({ name }) => name?.startsWith('React 18')).length, 1);
  assert.match(step.run, /export KIMEN_REACT_TEST_PEER_ROOT="\$react_fixture"/u);
  assert.match(step.run, /^pnpm --filter @kimen\/react run test-browser-wrapper$/mu);
  assert.match(browser[gateIndex].if, /steps\.react18\.outcome == 'failure'/u);
});

// The complete suite runs as parallel jobs, and `quality` is the result that
// the ruleset requires. It has to be green only when every part is, and the
// parts together have to be exactly `gates-suite.sh`: the core gates, and the
// Chromium browser gate split into shards that cover its files once each.
test('the required result is green only when every job and shard succeeds', async () => {
  const [workflow, suite] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    readRepositoryFile('scripts/gates/gates-suite.sh'),
  ]);
  const job = (name) => {
    const heading = [...workflow.matchAll(/^ {2}([\w-]+):$/gmu)].find(([, key]) => key === name);
    assert.ok(heading, `ci.yml must declare jobs.${name}`);
    const rest = workflow.slice(heading.index + 1);
    const end = rest.search(/^ {2}\S[^\n]*:$/mu);
    return end === -1 ? rest : rest.slice(0, end);
  };

  assert.deepEqual(
    [...suite.matchAll(/^run_gate (\S+) (.+)$/gmu)].map((match) => match[2]),
    [
      'bash scripts/gates/gates-core.sh',
      'bash scripts/gates/gates-tarballs.sh',
      'bash scripts/gates/gates-browser.sh chromium',
    ],
  );
  assert.match(job('core'), /^ {10}bash scripts\/gates\/gates-tarballs\.sh /mu);
  const { jobs } = parseYaml(workflow);
  const producer = jobs['core-build'].steps;
  const build = producer.findIndex(({ id }) => id === 'build');
  const handoff = producer.findIndex(
    ({ run }) => run === 'bash scripts/gates/prepare-ci-build-artifact.sh',
  );
  const upload = producer.findIndex(({ id }) => id === 'build-upload');
  assert.ok(build >= 0 && handoff > build && upload > handoff);
  assert.equal(
    producer[handoff].if,
    "steps.scope.outputs.scope == 'full' || steps.scope.outputs.scope == 'affected'",
  );
  const groups = jobs['core-gates'];
  assert.deepEqual(groups.strategy.matrix.group, ['static', 'budgets', 'infra', 'test']);
  assert.equal(groups.strategy['fail-fast'], false);
  assert.equal(groups.needs, 'core-build');
  assert.match(
    groups.steps.find(({ name }) => name === 'Run the core gate group').run,
    /bash scripts\/gates\/gates-core\.sh --built --group "\$\{\{ matrix\.group \}\}"/u,
  );
  const browser = job('browser');
  assert.match(browser, /^ {8}run: bash scripts\/gates\/gates-browser\.sh chromium$/mu);
  const shards = /^ {8}shard: \[([^\]]+)\]$/mu.exec(browser)?.[1].split(',').map(Number);
  const count = Number(
    /KIMEN_BROWSER_SHARD: \$\{\{ matrix\.shard \}\}\/(\d+)$/mu.exec(browser)?.[1],
  );
  assert.ok(count > 0, 'the browser job must pass its shard as <index>/<count>');
  assert.deepEqual(
    shards,
    Array.from({ length: count }, (_, index) => index + 1),
  );
  assert.match(browser, /^ {6}fail-fast: false$/mu);

  // The required result waits for every job, also when one fails, and passes only
  // when each succeeded.
  const { quality, ...requiredJobs } = jobs;
  assert.deepEqual(quality.needs.toSorted(), Object.keys(requiredJobs).sort());
  assert.equal(quality.if, 'always()');
  const verdict = quality.steps.find(({ name }) => name === 'Every part of the suite passed');
  const success = Object.fromEntries(Object.keys(verdict.env).map((key) => [key, 'success']));
  const evaluate = (env) => execFileSync('bash', ['-e', '-c', verdict.run], { env });
  assert.doesNotThrow(() => evaluate(success));
  for (const id of quality.needs) {
    const key = Object.keys(verdict.env).find(
      (key) => verdict.env[key] === `\${{ needs.${id}.result }}`,
    );
    assert.ok(key, id);
    for (const result of ['failure', 'cancelled', 'skipped']) {
      assert.throws(() => evaluate({ ...success, [key]: result }), { status: 1 });
    }
  }
});

test('@spec:018 S2 quality fails if an individual matrix leg does not complete', async () => {
  const { jobs } = parseYaml(await readRepositoryFile('.github/workflows/ci.yml'));
  const verdict = jobs.quality.steps.find(({ name }) => name === 'Every part of the suite passed');
  const success = Object.fromEntries(Object.keys(verdict.env).map((key) => [key, 'success']));
  const evaluate = (env) => execFileSync('bash', ['-e', '-c', verdict.run], { env });
  assert.doesNotThrow(() => evaluate(success));

  const legs = [
    ['core-build', 'build-result'],
    ...jobs['core-gates'].strategy.matrix.group.map((group) => ['core-gates', group]),
    ...jobs.browser.strategy.matrix.shard.map((shard) => ['browser', `shard-${shard}`]),
  ];
  for (const [job, output] of legs) {
    const key = Object.keys(verdict.env).find(
      (key) => verdict.env[key] === `\${{ needs.${job}.outputs.${output} }}`,
    );
    assert.ok(key, `${job} ${output} must report its own result to quality`);
    assert.match(jobs[job].outputs[output], /job\.status == 'success'/u);
    // Keep the matrix's job-level result green. Its individual leg may have
    // skipped the gate, been cancelled, or never emitted an output.
    for (const result of ['skipped', 'cancelled', 'failure', '']) {
      assert.throws(() => evaluate({ ...success, [key]: result }), { status: 1 });
    }
    const missing = { ...success };
    Reflect.deleteProperty(missing, key);
    assert.throws(() => evaluate(missing), { status: 1 });
  }
});

test('browser completion only accepts a run gate or an explicitly empty plan', async (t) => {
  const { jobs } = parseYaml(await readRepositoryFile('.github/workflows/ci.yml'));
  const complete = jobs.browser.steps.find(({ id }) => id === 'complete');
  assert.ok(complete, 'the browser job must confirm that its scheduled gate ran');
  const directory = await mkdtemp(join(tmpdir(), 'kimen-ci-browser-completion-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'output');
  const evaluate = (env) =>
    execFileSync('bash', ['-e', '-c', `: >"$GITHUB_OUTPUT"\n${complete.run}cat "$GITHUB_OUTPUT"`], {
      env: { GITHUB_OUTPUT: output, ...env },
    }).toString();
  const full = { SCOPE: 'full', PLAN_OUTCOME: 'success', SUITES: 'elements' };
  assert.match(evaluate({ ...full, GATE_OUTCOME: 'success' }), /result=success/u);
  for (const GATE_OUTCOME of ['skipped', 'cancelled', '']) {
    assert.throws(() => evaluate({ ...full, GATE_OUTCOME }), { status: 1 });
  }
  assert.throws(() => evaluate({ ...full, SUITES: '', GATE_OUTCOME: 'skipped' }), { status: 1 });
  assert.throws(
    () => evaluate({ ...full, SCOPE: 'affected', PLAN_OUTCOME: 'skipped', SUITES: '' }),
    { status: 1 },
  );
  assert.match(
    evaluate({ ...full, SCOPE: 'affected', SUITES: '', GATE_OUTCOME: 'skipped' }),
    /result=success/u,
  );
  assert.match(evaluate({ SCOPE: 'workflows' }), /result=success/u);
});

test('dependency-only PRs keep one required result and run affected quality', async () => {
  const [workflow, dependencyGate, nx, classifier] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    readRepositoryFile('scripts/gates/gates-dependencies.sh'),
    readRepositoryFile('nx.json').then(JSON.parse),
    readRepositoryFile('scripts/gates/classify-ci-scope.mjs'),
  ]);

  assert.match(workflow, /fetch-depth:\s*0/u);
  assert.match(classifier, /'merge-base'/u);
  assert.match(workflow, /classify-ci-scope\.mjs --github-event/u);
  assert.match(workflow, /gates-dependencies\.sh/u);
  assert.match(workflow, /steps\.scope\.outputs\.scope == 'full'/u);
  assert.match(workflow, /needs\.core-build\.outputs\.scope == 'dependencies'/u);
  assert.match(workflow, /needs\.core-build\.outputs\.scope == 'sandbox'/u);
  assert.match(workflow, /needs\.core-build\.outputs\.scope == 'workflows'/u);
  assert.match(dependencyGate, /nx run-many -t build/u);
  assert.match(dependencyGate, /nx affected -t test/u);
  assert.match(dependencyGate, /nx affected -t size/u);
  assert.doesNotMatch(dependencyGate, /semgrep-scan/u);
  assert.match(dependencyGate, /dependency-browser-impact\.mjs/u);
  assert.match(dependencyGate, /gates-browser\.sh chromium/u);
  assert.match(workflow, /steps\.browser-impact\.outputs\.needed == 'true'/u);
  assert.match(
    workflow,
    /Install Chromium\n[\s\S]*?name: Allow sandboxed Chromium for MCP export\n\s+if: runner\.os == 'Linux' && steps\.browser-impact\.outputs\.needed == 'true'\n\s+run: bash scripts\/gates\/allow-chromium-userns\.sh[\s\S]*?name: Affected dependency quality/u,
  );
  assert.equal(nx.pluginsConfig?.['@nx/js']?.projectsAffectedByDependencyUpdates, 'auto');
});

test('core groups explicitly succeed for maintenance scopes and reject a missing build', async () => {
  const { jobs } = parseYaml(await readRepositoryFile('.github/workflows/ci.yml'));
  const { steps } = jobs['core-gates'];
  const guard = steps.find(({ name }) => name === 'Check group scope');
  const run = guard.run.replaceAll('${{ matrix.group }}', 'test');
  const evaluate = (SCOPE, BUILD_ARTIFACT_ID = '') =>
    execFileSync('bash', ['-e', '-c', run], { env: { SCOPE, BUILD_ARTIFACT_ID } }).toString();
  for (const scope of ['dependencies', 'workflows', 'sandbox']) {
    assert.match(evaluate(scope), /has no gates/u);
  }
  for (const scope of ['full', 'affected']) {
    assert.doesNotThrow(() => evaluate(scope, '123'));
    assert.throws(() => evaluate(scope), { status: 1 });
  }
  assert.throws(() => evaluate(''), { status: 1 });
});

// The expensive suite runs at most once per merge: on the pull request for
// feedback and in the merge queue, which tests the exact tree that lands. A
// push to main is not tested again; the nightly run on main (and a manual
// dispatch) runs the complete suite as the safety net for anything the Nx
// graph does not model, and a failure there fails that run.
test('ci runs on pull requests, the merge queue, nightly and on demand, never on push', async () => {
  const workflow = await readRepositoryFile('.github/workflows/ci.yml');
  const triggers = /^on:\n((?: {2}.*\n|\n)+?)(?=\S)/mu.exec(workflow)?.[1] ?? '';
  const events = [...triggers.matchAll(/^ {2}([a-z_]+):/gmu)].map((match) => match[1]);

  assert.deepEqual(events, ['pull_request', 'merge_group', 'schedule', 'workflow_dispatch']);
  assert.equal((triggers.match(/cron:/gu) ?? []).length, 1, 'one nightly schedule');
  assert.match(triggers, /cron: '\d+ \d+ \* \* \*'/u, 'the schedule runs daily');
  assert.doesNotMatch(triggers, /^ {2}push:/mu);
});

// Every event is classified by one script, and the scope it writes is checked
// before any step depends on it: a scope the workflow does not know would
// skip every step of a part, and an empty part passes.
test('one classifier scopes every event and the nightly run is always complete', async () => {
  const [workflow, classifier] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    import('../gates/classify-ci-scope.mjs'),
  ]);
  const classify = 'run: |\n          node scripts/gates/classify-ci-scope.mjs --github-event';
  assert.equal(workflow.split(classify).length - 1, 2, 'core-build and browser each classify');
  assert.equal(
    (
      workflow.match(/grep -Eqx 'scope=\(full\|affected\|dependencies\|workflows\|sandbox\)'/gu) ??
      []
    ).length,
    2,
  );
  assert.doesNotMatch(workflow, /github\.event_name/u);
  for (const event of ['schedule', 'workflow_dispatch']) {
    assert.deepEqual(
      classifier.classifyGithubEvent({ environment: { GITHUB_EVENT_NAME: event } }),
      { scope: 'full' },
    );
  }
});

// The founder's list (2026-11-20): changes to shared infrastructure run the
// complete suite on every event, in the queue included.
test('shared infrastructure always runs the complete suite', async () => {
  const { classifyChangedFiles } = await import('../gates/classify-ci-scope.mjs');
  for (const file of [
    'package.json',
    'pnpm-lock.yaml',
    'nx.json',
    'tsconfig.base.json',
    'eslint.config.mjs',
    'scripts/gates/gates-core.sh',
    'scripts/lib/public-api.mjs',
    '.github/workflows/ci.yml',
  ]) {
    const change = ['packages/elements/src/components/ki-card/ki-card.tsx', file];
    assert.equal(classifyChangedFiles(change), 'full', file);
    assert.equal(classifyChangedFiles(change, { event: 'merge_group' }), 'full', file);
    assert.equal(classifyChangedFiles([file], { event: 'merge_group' }), 'full', file);
  }
});

// The affected scope is opt-in: CI exports it from select-affected.mjs only
// for a change the classifier scoped as `affected`, and only through the
// environment. gates-suite.sh with no arguments, the release and the nightly
// run never set it, so they stay the complete suite.
test('the affected scope is opt-in and only CI opts in', async () => {
  const [workflow, release, suite] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    readRepositoryFile('.github/workflows/release.yml'),
    readRepositoryFile('scripts/gates/gates-suite.sh'),
  ]);
  const select =
    'node scripts/gates/select-affected.mjs --base "$KIMEN_BASE_SHA" --head "$KIMEN_HEAD_SHA" >"$RUNNER_TEMP/affected.env"';

  assert.equal(
    workflow.split(select).length - 1,
    3,
    'core-build, core-gates and browser each select',
  );
  for (const block of workflow.split('- name: Select the affected projects').slice(1)) {
    assert.match(
      block,
      /^\s+if: (?:needs\.core-build|steps\.scope)\.outputs\.scope == 'affected'$/mu,
    );
    assert.match(block, /cat "\$RUNNER_TEMP\/affected\.env" >>"\$GITHUB_ENV"/u);
  }
  // Only the selection's own output sets them; no step assigns them itself.
  assert.doesNotMatch(workflow, /KIMEN_(?:GATE_SCOPE|AFFECTED_[A-Z_]+)\s*[:=]/u);
  assert.doesNotMatch(release, /KIMEN_GATE_SCOPE|KIMEN_AFFECTED_|select-affected/u);
  assert.doesNotMatch(suite, /^\s*(?:export )?KIMEN_GATE_SCOPE=/mu);
});

// In the affected scope a browser shard runs the suites the gate plans for it
// and nothing else; with none it finishes green without preparing a browser.
test('browser shards prepare a browser only for planned suites', async () => {
  const workflow = await readRepositoryFile('.github/workflows/ci.yml');
  const start = workflow.indexOf('\n  browser:\n');
  const browser = workflow.slice(start, workflow.indexOf('\n  quality:\n'));

  assert.match(
    browser,
    /bash scripts\/gates\/gates-browser\.sh chromium --plan >"\$RUNNER_TEMP\/plan\.out"/u,
  );
  assert.match(
    browser,
    /Install Chromium\n[\s\S]*?name: Allow sandboxed Chromium for MCP export\n\s+if: runner\.os == 'Linux' && contains\(steps\.plan\.outputs\.suites, 'mcp-server'\)\n\s+run: bash scripts\/gates\/allow-chromium-userns\.sh[\s\S]*?name: Browser quality/u,
  );
  for (const step of [
    'Resolve the pinned Playwright version',
    'Restore the Chromium build of this Playwright',
    'Install Chromium',
  ]) {
    const block = browser.slice(browser.indexOf(`- name: ${step}`));
    assert.match(
      block.slice(0, block.indexOf('\n      - ', 1)),
      /^ {8}if: steps\.plan\.outputs\.suites != ''$/mu,
      step,
    );
  }
  // Cancellation is the only job-level guard. A shard with no planned
  // suites must still complete so quality sees an outcome.
  for (const name of ['core-build', 'browser']) {
    const job = workflow.slice(workflow.indexOf(`\n  ${name}:\n`) + 1);
    const header = job.slice(0, job.indexOf('    steps:'));
    assert.deepEqual(header.match(/^ {4}if: .+$/gmu), ['    if: ${{ !cancelled() }}'], name);
  }
});

test('infra checks execute installed tools without re-entering pnpm', async () => {
  const checks = await Promise.all([
    readRepositoryFile('scripts/tests/config-typecheck.test.mjs'),
    readRepositoryFile('scripts/tests/eslint-cache-ignore.test.mjs'),
  ]);

  for (const source of checks) {
    assert.doesNotMatch(source, /spawnSync\(['"]pnpm['"]/u);
    assert.match(source, /spawnSync\(\s*process\.execPath/u);
  }
});

test('mutation runs on two dedicated cadences and never on pull requests or pushes', async () => {
  const workflow = await readRepositoryFile('.github/workflows/mutation.yml');

  assert.match(workflow, /^ {2}schedule:$/mu);
  // Exactly two crons: the daily changed-core pass plus the weekly (Sunday)
  // slice of the full-elements mutation and the coverage floors. Expensive feedback stays on
  // dedicated schedules — the PR pipeline keeps one required result (Art. III).
  assert.equal((workflow.match(/cron:/gu) ?? []).length, 2);
  assert.match(workflow, /--before='24 hours ago'/u);
  assert.match(workflow, /run-mutation\.sh --scope full-elements/u);
  assert.match(workflow, /test:coverage/u);
  assert.match(workflow, /upload-artifact@[a-f0-9]{40}/u);
  assert.doesNotMatch(workflow, /^ {2}(?:pull_request|push):/gmu);
  // A run by hand checks a change to these jobs before their schedule comes
  // round (allowed by the founder on 2026-12-16). Each job still selects one
  // cadence, scheduled or chosen.
  assert.match(workflow, /^ {2}workflow_dispatch:/mu);
  assert.equal(
    (
      workflow.match(
        /^ {4}if: github\.event\.schedule == '[^']+' \|\| inputs\.cadence == '(?:daily|weekly)'$/gmu,
      ) ?? []
    ).length,
    3,
  );
});

test('sandbox containment runs only when its own surface changes', async () => {
  const workflow = await readRepositoryFile('.github/workflows/containment.yml');

  assert.match(workflow, /^ {2}pull_request:[\s\S]*?paths:[\s\S]*?sandbox\/\*\*/mu);
  assert.match(workflow, /^ {2}push:[\s\S]*?paths:[\s\S]*?sandbox\/\*\*/mu);
});

test('renovate config is validated by Renovate, only when that surface changes', async () => {
  const [workflow, gate, core] = await Promise.all([
    readRepositoryFile('.github/workflows/renovate-config.yml'),
    readRepositoryFile('scripts/gates/check-renovate-config.sh'),
    readRepositoryFile('scripts/gates/gates-core.sh'),
  ]);

  assert.match(workflow, /^ {2}pull_request:[\s\S]*?paths:[\s\S]*?renovate\.json/mu);
  assert.match(workflow, /^ {2}push:[\s\S]*?paths:[\s\S]*?renovate\.json/mu);

  // Out of the one required result on purpose: this surface changes a few
  // times a year, and the validator arrives as a large npx download that every
  // other pull request would pay for nothing.
  assert.doesNotMatch(core, /check-renovate-config/u);

  // Pinned, never `@latest` — the verdict has to be a function of the tree
  // (Art. X). Safe for this class: the config Renovate rejected is refused
  // with the identical message by validators several majors older, so schema
  // checking does not drift the way a rule registry does.
  assert.match(gate, /^RENOVATE_VERSION='\d+\.\d+\.\d+'$/mu);
  assert.doesNotMatch(gate, /renovate@latest/u);
});

test('containment build allows the npm registry used by its Dockerfile', async () => {
  const [workflow, dockerfile] = await Promise.all([
    readRepositoryFile('.github/workflows/containment.yml'),
    readRepositoryFile('sandbox/Dockerfile'),
  ]);

  assert.match(dockerfile, /^RUN npm ci\b/mu);
  assert.match(workflow, /^ {12}registry\.npmjs\.org:443$/mu);
});

test('ordinary gates never run approval hashes, mutation or containment', async () => {
  const [core, suite] = await Promise.all([
    readRepositoryFile('scripts/gates/gates-core.sh'),
    readRepositoryFile('scripts/gates/gates-suite.sh'),
  ]);

  assert.doesNotMatch(core, /check-approvals|test:mutation|test:sandbox/u);
  assert.doesNotMatch(suite, /mutation|containment/u);
  assert.match(suite, /gates-browser\.sh chromium/u);
});

test('spec approval uses founder judgment without repository hash markers', async () => {
  const specDirectories = (
    await readdir(new URL('specs/', repositoryRoot), {
      withFileTypes: true,
    })
  ).filter((entry) => entry.isDirectory());
  const approvalMarkers = await Promise.all(
    specDirectories.map(async ({ name }) => {
      try {
        await access(new URL(`specs/${name}/.approved`, repositoryRoot));
        return name;
      } catch {
        return null;
      }
    }),
  );

  assert.deepEqual(approvalMarkers.filter(Boolean), []);
  await Promise.all([
    isMissing('scripts/gates/check-approvals.sh'),
    isMissing('scripts/gates/record-approval.sh'),
    isMissing('scripts/gates/migrate-approvals.sh'),
  ]);
});

test('clean-context review is optional and has no custom Check Run machinery', async () => {
  const skill = await readRepositoryFile('.agents/skills/requesting-code-review/SKILL.md');

  assert.match(skill, /optional/iu);
  assert.match(skill, /one pass|single pass/iu);
  assert.doesNotMatch(skill, /packet-manifest|attestation|Check Run|round 2/iu);
  await Promise.all([
    isMissing('.github/workflows/review-evidence.yml'),
    isMissing('.github/scripts/review-evidence.cjs'),
    isMissing('.github/scripts/review-evidence.test.cjs'),
    isMissing('.agents/skills/requesting-code-review/scripts/review-package.sh'),
  ]);
});

test('agent skills are vendor-neutral with a Claude compatibility symlink', async () => {
  const compatibility = new URL('.claude/skills', repositoryRoot);

  assert.equal((await lstat(compatibility)).isSymbolicLink(), true);
  assert.equal(await readlink(compatibility), '../.agents/skills');
  await access(new URL('.agents/skills/frontend-qa/SKILL.md', repositoryRoot));
});

test('security scans are scheduled and dependency review is path-scoped', async () => {
  const [codeql, security, dependencies] = await Promise.all([
    readRepositoryFile('.github/workflows/codeql.yml'),
    readRepositoryFile('.github/workflows/security.yml'),
    readRepositoryFile('.github/workflows/dependency-review.yml'),
  ]);

  assert.doesNotMatch(codeql, /^ {2}pull_request:/gmu);
  assert.doesNotMatch(security, /^ {2}pull_request:/gmu);
  assert.match(dependencies, /^ {2}pull_request:[\s\S]*?paths:[\s\S]*?pnpm-lock\.yaml/mu);
});

test('SAST blocks inside the one required result on pinned rules, and explores on a schedule', async () => {
  const [ci, security, gate, core, engineLock] = await Promise.all([
    readRepositoryFile('.github/workflows/ci.yml'),
    readRepositoryFile('.github/workflows/security.yml'),
    readRepositoryFile('scripts/gates/semgrep-scan.sh'),
    readRepositoryFile('scripts/gates/gates-core.sh'),
    readRepositoryFile('.semgrep/requirements.txt'),
  ]);

  // The scan is a gate in the suite, not a workflow step: `gates-suite.sh` is
  // what contributors run for local readiness, and a suite that omits a gate
  // CI enforces reports green for changes CI rejects. CI only installs the
  // engine.
  assert.match(core, /run_core_gate semgrep bash scripts\/gates\/semgrep-scan\.sh/u);
  assert.doesNotMatch(ci, /run: bash scripts\/gates\/semgrep-scan\.sh/u);
  assert.match(ci, /run: bash scripts\/gates\/install-semgrep\.sh /u);

  // The required result scans the ruleset pinned in-tree, so its verdict is a
  // function of the tree alone: `p/default` resolves server-side, and an
  // upstream rule change must not redden a pull request that changed nothing.
  assert.match(gate, /--config \.semgrep\//u);
  await access(new URL('.semgrep/p-default.vendored.yml', repositoryRoot));

  // ...and the scheduled scan keeps the live registry. The pinned set blocks;
  // the live set explores, and is how the pinned one finds out it is behind.
  assert.match(security, /--config p\/default/u);
  assert.doesNotMatch(security, /semgrep-scan\.sh/u);

  // Both scans skip the ruleset itself. Rule files carry code patterns as
  // data and other rules match them, so a scan that reads `.semgrep/` as
  // source fails on its own configuration.
  assert.match(gate, /--exclude \.semgrep/u);
  assert.match(security, /--exclude \.semgrep/u);

  // The engine version is part of the pin: a different Semgrep on PATH can
  // evaluate the same rules differently, so the gate must not simply take it.
  assert.match(gate, /installed_version|--version/u);

  // One engine version across its two anchors: the gate that demands it and
  // the hash-locked requirements the workflows install from. The workflows
  // name no version of their own, so there is nothing in them to drift; a
  // drifted engine reports on different rules than the gate it is meant to
  // predict.
  const pinned = (source) => /semgrep(?:_VERSION=['"]|[=@]=?)(\d+\.\d+\.\d+)/iu.exec(source)?.[1];
  assert.equal(pinned(engineLock), pinned(gate));
  assert.match(pinned(gate) ?? '', /^\d+\.\d+\.\d+$/u);
  assert.equal(pinned(ci), undefined);
  assert.equal(pinned(security), undefined);
  assert.match(security, /run: bash scripts\/gates\/install-semgrep\.sh /u);
});

// The gate scans a ruleset pinned in-tree and needs no network, but Semgrep
// asks semgrep.dev for its latest release on every `--version` and at the end
// of every scan. The required check blocks that host, and each question hung
// about 100 seconds before giving up: three of them were a third of a CI run.
test('the SAST gate never asks semgrep.dev for a version, when installed or when scanning', async () => {
  const [gate, installer] = await Promise.all([
    readRepositoryFile('scripts/gates/semgrep-scan.sh'),
    readRepositoryFile('scripts/gates/install-semgrep.sh'),
  ]);

  const exported = gate.indexOf('export SEMGREP_ENABLE_VERSION_CHECK=0');
  assert.notEqual(exported, -1, 'semgrep-scan.sh must disable the version check');
  assert.ok(
    exported < gate.indexOf('installed_version()'),
    'the version check is disabled before the first semgrep invocation',
  );
  for (const line of installer.split('\n').filter((entry) => /semgrep" --version/u.test(entry))) {
    assert.match(line, /SEMGREP_ENABLE_VERSION_CHECK=0 "\$target\/bin\/semgrep" --version/u, line);
  }
  assert.match(installer, /SEMGREP_ENABLE_VERSION_CHECK=0 /u);
});
