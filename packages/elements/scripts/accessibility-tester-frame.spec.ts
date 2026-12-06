// @spec:005-ki-select
import { expect, it, vi } from 'vitest';
import config from '../vitest.browser.config.ts';

const accessibilityTree = config.test?.browser?.commands?.['accessibilityTree'] as (
  context: unknown,
  languageNames?: string[],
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

it('S33 exposes Blink popup and active-descendant relations even with two localized options', async () => {
  const url = 'http://localhost:23315/__vitest_test__/tester';
  const properties = [
    { name: 'focused', value: { value: true } },
    { name: 'controls', value: { relatedNodes: [{ backendDOMNodeId: 20 }] } },
    { name: 'activedescendant', value: { relatedNodes: [{ backendDOMNodeId: 30 }] } },
  ];
  const nodes = [
    {
      nodeId: '1',
      backendDOMNodeId: 10,
      role: { value: 'combobox' },
      name: { value: 'País' },
      properties,
    },
    { nodeId: '2', backendDOMNodeId: 20, role: { value: 'listbox' }, name: { value: 'País' } },
    {
      nodeId: '3',
      backendDOMNodeId: 30,
      parentId: '2',
      role: { value: 'option' },
      name: { value: 'All countries' },
      language: 'en',
    },
    {
      nodeId: '4',
      backendDOMNodeId: 40,
      parentId: '2',
      role: { value: 'option' },
      name: { value: 'العربية' },
      language: 'ar',
    },
  ];
  const send = vi.fn(async (method: string) => {
    if (method === 'Page.getFrameTree') {
      return {
        frameTree: {
          frame: { id: 'runner', url: '/' },
          childFrames: [{ frame: { id: 'tester', url } }],
        },
      };
    }
    if (method === 'DOM.resolveNode') return { object: {} };
    return { nodes };
  });
  const context = {
    iframe: {
      owner: () => ({
        elementHandle: async () => ({ contentFrame: async () => ({ url: () => url }) }),
      }),
    },
    page: { context: () => ({ newCDPSession: async () => ({ send, detach: vi.fn() }) }) },
  };
  const names = ['País', 'All countries', 'العربية'];
  expect(await accessibilityTree(context, names)).toMatchObject([
    { nodeId: '1', controls: ['2'], activeDescendants: ['3'], focused: true },
    { nodeId: '2' },
    { nodeId: '3', ancestors: ['2'], language: 'en' },
    { nodeId: '4', ancestors: ['2'], language: 'ar' },
  ]);
  properties.pop();
  expect(await accessibilityTree(context, names)).toMatchObject([
    { nodeId: '1', controls: ['2'], activeDescendants: [] },
    { nodeId: '2' },
    { nodeId: '3', ancestors: ['2'], language: 'en' },
    { nodeId: '4', ancestors: ['2'], language: 'ar' },
  ]);
});
