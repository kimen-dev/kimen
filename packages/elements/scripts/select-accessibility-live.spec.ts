// @spec:005-ki-select
import type { FrameLocator, Page } from 'playwright';
import { expect, it, vi } from 'vitest';
import { inspectSelectAccessibility } from './select-accessibility-browser-command';

it.skipIf(process.platform !== 'linux' && process.platform !== 'darwin')(
  'S33 collects platform trees and the detached-value control from the focused live Select',
  async () => {
    const actions: string[] = [];
    let api = 'blink';
    let markup = '';
    const browserSession = { send: vi.fn(), detach: vi.fn() };
    const mode = {
      inputValue: () => api,
      selectOption: (value: string) => {
        api = value;
      },
    };
    const tree = {
      elementHandle: () => ({ dispose: vi.fn() }),
      locator: () => ({
        allTextContents: () => {
          actions.push(api);
          return ['País'];
        },
      }),
    };
    const inspector = {
      goto: vi.fn(),
      close: vi.fn(),
      waitForNavigation: vi.fn(),
      waitForFunction: vi.fn(),
      getByText: vi.fn(),
      locator: (selector: string) => {
        if (selector === '#apiType') return mode;
        if (selector === '#filter-allow') return { fill: vi.fn() };
        return {
          filter: () => ({
            locator: (name: string) => (name.startsWith('pre') ? tree : { evaluate: vi.fn() }),
          }),
        };
      },
    };
    const mark = (action: string) => actions.push(action);
    const trigger = {
      focus: () => mark('focus'),
      press: mark,
      evaluate: () => true,
    };
    const option = {
      waitFor: vi.fn(),
      evaluate: vi
        .fn()
        .mockImplementationOnce(() => mark('assert active option'))
        .mockImplementation(() => mark('change option mirror')),
    };
    const value = { evaluate: () => mark('change committed mirror') };
    const probe = {
      route: (_url: string, handler: (route: unknown) => void) =>
        handler({
          fulfill: ({ body }: { body: string }) => {
            markup = body;
          },
        }),
      bringToFront: vi.fn(),
      goto: vi.fn(),
      close: vi.fn(),
      waitForFunction: vi.fn(),
      getByRole: () => option,
      evaluate: () => mark('detach the matching text from the value'),
      locator: (selector: string) => (selector.includes('trigger') ? trigger : value),
    };
    const mockedPages = [probe, inspector];
    const page = {
      context: () => ({
        browser: () => ({ newBrowserCDPSession: () => browserSession }),
        newCDPSession: () => ({ send: () => Promise.resolve({ targetInfo: {} }), detach: vi.fn() }),
        waitForEvent: () => mockedPages.shift(),
      }),
    } as unknown as Page;
    const iframe = {
      owner: () => ({
        elementHandle: () => ({
          contentFrame: () => ({
            url: () => 'http://localhost:23315/__vitest_test__/tester',
            locator: () => {
              throw new Error('Platform language must be inspected on a live Select');
            },
          }),
        }),
      }),
    } as unknown as FrameLocator;

    const result = await inspectSelectAccessibility(page, iframe, '');
    const native = process.platform === 'linux' ? 'linux' : 'mac';
    expect(result).not.toBeNull();
    expect(markup).toContain('/dist/components/ki-select.js');
    expect(markup).not.toContain('shadowrootmode');
    expect(Object.values(result?.trees ?? {}).every(({ focused }) => focused)).toBe(true);
    expect(actions).toEqual([
      'focus',
      'ArrowDown',
      'assert active option',
      'blink',
      native,
      'change option mirror',
      'blink',
      native,
      'change option mirror',
      'Enter',
      'blink',
      native,
      'change committed mirror',
      'blink',
      native,
      'detach the matching text from the value',
      'blink',
      native,
    ]);
  },
);
