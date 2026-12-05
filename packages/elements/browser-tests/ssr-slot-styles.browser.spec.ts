// @spec:309-web-ssr-progressive-enhancement
// @spec:009-ki-card
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrSlotStyles: () => Promise<number>;
  }
}

it('S2: documented slots keep their computed styles and focus appearance in scoped HTML', async () => {
  expect(await commands.ssrSlotStyles()).toBeGreaterThan(0);
}, 300_000);
