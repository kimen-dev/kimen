// @spec:309-web-ssr-progressive-enhancement
import { commands } from 'vitest/browser';
import { expect, it } from 'vitest';

import type { SsrMode } from '../scripts/ssr-fixtures';

interface PilotResult {
  appearance: {
    display: string;
    backgroundColor: string;
    color: string;
    fontSize: string;
    blockSize: string;
  };
  accessibleText: boolean;
  sentinel: string | null;
  errors: string[];
  declarativeShadowWrites: string[];
  skippedBadgeOnTab: boolean;
  sameHost: boolean;
  samePart: boolean;
  sameAppearance?: boolean;
  destination?: string;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    ssrBadgePilot: (mode: SsrMode) => Promise<PilotResult>;
  }
}

it('S1, S4, S13: the static badge remains styled and readable through all three SSR modes', async () => {
  const disabled = await commands.ssrBadgePilot('disabled');
  const delayed = await commands.ssrBadgePilot('delayed');
  const normal = await commands.ssrBadgePilot('normal');

  for (const result of [disabled, delayed, normal]) {
    expect(result.sameHost).toBe(true);
    expect(result.samePart).toBe(true);
    expect(result.skippedBadgeOnTab).toBe(true);
    expect(result.declarativeShadowWrites).toEqual([]);
  }

  expect(disabled.sentinel).toBe('Awaiting enhancement');
  expect(disabled.appearance.display).toBe('flex');
  expect(disabled.appearance.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(disabled.accessibleText).toBe(true);
  expect(disabled.errors).toEqual([]);

  expect(delayed.sentinel).toBe('Enhanced');
  expect(delayed.sameAppearance).toBe(true);
  expect(delayed.destination).toBe('#details');
  expect(delayed.accessibleText).toBe(true);
  expect(delayed.errors).toEqual([]);

  expect(normal.sentinel).toBe('Enhanced');
  expect(normal.appearance).toEqual(disabled.appearance);
  expect(normal.accessibleText).toBe(true);
  expect(normal.errors).toEqual([]);
});
