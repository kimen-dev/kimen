import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';

import browserExclusions from '../../packages/elements/browser-tests/browser-exclusions.json' with {
  type: 'json',
};

import releaseInventory from './release-browser-inventory.json' with { type: 'json' };

const nonempty = (value) => typeof value === 'string' && value.trim().length > 0;
const keyFor = ({ project, path }) => JSON.stringify([project, path]);
const labelFor = ({ project, path }) => `${project} ${path}`;

function indexSpecs(entries, label) {
  const index = new Map();
  for (const entry of entries) {
    if (
      !nonempty(entry.project) ||
      !nonempty(entry.path) ||
      isAbsolute(entry.path) ||
      entry.path === '..' ||
      entry.path.startsWith(`..${sep}`)
    )
      throw new Error(`invalid ${label} browser file identity`);
    const key = keyFor(entry);
    if (index.has(key)) throw new Error(`duplicate ${label} browser file ${labelFor(entry)}`);
    index.set(key, entry);
  }
  return index;
}

function checkCaseNames(spec, assertions, failures) {
  const actual = new Map();
  for (const { ancestorTitles, title } of assertions) {
    if (!Array.isArray(ancestorTitles) || !nonempty(title)) {
      failures.push(`${labelFor(spec)}: browser assertion is missing its full name`);
      continue;
    }
    const name = [...ancestorTitles, title].join(' > ');
    actual.set(name, (actual.get(name) ?? 0) + 1);
  }
  for (const name of spec.cases) {
    const copies = actual.get(name) ?? 0;
    if (!copies) failures.push(`${labelFor(spec)}: missing assertion ${name}`);
    else actual.set(name, copies - 1);
  }
  for (const [name, copies] of actual) {
    if (copies) failures.push(`${labelFor(spec)}: unplanned or duplicate assertion ${name}`);
  }
}

export function checkExpectedBrowserFiles({ workspace, planned, specs, reported }, files) {
  if (
    !isAbsolute(workspace ?? '') ||
    ![planned, specs, reported].every((entries) => Array.isArray(entries) && entries.length) ||
    !Array.isArray(files) ||
    reported.length !== files.length
  )
    throw new Error('incomplete browser collection or execution evidence');

  const schedule = indexSpecs(planned, 'scheduled');
  const collected = indexSpecs(specs, 'collected');
  const run = indexSpecs(reported, 'reported');
  const failures = [];
  for (const [key, spec] of schedule) {
    if (!collected.has(key)) failures.push(`missing collected browser file ${labelFor(spec)}`);
    if (!run.has(key)) failures.push(`missing reported browser file ${labelFor(spec)}`);
  }
  for (const [key, spec] of collected) {
    if (!schedule.has(key)) failures.push(`unplanned collected browser file ${labelFor(spec)}`);
    if (!Array.isArray(spec.cases) || !spec.cases.length || !spec.cases.every(nonempty))
      failures.push(`${labelFor(spec)}: missing collected assertions`);
  }
  for (const [index, identity] of reported.entries()) {
    const { name, assertionResults } = files[index];
    const spec = collected.get(keyFor(identity));
    if (
      !spec ||
      !nonempty(name) ||
      relative(workspace, resolve(workspace, name)) !== identity.path
    ) {
      failures.push(`unplanned or mismatched reported browser file ${labelFor(identity)}`);
      continue;
    }
    if (Array.isArray(spec.cases)) checkCaseNames(spec, assertionResults, failures);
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

function verifyExclusion(test, engine, path, project) {
  const parts = [...(Array.isArray(test.ancestorTitles) ? test.ancestorTitles : []), test.title];
  const fullName = parts.join(' > ');
  const projects = Object.values(releaseInventory[engine] ?? {})
    .flatMap(Object.entries)
    .filter(([, files]) => files.includes(path))
    .map(([name]) => name);
  const evidence = test?.meta?.browserApplicability;
  const key = evidence?.key;
  const rule =
    typeof key === 'string' && Object.hasOwn(browserExclusions, key)
      ? browserExclusions[key]
      : undefined;
  if (
    evidence?.status !== 'not-applicable' ||
    evidence.engine !== engine ||
    !rule?.engines.includes(engine) ||
    projects.length !== 1 ||
    projects[0] !== project ||
    !Array.isArray(test.ancestorTitles) ||
    !test.ancestorTitles.every(nonempty) ||
    test.fullName !== parts.join(' ') ||
    !nonempty(test.title) ||
    !nonempty(rule.reason) ||
    !nonempty(rule.proof) ||
    evidence.scenario !== fullName ||
    evidence.reason !== rule.reason ||
    evidence.proof !== rule.proof ||
    !rule.scenarios[path]?.includes(fullName)
  ) {
    throw new Error(
      `undeclared platform exclusion for skipped browser assertion ${engine} ${project} ${path}: ${fullName} (${evidence?.key ?? 'missing key'})`,
    );
  }
}

function explicitPlatformExclusions(report, engine, expected) {
  const workspace = expected?.workspace ?? process.cwd();
  const files = report?.testResults;
  if (
    !Array.isArray(files) ||
    !files.length ||
    files.some((file) => file?.status !== 'passed' || !Array.isArray(file.assertionResults))
  )
    throw new Error('incomplete Vitest file execution evidence');

  let passed = 0;
  let excluded = 0;
  for (const [index, { name, assertionResults }] of files.entries()) {
    for (const test of assertionResults) {
      if (test?.status === 'passed' && test.meta?.browserApplicability === undefined) {
        passed += 1;
      } else if (test?.status === 'skipped') {
        const path = nonempty(name) ? relative(workspace, resolve(workspace, name)) : '';
        verifyExclusion(test, engine, path, expected?.reported?.[index]?.project);
        excluded += 1;
      } else {
        throw new Error('Vitest report contains a failed or pending test');
      }
    }
  }
  if (passed !== report.numPassedTests)
    throw new Error('Vitest report must match its passing count');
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
  const excluded = runner === 'vitest' ? explicitPlatformExclusions(report, engine, expected) : 0;
  if (total !== passed + excluded || pending !== excluded) {
    throw new Error('report counts do not match executed tests and declared platform exclusions');
  }
  if (expected) checkExpectedBrowserFiles(expected, report.testResults);
  return passed;
}

if (import.meta.main) {
  try {
    const [, , runner, file, engine] = process.argv;
    const report = JSON.parse(await readFile(file, 'utf8'));
    process.stdout.write(String(countExecutedTests(report, runner, engine)));
  } catch (error) {
    console.error(`browser test report: ${error.message}`);
    process.exitCode = 1;
  }
}
