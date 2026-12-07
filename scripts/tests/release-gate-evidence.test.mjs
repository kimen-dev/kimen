// @spec:018-project-integrity-hardening
// The release runs the core gates and the browser gate's shards in separate
// jobs; scripts/release/compose-gate-evidence.mjs joins their current-run
// evidence into the record the capability binding reads.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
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
  RELEASE_BROWSER_SHARD_COUNT,
  runComposeCli,
} from '../release/compose-gate-evidence.mjs';

import browserExclusions from '../../packages/elements/browser-tests/browser-exclusions.json' with {
  type: 'json',
};
import { countExecutedTests } from '../gates/check-browser-execution.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const browserGate = join(repositoryRoot, 'scripts/gates/gates-browser.sh');
const temporaryRoot = await realpath(tmpdir());
const SHARDS = RELEASE_BROWSER_SHARD_COUNT;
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
    ...(index === count ? [['browser', `test-browser-ssr:${engine}`, 'green']] : []),
    ...(index === count - 1 ? [['browser', `test-next-browser:${engine}`, 'green']] : []),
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
  const file = 'packages/elements/browser-tests/forced-colors.browser.spec.ts';
  const title = 'S7 preserves the input boundary and the slotted action focus ring';
  const { reason, proof } = browserExclusions['forced-palette'];
  const suite = 'forced colors under the onmars theme';
  const inapplicable = {
    status: 'skipped',
    title,
    ancestorTitles: [suite],
    fullName: `${suite} ${title}`,
    meta: {
      browserApplicability: {
        status: 'not-applicable',
        engine: 'webkit',
        scenario: `${suite} > ${title}`,
        key: 'forced-palette',
        reason,
        proof,
      },
    },
  };
  const passed = { status: 'passed', title: '123 S14 uses forced-colors CSS', ancestorTitles: [] };
  const makeReport = (assertionResults, numPassedTests = 1) => ({
    success: true,
    numTotalTests: assertionResults.length,
    numPassedTests,
    numFailedTests: 0,
    numPendingTests: 1,
    numTodoTests: 0,
    testResults: [{ name: file, status: 'passed', assertionResults }],
  });
  const count = (report, engine) =>
    countExecutedTests(
      report,
      'vitest',
      engine,
      browserResults(
        [
          {
            ...registeredFile(file, `${engine}-light`),
            cases: [passed.title, `${suite} > ${title}`],
          },
        ],
        engine,
      ).manifest,
    );
  const report = makeReport([passed, inapplicable]);
  assert.equal(count(report, 'webkit'), 1);
  assert.throws(() => count(report, 'chromium'), /skip/u);
  const mismatched = makeReport([
    passed,
    {
      ...inapplicable,
      meta: {
        browserApplicability: { ...inapplicable.meta.browserApplicability, scenario: '235 S4' },
      },
    },
  ]);
  assert.throws(() => count(mismatched, 'webkit'), /skip/u);
  for (const field of ['key', 'reason', 'proof', 'scenario', 'engine', 'status']) {
    const browserApplicability = Object.fromEntries(
      Object.entries(inapplicable.meta.browserApplicability).filter(([key]) => key !== field),
    );
    const invalid = makeReport([passed, { ...inapplicable, meta: { browserApplicability } }]);
    assert.throws(() => count(invalid, 'webkit'), /skip/u);
  }
  assert.throws(
    () => countExecutedTests(makeReport([inapplicable], 0), 'vitest', 'webkit'),
    /expected execution evidence/u,
  );
});

const registeredFile = (file, project) => ({ path: file, project });

function browserResults(files, engine, paths = files.map(({ path }) => path)) {
  const identities = files.map(({ path, project }) => registeredFile(path, project));
  const manifest = {
    schemaVersion: 2,
    workspace: repositoryRoot,
    engine,
    planned: identities,
    specs: [...files],
    reported: identities.filter(({ path }) => paths.includes(path)),
  };
  const report = {
    success: true,
    numTotalTests: 0,
    numPassedTests: 0,
    numFailedTests: 0,
    numPendingTests: 0,
    numTodoTests: 0,
    testResults: manifest.reported.map(({ project, path }) => ({
      name: join(manifest.workspace, path),
      status: 'passed',
      assertionResults: files
        .find((file) => file.path === path && file.project === project)
        .cases.map((title) => ({ status: 'passed', title, ancestorTitles: [] })),
    })),
  };
  report.numTotalTests = report.testResults.flatMap(
    ({ assertionResults }) => assertionResults,
  ).length;
  report.numPassedTests = report.numTotalTests;
  return { manifest, report, engine };
}

test('S13 a passing browser report cannot omit a scheduled file or collected assertion', async () => {
  const { verifyBrowserSuite } = await import('../gates/browser-evidence-manifest.mjs');
  const files = [
    { ...registeredFile('a.spec.ts', 'webkit-light'), cases: ['control'] },
    { ...registeredFile('b.spec.ts', 'webkit-light'), cases: ['S4 ABC', 'S4 XYZ'] },
  ];
  assert.throws(
    () => verifyBrowserSuite(browserResults(files, 'webkit', ['a.spec.ts'])),
    /missing reported browser file webkit-light b\.spec\.ts/u,
  );
  const data = browserResults(files, 'webkit');
  data.manifest.specs.pop();
  assert.throws(() => verifyBrowserSuite(data), /missing collected browser file/u);
  const filtered = browserResults(files, 'webkit');
  filtered.report.testResults[1].assertionResults.pop();
  filtered.report.numTotalTests -= 1;
  filtered.report.numPassedTests -= 1;
  assert.throws(() => verifyBrowserSuite(filtered), /missing assertion S4 XYZ/u);
});

test('S13 release checks each browser shard’s actual collection and execution artifacts', async (t) => {
  const { checkReleaseBrowserEvidence } = await import('../gates/browser-evidence-manifest.mjs');
  const directory = await mkdtemp(join(temporaryRoot, 'kimen-browser-manifest-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  async function fixture(engine, shard, suite, path) {
    const { manifest, report } = browserResults(
      [{ ...registeredFile(path, `${engine}-light`), cases: ['S1 a control'] }],
      engine,
    );
    const target = join(
      directory,
      `gate-evidence-browser-${engine}-${shard}`,
      `current-run.tsv.${suite}.json`,
    );
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(report));
    await writeFile(`${target}.expected.json`, JSON.stringify(manifest));
    return target;
  }
  const elementsPaths = Array.from({ length: SHARDS }, (_, index) => `elements-${index + 1}.ts`);
  for (const engine of RELEASE_BROWSER_ENGINES) {
    for (const [index, path] of elementsPaths.entries()) {
      await fixture(engine, index + 1, `test-browser-${engine}-${index + 1}-${SHARDS}`, path);
    }
    await fixture(engine, SHARDS, `test-browser-animation-${engine}`, 'animation.ts');
    await fixture(engine, SHARDS, `test-browser-ssr-${engine}`, 'ssr.ts');
  }
  for (const suite of [
    'wrapper-react',
    'wrapper-vue',
    'catalog',
    'adapter-mcp-apps',
    'mcp-server',
  ]) {
    await fixture('chromium', SHARDS, `test-browser-${suite}-chromium`, 'other.ts');
  }

  const inventory = Object.fromEntries(
    RELEASE_BROWSER_ENGINES.map((engine) => {
      const projectFiles = (files) => ({ [`${engine}-light`]: files });
      return [
        engine,
        {
          elements: projectFiles(elementsPaths),
          animation: projectFiles(['animation.ts']),
          ssr: projectFiles(['ssr.ts']),
          ...(engine === 'chromium'
            ? Object.fromEntries(
                ['wrapper:react', 'wrapper:vue', 'catalog', 'adapter-mcp-apps', 'mcp-server'].map(
                  (suite) => [suite, projectFiles(['other.ts'])],
                ),
              )
            : {}),
        },
      ];
    }),
  );
  const check = () => checkReleaseBrowserEvidence(directory, inventory);
  assert.ok(
    (await check()).includes(
      `webkit elements: verified ${SHARDS} spec files and ${SHARDS} executed tests`,
    ),
  );
  const extra = join(directory, 'gate-evidence-browser-webkit-extra');
  await mkdir(extra);
  await assert.rejects(check(), /webkit expected browser evidence artifacts/u);
  await rm(extra, { recursive: true });
  const missingAtDiscovery = JSON.parse(JSON.stringify(inventory));
  missingAtDiscovery.webkit.elements['webkit-light'].push('lost-at-discovery.ts');
  await assert.rejects(
    () => checkReleaseBrowserEvidence(directory, missingAtDiscovery),
    /webkit elements:.*missing browser file.*lost-at-discovery/u,
  );
  await fixture('webkit', 2, `test-browser-webkit-2-${SHARDS}`, elementsPaths[0]);
  await assert.rejects(check(), /webkit elements:.*duplicate functional browser file/u);
  const file = await fixture('webkit', 2, `test-browser-webkit-2-${SHARDS}`, elementsPaths[1]);
  await rm(`${file}.expected.json`);
  await assert.rejects(check(), /webkit elements:.*expected.json/u);
});

test('235 S4 requires separate mouse and touch outcomes in every engine', async () => {
  const { verifyBrowserSuite } = await import('../gates/browser-evidence-manifest.mjs');
  const root = 'packages/elements/src/components/ki-lightbox';
  const mouse = 'S4: a trusted mouse swipe advances the viewer by one image';
  const touch = 'S4: a trusted touch swipe advances the viewer by one image';
  const { reason, proof } = browserExclusions['trusted-touch-swipe'];
  const files = (engine, touchTitle = touch) => [
    {
      ...registeredFile(`${root}/ki-lightbox.browser.spec.ts`, `${engine}-light`),
      cases: [mouse],
    },
    {
      ...registeredFile(`${root}/ki-lightbox.touch.browser.spec.ts`, `${engine}-lightbox-touch`),
      cases: [touchTitle],
    },
  ];
  const excludeTouch = (data) => {
    data.report.numPassedTests -= 1;
    data.report.numPendingTests += 1;
    Object.assign(data.report.testResults[1].assertionResults[0], {
      status: 'skipped',
      fullName: touch,
      meta: {
        browserApplicability: {
          status: 'not-applicable',
          engine: data.engine,
          scenario: touch,
          key: 'trusted-touch-swipe',
          reason,
          proof,
        },
      },
    });
    return data;
  };
  for (const engine of ['firefox', 'webkit']) {
    assert.equal(verifyBrowserSuite(excludeTouch(browserResults(files(engine), engine))).passed, 1);
    assert.throws(
      () => verifyBrowserSuite(browserResults(files(engine, 'other test'), engine)),
      /missing required registration.*trusted touch/u,
    );
  }
  const chromium = browserResults(files('chromium'), 'chromium');
  assert.equal(verifyBrowserSuite(chromium).passed, 2);
  assert.throws(() => verifyBrowserSuite(excludeTouch(chromium)), /undeclared platform exclusion/u);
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
  const finalChromium = browser.find(({ label }) => label === `chromium-${SHARDS}`);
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
    ['a complete set for the wrong shard count', everyShard(2), /expected 10 shards/u],
    ['a missing shard', without('webkit', 3), /webkit shard 3\/10 has no evidence/u],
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
        SHARDS,
        shardEvidence('chromium', SHARDS).replace(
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
        SHARDS,
        shardEvidence('chromium', SHARDS).replace(/^browser\ttest-browser-mcp-server.*\n/mu, ''),
      ),
      /must record one MCP server suite for Chromium/u,
    ],
    [
      'no consumer fixtures in the final Chromium shard',
      replacing(
        'chromium',
        SHARDS,
        shardEvidence('chromium', SHARDS).replace(
          /^browser\tconsumer-contract-browser\tgreen\n/mu,
          '',
        ),
      ),
      /must record exactly one Chromium consumer fixture suite/u,
    ],
    [
      'duplicate consumer fixture evidence',
      replacing(
        'chromium',
        SHARDS,
        shardEvidence('chromium', SHARDS) +
          tsv([['browser', 'consumer-contract-browser', 'green']]),
      ),
      /must record exactly one Chromium consumer fixture suite/u,
    ],
    [
      'consumer fixtures in a shard that does not own them',
      replacing(
        'firefox',
        SHARDS,
        shardEvidence('firefox', SHARDS) + tsv([['browser', 'consumer-contract-browser', 'green']]),
      ),
      /records consumer fixtures outside the final Chromium shard/u,
    ],
    [
      'MCP browser evidence in the wrong shard',
      replacing(
        'firefox',
        SHARDS,
        shardEvidence('firefox', SHARDS) +
          tsv([['browser', 'test-browser-mcp-server:chromium', 'green']]),
      ),
      /records the MCP server suite outside the final Chromium shard/u,
    ],
    [
      'a skipped suite',
      replacing(
        'firefox',
        1,
        shardEvidence('firefox', 1).replace(`1/${SHARDS}\tgreen`, `1/${SHARDS}\tskipped`),
      ),
      /as skipped, not green/u,
    ],
    [
      'shards that disagree on their count',
      replacing('chromium', 1, shardEvidence('chromium', 1, 3)),
      /chromium shards disagree/u,
    ],
    [
      'missing Next SSR in the penultimate shard',
      replacing(
        'firefox',
        SHARDS - 1,
        shardEvidence('firefox', SHARDS - 1).replace(/^browser\ttest-next-browser:.*\n/mu, ''),
      ),
      /must record one Next SSR suite for firefox/u,
    ],
    [
      'Next SSR in the final shard',
      replacing(
        'webkit',
        SHARDS,
        shardEvidence('webkit', SHARDS) + tsv([['browser', 'test-next-browser:webkit', 'green']]),
      ),
      /records Next SSR outside the penultimate shard/u,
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
      replacing('chromium', 1, shardEvidence('chromium', SHARDS + 1)),
      /shard 11\/10, outside its count/u,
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
    ['an empty shard', replacing('webkit', SHARDS, ''), /webkit-10 is empty/u],
    [
      'a malformed shard',
      replacing('webkit', SHARDS, `${shardEvidence('webkit', SHARDS)}browser\tgreen\n`),
      /webkit-10 has a malformed row at line [0-9]+/u,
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
    node --input-type=module - "$report" <<'JS'
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
const path = 'browser.test.ts';
const title = 'S1 a control';
const workspace = process.cwd();
const identity = { path, project: process.env.KIMEN_BROWSER_ENGINE + '-fixture' };
const report = { success: true, numTotalTests: 1, numPassedTests: 1, numFailedTests: 0, numPendingTests: 0, numTodoTests: 0, testResults: [{ name: join(workspace, path), status: 'passed', assertionResults: [{ status: 'passed', title, ancestorTitles: [] }] }] };
writeFileSync(process.argv[2], JSON.stringify(report));
if (process.env.KIMEN_BROWSER_COLLECTION) {
  writeFileSync(process.env.KIMEN_BROWSER_COLLECTION, JSON.stringify({
    schemaVersion: 2, workspace, engine: process.env.KIMEN_BROWSER_ENGINE,
    planned: [identity], reported: [identity], specs: [{ ...identity, cases: [title] }],
  }));
}
JS
  if [[ " $* " == *" @kimen/vue:test-browser-wrapper "* ]] && [ "\${FIXTURE_SKIP_VUE:-}" = 1 ]; then
    printf '%s\n' '{"success":true,"numTotalTests":1,"numPassedTests":0,"numFailedTests":0,"numPendingTests":1,"numTodoTests":0}' >"$report"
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
  const last = sources.find((record) => record.label === `webkit-${SHARDS}`);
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

test('S13 Vitest collection keeps every S17 parameter and each project capability profile', async (t) => {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-registered-browser-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  const vitest = join(repositoryRoot, 'node_modules/vitest');
  await writeFile(
    join(root, 'disclosure.test.mjs'),
    `import { describe, it } from ${JSON.stringify(join(vitest, 'dist/index.js'))};
describe('Details', () => {
  it.each(['text', 'chevron'])('S17 closes from the %s', () => {});
  if (process.env.FIXTURE_HOVER === 'none') it('no-hover toolbar stays visible', () => {});
});`,
  );
  await writeFile(
    join(root, 'vitest.config.mjs'),
    `export default { test: { projects: ['hover', 'none'].map((profile) => ({
  test: { name: 'firefox-' + profile, env: { FIXTURE_HOVER: profile }, include: ['disclosure.test.mjs'] },
})) } };`,
  );
  const collectionPath = join(root, 'expected.json');
  const reportPath = join(root, 'report.json');
  const result = spawnSync(
    process.execPath,
    [
      join(vitest, 'vitest.mjs'),
      'run',
      '--reporter=json',
      `--outputFile.json=${reportPath}`,
      `--reporter=${join(repositoryRoot, 'scripts/gates/vitest-browser-collection.mjs')}`,
    ],
    {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        KIMEN_BROWSER_COLLECTION: collectionPath,
        KIMEN_BROWSER_ENGINE: 'firefox',
        KIMEN_BROWSER_WORKSPACE: root,
      },
    },
  );
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const manifest = JSON.parse(await readFile(collectionPath, 'utf8'));
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  const { verifyBrowserSuite } = await import('../gates/browser-evidence-manifest.mjs');
  const verify = () => verifyBrowserSuite({ manifest, engine: 'firefox', report });
  const byProject = new Map(manifest.specs.map(({ project, cases }) => [project, cases]));
  assert.deepEqual(byProject.get('firefox-hover').sort(), [
    'Details > S17 closes from the chevron',
    'Details > S17 closes from the text',
  ]);
  assert.ok(byProject.get('firefox-none').includes('Details > no-hover toolbar stays visible'));
  assert.equal(verify().passed, 5);
  const copy = manifest.reported.findIndex(({ project }) => project === 'firefox-hover');
  const assertions = report.testResults[copy].assertionResults;
  const [chevron] = assertions.splice(
    assertions.findIndex(({ title }) => title.endsWith('chevron')),
    1,
  );
  report.numPassedTests -= 1;
  report.numTotalTests -= 1;
  assert.throws(verify, /firefox-hover.*missing assertion.*S17 closes from the chevron/u);
  assertions.push(chevron);
  report.numPassedTests += 1;
  report.numTotalTests += 1;
  report.testResults[copy].assertionResults[0] = chevron;
  assert.throws(verify, /firefox-hover.*missing assertion/u);
});

test('S13 evidence commands fail on missing input when invoked through symlinks', async (t) => {
  const root = await mkdtemp(join(temporaryRoot, 'kimen-symlink-evidence-'));
  t.after(() => rm(root, { force: true, recursive: true }));
  for (const [command, arguments_] of [
    ['check-browser-execution.mjs', ['vitest', 'missing.json', 'chromium']],
    ['browser-evidence-manifest.mjs', ['verify-report', 'missing.json', 'chromium']],
  ]) {
    const executable = join(root, command);
    await symlink(join(repositoryRoot, 'scripts/gates', command), executable);
    const result = spawnSync(process.execPath, [executable, ...arguments_], {
      cwd: root,
      encoding: 'utf8',
    });
    assert.equal(result.status, 1, `${command}: ${result.stdout + result.stderr}`);
    assert.match(result.stderr, /missing\.json/u);
  }
});

test('S13 a file missing from discovery and an unregistered Details case cannot both go green', async () => {
  const { verifyBrowserSuite } = await import('../gates/browser-evidence-manifest.mjs');
  const lightbox = 'packages/elements/src/components/ki-lightbox/ki-lightbox.browser.spec.ts';
  const details = 'packages/elements/src/components/ki-details/ki-details.browser.spec.ts';
  const project = 'webkit-light';
  const discovered = [registeredFile(details, project)];
  const scheduled = { [project]: [details, lightbox] };
  const { checkBrowserInventory } = await import('../gates/browser-evidence-manifest.mjs');
  assert.equal(typeof checkBrowserInventory, 'function');
  assert.throws(() => checkBrowserInventory(discovered, scheduled), /missing.*ki-lightbox/u);
  const discoveredScale = [registeredFile('overlay.spec.ts', 'webkit-overlay-arrow-1')];
  assert.throws(
    () =>
      checkBrowserInventory(discoveredScale, {
        'webkit-overlay-arrow-1': ['overlay.spec.ts'],
        'webkit-overlay-arrow-1.25': ['overlay.spec.ts'],
      }),
    /missing.*webkit-overlay-arrow-1\.25/u,
  );
  assert.throws(
    () => verifyBrowserSuite(browserResults([{ ...discovered[0], cases: ['control'] }], 'webkit')),
    /missing required registration.*S10/u,
  );
});

test('S13 inventory regeneration compares discovery through JSON formatting', async () => {
  const { matchesRecordedInventory } = await import('../gates/generate-browser-inventory.mjs');
  const discovery = { chromium: { elements: { 'chromium-light': ['lightbox.spec.ts'] } } };
  const formatted = '{"chromium":{"elements":{"chromium-light":["lightbox.spec.ts"]}}}\n';
  assert.equal(matchesRecordedInventory(formatted, discovery), true);
  assert.equal(
    matchesRecordedInventory(formatted.replace('lightbox', 'details'), discovery),
    false,
  );
});
