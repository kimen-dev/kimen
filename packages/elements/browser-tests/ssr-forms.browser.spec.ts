// @spec:309-web-ssr-progressive-enhancement
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrNativeForms: () => Promise<number>;
  }
}

it('S16: native forms keep their ownership, validity and submitted values without scripts', async () => {
  expect(await commands.ssrNativeForms()).toBeGreaterThan(4);
}, 180_000);
