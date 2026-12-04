import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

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

test('every CI core scope validates the release tarballs after building publishable packages', async () => {
  const workflow = await read('.github/workflows/ci.yml');
  const core = workflow.split(/^ {2}browser:/mu)[0];
  const steps = core.split(/^ {6}- /mu);
  const validation = steps.find((step) => step.startsWith('name: Validate release tarballs\n'));
  assert.ok(validation, 'the required core job must validate the release tarballs');
  assert.doesNotMatch(validation, /^ {8}if:/mu);
  assert.match(validation, /run: bash scripts\/gates\/gates-tarballs\.sh /u);
  for (const name of [
    'Core quality',
    'Affected dependency quality',
    'Build publishable packages',
  ]) {
    const build = steps.find((step) => step.startsWith(`name: ${name}\n`));
    assert.ok(build, `${name} supplies the built artifacts`);
    assert.ok(steps.indexOf(build) < steps.indexOf(validation), name);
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

test('required CI smokes and publishes the core candidate for one packed Chromium consumer job', async () => {
  const workflow = await read('.github/workflows/ci.yml');
  const packedJob = /^ {2}packed-consumer:\n([\s\S]+?)(?=^ {2}quality:)/mu.exec(workflow)?.[1];
  assert.ok(packedJob, 'a PR Chromium job must test the core tarballs');
  assert.match(packedJob, /^ {4}needs: core$/mu);
  assert.doesNotMatch(packedJob, /^ {4}if:/mu);
  assert.match(packedJob, /artifact-ids: \$\{\{ needs\.core\.outputs\.candidate-artifact-id \}\}/u);
  assert.match(packedJob, /node scripts\/release\/packed-consumer\.mjs/u);
  assert.match(packedJob, /--sha256 "\$CANDIDATE_SHA256"/u);
  assert.doesNotMatch(packedJob, /nx run|npm pack|candidate-cli\.mjs build/u);
  const core = workflow.split(/^ {2}browser:/mu)[0];
  assert.ok(core.indexOf('candidate-cli.mjs smoke') > core.indexOf('gates-tarballs.sh'));
  assert.match(core, /path: \$\{\{ runner\.temp \}\}\/release-candidate\/candidate\.tar/u);
  const upload = /\n {6}- name: Upload the checked tarballs\n([\s\S]+?)(?=\n {6}- |$)/u.exec(
    core,
  )?.[1];
  assert.ok(upload);
  const retention = /^ {10}retention-days: (\d+)$/mu.exec(upload)?.[1];
  assert.ok(Number(retention) >= 30, 'retain the tarballs for the failed-job rerun window');
  assert.match(workflow, /^ {4}needs: \[core, browser, packed-consumer\]$/mu);
});
