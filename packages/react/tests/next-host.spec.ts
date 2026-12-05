// @spec:309-web-ssr-progressive-enhancement
import { createRequire } from 'node:module';
import { act, createElement } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { HydratedHost } from '../src/next-client';

vi.mock('@kimen/elements/loader', () => ({ observeRoot: () => undefined }));

async function testWindow() {
  const { Window: TestWindow } = (await import(
    createRequire(import.meta.resolve('vitest')).resolve('happy-dom')
  )) as { Window: new () => Window & typeof globalThis & { happyDOM: { close(): Promise<void> } } };
  const window = new TestWindow();
  for (const [name, value] of Object.entries({
    window,
    document: window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  })) {
    vi.stubGlobal(name, value);
  }
  return window;
}

it('S18: React client mounts authored slots and refreshes the serialized global attributes', async () => {
  const window = await testWindow();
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
  const innerHTML = Object.getOwnPropertyDescriptor(window.Element.prototype, 'innerHTML');
  if (!innerHTML?.set) throw new Error('Missing Element.innerHTML setter');
  Object.defineProperty(window.Element.prototype, 'innerHTML', {
    ...innerHTML,
    set(this: Element, value: string) {
      if (value.includes('shadowrootmode=')) {
        throw new Error('Client innerHTML received a declarative shadow root');
      }
      innerHTML.set?.call(this, value);
    },
  });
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
          html: '<template shadowrootmode="open"><slot></slot></template><input value="Original">',
          clientHtml: '<input value="Original">',
          attributes: { ...values, 's-id': 'server-badge' },
        }),
      );
      return Promise.resolve();
    });
  try {
    await render(attributes);
    const host = window.document.querySelector('ki-badge');
    const input = host?.querySelector('input');
    expect(input).not.toBeNull();
    expect(host?.hasAttribute('s-id')).toBe(false);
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

it('S18: React hydration keeps the parser-owned host, shadow root and edited slot', async () => {
  const window = await testWindow();
  const { document } = window;
  const recoverable = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    document.body.innerHTML = '<ki-badge s-id="server-badge"><input value="Original"></ki-badge>';
    const host = document.querySelector('ki-badge');
    const input = host?.querySelector('input');
    if (!host || !input) throw new Error('Missing SSR fixture host or slot');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(document.createElement('slot'));
    input.value = 'Early edit';

    await act(() => {
      root = hydrateRoot(
        document.body,
        createElement(HydratedHost, {
          tagName: 'ki-badge',
          attributes: { 's-id': 'server-badge' },
          html: '<template shadowrootmode="open"><slot></slot></template><input value="Original">',
          clientHtml: '<input value="Original">',
        }),
        { onRecoverableError: recoverable },
      );
      return Promise.resolve();
    });
    expect(recoverable).not.toHaveBeenCalled();
    expect(document.querySelector('ki-badge')).toBe(host);
    expect(host.getAttribute('s-id')).toBe('server-badge');
    expect(host.shadowRoot).toBe(shadow);
    expect(host.querySelector('input')).toBe(input);
    expect(input.value).toBe('Early edit');
  } finally {
    await act(() => {
      root?.unmount();
      return Promise.resolve();
    });
    vi.unstubAllGlobals();
    await window.happyDOM.close();
  }
});
