#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { fileURLToPath, pathToFileURL } from 'node:url';

const browserFixtures = fileURLToPath(
  new URL('../tests/consumer-contract.browser.spec.mjs', import.meta.url),
);

export async function runBrowserFixtures(file = browserFixtures, reportPath) {
  const tests = run({ files: [file] });
  let summary;
  let passed = 0;
  let skippedOrTodo = 0;
  tests.on('data', ({ type, data }) => {
    if (type !== 'test:summary') return;
    // Node reports an empty file itself as a passing test in the outer summary.
    // Only the child runner's summary counts tests declared in the file.
    if (data.file === undefined) summary = data;
    else {
      passed += data.counts.passed;
      skippedOrTodo += data.counts.skipped + data.counts.todo;
    }
  });
  await pipeline(tests.compose(spec), process.stdout, { end: false });
  if (!summary?.success) throw new Error('consumer browser fixtures failed');
  if (passed === 0) throw new Error('no consumer browser fixture passed');
  if (skippedOrTodo > 0) throw new Error('consumer browser fixtures contain skipped or todo tests');
  if (reportPath) {
    await writeFile(
      reportPath,
      `${JSON.stringify({
        success: true,
        numTotalTests: passed,
        numPassedTests: passed,
        numFailedTests: 0,
        numPendingTests: 0,
        numTodoTests: 0,
      })}\n`,
    );
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  runBrowserFixtures(undefined, process.argv[2]).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
