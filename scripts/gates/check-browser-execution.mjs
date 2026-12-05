import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, matchesGlob, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const browserEngines = new Set(['chromium', 'firefox', 'webkit']);
const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
export const scenarioIds = (title) => title.match(/\bS[1-9][0-9]*\b/gu) ?? [];

export function checkExpectedBrowserFiles({ workspace, specs }, files) {
  const expected = new Map(specs.map((spec) => [spec.path, spec]));
  const seen = new Map();
  const failures = [];
  for (const { name, assertionResults } of files) {
    if (!nonempty(name)) {
      failures.push('browser file result is missing its path');
      continue;
    }
    const path = relative(workspace, resolve(workspace, name));
    if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
      failures.push(`browser file is outside the planned workspace: ${name}`);
      continue;
    }
    // Screenshot comparisons use their own expected-baseline inventory.
    if (matchesGlob(path, '**/*.visual*.browser.spec.{ts,tsx}')) continue;
    const plan = expected.get(path);
    if (!plan) {
      failures.push(`unplanned functional browser file ${path}`);
      continue;
    }
    seen.set(path, (seen.get(path) ?? 0) + 1);
    const titles = new Map(assertionResults.map((test) => [test.title, test]));
    const scenarios = new Set(
      assertionResults.flatMap((test) => scenarioIds(test.fullName ?? test.title ?? '')),
    );
    for (const scenario of plan.scenarios) {
      if (!scenarios.has(scenario)) failures.push(`${path}: missing scenario ${scenario}`);
    }
    for (const { title, reasons } of plan.cases) {
      const test = titles.get(title);
      if (!test) failures.push(`${path}: missing assertion ${title}`);
      else if (
        test.status === 'skipped' &&
        reasons &&
        !reasons.includes(test.meta?.browserApplicability?.reason)
      ) {
        failures.push(`${path}: ${title} has an undeclared capability exclusion`);
      }
    }
  }
  for (const { path, copies } of specs) {
    const actual = seen.get(path) ?? 0;
    if (actual < copies)
      failures.push(`missing functional browser file ${path} (${actual}/${copies})`);
    else if (actual > copies)
      failures.push(`duplicate functional browser file ${path} (${actual}/${copies})`);
  }
  if (failures.length) throw new Error(failures.join('\n'));
}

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
      nonempty(test.title) &&
      applicability.scenario === test.title &&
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

export function countExecutedTests(report, runner, engine, expected) {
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
  if (expected) checkExpectedBrowserFiles(expected, report.testResults);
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
