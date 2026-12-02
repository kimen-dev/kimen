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
