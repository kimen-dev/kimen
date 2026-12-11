// @spec:070-ki-link
import { afterEach, expect, it, vi } from 'vitest';

import { KiLink } from './ki-link';

vi.mock('@stencil/core', () => ({
  // The locale helpers read Build and call forceUpdate.
  Build: { isBrowser: true, isServer: false },
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  h: (tag: string) => ({ tag }),
  forceUpdate: vi.fn(),
}));

afterEach(() => vi.unstubAllGlobals());

it('S18 switches between rendered link modes when the anchor is added or removed', () => {
  let notifyMutation: () => void = vi.fn();
  vi.stubGlobal(
    'MutationObserver',
    class {
      constructor(callback: () => void) {
        notifyMutation = callback;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );

  const link = new KiLink();
  const querySelector = vi.fn().mockReturnValue(null);
  // A detached host with no language: the locale helpers walk it for `lang`.
  const host = {
    querySelector,
    getAttribute: () => null,
    assignedSlot: null,
    parentElement: null,
    getRootNode: () => host,
  };
  Reflect.set(link, 'host', host);
  link.connectedCallback();
  expect(link.render()).toMatchObject({ tag: 'a' });

  querySelector.mockReturnValue({});
  notifyMutation();
  expect(link.render()).toMatchObject({ tag: 'slot' });

  querySelector.mockReturnValue(null);
  notifyMutation();
  expect(link.render()).toMatchObject({ tag: 'a' });
});
