import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Linter } from 'eslint';
import { expect, it } from 'vitest';
import nativeLint from './native-lint.mjs';
import { requireCompleteSuite, requireEvidence, testEvidence } from './native-traceability.mjs';

const lint = (source) =>
  new Linter().verify(source, {
    plugins: { native: nativeLint },
    rules: { 'native/direct-jest-registration': 'error' },
  });

it.each([
  "it.only('S1 focuses a case', () => {});",
  "test.only.each([1])('S1 focuses a table case %i', () => {});",
  "fit('S1 focuses a case', () => {});",
  "fdescribe('focused suite', () => test('S1 focuses a case', () => {}));",
])('rejects focused registrations and their incomplete Circus report %s', (source) => {
  const ordinary = "test('S1 would fail', () => { throw new Error('ordinary case'); });";
  const results = circusResults(`${ordinary}
${source}`);
  expect(results.map(({ status }) => status)).toContain('pending');
  expect(lint(source)).toEqual([
    expect.objectContaining({ ruleId: 'native/direct-jest-registration', severity: 2 }),
  ]);
  expect(() => requireCompleteSuite('scenarios.test.js', results)).toThrow('S1 would fail');
  expect(() => requireCompleteSuite('scenarios.test.js', circusResults(source))).not.toThrow();
});

it('credits passed test titles, including table cases and multiple scenario IDs', () => {
  const source = `
    test('S1 filtered', () => {});
    test.skip('S2 skipped', () => {});
    test.todo('S3 todo');
    describe('S4 suite', () => {
      test.only.each([1])('S5 S6 table case %i', () => {});
    });
  `;
  expect(executedIds(source)).toEqual(new Set(['S5', 'S6']));
});

it('rejects inverted Jest passes and never credits skipped or pending cases', () => {
  const spec = '002-ki-button';
  const source = `// @spec:${spec}
    it.failing('S1 is expected to fail', () => expect(true).toBe(false));
    test.failing.each([1])('S2 inverts a table case %i', () => { throw new Error('inverted'); });
    test.skip('S3 is skipped', () => {});
    test.todo('S4 is pending');
    test('S5 verifies an ordinary negative expectation', () => expect(false).not.toBe(true));
  `;
  const results = circusResults(source);
  expect(results.filter(({ failing }) => failing)).toEqual([
    expect.objectContaining({ title: 'S1 is expected to fail', status: 'passed' }),
    expect.objectContaining({ title: 'S2 inverts a table case 1', status: 'passed' }),
  ]);
  const evidence = testEvidence(source, results);
  expect(evidence.idsBySpec.get(spec)).toEqual(new Set(['S5']));
  expect(() => requireEvidence([evidence], null, spec, ['S1', 'S2', 'S3', 'S4'])).toThrow(
    'S1, S2, S3, S4',
  );
});

it.each([
  "it.failing('S1 inverted', () => {});",
  "test.failing.each([1])('S1 inverted %i', () => {});",
  "test.concurrent.failing('S1 inverted', async () => {});",
  "it.skip('S1 skipped', () => {});",
  "test.todo('S1 todo');",
  "describe.skip('omitted', () => it('S1 omitted', () => {}));",
  "xdescribe('omitted', () => it('S1 omitted', () => {}));",
  "xtest('S1 omitted', () => {});",
  "xit('S1 omitted', () => {});",
])('rejects non-evidence registrations at lint time %s', (source) => {
  expect(lint(source)).toEqual([
    expect.objectContaining({ ruleId: 'native/direct-jest-registration', severity: 2 }),
  ]);
});

it('credits a passed scenario only to its declared qualifier in a multi-spec file', () => {
  const slider = '102-ki-slider';
  const forms = '281-react-native-form-composites';
  const source = `// @spec:${slider}
    // @spec:${forms}
    test('S2 unqualified overlapping ID', () => {});
    test('[102 S2] [281 S4] runs a slider and native adjustable check', () => {});
    test.skip('[281 S2] skips segmented control focus', () => {});
    test('[999 S2] undeclared spec', () => {});
  `;
  const evidence = [testEvidence(source, circusResults(source))];
  expect(() => requireEvidence(evidence, null, forms, ['S2'])).toThrow('S2');
  expect(() => requireEvidence(evidence, null, forms, ['S4'])).not.toThrow();
  expect(() => requireEvidence(evidence, null, slider, ['S2'])).not.toThrow();
  expect(() => requireEvidence(evidence, null, slider, ['S4'])).toThrow('S4');
});

it.each([
  "import { test as register } from '@jest/globals';",
  "import * as tests from '@jest/globals';",
  'const register = test;',
  'const { skip: omit } = describe;',
  'const omit = describe["skip"];',
  'const only = test.only.each([1]);',
  'let suite; suite = describe.skip;',
  'describe("suite", registerCases);',
  'if (process.env.ANY_FLAG) it("S7 cannot establish registration", () => {});',
  'const loader = require; loader("@jest/globals");',
  'const { test } = jest.requireActual("@jest/" + "globals");',
  'const { test } = require("@jest/globals");',
  'const name = "@jest/globals"; const cases = require(name);',
  'const { describe } = globalThis;',
  'const cases = { describe };',
  'const fn = (...args) => it; fn().skip("off", () => test("S1 skipped", () => {}));',
  'const [skip] = [describe.skip];',
  'describe("a dynamically named suite".trim(), registerCases);',
])('rejects opaque registration syntax %s', (source) => {
  expect(lint(source)).toContainEqual(
    expect.objectContaining({ ruleId: 'native/direct-jest-registration', severity: 2 }),
  );
});

it('credits globals when parameters shadow Jest names and Yoga cases do not register', () => {
  const source = `
    function fit(width, limit) { return width <= limit; }
    function run(test, describe) {
      test.only('calculate size');
      describe.skip('local helper');
    }
    test('S1 fits', () => expect(fit(3, 5)).toBe(true));
    const probe = process.env.KIMEN_TRACEABILITY_TEST_MISSING_YOGA;
    if (probe) it('S2 needs the native layout fixture', () => {});
    {
      const test = (label, run) => run();
      test('S9 local helper', () => null);
    }
  `;
  expect(executedIds(source)).toEqual(new Set(['S1']));
});

function executedIds(source) {
  const spec = '002-ki-button';
  return testEvidence(`// @spec:${spec}\n${source}`, circusResults(source)).idsBySpec.get(spec);
}

function circusResults(source) {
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
        JSON.stringify({
          rootDir,
          testRunner: 'jest-circus/runner',
          transform: {},
          moduleDirectories: [
            'node_modules',
            fileURLToPath(new URL('../node_modules', import.meta.url)),
          ],
        }),
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    return JSON.parse(json).testResults[0].assertionResults;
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
])('rejects %s when Circus skips the marked case', (_name, alias, register) => {
  const source = `
    ${alias}
    ${register}
    test('S2 runs', () => {});
  `;
  expect(executedIds(source)).toEqual(new Set(['S2']));
  expect(lint(source)[0]?.ruleId).toBe('native/direct-jest-registration');
});

it.each([
  ['an object property', 'const cases = { focus: test.only }; const focus = cases.focus;'],
  [
    'a dynamic descriptor key',
    "const key = ['test'].join(''); const focus = Object.getOwnPropertyDescriptor(globalThis, key).value.only;",
  ],
])('rejects a focused registrar from %s when Circus filters ordinary evidence', (_name, alias) => {
  const source = `
    ${alias}
    test('S1 filtered', () => {});
    focus('S2 focused', () => {});
  `;
  expect(executedIds(source)).toEqual(new Set(['S2']));
  expect(lint(source)[0]?.ruleId).toBe('native/direct-jest-registration');
});

it('credits tests when Circus never invokes the focused each builder', () => {
  const source = `
    test.only.each([1]);
    test('S1 runs', () => {});
  `;
  expect(executedIds(source)).toEqual(new Set(['S1']));
});

it.each([
  [
    'computed Jest module name',
    `const { test: register } = require('@jest/' + 'globals');
      test('S1 filtered', () => {});
      register.only('S2 runs', () => {});`,
  ],
  [
    'constant-false registration',
    `if (false) test('S1 never registers', () => {});
      test('S2 runs', () => {});`,
  ],
])('rejects a %s instead of crediting a case Circus skips', (_name, source) => {
  expect(executedIds(source)).toEqual(new Set(['S2']));
  const messages = lint(source);
  expect(messages).toEqual([
    expect.objectContaining({ ruleId: 'native/direct-jest-registration', severity: 2 }),
  ]);
});

it('credits only tests Circus registers and runs when a suite returns early', () => {
  const source = `
    describe('early exit', () => {
      if (true) return;
      test('S1 never registers', () => {});
    });
    test('S2 runs', () => {});
  `;
  expect(executedIds(source)).toEqual(new Set(['S2']));
});
