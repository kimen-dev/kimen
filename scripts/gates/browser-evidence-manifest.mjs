// @spec:018-project-integrity-hardening#S13
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

import {
  RELEASE_BROWSER_ENGINES,
  RELEASE_BROWSER_SHARD_COUNT,
} from '../release/compose-gate-evidence.mjs';
import { countExecutedTests } from './check-browser-execution.mjs';
import releaseInventory from './release-browser-inventory.json' with { type: 'json' };

const chromiumSuites = [
  'wrapper:react',
  'wrapper:vue',
  'catalog',
  'adapter-mcp-apps',
  'mcp-server',
];

const requiredCases = {
  'packages/elements/src/components/ki-lightbox/ki-lightbox.browser.spec.ts': [
    'S4: a trusted mouse swipe advances the viewer by one image',
  ],
  'packages/elements/src/components/ki-lightbox/ki-lightbox.touch.browser.spec.ts': [
    'S4: a trusted touch swipe advances the viewer by one image',
  ],
  'packages/elements/src/components/ki-details/ki-details.browser.spec.ts': [
    'S10 reveals the matching ordinary answer during native text search',
    'S10 reveals the matching marked answer during native text search',
    'S17 double-clicking the summary text leaves the disclosure closed without selecting text',
    'S17 double-clicking the summary chevron leaves the disclosure closed without selecting text',
  ],
  'packages/elements/src/components/ki-ai-label/ki-ai-label.browser.spec.ts': [
    'S15 paints the same hover layer as the filled secondary button',
  ],
};

const fileKey = (project, path) => `${project} ${path}`;

export function checkBrowserInventory(discovered, inventory) {
  if (!inventory || !Object.keys(inventory).length)
    throw new Error('missing versioned browser inventory');
  const actual = new Set(discovered.map(({ project, path }) => fileKey(project, path)));
  const expected = new Set(
    Object.entries(inventory).flatMap(([project, paths]) =>
      paths.map((path) => fileKey(project, path)),
    ),
  );
  const differences = [
    ...[...expected].filter((key) => !actual.has(key)).map((key) => `missing browser file ${key}`),
    ...[...actual]
      .filter((key) => !expected.has(key))
      .map((key) => `unplanned browser file ${key}`),
  ];
  if (differences.length) throw new Error(differences.join('\n'));
}

export function verifyBrowserSuite({ manifest, engine, report }) {
  if (manifest.schemaVersion !== 2 || manifest.engine !== engine) {
    throw new Error(`missing or mismatched ${engine} browser collection manifest`);
  }
  const passed = countExecutedTests(report, 'vitest', engine, manifest);
  for (const { path, project, cases } of manifest.specs) {
    for (const required of requiredCases[path] ?? []) {
      if (!cases.includes(required))
        throw new Error(`${project} ${path}: missing required registration ${required}`);
    }
  }
  return { passed, files: manifest.specs };
}

export async function verifyBrowserReport(reportFile, engine) {
  const [report, manifest] = await Promise.all(
    [reportFile, `${reportFile}.expected.json`].map(async (file) =>
      JSON.parse(await readFile(file, 'utf8')),
    ),
  );
  return verifyBrowserSuite({ manifest, engine, report });
}

async function verifyShards(directory, engine, suite, shards, inventory) {
  const identities = new Set();
  let passed = 0;
  const discovered = [];
  for (const shard of shards) {
    const index = shard.split('-').at(-1);
    const id =
      suite === 'elements'
        ? `test-browser-${engine}-${index}-${RELEASE_BROWSER_SHARD_COUNT}`
        : `test-browser-${suite.replaceAll(':', '-')}-${engine}`;
    const result = await verifyBrowserReport(
      join(directory, shard, `current-run.tsv.${id}.json`),
      engine,
    );
    passed += result.passed;
    for (const { project, path } of result.files) {
      const identity = fileKey(project, path);
      if (identities.has(identity))
        throw new Error(`duplicate functional browser file ${project} ${path}`);
      identities.add(identity);
      discovered.push({ project, path });
    }
  }
  checkBrowserInventory(discovered, inventory);
  return `${engine} ${suite}: verified ${identities.size} spec files and ${passed} executed tests`;
}

export async function checkReleaseBrowserEvidence(directory, inventory = releaseInventory) {
  const artifacts = await readdir(directory);
  const shardsByEngine = RELEASE_BROWSER_ENGINES.map((engine) => {
    const prefix = `gate-evidence-browser-${engine}-`;
    const shards = Array.from(
      { length: RELEASE_BROWSER_SHARD_COUNT },
      (_, index) => `${prefix}${index + 1}`,
    );
    const actual = artifacts.filter((name) => name.startsWith(prefix));
    if (actual.length !== shards.length || shards.some((name) => !actual.includes(name))) {
      throw new Error(
        `${engine} expected browser evidence artifacts for shards 1 through ${shards.length}`,
      );
    }
    return { engine, shards };
  });
  const runs = shardsByEngine.flatMap(({ engine, shards }) => {
    const last = shards.at(-1);
    return [
      ['elements', shards],
      ...['ssr', 'animation', ...(engine === 'chromium' ? chromiumSuites : [])].map((suite) => [
        suite,
        [last],
      ]),
    ].map(async ([suite, selectedShards]) => {
      try {
        return await verifyShards(
          directory,
          engine,
          suite,
          selectedShards,
          inventory[engine]?.[suite],
        );
      } catch (error) {
        throw new Error(`${engine} ${suite}: ${error.message}`, { cause: error });
      }
    });
  });
  const results = await Promise.allSettled(runs);
  const failures = results
    .filter(({ status }) => status === 'rejected')
    .map(({ reason }) => reason);
  if (failures.length)
    throw new AggregateError(failures, failures.map(({ message }) => message).join('\n'));
  return results.map(({ value }) => value);
}

if (import.meta.main) {
  try {
    const [, , action, input, engine] = process.argv;
    if (action === 'check' && input && !engine) {
      const results = await checkReleaseBrowserEvidence(input);
      process.stdout.write(`${results.join('\n')}\n`);
    } else if (action === 'verify-report' && input && engine) {
      const { passed } = await verifyBrowserReport(input, engine);
      process.stdout.write(String(passed));
    } else {
      throw new Error(
        'usage: browser-evidence-manifest.mjs check <artifacts> | verify-report <report> <engine>',
      );
    }
  } catch (error) {
    process.stderr.write(`browser evidence manifest: ${error.message}\n`);
    process.exitCode = 1;
  }
}
