// @spec:018-project-integrity-hardening
// The release runs the core gates and the browser gate's shards in separate
// jobs; scripts/release/compose-gate-evidence.mjs joins their current-run
// evidence into the record the capability binding reads.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  checkCapabilities,
  discoverMandatoryEvidenceIds,
  parseGateEvidence,
} from '../gates/check-capabilities.mjs';
import {
  BROWSER_GATE_EVIDENCE_ID,
  composeReleaseGateEvidence,
  RELEASE_BROWSER_ENGINES,
  runComposeCli,
} from '../release/compose-gate-evidence.mjs';

import { countExecutedTests } from '../gates/check-browser-execution.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const browserGate = join(repositoryRoot, 'scripts/gates/gates-browser.sh');
const temporaryRoot = await realpath(tmpdir());
const SHARDS = 4;
const candidateDigest = 'a'.repeat(64);
const earlierDigest = 'b'.repeat(64);

const tsv = (rows) => rows.map((row) => `${row.join('\t')}\n`).join('');

// What gates-browser.sh records for one green shard (see the real-gate test
// below, which checks this against the gate itself).
function shardEvidence(engine, index, count = SHARDS) {
  const rows = [
    ['browser', 'config-typecheck', 'green'],
    ['browser', `browser-executable:${engine}`, 'green'],
    ['browser', `test-browser:${engine}:${String(index)}/${String(count)}`, 'green'],
    ...(engine === 'chromium' && index === count
      ? [
          ['browser', 'consumer-contract-browser', 'green'],
          ['browser', 'test-browser-wrapper:react:chromium', 'green'],
          ['browser', 'test-browser-wrapper:vue:chromium', 'green'],
        ]
      : []),
    ...(index === count ? [['browser', `test-browser-animation:${engine}`, 'green']] : []),
  ];
  if (engine === 'chromium' && index === count) {
    rows.push(
      ['browser', 'test-browser-catalog:chromium', 'green'],
      ['browser', 'test-browser-adapter-mcp-apps:chromium', 'green'],
      ['browser', 'test-browser-mcp-server:chromium', 'green'],
    );
  }
  rows.push(
    ['browser', `release-visual-plan:elements:${String(count)}`, 'green'],
    ['browser', 'release-visual-plan:animation:2', 'green'],
    ['browser', `release-visual-spec:elements/fixture-${String(index)}:1`, 'green'],
  );
  if (index === count) rows.push(['browser', 'release-visual-spec:animation/scene:2', 'green']);
  rows.push(['browser', `release-visuals:${engine}`, 'green']);
  return tsv(
    rows.flatMap((row) => {
      const [, id] = row;
      return /^test-browser[:-]/u.test(id) || id === 'consumer-contract-browser'
        ? [['browser', `executed:${id}:1`, 'green'], row]
        : [row];
    }),
  );
}

function everyShard(count = SHARDS) {
  return [
    ...RELEASE_BROWSER_ENGINES.flatMap((engine) =>
      Array.from({ length: count }, (_, index) => ({
        label: `${engine}-${String(index + 1)}`,
        source: shardEvidence(engine, index + 1, count),
      })),
    ),
    ...packedEvidence(),
  ];
}

function packedEvidence() {
  return RELEASE_BROWSER_ENGINES.map((engine) => ({
    label: `packed-${engine}`,
    source: tsv([['packed-browser', `packed-consumer:${engine}:${candidateDigest}`, 'green']]),
  }));
}

test('S13 release execution distinguishes an inapplicable platform assertion from a skip', () => {
  const inapplicable = {
    status: 'skipped',
    title: '123 S14 repaints author paint under the palette',
    fullName: 'Forced colors › repaints author paint under the palette',
    meta: {
      browserApplicability: {
        status: 'not-applicable',
        engine: 'webkit',
        scenario: '123 S14 repaints author paint under the palette',
        reason: 'The engine activates forced-colors without repainting author backgrounds',
      },
    },
  };
  const passed = { status: 'passed', fullName: '123 S14 uses forced-colors CSS' };
  const makeReport = (assertionResults, numPassedTests = 1) => ({
    success: true,
    numTotalTests: assertionResults.length,
    numPassedTests,
    numFailedTests: 0,
    numPendingTests: 1,
    numTodoTests: 0,
    testResults: [{ status: 'passed', assertionResults }],
  });
  const report = makeReport([passed, inapplicable]);
  assert.equal(countExecutedTests(report, 'vitest', 'webkit'), 1);
  assert.throws(() => countExecutedTests(report, 'vitest', 'chromium'), /skip/u);
  const mismatched = makeReport([
    passed,
    {
      ...inapplicable,
      meta: {
        browserApplicability: { ...inapplicable.meta.browserApplicability, scenario: '235 S4' },
      },
    },
  ]);
  assert.throws(() => countExecutedTests(mismatched, 'vitest', 'webkit'), /skip/u);
  for (const field of ['reason', 'scenario', 'engine', 'status']) {
    const browserApplicability = Object.fromEntries(
      Object.entries(inapplicable.meta.browserApplicability).filter(([key]) => key !== field),
    );
    const invalid = makeReport([passed, { ...inapplicable, meta: { browserApplicability } }]);
    assert.throws(() => countExecutedTests(invalid, 'vitest', 'webkit'), /skip/u);
  }
  assert.throws(
    () => countExecutedTests(makeReport([inapplicable], 0), 'vitest', 'webkit'),
    /expected execution evidence/u,
  );
});

test('S13 a passing browser report cannot omit a planned file or scenario', () => {
  const path = 'packages/elements/src/components/ki-lightbox/ki-lightbox.browser.spec.ts';
  const control = {
    name: join(repositoryRoot, 'packages/elements/browser-tests/forced-colors.browser.spec.ts'),
    status: 'passed',
    assertionResults: [{ status: 'passed', title: 'S1 a control' }],
  };
  const lightbox = {
    name: join(repositoryRoot, path),
    status: 'passed',
    assertionResults: [
      { status: 'passed', title: 'S4: a trusted mouse swipe advances the viewer by one image' },
      { status: 'passed', title: 'S4: a trusted touch swipe advances the viewer by one image' },
    ],
  };
  const plan = {
    workspace: repositoryRoot,
    specs: [
      { path: control.name.slice(repositoryRoot.length), copies: 1, scenarios: ['S1'], cases: [] },
      { path, copies: 1, scenarios: ['S4', 'S5'], cases: [] },
    ],
  };
  const report = (files) => {
    const count = files.reduce((total, file) => total + file.assertionResults.length, 0);
    return {
      success: true,
      numTotalTests: count,
      numPassedTests: count,
      numFailedTests: 0,
      numPendingTests: 0,
      numTodoTests: 0,
      testResults: files,
    };
  };
  assert.throws(
    () => countExecutedTests(report([control]), 'vitest', 'webkit', plan),
    /missing.*ki-lightbox/u,
  );
  assert.throws(
    () => countExecutedTests(report([control, lightbox]), 'vitest', 'webkit', plan),
    /ki-lightbox.*S5/u,
  );

  const touch = lightbox.assertionResults[1];
  const candidate = report([control, lightbox]);
  touch.status = 'skipped';
  touch.fullName = touch.title;
  touch.meta = {
    browserApplicability: {
      status: 'not-applicable',
      engine: 'webkit',
      scenario: touch.title,
      reason: 'Missing unrelated capability',
    },
  };
  candidate.numPassedTests -= 1;
  candidate.numPendingTests = 1;
  const capabilityPlan = {
    ...plan,
    specs: [
      plan.specs[0],
      {
        path,
        copies: 1,
        scenarios: ['S4'],
        cases: [{ title: touch.title, reasons: ['Trusted touch movement is not available'] }],
      },
    ],
  };
  assert.throws(
    () => countExecutedTests(candidate, 'vitest', 'webkit', capabilityPlan),
    /undeclared capability exclusion/u,
  );
  touch.meta.browserApplicability.reason = 'Trusted touch movement is not available';
  assert.equal(countExecutedTests(candidate, 'vitest', 'webkit', capabilityPlan), 2);
});

test('S13 source inventory requires each engine’s functional files across its shards', async (t) => {
  const { checkReleaseBrowserEvidence, generateBrowserEvidenceManifest } = await import(
    '../gates/browser-evidence-manifest.mjs'
  );
  const actual = await generateBrowserEvidenceManifest();
  const elements = actual.suites.find(({ name }) => name === 'elements');
  const lightbox = elements.specs.find(({ path }) => path.endsWith('/ki-lightbox.browser.spec.ts'));
  assert.ok(lightbox.scenarios.includes('S4'));
  assert.equal(lightbox.cases.filter(({ title }) => title.startsWith('S4:')).length, 2);
  assert.ok(
    lightbox.cases
      .find(({ title }) => title.includes('trusted touch swipe'))
      .reasons[0].includes('hasTouch'),
  );
  assert.equal(
    elements.specs.find(({ path }) => path.endsWith('/overlay-arrow-seam.browser.spec.ts')).copies,
    4,
  );
  assert.ok(
    actual.suites
      .find(({ name }) => name === 'catalog')
      .specs.some(({ path }) => path.startsWith('packages/adapter-a2ui/')),
  );
  assert.ok(
    actual.suites.every(({ specs }) => specs.every(({ path }) => !path.includes('.visual.'))),
  );

  const directory = await mkdtemp(join(temporaryRoot, 'kimen-browser-manifest-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePlan = (path) => ({ path, copies: 1, scenarios: ['S1'], cases: [] });
  const manifest = {
    ...actual,
    suites: actual.suites.map((suite) => ({
      ...suite,
      specs:
        suite.name === 'elements'
          ? [filePlan('elements-a.ts'), filePlan('elements-b.ts')]
          : [filePlan('other.ts')],
    })),
  };
  const report = (path) => ({
    success: true,
    numTotalTests: 1,
    numPassedTests: 1,
    numFailedTests: 0,
    numPendingTests: 0,
    numTodoTests: 0,
    testResults: [
      {
        name: join(manifest.workspace, path),
        status: 'passed',
        assertionResults: [{ status: 'passed', title: 'S1 a control' }],
      },
    ],
  });
  for (const engine of RELEASE_BROWSER_ENGINES) {
    const first = join(directory, `gate-evidence-browser-${engine}-1`);
    const last = join(directory, `gate-evidence-browser-${engine}-2`);
    await mkdir(first);
    await mkdir(last);
    await writeFile(
      join(first, `current-run.tsv.test-browser-${engine}-1-2.json`),
      JSON.stringify(report('elements-a.ts')),
    );
    await writeFile(
      join(last, `current-run.tsv.test-browser-${engine}-2-2.json`),
      JSON.stringify(report('elements-b.ts')),
    );
    for (const suite of manifest.suites.filter(
      ({ name, engines }) => name !== 'elements' && engines.includes(engine),
    )) {
      await writeFile(
        join(
          last,
          `current-run.tsv.test-browser-${suite.name.replaceAll(':', '-')}-${engine}.json`,
        ),
        JSON.stringify(report('other.ts')),
      );
    }
  }
  const check = () => checkReleaseBrowserEvidence(manifest, directory);
  assert.ok(
    (await check()).includes('webkit elements: verified 2 spec files and 2 executed tests'),
  );
  await writeFile(
    join(directory, 'gate-evidence-browser-webkit-2/current-run.tsv.test-browser-webkit-2-2.json'),
    JSON.stringify(report('elements-a.ts')),
  );
  await assert.rejects(
    check(),
    /webkit elements:.*missing functional browser file elements-b\.ts/su,
  );
});

test('S13 the manifest includes scenarios supplied by tables and suite helpers', async () => {
  const { generateBrowserEvidenceManifest } = await import(
    '../gates/browser-evidence-manifest.mjs'
  );
  const manifest = await generateBrowserEvidenceManifest();
  const specs = manifest.suites.flatMap((suite) => suite.specs);
  for (const [file, ids] of [
    ['/anchor-child.browser.spec.ts', ['S11', 'S29']],
    ['/react-guide-pagination.browser.spec.ts', ['S16', 'S20']],
    ['/ki-scene-agents.browser.spec.ts', ['S22', 'S28']],
  ]) {
    const plan = specs.find(({ path }) => path.endsWith(file));
    assert.ok(plan);
    for (const id of ids) assert.ok(plan.scenarios.includes(id), `${file} is missing ${id}`);
  }
});

test('235 S4 requires a trusted swipe outcome and records unavailable touch injection', () => {
  const mouse = {
    status: 'passed',
    title: 'S4: a trusted mouse swipe advances the viewer by one image',
  };
  const title = 'S4: a trusted touch swipe advances the viewer by one image';
  const unavailableTouch = (engine) => ({
    status: 'skipped',
    title,
    fullName: title,
    meta: {
      browserApplicability: {
        status: 'not-applicable',
        engine,
        scenario: title,
        reason: 'Touchscreen can tap only, and trusted touch movement uses Chromium CDP',
      },
    },
  });
  const report = (assertionResults) => ({
    success: true,
    numTotalTests: assertionResults.length,
    numPassedTests: assertionResults.filter(({ status }) => status === 'passed').length,
    numFailedTests: 0,
    numPendingTests: assertionResults.filter(({ status }) => status === 'skipped').length,
    numTodoTests: 0,
    testResults: [
      { name: '/checkout/ki-lightbox.browser.spec.ts', status: 'passed', assertionResults },
    ],
  });
  for (const engine of ['firefox', 'webkit']) {
    assert.equal(
      countExecutedTests(report([mouse, unavailableTouch(engine)]), 'vitest', engine),
      1,
    );
    assert.throws(() => countExecutedTests(report([mouse]), 'vitest', engine), /235 S4/u);
  }
  assert.equal(
    countExecutedTests(report([mouse, { status: 'passed', title }]), 'vitest', 'chromium'),
    2,
  );
  assert.throws(
    () => countExecutedTests(report([mouse, unavailableTouch('chromium')]), 'vitest', 'chromium'),
    /235 S4/u,
  );
});

test('S13 independent packed engine evidence is required exactly once', async () => {
  const core = await coreEvidence();
  const complete = everyShard();
  const webkit = complete.find(({ label }) => label === 'packed-webkit');
  for (const [browser, error] of [
    [complete.filter((record) => record !== webkit), /no packed consumer evidence for webkit/u],
    [[...complete, webkit], /webkit packed consumer is recorded twice/u],
    [
      complete.map((record) =>
        record === webkit ? { ...record, source: record.source.replace('green', 'red') } : record,
      ),
      /packed-webkit must record exactly one green packed consumer result/u,
    ],
  ]) {
    assert.throws(() => composeReleaseGateEvidence({ core, browser }), error);
  }
});

test('S13 retry evidence cannot bind an earlier candidate to the new core result', async () => {
  const core = await coreEvidence();
  for (const id of ['packed-consumer:webkit', `packed-consumer:webkit:${earlierDigest}`]) {
    const browser = everyShard().map((record) =>
      record.label === 'packed-webkit'
        ? { ...record, source: tsv([['packed-browser', id, 'green']]) }
        : record,
    );
    assert.throws(() => composeReleaseGateEvidence({ core, browser }), /candidate digest/u);
  }
  assert.throws(
    () =>
      composeReleaseGateEvidence({
        core: core.replaceAll(candidateDigest, 'invalid'),
        browser: everyShard(),
      }),
    /core evidence must record exactly one green candidate digest/u,
  );
  assert.match(composeReleaseGateEvidence({ core, browser: everyShard() }), /test-browser\tgreen/u);
});

// Every mandatory gate but the browser one green, as gates-core.sh records it.
async function coreEvidence() {
  const ids = await discoverMandatoryEvidenceIds();
  return (
    tsv(
      [...ids, 'release-node-consumer']
        .filter((id) => id !== BROWSER_GATE_EVIDENCE_ID && id !== 'core')
        .map((id) => ['core', id, 'green']),
    ) + tsv([['core', `release-candidate:${candidateDigest}`, 'green']])
  );
}

test('S13 release evidence refuses a missing or unexecuted mandatory core gate', async () => {
  const core = await coreEvidence();
  for (const replacement of ['', 'core\trelease-tarballs\tnot-run\n']) {
    assert.throws(
      () =>
        composeReleaseGateEvidence({
          core: core.replace('core\trelease-tarballs\tgreen\n', replacement),
          browser: everyShard(),
        }),
      /release-tarballs.*must record exactly one green core row/u,
    );
  }
});

test('S13 an all-skipped Vue wrapper cannot hide behind otherwise green Chromium evidence', async () => {
  const browser = everyShard();
  const finalChromium = browser.find(({ label }) => label === 'chromium-4');
  finalChromium.source = finalChromium.source.replace(
    'executed:test-browser-wrapper:vue:chromium:1',
    'executed:test-browser-wrapper:vue:chromium:0',
  );
  const core = await coreEvidence();
  assert.throws(
    () => composeReleaseGateEvidence({ core, browser }),
    /execution evidence for test-browser-wrapper:vue/u,
  );
});

test('@spec:018-project-integrity-hardening S13 the composed release evidence is the suite record with the browser gate green', async () => {
  const mandatory = await discoverMandatoryEvidenceIds();
  const core = await coreEvidence();
  const composed = composeReleaseGateEvidence({ browser: everyShard(), core });

  // Every row each job recorded is kept, and the browser gate is green.
  assert.ok(composed.startsWith(core));
  for (const { source } of everyShard()) assert.ok(composed.includes(source));
  assert.ok(composed.endsWith(`release\t${BROWSER_GATE_EVIDENCE_ID}\tgreen\n`));
  assert.deepEqual(
    parseGateEvidence(composed, mandatory).find(({ id }) => id === BROWSER_GATE_EVIDENCE_ID),
    { id: BROWSER_GATE_EVIDENCE_ID, status: 'green' },
  );
});

test('@spec:018-project-integrity-hardening S13 the capability binding passes on the composed evidence and not on the core evidence alone', async (t) => {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-release-evidence-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const core = await coreEvidence();
  const composedPath = join(root, 'release-gate-evidence.tsv');
  const corePath = join(root, 'core.tsv');
  await writeFile(composedPath, composeReleaseGateEvidence({ browser: everyShard(), core }));
  await writeFile(corePath, core);
  const bind = (gateEvidence) =>
    checkCapabilities({
      arguments_: [
        '--write-evidence',
        join(root, 'capability-evidence.json'),
        '--gate-evidence',
        gateEvidence,
      ],
      environment: {},
      stdout: { write: () => true },
    });

  await bind(composedPath);
  await assert.rejects(bind(corePath), /test-browser evidence is missing/u);
});

test('@spec:018-project-integrity-hardening S6 no browser gate is green unless every engine reports every shard green', async () => {
  const core = await coreEvidence();
  const without = (engine, index) =>
    everyShard().filter(({ label }) => label !== `${engine}-${String(index)}`);
  const replacing = (engine, index, source) => [
    ...without(engine, index),
    { label: `${engine}-${String(index)}`, source },
  ];
  const cases = [
    ['a missing shard', without('webkit', 3), /webkit shard 3\/4 has no evidence/u],
    [
      'a missing engine',
      everyShard().filter(({ label }) => !label.startsWith('firefox-')),
      /no browser evidence for firefox/u,
    ],
    [
      'a shard recorded twice',
      [...everyShard(), { label: 'again', source: shardEvidence('chromium', 2) }],
      /chromium shard 2 is recorded twice/u,
    ],
    [
      'a red row',
      replacing(
        'chromium',
        4,
        shardEvidence('chromium', 4).replace(
          'test-browser-catalog:chromium\tgreen',
          'test-browser-catalog:chromium\tred',
        ),
      ),
      /test-browser-catalog:chromium as red/u,
    ],
    [
      'missing release visuals',
      replacing('webkit', 3, shardEvidence('webkit', 3).replace(/^.*release-visuals.*\n/mu, '')),
      /webkit-3.*release-visuals:webkit/u,
    ],
    [
      'no MCP browser evidence in the final Chromium shard',
      replacing(
        'chromium',
        4,
        shardEvidence('chromium', 4).replace(/^browser\ttest-browser-mcp-server.*\n/mu, ''),
      ),
      /must record one MCP server suite for Chromium/u,
    ],
    [
      'no consumer fixtures in the final Chromium shard',
      replacing(
        'chromium',
        4,
        shardEvidence('chromium', 4).replace(/^browser\tconsumer-contract-browser\tgreen\n/mu, ''),
      ),
      /must record exactly one Chromium consumer fixture suite/u,
    ],
    [
      'duplicate consumer fixture evidence',
      replacing(
        'chromium',
        4,
        shardEvidence('chromium', 4) + tsv([['browser', 'consumer-contract-browser', 'green']]),
      ),
      /must record exactly one Chromium consumer fixture suite/u,
    ],
    [
      'consumer fixtures in a shard that does not own them',
      replacing(
        'firefox',
        4,
        shardEvidence('firefox', 4) + tsv([['browser', 'consumer-contract-browser', 'green']]),
      ),
      /records consumer fixtures outside the final Chromium shard/u,
    ],
    [
      'MCP browser evidence in the wrong shard',
      replacing(
        'firefox',
        4,
        shardEvidence('firefox', 4) +
          tsv([['browser', 'test-browser-mcp-server:chromium', 'green']]),
      ),
      /records the MCP server suite outside the final Chromium shard/u,
    ],
    [
      'a skipped suite',
      replacing('firefox', 1, shardEvidence('firefox', 1).replace('1/4\tgreen', '1/4\tskipped')),
      /as skipped, not green/u,
    ],
    [
      'shards that disagree on their count',
      replacing('chromium', 1, shardEvidence('chromium', 1, 3)),
      /chromium shards disagree/u,
    ],
    [
      'an unsharded run',
      replacing(
        'webkit',
        1,
        tsv([
          ['browser', 'browser-executable:webkit', 'green'],
          ['browser', 'test-browser:webkit', 'green'],
        ]),
      ),
      /exactly one browser shard, found 0/u,
    ],
    [
      'an engine outside the release',
      [...everyShard(), { label: 'edge', source: shardEvidence('edge', 1) }],
      /edge, which is not a release browser engine/u,
    ],
    [
      'a shard outside its count',
      replacing('chromium', 1, shardEvidence('chromium', 5)),
      /shard 5\/4, outside its count/u,
    ],
    [
      'no record of the executable',
      replacing(
        'firefox',
        2,
        shardEvidence('firefox', 2).replace(/^.*browser-executable.*\n/mu, ''),
      ),
      /does not record the firefox executable/u,
    ],
    [
      'a row from another gate',
      replacing('webkit', 2, `${shardEvidence('webkit', 2)}core\tbuild\tgreen\n`),
      /has a core row/u,
    ],
    ['an empty shard', replacing('webkit', 4, ''), /webkit-4 is empty/u],
    [
      'a malformed shard',
      replacing('webkit', 4, `${shardEvidence('webkit', 4)}browser\tgreen\n`),
      /webkit-4 has a malformed row at line [0-9]+/u,
    ],
    ['no browser evidence at all', [], /no browser evidence was given/u],
  ];
  for (const [name, browser, message] of cases) {
    assert.throws(() => composeReleaseGateEvidence({ browser, core }), message, name);
  }
  assert.throws(
    () => composeReleaseGateEvidence({ browser: everyShard(), core: '' }),
    /core evidence is empty/u,
  );
});

// The composer reads what gates-browser.sh writes, at the path the release
// job uploads it from. Each engine's shards run the real gate here, with
// pnpm and the browser executable stubbed, in CI mode as on a runner.
test('@spec:018-project-integrity-hardening S6 the real gate shards of every engine compose into a green browser gate', async (t) => {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-release-shards-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const bin = join(root, 'bin');
  await mkdir(bin, { recursive: true });
  const { discoverVisualComparisons } = await import('../gates/check-release-visual-evidence.mjs');
  const inventory = [...(await discoverVisualComparisons(repositoryRoot))];
  const receiptFiles = [];
  for (let shard = 1; shard <= SHARDS; shard += 1) {
    const receipts = inventory.flatMap(([spec, { names, scope }], index) => {
      const owner = scope === 'animation' ? SHARDS : (index % SHARDS) + 1;
      return owner === shard
        ? names.map((name) => JSON.stringify({ spec, name, status: 'passed' }))
        : [];
    });
    const path = join(root, `receipts-${String(shard)}.jsonl`);
    await writeFile(path, `${receipts.join('\n')}\n`);
    receiptFiles.push(path);
  }
  await writeFile(
    join(bin, 'pnpm'),
    `#!/usr/bin/env bash
if [[ " $* " == *" @kimen/elements:test-browser "* ]]; then
  cat "$FIXTURE_VISUAL_RECEIPTS" >"$KIMEN_RELEASE_VISUAL_RECEIPTS"
fi
report=
for arg in "$@"; do
  case "$arg" in
    --outputFile.json=*) report="\${arg#--outputFile.json=}" ;;
  esac
done
if [[ " $* " == *" run-consumer-browser-fixtures.mjs "* || " $* " == *" scripts/gates/run-consumer-browser-fixtures.mjs "* ]]; then
  report="\${@: -1}"
fi
if [ -n "$report" ]; then
  if [[ "\${report##*/}" == *:* ]]; then echo "report path must be portable for artifact upload" >&2; exit 29; fi
  if [[ " $* " == *" @kimen/vue:test-browser-wrapper "* ]] && [ "\${FIXTURE_SKIP_VUE:-}" = 1 ]; then
    printf '%s\n' '{"success":true,"numTotalTests":1,"numPassedTests":0,"numFailedTests":0,"numPendingTests":1,"numTodoTests":0}' >"$report"
  else
    printf '%s\n' '{"success":true,"numTotalTests":1,"numPassedTests":1,"numFailedTests":0,"numPendingTests":0,"numTodoTests":0,"testResults":[{"status":"passed","assertionResults":[{"status":"passed"}]}]}' >"$report"
  fi
fi
`,
  );
  await writeFile(
    join(bin, 'uname'),
    '#!/usr/bin/env bash\nprintf "%s\\n" "${FIXTURE_KERNEL:-Linux}"\n',
  );
  await chmod(join(bin, 'pnpm'), 0o755);
  await chmod(join(bin, 'uname'), 0o755);

  const browser = [];
  for (const engine of RELEASE_BROWSER_ENGINES) {
    const cacheRoot = join(root, engine, 'cache');
    const browsers = join(root, engine, 'browsers');
    const home = join(root, engine, 'home');
    await Promise.all([browsers, home].map((path) => mkdir(path, { recursive: true })));
    const resolved = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `const engines = await import('./packages/elements/node_modules/playwright/index.mjs');
process.stdout.write(engines[process.argv[1]].executablePath());`,
        engine,
      ],
      {
        cwd: repositoryRoot,
        encoding: 'utf8',
        env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsers },
      },
    );
    assert.equal(resolved.status, 0, resolved.stderr);
    await mkdir(dirname(resolved.stdout), { recursive: true });
    await writeFile(resolved.stdout, '#!/usr/bin/env bash\nexit 0\n');
    await chmod(resolved.stdout, 0o755);

    for (let shard = 1; shard <= SHARDS; shard += 1) {
      const options = {
        cwd: repositoryRoot,
        encoding: 'utf8',
        env: {
          CI: 'true',
          FIXTURE_VISUAL_RECEIPTS: receiptFiles[shard - 1],
          HOME: home,
          KIMEN_BROWSER_SHARD: `${String(shard)}/${String(SHARDS)}`,
          KIMEN_CACHE_ROOT: cacheRoot,
          KIMEN_REQUIRE_ANIMATION_BASELINES: '1',
          KIMEN_REQUIRE_RELEASE_VISUALS: '1',
          PATH: `${bin}:${process.env.PATH}`,
          PLAYWRIGHT_BROWSERS_PATH: browsers,
        },
      };
      if (engine === 'webkit' && shard === 1) {
        const blocked = spawnSync('bash', [browserGate, engine], {
          ...options,
          env: { ...options.env, FIXTURE_KERNEL: 'Darwin' },
        });
        assert.equal(blocked.status, 1, blocked.stdout);
        assert.match(blocked.stderr, /visuals not verified/u);
        assert.equal(
          await readFile(join(cacheRoot, 'gate-evidence/current-run.tsv'), 'utf8'),
          'browser\trelease-visuals:webkit\tnot-run\n',
        );
      }
      if (engine === 'chromium' && shard === SHARDS) {
        const skipped = spawnSync('bash', [browserGate, engine], {
          ...options,
          env: { ...options.env, FIXTURE_SKIP_VUE: '1' },
        });
        assert.equal(skipped.status, 1, skipped.stdout + skipped.stderr);
        assert.match(skipped.stderr, /zero failed, skipped or pending tests/u);
      }
      const result = spawnSync('bash', [browserGate, engine], options);
      assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
      const source = await readFile(join(cacheRoot, 'gate-evidence/current-run.tsv'), 'utf8');
      const withoutReceipts = (evidence) =>
        evidence.replace(/^browser\trelease-visual-(?:plan|spec):.*\n/gmu, '');
      assert.equal(withoutReceipts(source), withoutReceipts(shardEvidence(engine, shard)));
      browser.push({ label: `${engine}-${String(shard)}`, source });
    }
  }

  const composed = composeReleaseGateEvidence({
    browser: [...browser, ...packedEvidence()],
    core: await coreEvidence(),
  });
  for (const engine of RELEASE_BROWSER_ENGINES) {
    for (const scope of ['elements', 'animation']) {
      const total = inventory
        .filter(([, plan]) => plan.scope === scope)
        .reduce((sum, [, plan]) => sum + plan.names.length, 0);
      assert.ok(
        composed.includes(
          `release\tvisual-comparisons:${engine}:${scope}:${String(total)}/${String(total)}\tgreen\n`,
        ),
      );
    }
  }
  assert.ok(composed.endsWith(`release\t${BROWSER_GATE_EVIDENCE_ID}\tgreen\n`));
});

test('@spec:018-project-integrity-hardening S13 the composer CLI writes the composed record from evidence files', async (t) => {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-release-cli-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const core = await coreEvidence();
  await writeFile(join(root, 'core.tsv'), core);
  const files = [];
  for (const { label, source } of everyShard()) {
    const path = join(root, `gate-evidence-browser-${label}`, 'current-run.tsv');
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source);
    files.push(path);
  }
  const output = join(root, 'composed.tsv');
  let printed = '';

  const composed = await runComposeCli({
    arguments_: ['--core', join(root, 'core.tsv'), '--output', output, ...files],
    stdout: { write: (text) => (printed += text) },
  });

  assert.equal(await readFile(output, 'utf8'), composed);
  assert.match(
    printed,
    /chromium, firefox, webkit browser shards and packed consumers verified; test-browser green/u,
  );
  for (const arguments_ of [
    ['--output', output, ...files],
    ['--core', join(root, 'core.tsv'), ...files],
    ['--core', join(root, 'core.tsv'), '--output', output],
    ['--core', join(root, 'core.tsv'), '--output', output, '--shards', '4', ...files],
  ]) {
    await assert.rejects(runComposeCli({ arguments_ }), /compose-gate-evidence:/u);
  }
  await assert.rejects(
    runComposeCli({
      arguments_: ['--core', join(root, 'core.tsv'), '--output', output, files[0]],
    }),
    /has no evidence|no browser evidence/u,
  );
});

test('release evidence rejects the last engine shard without Animation', async () => {
  const sources = everyShard();
  const last = sources.find((record) => record.label === 'webkit-4');
  last.source = last.source.replace(/^browser\ttest-browser-animation:webkit\tgreen\n/mu, '');
  const core = await coreEvidence();
  assert.throws(
    () => composeReleaseGateEvidence({ core, browser: sources }),
    /must record one Animation suite for webkit/u,
  );
});

test('S13 a green suite with no recorded visual comparisons cannot bind release capability evidence', async () => {
  const core = await coreEvidence();
  const browser = everyShard().map(({ label, source }) => ({
    label,
    source: source.replace(/^browser\trelease-visual-(?:plan|spec):.*\n/gmu, ''),
  }));
  assert.throws(
    () => composeReleaseGateEvidence({ core, browser }),
    /visual comparison plan.*not run/u,
  );
});

test('S6 deleting an entire Animation gallery baseline directory invalidates release comparisons', async (t) => {
  const { discoverVisualComparisons, checkVisualComparisons } = await import(
    '../gates/check-release-visual-evidence.mjs'
  );
  const root = await mkdtemp(join(temporaryRoot, 'kimen-missing-gallery-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const spec = 'packages/animation/browser-tests/ki-scene-demo.visual.browser.spec.ts';
  const screenshotDirectory = join(
    root,
    'packages/animation/browser-tests/__screenshots__',
    'ki-scene-demo.visual.browser.spec.ts',
  );
  await Promise.all([
    mkdir(screenshotDirectory, { recursive: true }),
    mkdir(join(root, 'packages/elements/browser-tests'), { recursive: true }),
    mkdir(join(root, 'packages/elements/src/components'), { recursive: true }),
  ]);
  const elementsSpec = 'packages/elements/browser-tests/ki-demo.visual.browser.spec.ts';
  await writeFile(
    join(root, elementsSpec),
    "runVisualSuite({ component: 'ki-demo', scheme: 'light' });\n",
  );
  await writeFile(
    join(root, spec),
    "runVisualSuite({ name: 'ki-scene-demo', scheme: 'light' });\n",
  );
  const inventory = await discoverVisualComparisons(root);
  const receipts = [...inventory].flatMap(([specification, { names }]) =>
    names.map((name) => ({ spec: specification, name, status: 'passed' })),
  );
  await Promise.all(
    receipts.map(async ({ spec: specification, name }) => {
      const { directory } = inventory.get(specification);
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, `${name}-webkit-linux.png`), 'baseline');
    }),
  );
  const check = () =>
    checkVisualComparisons({ inventory, receipts, engine: 'webkit', shard: '1/1' });
  assert.match(await check(), /release-visual-spec:animation\/.*:2\tgreen/u);
  receipts.find(({ spec: specification }) => specification === spec).status = 'not-run';
  await assert.rejects(check(), /ki-scene-demo.*webkit comparison not run/u);
  receipts.find(({ spec: specification }) => specification === spec).status = 'passed';
  await rm(screenshotDirectory, { recursive: true });
  await assert.rejects(check(), /ki-scene-demo.*webkit.*not run/u);
});
