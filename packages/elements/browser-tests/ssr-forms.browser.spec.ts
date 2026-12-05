// @spec:309-web-ssr-progressive-enhancement
// @spec:122-ki-tree
import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrRadioGroups: () => Promise<{ before: string[]; after: string[] }>;
    ssrNativeForms: () => Promise<number>;
    ssrScriptedActionContent: () => Promise<void>;
  }
}

it('S16: native forms keep their ownership, validity and submitted values without scripts', async () => {
  expect(await commands.ssrNativeForms()).toBeGreaterThan(4);
}, 180_000);

it('S16: separately rendered ratings retain native keyboard selection in their own group', async () => {
  expect(await commands.ssrRadioGroups()).toEqual({ before: ['2', '4'], after: ['3', '4'] });
});

it('S13: scripted tree rows and segments keep their accessible names before registration', async () => {
  await commands.ssrScriptedActionContent();
});
