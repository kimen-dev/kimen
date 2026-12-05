import type { TestContext } from 'vitest';
import { server } from 'vitest/browser';

import browserExclusions from './browser-exclusions.json';

export type BrowserAssertion = Pick<TestContext, 'task' | 'skip'>;

/** Record the platform prerequisite for this assertion in Vitest's JSON evidence. */
export function markBrowserNotApplicable(
  context: BrowserAssertion,
  key: keyof typeof browserExclusions,
): never {
  if (!Object.hasOwn(browserExclusions, key)) throw new Error(`Unknown browser exclusion ${key}`);
  const rule = browserExclusions[key];
  if (!rule.engines.includes(server.browser)) {
    throw new Error(`Browser exclusion ${key} is unavailable on ${server.browser}`);
  }
  const path = [context.task.name];
  for (let suite = context.task.suite; suite; suite = suite.suite) path.unshift(suite.name);
  Object.assign(context.task.meta, {
    browserApplicability: {
      status: 'not-applicable',
      engine: server.browser,
      scenario: path.join(' > '),
      key,
      reason: rule.reason,
      proof: rule.proof,
    },
  });
  return context.skip(rule.reason);
}

/** Check the media feature after emulation. Palette repainting is a separate capability. */
export async function requireForcedColorsQuery(context: BrowserAssertion): Promise<void> {
  const preference = matchMedia('(forced-colors: active)');
  const deadline = performance.now() + 1_000;
  while (!preference.matches && performance.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  if (preference.matches) return;
  markBrowserNotApplicable(context, 'forced-colors-query');
}
