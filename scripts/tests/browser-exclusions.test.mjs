// @spec:018-project-integrity-hardening#S13
// @spec:310-native-control-styles
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import exclusions from '../../packages/elements/browser-tests/browser-exclusions.json' with {
  type: 'json',
};
import { countExecutedTests } from '../gates/check-browser-execution.mjs';

const details = 'packages/elements/src/components/ki-details/ki-details.browser.spec.ts';
const search = 'S10 reveals the matching marked answer during native text search';

function collection(report, project, workspace = process.cwd()) {
  const identity = { project, path: report.testResults[0].name };
  return {
    workspace,
    planned: [identity],
    reported: [identity],
    specs: [
      {
        ...identity,
        cases: report.testResults[0].assertionResults.map(({ ancestorTitles, title }) =>
          [...ancestorTitles, title].join(' > '),
        ),
      },
    ],
  };
}
const count = (report, engine, project = `${engine}-light`) =>
  countExecutedTests(report, 'vitest', engine, collection(report, project));

function reportWithExclusion(path, title, engine, exclusion, ancestorTitles = []) {
  return {
    success: true,
    numTotalTests: 2,
    numPassedTests: 1,
    numFailedTests: 0,
    numPendingTests: 1,
    numTodoTests: 0,
    testResults: [
      {
        status: 'passed',
        name: path,
        assertionResults: [
          { status: 'passed', title: 'Control', ancestorTitles: [] },
          {
            status: 'skipped',
            title,
            ancestorTitles,
            fullName: [...ancestorTitles, title].join(' '),
            meta: {
              browserApplicability: {
                status: 'not-applicable',
                engine,
                scenario: [...ancestorTitles, title].join(' > '),
                ...exclusion,
              },
            },
          },
        ],
      },
    ],
  };
}

test('S13 rejects a Chromium Details S10 skip with a self-declared capability', () => {
  const report = reportWithExclusion(details, search, 'chromium', {
    reason: 'Unsupported arbitrary capability',
  });
  assert.throws(() => countExecutedTests(report, 'vitest', 'chromium'), /exclusion/u);
});

test('S13 an exclusion is bound to the exact engine, assertion, spec and registry proof', () => {
  const title = 'S9 reflects the native expanded state in Chromium’s accessibility tree';
  const key = 'chromium-ax-tree';
  const { reason, proof } = exclusions[key];
  const evidence = { key, reason, proof };
  const attempt = (path, scenario, engine, row) =>
    count(reportWithExclusion(path, scenario, engine, row), engine);

  assert.equal(attempt(details, title, 'webkit', evidence), 1);
  for (const [path, scenario, engine, row] of [
    [details, search, 'webkit', evidence],
    ['other/ki-details.browser.spec.ts', title, 'webkit', evidence],
    [details, title, 'chromium', evidence],
    [details, title, 'webkit', { ...evidence, reason: 'The driver has no search API' }],
    [details, title, 'webkit', { ...evidence, proof: 'https://example.com' }],
    [details, title, 'webkit', { ...evidence, key: 'toString' }],
    [details, title, 'webkit', { ...evidence, key: [key] }],
  ]) {
    assert.throws(() => attempt(path, scenario, engine, row), /undeclared platform exclusion/u);
  }
});

test('S13 a hover-capable run can report the registered Message assertion as inapplicable', () => {
  const file = 'packages/elements/src/components/ki-message/ki-message.actions.browser.spec.ts';
  const title = 'keeps both reply toolbars visible on a device without hover';
  const key = 'requires-no-hover';
  const { reason, proof } = exclusions[key];
  const evidence = { key, reason, proof };
  const report = reportWithExclusion(file, title, 'firefox', evidence);
  assert.equal(count(report, 'firefox'), 1);
  assert.throws(
    () =>
      countExecutedTests(
        reportWithExclusion(file, title, 'firefox', { ...evidence, key: 'requires-hover' }),
        'vitest',
        'firefox',
      ),
    /undeclared platform exclusion/u,
  );
});

test('S13 missing registry reasons or proof cannot authorize an exclusion', async (t) => {
  const workspace = await mkdtemp(join(await realpath(tmpdir()), 'kimen-exclusion-proof-'));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const cli = join(workspace, 'scripts/gates/check-browser-execution.mjs');
  const registry = join(workspace, 'packages/elements/browser-tests/browser-exclusions.json');
  await Promise.all([cli, registry].map((path) => mkdir(dirname(path), { recursive: true })));
  await copyFile(new URL('../gates/check-browser-execution.mjs', import.meta.url), cli);
  await copyFile(
    new URL('../gates/release-browser-inventory.json', import.meta.url),
    join(workspace, 'scripts/gates/release-browser-inventory.json'),
  );

  const key = 'chromium-ax-tree';
  const [title] = exclusions[key].scenarios[details];
  for (const field of ['reason', 'proof']) {
    const { [field]: discarded, ...rule } = exclusions[key];
    assert.ok(discarded);
    const { reason, proof } = rule;
    const report = reportWithExclusion(details, title, 'webkit', { key, reason, proof });
    const reportPath = join(workspace, 'report.json');
    await writeFile(registry, JSON.stringify({ [key]: rule }));
    await writeFile(reportPath, JSON.stringify(report));
    const manifest = collection(report, 'webkit-light', workspace);
    const script = `
      import { countExecutedTests } from './scripts/gates/check-browser-execution.mjs';
      import { readFileSync } from 'node:fs';
      const report = JSON.parse(readFileSync('report.json', 'utf8'));
      countExecutedTests(report, 'vitest', 'webkit', ${JSON.stringify(manifest)});
    `;
    const result = spawnSync(process.execPath, ['--input-type=module', '--eval', script], {
      cwd: workspace,
      encoding: 'utf8',
    });
    assert.equal(result.status, 1, `missing registry ${field}: ${result.stdout + result.stderr}`);
    assert.match(result.stderr, /undeclared platform exclusion/u);
  }
});

test('S13 the same leaf title cannot carry an approved skip into a different suite or project', () => {
  const path = 'packages/elements/browser-tests/forced-colors.browser.spec.ts';
  const title = 'S7 preserves the input boundary and the slotted action focus ring';
  const key = 'forced-palette';
  const { reason, proof } = exclusions[key];
  const attempt = (suite, project = 'webkit-light') =>
    count(
      reportWithExclusion(path, title, 'webkit', { key, reason, proof }, [suite]),
      'webkit',
      project,
    );
  assert.equal(attempt('forced colors under the onmars theme'), 1);
  assert.equal(attempt('forced colors under the material3 theme'), 1);
  assert.throws(() => attempt('unapproved suite'), /exclusion/u);
  assert.throws(() => attempt('forced colors under the onmars theme', 'webkit-dark'), /exclusion/u);
});

for (const [scenario, key, probe] of [
  [
    'S14 preserves Chromium contact autofill paint and script-free submission',
    'chromium-contact-autofill',
    /markBrowserNotApplicable\(context, 'chromium-contact-autofill'\)/u,
  ],
  [
    'S9 preserves a forced-palette boundary, mark and visible focus',
    'forced-colors-query',
    /await requireForcedColorsQuery\(context\)/u,
  ],
  [
    'S9 uses the system selection colours for native listbox options',
    'forced-colors-query',
    /await requireForcedColorsQuery\(context\)/u,
  ],
]) {
  test(`310 ${scenario} records its platform exclusion without allowing a Chromium skip`, async () => {
    const file = 'packages/elements/browser-tests/native-controls.browser.spec.ts';
    const source = await readFile(new URL(`../../${file}`, import.meta.url), 'utf8');
    const body = source.split(`it('${scenario}',`)[1]?.split('\nit(')[0];
    assert.match(body ?? '', probe);
    assert.doesNotMatch(body, /context\.skip/u);
    const { reason, proof } = exclusions[key];
    const report = (engine) => reportWithExclusion(file, scenario, engine, { key, reason, proof });
    assert.equal(count(report('firefox'), 'firefox'), 1);
    assert.equal(count(report('webkit'), 'webkit'), 1);
    assert.throws(() => count(report('chromium'), 'chromium'), /undeclared platform exclusion/u);
  });
}
