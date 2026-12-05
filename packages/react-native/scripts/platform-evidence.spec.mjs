import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it, vi } from 'vitest';

const workspace = realpathSync(mkdtempSync(join(tmpdir(), 'kimen-platform-evidence-')));
const nativeRoot = join(workspace, 'native');
const suites = [];
let unreportedCases = 0;

vi.mock('./shared-logic.mjs', () => ({ nativeRoot, workspace }));
vi.mock('node:child_process', () => ({
  execFileSync(_command, args) {
    const numTotalTests =
      unreportedCases + suites.reduce((count, suite) => count + suite.assertionResults.length, 0);
    writeFileSync(
      args.at(-1),
      JSON.stringify({ success: true, testResults: suites, numTotalTests }),
    );
  },
}));

afterAll(() => rmSync(workspace, { force: true, recursive: true }));

it('requires a passed case for every native overlay scenario', async () => {
  const { checkNativeTraceability } = await import('./native-traceability.mjs');
  mkdirSync(join(nativeRoot, 'tests'), { recursive: true });
  for (const [spec, ids, skipped] of [
    ['277-react-native-foundation', ['S3', 'S4', 'S5', 'S6', 'S8']],
    ['282-react-native-overlay-primitives', ['S9', 'S10'], 'S10'],
  ]) {
    const dir = join(workspace, 'specs', spec);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'feature.feature'), ids.map((id) => `  # ${id}\n`).join(''));
    const name = join(nativeRoot, 'tests', `${spec}.test.ts`);
    writeFileSync(name, `// @spec:${spec}\n`);
    suites.push({
      name,
      assertionResults: ids.map((id) => ({
        fullName: `${id} measures the overlay`,
        title: `${id} measures the overlay`,
        status: id === skipped ? 'pending' : 'passed',
      })),
    });
  }
  expect(() => checkNativeTraceability({})).toThrow('S10 measures the overlay');
  const overlay = suites.at(-1).assertionResults;
  const last = overlay.pop();
  expect(() => checkNativeTraceability({})).toThrow(
    '282-react-native-overlay-primitives requires native tests for S10',
  );
  overlay.push({ ...last, status: 'passed' });
  unreportedCases++;
  expect(() => checkNativeTraceability({})).toThrow(
    'Native Jest did not report every registered test',
  );
  unreportedCases--;
  expect(() => checkNativeTraceability({})).not.toThrow();
  writeFileSync(join(nativeRoot, 'tests', 'unreported.test.ts'), 'test("runs", () => {});');
  expect(() => checkNativeTraceability({})).toThrow('unreported.test.ts');
  writeFileSync(
    suites.at(-1).name,
    'it.failing("S10 inverted", () => { throw new Error("expected"); });',
  );
  expect(() => checkNativeTraceability({})).toThrow(
    'Native Jest evidence requires ordinary test registrations',
  );
});
