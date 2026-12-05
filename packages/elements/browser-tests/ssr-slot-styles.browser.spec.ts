// @spec:309-web-ssr-progressive-enhancement
// @spec:009-ki-card
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrSlotStyles: () => Promise<{ compared: number; svg: number }>;
  }
}

it('S2: documented slots keep their computed styles and focus appearance in scoped HTML', async () => {
  const { compared, svg } = await commands.ssrSlotStyles();
  expect(compared).toBeGreaterThan(0);
  expect(svg).toBeGreaterThan(0);
}, 300_000);
