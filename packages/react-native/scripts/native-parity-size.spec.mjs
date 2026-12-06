import { execFileSync } from 'node:child_process';
import { beforeAll, expect, it } from 'vitest';

import budgets from '../size-budgets.json' with { type: 'json' };
import { revision } from './fixtures/native-parity-allowlist.json' with { type: 'json' };
import policy from './fixtures/native-parity-size-policy.json' with { type: 'json' };
import { workspace } from './shared-logic.mjs';
import { measureSizes } from './size.mjs';

const main = JSON.parse(
  execFileSync('git', ['show', `${revision}:packages/react-native/size-budgets.json`], {
    cwd: workspace,
    encoding: 'utf8',
  }),
);

let sizes;
// measureSizes bundles every native entry with esbuild; under the parallel
// Nx test run in CI that takes longer than Vitest's 10 s hook default.
beforeAll(() => {
  ({ sizes } = measureSizes());
}, 120_000);

it.each(Object.entries(main))('measures %s against the main cap', (entry, cap) => {
  const details = policy[entry];
  if (details) expect(details.main).toBe(cap);
  if (details?.measured !== undefined) {
    expect(details.measured).toBeGreaterThan(cap);
    expect(details.cause).toBeTruthy();
    expect(details.functions.length).toBeGreaterThan(0);
    for (const { name, minifiedBytes } of details.functions) {
      expect(name).toBeTruthy();
      expect(minifiedBytes).toBeGreaterThan(0);
    }
  }
  if (details?.train) {
    const { mergedCap, bundled, pinned } = details.train;
    const measured = Math.max(bundled, pinned);
    expect(budgets[entry]).toBe(measured > mergedCap ? measured + 64 : mergedCap);
  } else if (details?.measured !== undefined) {
    expect(budgets[entry]).toBe(details.measured + 64);
  } else {
    expect(budgets[entry]).toBeLessThanOrEqual(cap);
  }
  expect(sizes[entry]).toBeLessThanOrEqual(budgets[entry]);
});
