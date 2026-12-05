import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browserEngines = new Set(['chromium', 'firefox', 'webkit']);
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;

function requireLightboxSwipeEvidence(files, engine) {
  const lightbox = files.filter(
    ({ name }) => typeof name === 'string' && basename(name) === 'ki-lightbox.browser.spec.ts',
  );
  for (const { assertionResults } of lightbox) {
    const swipes = (pointer) =>
      assertionResults.filter(
        (assertion) =>
          assertion?.title === `S4: a trusted ${pointer} swipe advances the viewer by one image`,
      );
    const mouse = swipes('mouse');
    const touch = swipes('touch');
    const touchRecorded =
      touch[0]?.status === 'passed' || (engine !== 'chromium' && touch[0]?.status === 'skipped');
    if (
      mouse.length !== 1 ||
      mouse[0]?.status !== 'passed' ||
      touch.length !== 1 ||
      !touchRecorded
    ) {
      throw new Error('235 S4 requires a passing mouse swipe and a touch swipe outcome');
    }
  }
}

function explicitPlatformExclusions(report, engine) {
  const files = report?.testResults;
  if (
    !Array.isArray(files) ||
    !files.length ||
    files.some((file) => file?.status !== 'passed' || !Array.isArray(file.assertionResults))
  )
    throw new Error('incomplete Vitest file execution evidence');

  const assertions = files.flatMap(({ assertionResults }) => assertionResults);
  const passed = assertions.filter(
    (test) => test?.status === 'passed' && test.meta?.browserApplicability === undefined,
  ).length;
  const excluded = assertions.filter((test) => {
    const applicability = test?.meta?.browserApplicability;
    return (
      test?.status === 'skipped' &&
      browserEngines.has(engine) &&
      applicability?.status === 'not-applicable' &&
      applicability.engine === engine &&
      nonempty(test.fullName) &&
      nonempty(applicability.scenario) &&
      nonempty(applicability.reason)
    );
  }).length;
  if (passed !== report.numPassedTests || passed + excluded !== assertions.length)
    throw new Error(
      'Vitest report must match its passing count with zero failed, skipped or pending tests beyond declared platform exclusions',
    );
  requireLightboxSwipeEvidence(files, engine);
  return excluded;
}

export function countExecutedTests(report, runner, engine) {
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
    failed !== 0 ||
    todo !== 0
  ) {
    throw new Error(
      `expected execution evidence with tests passed and zero failed, skipped or pending tests (passed ${passed}, pending ${pending}, todo ${todo})`,
    );
  }
  if (runner !== 'vitest' && runner !== 'node') {
    throw new Error(`unknown browser test reporter: ${runner}`);
  }
  const excluded = runner === 'vitest' ? explicitPlatformExclusions(report, engine) : 0;
  if (total !== passed + excluded || pending !== excluded) {
    throw new Error('report counts do not match executed tests and declared platform exclusions');
  }
  return passed;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const [, , runner, file, engine] = process.argv;
    const report = JSON.parse(await readFile(file, 'utf8'));
    process.stdout.write(String(countExecutedTests(report, runner, engine)));
  } catch (error) {
    console.error(`browser test report: ${error.message}`);
    process.exitCode = 1;
  }
}
