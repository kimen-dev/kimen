import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function countExecutedTests(report, runner) {
  const {
    success,
    numTotalTests: total,
    numPassedTests: passed,
    numFailedTests: failed,
    numPendingTests: pending,
    numTodoTests: todo,
  } = report ?? {};
  if (
    success !== true ||
    !Number.isSafeInteger(passed) ||
    passed < 1 ||
    total !== passed ||
    failed !== 0 ||
    pending !== 0 ||
    todo !== 0
  ) {
    throw new Error(
      `expected execution evidence with tests passed and zero failed, skipped or pending tests (passed ${passed}, pending ${pending}, todo ${todo})`,
    );
  }
  if (runner === 'vitest') {
    const files = report.testResults;
    if (
      !Array.isArray(files) ||
      !files.length ||
      files.some((file) => file?.status !== 'passed' || !Array.isArray(file.assertionResults))
    )
      throw new Error('incomplete Vitest file execution evidence');
    const assertions = files.flatMap(({ assertionResults }) => assertionResults);
    if (assertions.length !== passed || assertions.some((test) => test?.status !== 'passed')) {
      throw new Error('Vitest assertions do not match the passing execution count');
    }
  } else if (runner !== 'node') {
    throw new Error(`unknown browser test reporter: ${runner}`);
  }
  return passed;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [, , runner, file] = process.argv;
    const report = JSON.parse(await readFile(file, 'utf8'));
    process.stdout.write(String(countExecutedTests(report, runner)));
  } catch (error) {
    console.error(`browser test report: ${error.message}`);
    process.exitCode = 1;
  }
}
