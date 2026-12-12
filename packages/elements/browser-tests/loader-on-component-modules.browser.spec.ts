// @spec:167-loader-on-component-modules
import { afterEach, describe, expect, it } from 'vitest';

import type { KiButton } from '../dist/components/ki-button.js';
import type * as Loader from '../loader/index.js';
type Realm = Window &
  typeof globalThis & {
    kimenLoader: typeof Loader;
    loaderReady: () => void;
    kimenRoot: { KiButton: typeof KiButton };
    kimenButton: { KiButton: typeof KiButton };
  };

const frames: HTMLIFrameElement[] = [];
const development =
  (import.meta as ImportMeta & { env: { VITE_KIMEN_DEV_BUILD?: string } }).env
    .VITE_KIMEN_DEV_BUILD === '1';

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

// Each scenario owns its CustomElementRegistry. Native imports in the frame
// also run the package's modules without Vitest's cross-realm module cache.
async function freshRealm(importRoot = false) {
  const frame = document.createElement('iframe');
  frames.push(frame);
  document.body.append(frame);
  const realm = frame.contentWindow as Realm;
  const script = realm.document.createElement('script');
  script.type = 'module';
  script.textContent = `
    import * as loader from '/kimen-loader-fixture/loader/index.js';
    globalThis.kimenLoader = loader;
    ${
      importRoot
        ? `
      globalThis.kimenRoot = await import('/kimen-loader-fixture/dist/index.js');
      globalThis.kimenButton = await import('/kimen-loader-fixture/dist/components/ki-button.js');
    `
        : ''
    }
    globalThis.loaderReady();
  `;
  const loaded = new Promise<void>((resolve, reject) => {
    realm.loaderReady = resolve;
    function onError() {
      reject(new Error('Could not load the built loader'));
    }
    script.addEventListener('error', onError, { once: true });
  });
  realm.document.head.append(script);
  await loaded;
  return realm;
}

// Tags defined during one synchronous run belong to one pass. The microtask
// that closes a pass cannot run before the loop that defines them ends.
function recordPasses(realm: Realm) {
  const passes: string[][] = [];
  let open = false;
  const define = realm.customElements.define.bind(realm.customElements);
  realm.customElements.define = (tag: string, component: CustomElementConstructor) => {
    if (!open) {
      open = true;
      passes.push([]);
      queueMicrotask(() => {
        open = false;
      });
    }
    passes.at(-1)?.push(tag);
    define(tag, component);
  };
  return passes;
}

const passesWith = (passes: string[][], tags: string[]) =>
  passes.filter((pass) => tags.some((tag) => pass.includes(tag))).map((pass) => [...pass].sort());

function appendButton(root: HTMLElement | ShadowRoot) {
  const host = root.ownerDocument.createElement('ki-button');
  host.textContent = 'Continue';
  root.append(host);
  return host;
}

const nativeButton = (host: HTMLElement) => host.shadowRoot?.querySelector('button');

function appendIcon(root: HTMLElement | ShadowRoot, name: string) {
  const icon = root.ownerDocument.createElement('ki-icon');
  icon.setAttribute('name', name);
  root.append(icon);
  return icon;
}

// The geometry the icon draws, empty while it draws nothing.
const glyph = (icon: Element | null | undefined) =>
  icon?.shadowRoot?.querySelector('svg')?.innerHTML ?? '';

// The loader publishes the loads it started; the page can await them.
const iconsSettled = (realm: Realm) =>
  (realm as unknown as Record<symbol, (() => Promise<unknown>) | undefined>)[
    Symbol.for('kimen.icon-loading.v1')
  ]?.();

// The fixture paths the server answered since the last call. Resource Timing
// in the test's blank frames lists none of the loader's glyph requests.
async function takeRequests(): Promise<string[]> {
  const response = await fetch('/kimen-loader-fixture/requests');
  return (await response.json()) as string[];
}

describe('the loader over per-component modules', () => {
  it('S1: renders an existing button when the loader starts', async () => {
    const realm = await freshRealm();
    const button = appendButton(realm.document.body);

    await realm.kimenLoader.defineCustomElements();

    expect(realm.customElements.get('ki-button')).toBeDefined();
    await expect
      .poll(
        () =>
          nativeButton(button)
            ?.querySelector<HTMLSlotElement>('slot:not([name])')
            ?.assignedNodes()[0]?.textContent,
      )
      .toBe('Continue');
  });

  it('S2: renders a card appended after startup', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();

    const card = realm.document.createElement('ki-card');
    realm.document.body.append(card);

    await expect.poll(() => card.shadowRoot?.querySelector('slot')).toBeTruthy();
  });

  it('S4: leaves an unseen tag undefined', async () => {
    const realm = await freshRealm();

    await realm.kimenLoader.defineCustomElements();

    expect(realm.customElements.get('ki-dialog')).toBeUndefined();
  });

  it('S5: satisfies whenDefined on first insertion and exposes the dialog method', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    const definition = realm.customElements.whenDefined('ki-dialog');
    const dialog = realm.document.createElement('ki-dialog');
    dialog.setAttribute('label', 'Details');

    realm.document.body.append(dialog);
    await definition;
    await dialog.show();

    await expect.poll(() => dialog.shadowRoot?.querySelector('dialog')?.open).toBe(true);
  });

  it('S6: keeps an excluded card undefined while processing the same mutation batch', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements(undefined, { exclude: ['ki-card'] });

    realm.document.body.append(realm.document.createElement('ki-card'));
    appendButton(realm.document.body);
    await realm.customElements.whenDefined('ki-button');

    expect(realm.customElements.get('ki-card')).toBeUndefined();
  });

  it('S7: renders a code block in a markdown component’s shadow root', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    expect(realm.customElements.get('ki-code-block')).toBeUndefined();
    const markdown = realm.document.createElement('ki-markdown');

    markdown.textContent = '```js\nconst answer = 42;\n```';
    realm.document.body.append(markdown);

    await expect
      .poll(
        () =>
          markdown.shadowRoot?.querySelector('ki-code-block')?.shadowRoot?.querySelector('code')
            ?.textContent,
      )
      .toContain('const answer = 42;');
  });

  it('S8: skips an application shadow root until the application hands it over', async () => {
    const realm = await freshRealm();
    const wrapper = realm.document.createElement('div');
    realm.document.body.append(wrapper);
    appendButton(wrapper.attachShadow({ mode: 'open' }));
    await realm.kimenLoader.defineCustomElements();

    expect(realm.customElements.get('ki-button')).toBeUndefined();
  });

  it.each(['open', 'closed'] as const)(
    'S9: observes future children in an application’s %s shadow root',
    async (mode) => {
      const realm = await freshRealm();
      const wrapper = realm.document.createElement('div');
      realm.document.body.append(wrapper);
      const root = wrapper.attachShadow({ mode });
      await realm.kimenLoader.defineCustomElements();
      await realm.kimenLoader.observeRoot(root);

      const button = appendButton(root);

      await expect.poll(() => nativeButton(button)).toBeTruthy();
    },
  );

  it('S9: awaits definitions already in a handed-over element', async () => {
    const realm = await freshRealm();
    const host = realm.document.createElement('div');
    realm.document.body.append(host);
    const wrapper = realm.document.createElement('div');
    host.attachShadow({ mode: 'closed' }).append(wrapper);
    const button = appendButton(wrapper);
    await realm.kimenLoader.defineCustomElements();

    await realm.kimenLoader.observeRoot(wrapper);

    expect(button.constructor).toBe(realm.customElements.get('ki-button'));
  });

  it('S10: checks the required input’s validity synchronously after definition', async () => {
    const realm = await freshRealm();
    const input = realm.document.createElement('ki-input');
    input.setAttribute('required', '');
    input.setAttribute('label', 'Name');
    realm.document.body.append(input);

    await realm.kimenLoader.defineCustomElements();

    const control = input as HTMLKiInputElement & { checkValidity(): boolean };
    expect(control.checkValidity()).toBe(false);
  });

  it('S11: re-exports the same KiButton class as the direct subpath', async () => {
    const realm = await freshRealm(true);

    expect(realm.kimenRoot.KiButton).toBe(realm.kimenButton.KiButton);
  });

  it('S12: defines the components already on the page in one pass', async () => {
    const realm = await freshRealm();
    const passes = recordPasses(realm);
    const tags = ['ki-badge', 'ki-button', 'ki-card'];
    for (const tag of tags) realm.document.body.append(realm.document.createElement(tag));

    await realm.kimenLoader.defineCustomElements();

    expect(passesWith(passes, tags)).toEqual([tags]);
  });

  it('S13: defines the components of one mutation batch in one pass', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    const passes = recordPasses(realm);
    const tags = ['ki-badge', 'ki-button', 'ki-card'];

    realm.document.body.append(...tags.map((tag) => realm.document.createElement(tag)));

    await Promise.all(tags.map((tag) => realm.customElements.whenDefined(tag)));
    expect(passesWith(passes, tags)).toEqual([tags]);
  });

  it('S14: defines a dialog in the same pass as the components it renders', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    const passes = recordPasses(realm);

    realm.document.body.append(realm.document.createElement('ki-dialog'));

    await realm.customElements.whenDefined('ki-dialog');
    expect(passesWith(passes, ['ki-dialog'])).toEqual([['ki-button', 'ki-dialog', 'ki-icon']]);
  });

  it('S15: draws a glyph named in the markup without an import', async () => {
    const realm = await freshRealm();
    const icon = appendIcon(realm.document.body, 'telescope');

    await realm.kimenLoader.defineCustomElements();

    await expect.poll(() => glyph(icon)).toContain('<');
  });

  it('S16: draws the glyph of an icon appended after startup', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();

    const icon = appendIcon(realm.document.body, 'anchor');

    await expect.poll(() => glyph(icon)).toContain('<');
  });

  it('S17: draws the glyph of a renamed icon', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    const icon = appendIcon(realm.document.body, 'cat');
    await expect.poll(() => glyph(icon)).toContain('<');
    const cat = glyph(icon);

    icon.setAttribute('name', 'dog');

    await expect.poll(() => glyph(icon)).not.toBe(cat);
    expect(glyph(icon)).toContain('<');
  });

  it('S18: draws the glyph an icon-name attribute names', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    const empty = realm.document.createElement('ki-empty-state');
    empty.setAttribute('heading', 'Nothing yet');
    empty.setAttribute('icon-name', 'tractor');

    realm.document.body.append(empty);

    await expect
      .poll(() => glyph(empty.shadowRoot?.querySelector('ki-feature-icon > ki-icon')))
      .toContain('<');
  });

  it('S19: never requests a name that is not a glyph name', async () => {
    const realm = await freshRealm();
    await realm.kimenLoader.defineCustomElements();
    await takeRequests();
    const refused = ['../dist/index', 'Binoculars', '_registry', 'a/b', 'binoculars.js'].map(
      (name) => appendIcon(realm.document.body, name),
    );
    const icon = appendIcon(realm.document.body, 'binoculars');

    await expect.poll(() => glyph(icon)).toContain('<');
    await iconsSettled(realm);

    const requested = await takeRequests();
    // The valid name proves the server sees the loader's requests.
    expect(requested).toContain('/kimen-loader-fixture/icons/binoculars.js');
    const refusedPaths = [
      '/dist/index.js',
      '/icons/Binoculars.js',
      '/icons/_registry.js',
      '/icons/a/b.js',
      '/icons/binoculars.js.js',
    ];
    expect(requested.filter((path) => refusedPaths.some((end) => path.endsWith(end)))).toEqual([]);
    expect(refused.map(glyph)).toEqual(Array(refused.length).fill(''));
  });

  it('S20: leaves the page working when a glyph cannot be loaded', async () => {
    const realm = await freshRealm();
    const icon = appendIcon(realm.document.body, 'kimen-no-such-glyph');
    const button = appendButton(realm.document.body);

    await realm.kimenLoader.defineCustomElements();
    await iconsSettled(realm);

    await expect.poll(() => nativeButton(button)).toBeTruthy();
    expect(realm.customElements.get('ki-icon')).toBeDefined();
    expect(glyph(icon)).toBe('');
  });

  it('S21: reports a name the loader could not load once in development', async () => {
    const realm = await freshRealm();
    const warnings: unknown[][] = [];
    realm.console.warn = (...message: unknown[]) => {
      warnings.push(message);
    };
    appendIcon(realm.document.body, 'kimen-no-such-glyph');
    appendIcon(realm.document.body, 'kimen-no-such-glyph');

    await realm.kimenLoader.defineCustomElements();
    await iconsSettled(realm);
    // The report comes after registration settles: wait for it, or for the
    // quiet of a production build.
    await new Promise((resolve) => setTimeout(resolve, 500));

    const reports = warnings.filter(
      ([message]) => typeof message === 'string' && message.startsWith('[Kimen] ki-icon'),
    );
    expect(reports).toHaveLength(development ? 1 : 0);
    if (development) expect(String(reports[0]?.[0])).toContain('kimen-no-such-glyph');
  });
});
