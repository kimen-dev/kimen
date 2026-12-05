// @spec:018-project-integrity-hardening#S13
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { RELEASE_BROWSER_ENGINES } from '../release/compose-gate-evidence.mjs';
import { countExecutedTests } from './check-browser-execution.mjs';

const chromiumSuites = [
  'wrapper:react',
  'wrapper:vue',
  'catalog',
  'adapter-mcp-apps',
  'mcp-server',
];

export function verifyBrowserSuite({ manifest, engine, report }) {
  if (manifest.schemaVersion !== 2 || manifest.engine !== engine) {
    throw new Error(`missing or mismatched ${engine} browser collection manifest`);
  }
  const passed = countExecutedTests(report, 'vitest', engine, manifest);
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

async function verifyShards(directory, engine, suite, shards) {
  const identities = new Set();
  let passed = 0;
  for (const shard of shards) {
    const index = shard.split('-').at(-1);
    const id =
      suite === 'elements'
        ? `test-browser-${engine}-${index}-${shards.length}`
        : `test-browser-${suite.replaceAll(':', '-')}-${engine}`;
    const result = await verifyBrowserReport(
      join(directory, shard, `current-run.tsv.${id}.json`),
      engine,
    );
    passed += result.passed;
    for (const { project, path } of result.files) {
      const identity = JSON.stringify([project, path]);
      if (identities.has(identity))
        throw new Error(`duplicate functional browser file ${project} ${path}`);
      identities.add(identity);
    }
  }
  return `${engine} ${suite}: verified ${identities.size} spec files and ${passed} executed tests`;
}

export async function checkReleaseBrowserEvidence(directory) {
  const artifacts = await readdir(directory);
  const runs = RELEASE_BROWSER_ENGINES.flatMap((engine) => {
    const shards = artifacts.filter((name) => name.startsWith(`gate-evidence-browser-${engine}-`));
    const last = `gate-evidence-browser-${engine}-${shards.length}`;
    return [
      ['elements', shards],
      ...['animation', ...(engine === 'chromium' ? chromiumSuites : [])].map((suite) => [
        suite,
        [last],
      ]),
    ].map(async ([suite, selectedShards]) => {
      try {
        if (!selectedShards.length) throw new Error('no browser shards found');
        return await verifyShards(directory, engine, suite, selectedShards);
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

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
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
