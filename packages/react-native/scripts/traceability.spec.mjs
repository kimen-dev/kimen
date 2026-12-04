import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Linter } from 'eslint';
import { expect, it } from 'vitest';
import nativeLint from './native-lint.mjs';

it('rejects native evidence when all marked cases are skipped or the file is focused', async () => {
  const { testEvidence, requireEvidence } = await import('./native-traceability.mjs');
  const spec = '277-react-native-foundation';
  const marker = `// @spec:${spec}\n`;
  const neverRuns = [
    'xdescribe("suite", () => { it("S7 skipped", () => null); });',
    'describe.skip("suite", () => { test("S7 skipped", () => null); });',
    'describe.skip.each([1])("suite", () => { it("S7 skipped", () => null); });',
    'import { describe } from "@jest/globals"; describe.skip("suite", () => { it("S7 skipped", () => null); });',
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

it('credits direct named imports and globals when local parameters shadow Jest names', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    import { test } from '@jest/globals';
    function fit(width, limit) { return width <= limit; }
    function run(test, describe) {
      test.only('calculate size');
      describe.skip('local helper');
    }
    test('S1 fits', () => fit(3, 5));
    it('S2 uses the global test API', () => null);
    {
      const test = (label, run) => run();
      test('S9 local helper', () => null);
    }
  `;
  expect(testEvidence(source).ids).toEqual(new Set(['S1', 'S2']));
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
])('rejects opaque registration syntax %s', async (source) => {
  const { testEvidence } = await import('./native-traceability.mjs');
  expect(() => testEvidence(source)).toThrow();
});

it('does not credit registrations gated on the optional Yoga binary', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    const probe = process.env.KIMEN_NOTE_YOGA;
    if (probe) it('S1 needs the native layout fixture', () => {});
    it('S2 runs', () => {});
  `;
  expect(testEvidence(source).ids).toEqual(new Set(['S2']));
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
  expect(() => testEvidence(source)).toThrow(/Jest/u);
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
    expect(() => testEvidence(source)).toThrow('Jest');
  },
);

it('credits tests when Circus never invokes the focused each builder', async () => {
  const { testEvidence } = await import('./native-traceability.mjs');
  const source = `
    test.only.each([1]);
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
    expect(() => testEvidence(source), source).toThrow(/Jest|@jest/u);
  }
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
])('rejects a %s instead of crediting a case Circus skips', async (_name, source) => {
  const { testEvidence } = await import('./native-traceability.mjs');
  expect(circusEvidence(source)).toEqual(['S2']);
  expect(() => testEvidence(source)).toThrow(/literal|conditionally/u);
  const messages = new Linter().verify(source, {
    plugins: { native: nativeLint },
    rules: { 'native/direct-jest-registration': 'error' },
  });
  expect(messages).toEqual([
    expect.objectContaining({ ruleId: 'native/direct-jest-registration', severity: 2 }),
  ]);
});
