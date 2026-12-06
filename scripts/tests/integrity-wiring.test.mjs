import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { classifyChangedFiles } from '../gates/classify-ci-scope.mjs';
import { releasePackages } from '../release/release-plan.mjs';

const read = (path) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');

test('fast core includes packaging and keeps scheduled work separate', async () => {
  const core = await read('scripts/gates/gates-core.sh');
  const required = [
    'run_core_gate workflows pnpm run check:workflows',
    'run_core_gate agent-skills agent_skills',
    'run_core_gate format pnpm run format:check',
    'run_core_gate build pnpm exec nx run-many -t build',
    'run_core_gate public-api pnpm run check:api',
    'run_core_gate packaging pnpm run packaging',
    'run_core_gate token-contract pnpm run check:tokens',
    'run_core_gate lint pnpm run lint',
    'run_core_gate typecheck pnpm run typecheck',
    'run_core_gate budgets pnpm exec nx run-many -t size',
    'run_core_gate test pnpm exec nx run-many -t test',
  ];
  for (const marker of required) assert.match(core, new RegExp(marker.replaceAll('/', '\\/')));
  assert.doesNotMatch(core, /test:mutation|test:sandbox|test:consumer-contract:isolated/u);
});

test('consolidated suite adds Chromium exactly once', async () => {
  const suite = await read('scripts/gates/gates-suite.sh');
  assert.match(suite, /run_gate core bash scripts\/gates\/gates-core\.sh/u);
  assert.match(suite, /run_gate test-browser bash scripts\/gates\/gates-browser\.sh chromium/u);
  assert.match(suite, /QUALITY GATES GREEN/u);
  assert.doesNotMatch(suite, /mutation|containment|review-evidence|capabilities-current-run/iu);
});

function workflowJob(source, id) {
  const block = source.split(/^ {2}(?=[\w-]+:\n)/mu).find((part) => part.startsWith(`${id}:\n`));
  assert.ok(block, `missing job ${id}`);
  return block;
}

function workflowStep(job, id) {
  const step = job.split(/^ {6}- /mu).find((part) => part.includes(`\n        id: ${id}\n`));
  assert.ok(step, `missing step ${id}`);
  return step;
}

for (const [file, scope] of [
  ['.github/workflows/ci.yml', 'workflows'],
  ['sandbox/package-lock.json', 'sandbox'],
]) {
  test(`S8 a PR changing only ${file} requests the Native build packaging needs on a clean checkout`, async () => {
    const classified = classifyChangedFiles([file], { event: 'pull_request' });
    assert.equal(classified, scope);
    const core = workflowJob(await read('.github/workflows/ci.yml'), 'core');
    const [, build] = workflowStep(core, 'build').split('\n        run: |\n');
    assert.ok(build, 'CI build step must have a shell body');
    // Capture the Nx targets from the real build step. Local dist files cannot
    // satisfy the assertion because the clean runner must get them from Nx.
    const result = spawnSync('bash', ['-ec', `pnpm() { printf '%s\\n' "$@"; }\n${build}`], {
      cwd: new URL('../../', import.meta.url),
      encoding: 'utf8',
      env: { ...process.env, SCOPE: classified },
    });
    assert.equal(result.status, 0, result.stderr);
    const args = result.stdout.trim().split('\n');
    assert.deepEqual(args.slice(0, 5), ['exec', 'nx', 'run-many', '-t', 'build']);
    const selected = args.find((argument) => argument.startsWith('--projects='));
    assert.ok(selected);
    const projects = selected.slice('--projects='.length).split(',');
    for (const project of [...releasePackages.keys(), '@kimen/react-native']) {
      assert.ok(projects.includes(project), `${scope} build omitted ${project}`);
    }
  });
}

test('S8 rerunning a core job after Node smoke fails can upload a new candidate', async () => {
  for (const [file, coreId, uploadId] of [
    ['ci', 'core', 'candidate-upload'],
    ['release', 'validate-core', 'upload'],
  ]) {
    const core = workflowJob(await read(`.github/workflows/${file}.yml`), coreId);
    const upload = workflowStep(core, uploadId);
    const smoke = workflowStep(core, 'candidate-smoke');
    assert.ok(core.indexOf(upload) < core.indexOf(smoke));
    const artifactName = /^ {10}name: (.+)$/mu.exec(upload)?.[1];
    assert.ok(artifactName);
    const retained = new Map();
    for (const [attempt, smokeResult] of [
      [1, 'failure'],
      [2, 'success'],
    ]) {
      const name = artifactName.replaceAll('${{ github.run_attempt }}', String(attempt));
      assert.ok(!retained.has(name), `${file} candidate upload collided on attempt ${attempt}`);
      retained.set(name, { attempt, smokeResult });
    }
    assert.deepEqual(
      [...retained.values()],
      [
        { attempt: 1, smokeResult: 'failure' },
        { attempt: 2, smokeResult: 'success' },
      ],
    );
  }
});

test('S8 both workflows schedule each tarball step from its own input after unrelated failures', async () => {
  for (const [file, coreId, uploadId, packedId, artifact] of [
    ['ci', 'core', 'candidate-upload', 'packed-consumer', 'candidate-artifact-id'],
    ['release', 'validate-core', 'upload', 'packed-browser', 'artifact-id'],
  ]) {
    const workflow = await read(`.github/workflows/${file}.yml`);
    const core = workflowJob(workflow, coreId);
    const build = workflowStep(core, 'build');
    const packaging = workflowStep(core, 'packaging');
    const candidate = workflowStep(core, 'candidate');
    const smoke = workflowStep(core, 'candidate-smoke');
    const upload = workflowStep(core, uploadId);
    const packed = workflowJob(workflow, packedId);

    assert.match(build, /pnpm exec nx run-many -t build/u);
    assert.match(packaging, /pnpm run packaging/u);
    assert.ok(core.indexOf(build) < core.indexOf(packaging));
    assert.ok(core.indexOf(build) < core.indexOf(candidate));
    assert.ok(core.indexOf(upload) < core.indexOf(smoke));

    // The failed lint/publint case disables implicit success(). Require the
    // status function and exactly one input dependency from YAML.
    for (const [step, prerequisite] of [
      [packaging, 'build'],
      [candidate, 'build'],
      [upload, 'candidate'],
      [smoke, 'candidate'],
    ]) {
      const condition = /^ {8}if: (.+)$/mu.exec(step)?.[1];
      assert.equal(
        condition,
        '${{ !cancelled() && steps.' + prerequisite + ".outcome == 'success' }}",
      );
      const input = /steps\.(\w+)\.outcome/u.exec(condition)?.[1];
      const shouldRun = (outcomes, cancelled = false) =>
        !cancelled && outcomes[input] === 'success';
      assert.equal(
        shouldRun({
          [prerequisite]: 'success',
          lint: 'failure',
          semgrep: 'failure',
          format: 'failure',
        }),
        true,
      );
      assert.equal(shouldRun({ [prerequisite]: 'failure' }), false);
      assert.equal(shouldRun({ [prerequisite]: 'success' }, true), false);
    }

    assert.match(
      core,
      /candidate-sha256: \$\{\{ steps\.candidate\.outputs\.candidate-sha256 \}\}/u,
    );
    assert.ok(
      packed.includes(
        'if: ${{ !cancelled() && needs.' + coreId + '.outputs.' + artifact + " != '' }}",
      ),
    );
    assert.match(workflow, /^ {4}needs: \[.*\b(?:packed-consumer|packed-browser)\b.*\]$/mu);
  }
});

test('S8 the packed quickstart and loader run independently in PR and release CI', async () => {
  for (const [file, jobId] of [
    ['ci', 'packed-consumer'],
    ['release', 'packed-browser'],
  ]) {
    const job = workflowJob(await read(`.github/workflows/${file}.yml`), jobId);
    const install = workflowStep(job, 'browser-install');
    const download = workflowStep(job, 'candidate-download');
    assert.match(install, /playwright install --with-deps/u);
    assert.match(download, /uses: actions\/download-artifact@/u);
    for (const check of ['quickstart', 'loader']) {
      const step = workflowStep(job, check);
      assert.match(step, new RegExp(`--check ${check}(?:\\s|$)`, 'u'));
      assert.equal(
        /^ {8}if: (.+)$/mu.exec(step)?.[1],
        "${{ !cancelled() && steps.browser-install.outcome == 'success' && steps.candidate-download.outcome == 'success' }}",
      );
    }
    if (file === 'release') {
      assert.match(
        workflowStep(job, 'consumer-evidence'),
        /if: \$\{\{ steps\.quickstart\.outcome == 'success' && steps\.loader\.outcome == 'success' \}\}/u,
      );
    }
  }
});

test('consumer contract fixtures run in core and in the last Chromium shard', async () => {
  const core = await read('scripts/gates/gates-core.sh');
  const dependencies = await read('scripts/gates/gates-dependencies.sh');
  const browser = await read('scripts/gates/gates-browser.sh');
  for (const source of [core, dependencies]) {
    assert.match(source, /node --test scripts\/tests\/consumer-contract\.test\.mjs/u);
  }
  assert.match(browser, /node scripts\/gates\/run-consumer-browser-fixtures\.mjs/u);
});

test('PR and release candidates use the same pinned Node, bundled npm and workspace pnpm', async () => {
  const [ci, release, manifest, nodeVersion] = await Promise.all([
    read('.github/workflows/ci.yml'),
    read('.github/workflows/release.yml'),
    read('package.json'),
    read('packages/mcp-server/.node-version'),
  ]);
  const core = /^ {2}core:\n([\s\S]+?)(?=^ {2}\w)/mu.exec(ci)?.[1];
  const validate = /^ {2}validate-core:\n([\s\S]+?)(?=^ {2}\w)/mu.exec(release)?.[1];
  assert.ok(core && validate);
  assert.match(nodeVersion.trim(), /^\d+\.\d+\.\d+$/u);
  assert.match(JSON.parse(manifest).packageManager, /^pnpm@\d+\.\d+\.\d+$/u);
  const pnpmAction = /^\s*uses: (pnpm\/action-setup@[0-9a-f]{40})[^\n]*\n(?:\s*\n)+/mu;
  const setupPnpm = (job) => pnpmAction.exec(job.replace(/^([ ]+)- uses:/gmu, '$1  uses:'))?.[1];
  assert.ok(setupPnpm(core), 'pnpm setup must use the root packageManager version');
  assert.equal(setupPnpm(core), setupPnpm(validate));
  for (const job of [core, validate]) {
    assert.match(job, /^ {10}node-version-file: packages\/mcp-server\/\.node-version$/mu);
    assert.doesNotMatch(job, /^\s*node-version:/mu);
    const toolchain = job.indexOf('bash scripts/gates/check-release-toolchain.sh');
    assert.ok(toolchain >= 0 && toolchain < job.indexOf('pnpm install --frozen-lockfile'));
  }
});

test('required CI smokes and publishes the core candidate for one packed Chromium consumer job', async () => {
  const workflow = await read('.github/workflows/ci.yml');
  const packedJob = /^ {2}packed-consumer:\n([\s\S]+?)(?=^ {2}quality:)/mu.exec(workflow)?.[1];
  assert.ok(packedJob, 'a PR Chromium job must test the core tarballs');
  assert.match(packedJob, /^ {4}needs: core$/mu);
  assert.match(packedJob, /!cancelled\(\) && needs\.core\.outputs\.candidate-artifact-id/u);
  assert.match(packedJob, /artifact-ids: \$\{\{ needs\.core\.outputs\.candidate-artifact-id \}\}/u);
  assert.match(packedJob, /node scripts\/release\/packed-consumer\.mjs/u);
  assert.match(packedJob, /--sha256 "\$CANDIDATE_SHA256"/u);
  assert.doesNotMatch(packedJob, /nx run|npm pack|candidate-cli\.mjs build/u);
  const core = workflowJob(workflow, 'core');
  assert.ok(core.indexOf('candidate-cli.mjs smoke') > core.indexOf('gates-tarballs.sh'));
  assert.match(core, /path: \$\{\{ runner\.temp \}\}\/release-candidate\/candidate\.tar/u);
  const upload = /\n {6}- name: Upload the checked tarballs\n([\s\S]+?)(?=\n {6}- |$)/u.exec(
    core,
  )?.[1];
  assert.ok(upload);
  const retention = /^ {10}retention-days: (\d+)$/mu.exec(upload)?.[1];
  assert.ok(Number(retention) >= 30, 'retain the tarballs for the failed-job rerun window');
  assert.match(
    workflow,
    /^ {4}needs: \[core-build, core, core-gates, browser, packed-consumer\]$/mu,
  );
});

test('required PR and release consumers have no registry-backed install path', async () => {
  const [ci, release, cli, nodeSmoke, installer] = await Promise.all([
    read('.github/workflows/ci.yml'),
    read('.github/workflows/release.yml'),
    read('scripts/release/candidate-cli.mjs'),
    read('scripts/release/consumer-smoke.mjs'),
    read('scripts/release/consumer-install.mjs'),
  ]);
  for (const workflow of [ci, release]) {
    assert.match(workflow, /node scripts\/release\/candidate-cli\.mjs smoke/u);
    assert.match(workflow, /node scripts\/release\/packed-consumer\.mjs/u);
    assert.doesNotMatch(workflow, /npm cache add|pnpm-prime|prime-smoke-cache/u);
  }
  assert.doesNotMatch(cli, /prime-smoke-cache/u);
  assert.match(nodeSmoke, /await installLockedConsumer\(/u);
  assert.doesNotMatch(nodeSmoke, /--package-lock=false|registry\.npmjs\.org/u);
  assert.match(installer, /'ci', '--offline', '--ignore-scripts'/u);
  assert.match(installer, /'--frozen-lockfile', '--offline', '--ignore-scripts'/u);
});
