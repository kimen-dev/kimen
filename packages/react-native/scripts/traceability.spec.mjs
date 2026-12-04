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
    xit(() => it('S2 registered by a local helper', () => null));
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
