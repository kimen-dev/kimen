import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, it } from 'vitest';

it('rejects native evidence when all marked cases are skipped or the file is focused', async () => {
  const { testEvidence, requireEvidence } = await import('./native-traceability.mjs');
  const spec = '277-react-native-foundation';
  const marker = `// @spec:${spec}\n`;
  const neverRuns = [
    'xdescribe("suite", () => { it("S7 skipped", () => null); });',
    'describe.skip("suite", () => { test("S7 skipped", () => null); });',
    'describe.skip.each([1])("suite", () => { it("S7 skipped", () => null); });',
    'import { xdescribe as omitted } from "@jest/globals"; omitted("suite", () => { it("S7 skipped", () => null); });',
    'import * as jestCases from "@jest/globals"; jestCases.describe["skip"]("suite", () => { it("S7 skipped", () => null); });',
    'xit("S7 skipped", () => null);',
    'xtest("S7 skipped", () => null);',
    'it.skip("S7 skipped", () => null);',
    'test.concurrent.skip("S7 skipped", () => null);',
    'it.todo("S7 skipped");',
    'test.todo("S7 skipped");',
    'describe.only("suite", () => { it("S7 focused", () => null); });',
    'fdescribe("suite", () => { test("S7 focused", () => null); });',
    'test("S7 filtered by another test", () => null); test.only("focused", () => null);',
    'it("S7 filtered by another test", () => null); fit("focused", () => null);',
    'test("S7 filtered by another suite", () => null); describe.only("focused", () => { it("other", () => null); });',
  ];
  for (const source of neverRuns) {
    expect(
      () => requireEvidence([testEvidence(marker + source)], null, spec, ['S7']),
      source,
    ).toThrow('S7');
  }
  expect(() =>
    requireEvidence(
      [testEvidence(marker + 'describe("suite", () => { it("S7 runs", () => null); });')],
      null,
      spec,
      ['S7'],
    ),
  ).not.toThrow();
});

it('keeps test evidence when local helpers or parameters shadow Jest names', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    import { test as caseTest } from '@jest/globals';
    import * as jestCases from '@jest/globals';
    function fit(width, limit) { return width <= limit; }
    const xit = (run) => run();
    function run(test, jestCases) {
      test.only('calculate size');
      jestCases.describe.skip('local helper');
    }
    caseTest('S1 fits', () => fit(3, 5));
    xit(() => null);
    it('S2 registered outside the local helper', () => null);
    {
      const caseTest = (label, run) => run();
      caseTest('S9 local helper', () => null);
    }
    jestCases.test('S3 is also registered', () => null);
  `;
  expect(testEvidence(source).ids).toEqual(new Set(['S1', 'S2', 'S3']));
});

it('ignores scenarios inside an aliased skipped suite', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    import * as cases from '@jest/globals';
    const { describe: suite } = cases;
    const { skip: omit } = suite;
    omit('skipped suite', () => test('S1 skipped', () => null));
    const scenario = test;
    scenario('S2 runs', () => null);
  `;
  expect(testEvidence(source).ids).toEqual(new Set(['S2']));
});

it('discards all evidence when an aliased focused test filters the file', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    import { test as scenario } from '@jest/globals';
    const focused = scenario.only;
    const focus = focused;
    test('S1 filtered', () => null);
    focus('S2 focused', () => null);
  `;
  expect(testEvidence(source).ids).toEqual(new Set());
});

it('rejects assignments that make Jest aliases depend on execution order', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  expect(() =>
    testEvidence(`
      let runSuite;
      runSuite = describe.skip;
      runSuite('skipped suite', () => test('S1 skipped', () => null));
    `),
  ).toThrow('Jest registration alias');
});

it('requires suite callbacks inline so skipped aliases cannot lend coverage', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  expect(() =>
    testEvidence(`
      const register = () => test('S1 skipped', () => null);
      const omit = describe.skip;
      omit('skipped suite', register);
    `),
  ).toThrow('inline');
});

function circusEvidence(source) {
  const rootDir = realpathSync(mkdtempSync(join(tmpdir(), 'kimen-circus-')));
  const path = join(rootDir, 'scenarios.test.js');
  const jest = fileURLToPath(new URL('../node_modules/jest/bin/jest.js', import.meta.url));
  try {
    writeFileSync(path, source);
    const json = execFileSync(
      process.execPath,
      [
        jest,
        '--runInBand',
        '--json',
        '--runTestsByPath',
        path,
        '--config',
        JSON.stringify({ rootDir, testRunner: 'jest-circus/runner', transform: {} }),
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(json)
      .testResults[0].assertionResults.filter(({ status }) => status === 'passed')
      .map(({ title }) => title.split(' ')[0]);
  } finally {
    rmSync(rootDir, { recursive: true, force: true });
  }
}

it.each([
  [
    'object-held skip',
    'const suites = { off: describe.skip };',
    "suites.off('off', () => test('S1 skipped', () => {}));",
  ],
  [
    'destructured skip',
    'const suites = { off: describe.skip }; const { off } = suites;',
    "off('off', () => test('S1 skipped', () => {}));",
  ],
  [
    'reassigned skip',
    'const suites = { off: describe.skip }; let suite = describe; suite = suites.off;',
    "suite('off', () => test('S1 skipped', () => {}));",
  ],
  [
    'spread-argument wrapper',
    'const omit = (...args) => describe.skip(...args);',
    "omit('off', () => test('S1 skipped', () => {}));",
  ],
  [
    'suite callback wrapper',
    "const omit = (register) => describe.skip('off', () => register());",
    "omit(() => test('S1 skipped', () => {}));",
  ],
  [
    'parenthesized realm alias',
    'const store = { realm: (globalThis) };',
    "store.realm.describe.skip('off', () => test('S1 skipped', () => {}));",
  ],
  [
    'dynamic descriptor key',
    "const key = ['describe'].join(''); const skip = Object.getOwnPropertyDescriptor(globalThis, key).value.skip;",
    "skip('off', () => test('S1 skipped', () => {}));",
  ],
])('rejects %s when Circus skips the marked case', async (_name, alias, register) => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    ${alias}
    ${register}
    test('S2 runs', () => {});
  `;
  expect(circusEvidence(source)).toEqual(['S2']);
  expect(() => testEvidence(source)).toThrow(/Jest (registration alias|suite callback)/u);
});

it.each([
  ['an object property', 'const cases = { focus: test.only }; const focus = cases.focus;'],
  [
    'a dynamic descriptor key',
    "const key = ['test'].join(''); const focus = Object.getOwnPropertyDescriptor(globalThis, key).value.only;",
  ],
])(
  'rejects a focused registrar from %s when Circus filters ordinary evidence',
  async (_name, alias) => {
    const { testEvidence } = await import('./native-traceability.mjs');
    const source = `
    ${alias}
    test('S1 filtered', () => {});
    focus('S2 focused', () => {});
  `;
    expect(circusEvidence(source)).toEqual(['S2']);
    expect(() => testEvidence(source)).toThrow('Jest registration alias');
  },
);

it('credits tests when Circus never invokes the focused each builder', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    const unused = test.only.each([1]);
    test('S1 runs', () => {});
  `;
  expect(circusEvidence(source)).toEqual(['S1']);
  expect(testEvidence(source).ids).toEqual(new Set(['S1']));
});

it('rejects opaque registration functions and non-module access to Jest globals', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  for (const source of [
    'const { test } = require("@jest/globals");',
    'const name = "@jest/globals"; const cases = require(name);',
    'const { describe } = globalThis;',
    'const cases = { describe };',
    'const fn = (...args) => it; fn().skip("off", () => test("S1 skipped", () => {}));',
    'const [skip] = [describe.skip];',
    'describe("a dynamically named suite".trim(), registerCases);',
  ]) {
    expect(() => testEvidence(source), source).toThrow(/Jest (registration alias|suite callback)/u);
  }
});
