// @spec:005-ki-select
import { expect, it, vi } from 'vitest';
import config from '../vitest.browser.config.ts';

const accessibilityTree = config.test?.browser?.commands?.['accessibilityTree'] as (
  context: unknown,
) => Promise<unknown>;

it('S33 reads the Chromium tree by tester frame ID and rejects an outer-runner-only tree', async () => {
  const testerUrl = 'http://localhost:23315/__vitest_test__/tester';
  const send = vi.fn(async (method: string) => {
    if (method === 'Page.getFrameTree') {
      return {
        frameTree: {
          frame: { id: 'runner', url: 'http://localhost:23315/__vitest_test__/' },
          childFrames,
        },
      };
    }
    return { nodes: [] };
  });
  const childFrames = [{ frame: { id: 'select', url: testerUrl } }];
  const locator = () => ({
    elementHandle: async () => ({ contentFrame: async () => ({ url: () => testerUrl }) }),
  });
  const context = {
    iframe: { owner: locator },
    page: {
      locator,
      context: () => ({ newCDPSession: async () => ({ send, detach: vi.fn() }) }),
    },
  };
  await accessibilityTree(context);
  expect(send).toHaveBeenLastCalledWith('Accessibility.getFullAXTree', { frameId: 'select' });

  childFrames.length = 0;
  send.mockClear();
  await expect(accessibilityTree(context)).rejects.toThrow('missing Chromium tester frame');
  expect(send).not.toHaveBeenCalledWith('Accessibility.getFullAXTree', {});
});
