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
  assert.match(
    validation,
    /node scripts\/release\/candidate-cli\.mjs build\s+\\\n\s+--mode dry-run/u,
  );
  assert.match(validation, /--source-sha "\$GITHUB_SHA"/u);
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
    assert.match(
      source,
      /node --test --test-skip-pattern='\^browser: ' scripts\/tests\/consumer-contract\.test\.mjs/u,
    );
  }
  assert.match(
    browser,
    /node --test --test-name-pattern='\^browser: ' scripts\/tests\/consumer-contract\.test\.mjs/u,
  );
});
