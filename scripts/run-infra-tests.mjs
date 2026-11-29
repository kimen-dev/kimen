#!/usr/bin/env node
// Runs the infrastructure tests (scripts/tests/*.test.mjs) in one node --test
// invocation. With --workflows it runs only the ones that read the workflows:
// what a pull request that changes nothing but workflows needs
// (scripts/gates/classify-ci-scope.mjs, scope `workflows`).
import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const INFRASTRUCTURE_TEST = /^[a-z0-9][a-z0-9-]*\.test\.mjs$/u;
// A test reads the workflows when it names their directory. One that names it
// only as data, never reading a workflow, opts out with the marker line, so
// the workflow scope stays a shortcut. Those tests run on a checkout with
// nothing installed (scripts/tests/ci-scope.test.mjs checks their imports).
const WORKFLOW_DIRECTORY = /\.github\/workflows\b/u;
const WORKFLOW_DATA_ONLY = /^\/\/ @workflows: data only$/mu;
// Files a dedicated gate already runs in the same core pass stay out of the
// infra-tests discovery, so no test executes twice per PR (Art. X):
// consumer-contract has its own wrapper scripts; the public-api set runs
// inside the public-api gate (`pnpm run check:api`).
const DEDICATED_TEST_FILES = new Set([
  'consumer-contract.test.mjs',
  'css-token-surface.test.mjs',
  'public-api.test.mjs',
  'public-api-gate.test.mjs',
  'public-api-snapshot.test.mjs',
]);

export function selectInfrastructureTestFiles(entries) {
  return entries
    .filter((entry) => INFRASTRUCTURE_TEST.test(entry) && !DEDICATED_TEST_FILES.has(entry))
    .toSorted((left, right) => left.localeCompare(right));
}

/** The infrastructure tests that read the workflows, by their source text. */
export async function selectWorkflowTestFiles(entries, readSource) {
  const files = selectInfrastructureTestFiles(entries);
  const sources = await Promise.all(files.map((file) => readSource(file)));
  return files.filter(
    (_file, index) =>
      WORKFLOW_DIRECTORY.test(sources[index]) && !WORKFLOW_DATA_ONLY.test(sources[index]),
  );
}

export function parseInfrastructureArguments(arguments_) {
  if (arguments_.length === 0) return { workflows: false };
  if (arguments_.length === 1 && arguments_[0] === '--workflows') return { workflows: true };
  throw new Error('usage: run-infra-tests.mjs [--workflows]');
}

export function runInfrastructureTests({
  entries,
  repositoryRoot,
  testsDirectory,
  execute = spawnSync,
  executable = process.execPath,
  environment = process.env,
}) {
  const files = selectInfrastructureTestFiles(entries);
  if (files.length === 0) {
    throw new Error('run-infra-tests: no infrastructure tests discovered');
  }
  const result = execute(
    executable,
    ['--test', ...files.map((file) => join(testsDirectory, file))],
    {
      cwd: repositoryRoot,
      env: environment,
      stdio: 'inherit',
    },
  );
  if (result.error) {
    throw result.error;
  }
  return { files, status: result.status ?? 1 };
}

export async function runInfrastructureCli({
  arguments_ = [],
  listDirectory = readdir,
  readText = (path) => readFile(path, 'utf8'),
  execute = spawnSync,
  executable = process.execPath,
  environment = process.env,
  setExitCode = () => undefined,
} = {}) {
  const { workflows } = parseInfrastructureArguments(arguments_);
  const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
  const testsDirectory = join(repositoryRoot, 'scripts/tests');
  const entries = await listDirectory(testsDirectory);
  const result = runInfrastructureTests({
    entries: workflows
      ? await selectWorkflowTestFiles(entries, (file) => readText(join(testsDirectory, file)))
      : entries,
    repositoryRoot,
    testsDirectory,
    execute,
    executable,
    environment,
  });
  setExitCode(result.status);
  return result;
}

const invokedPath = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : null;
if (invokedPath === import.meta.url) {
  runInfrastructureCli({
    arguments_: process.argv.slice(2),
    setExitCode: (value) => (process.exitCode = value),
  }).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
