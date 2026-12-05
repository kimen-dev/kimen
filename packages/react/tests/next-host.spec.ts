// @spec:309-web-ssr-progressive-enhancement
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { HydratedHost } from '../src/next-client';

vi.mock('@kimen/elements/loader', () => ({ observeRoot: () => undefined }));

it('S18: React client mounts and refreshes the serialized global attributes', async () => {
  const { Window: TestWindow } = (await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  )) as { Window: new () => Window & typeof globalThis & { happyDOM: { close(): Promise<void> } } };
  const window = new TestWindow();
  for (const [attribute, on, off] of [
    ['draggable', 'true', 'false'],
    ['spellcheck', 'true', 'false'],
    ['translate', 'yes', 'no'],
  ] as const) {
    Object.defineProperty(window.HTMLElement.prototype, attribute, {
      get(this: HTMLElement) {
        return this.getAttribute(attribute) === on;
      },
      set(this: HTMLElement, value: boolean) {
        this.setAttribute(attribute, value ? on : off);
      },
    });
  }
  for (const [name, value] of Object.entries({
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  }))
    vi.stubGlobal(name, value);
  const root = createRoot(window.document.body);
  const attributes = {
    hidden: true,
    inert: true,
    lang: 'en',
    dir: 'rtl',
    title: 'Details',
    tabindex: '-1',
    'data-context': 'primary',
    'aria-label': 'Status',
    draggable: 'false',
    spellcheck: 'false',
    translate: 'no',
  };
  const render = (values: Record<string, string | boolean>) =>
    act(() => {
      root.render(
        createElement(HydratedHost, {
          tagName: 'ki-badge',
          html: '<input value="Original">',
          attributes: values,
        }),
      );
      return Promise.resolve();
    });
  try {
    await render(attributes);
    const host = window.document.querySelector('ki-badge');
    const input = host?.querySelector('input');
    expect(input).not.toBeNull();
    for (const [name, value] of Object.entries(attributes)) {
      expect(host?.getAttribute(name), name).toBe(value === true ? '' : value);
    }
    if (input) input.value = 'Early edit';
    await render({
      ...attributes,
      hidden: false,
      inert: false,
      draggable: 'true',
      translate: 'yes',
    });
    expect(host?.hasAttribute('hidden')).toBe(false);
    expect(host?.hasAttribute('inert')).toBe(false);
    expect(host?.getAttribute('draggable')).toBe('true');
    expect(host?.getAttribute('translate')).toBe('yes');
    expect(host?.querySelector('input')).toBe(input);
    expect(input?.value).toBe('Early edit');
  } finally {
    await act(() => {
      root.unmount();
      return Promise.resolve();
    });
    vi.unstubAllGlobals();
    await window.happyDOM.close();
  }
});
