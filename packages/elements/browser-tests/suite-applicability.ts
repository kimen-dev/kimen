import type { TestContext } from 'vitest';
import { server } from 'vitest/browser';

export type BrowserAssertion = Pick<TestContext, 'task' | 'skip'>;

/** Record the platform prerequisite for this assertion in Vitest's JSON evidence. */
export function markBrowserNotApplicable(context: BrowserAssertion, reason: string): never {
  Object.assign(context.task.meta, {
    browserApplicability: {
      status: 'not-applicable',
      engine: server.browser,
      scenario: context.task.name,
      reason,
    },
  });
  return context.skip(reason);
}

/** Check the media feature after emulation. Palette repainting is a separate capability. */
export async function requireForcedColorsQuery(context: BrowserAssertion): Promise<void> {
  const preference = matchMedia('(forced-colors: active)');
  const deadline = performance.now() + 1_000;
  while (!preference.matches && performance.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  if (preference.matches) return;
  const reason = 'The engine cannot activate the forced-colors media query under emulation';
  if (server.browser === 'chromium') throw new Error(reason);
  markBrowserNotApplicable(context, reason);
}
