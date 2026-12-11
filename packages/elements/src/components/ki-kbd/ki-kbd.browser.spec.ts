// @spec:188-ki-kbd
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-kbd.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(markup: string): HTMLElement {
  fixture.innerHTML = markup;
  return required(fixture.querySelector('ki-kbd'));
}

it.each([
  ['MacIntel', '⌘'],
  ['iPad', '⌘'],
  ['Win32', 'Ctrl'],
  ['Linux x86_64', 'Ctrl'],
])('S1: renders the %s modifier and K as separate keycaps', async (platform, modifier) => {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'platform');
  Object.defineProperty(navigator, 'platform', { configurable: true, value: platform });
  try {
    const host = mount('<ki-kbd keys="Mod+K"></ki-kbd>');
    await expect
      .poll(() =>
        caps(host).map((cap) => cap.querySelector('[aria-hidden]')?.textContent ?? cap.textContent),
      )
      .toEqual([modifier, 'K']);
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'platform', descriptor);
    else Reflect.deleteProperty(navigator, 'platform');
  }
});

it('S2: supplies spoken names for the Apple glyphs', async () => {
  const host = mount('<ki-kbd keys="Command+Enter" command-label="Comando"></ki-kbd>');
  await expect.poll(() => host.shadowRoot?.querySelectorAll('[aria-hidden="true"]').length).toBe(2);
  const { ariaSnapshot } = commands as unknown as {
    ariaSnapshot: (selector: string) => Promise<string>;
  };
  const tree = await ariaSnapshot('ki-kbd');
  expect(tree).toMatch(/Comando[\s\S]*Enter/u);
  expect(tree).not.toMatch(/⌘|↵/u);
  await expectAccessible(fixture);
});

it('S3: paints the reassigned keycap surface', async () => {
  const host = mount('<ki-kbd style="--ki-kbd-cap-bg: rgb(244, 224, 214)" keys="K"></ki-kbd>');
  await expect
    .poll(() => getComputedStyle(required(caps(host)[0])).backgroundColor)
    .toBe('rgb(244, 224, 214)');
});

async function onPlatform(platform: string, run: () => Promise<void>): Promise<void> {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'platform');
  Object.defineProperty(navigator, 'platform', { configurable: true, value: platform });
  try {
    await run();
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'platform', descriptor);
    else Reflect.deleteProperty(navigator, 'platform');
  }
}

it('S4: shows the visible key names in the page language', async () => {
  await import('../../../locales/es.js');
  await onPlatform('Win32', async () => {
    const host = mount('<ki-kbd lang="es" keys="Ctrl+Shift+K"></ki-kbd>');
    await expect
      .poll(() =>
        caps(host).map((cap) => cap.querySelector('[aria-hidden]')?.textContent ?? cap.textContent),
      )
      .toEqual(['Ctrl', 'Mayús', 'K']);
    expect(caps(host).map((cap) => cap.querySelector('.spoken')?.textContent ?? null)).toEqual([
      'Control',
      'Mayúsculas',
      null,
    ]);
  });
});

it('S4: an explicit visible label wins over the page language', async () => {
  await import('../../../locales/es.js');
  await onPlatform('Win32', async () => {
    const host = mount('<ki-kbd lang="es" keys="Shift+Esc" shift-key-label="Mayús."></ki-kbd>');
    await expect
      .poll(() =>
        caps(host).map((cap) => cap.querySelector('[aria-hidden]')?.textContent ?? cap.textContent),
      )
      .toEqual(['Mayús.', 'Esc']);
  });
});

it('S5: draws a combination in a single keycap', async () => {
  const host = mount('<ki-kbd combined keys="Option+Space"></ki-kbd>');
  await expect.poll(() => caps(host).length).toBe(1);
  const visible = required(host.shadowRoot?.querySelector('.combined-keys'));
  expect(Array.from(visible.children).map((key) => key.textContent)).toEqual(['⌥', 'Space']);
});

it('S6: names a combined keycap with its spoken key names', async () => {
  const host = mount('<ki-kbd combined keys="Command+Enter" command-label="Comando"></ki-kbd>');
  await expect.poll(() => caps(host).length).toBe(1);
  expect(required(host.shadowRoot?.querySelector('.spoken')).textContent).toBe('Comando Enter');
  const { ariaSnapshot } = commands as unknown as {
    ariaSnapshot: (selector: string) => Promise<string>;
  };
  const tree = await ariaSnapshot('ki-kbd');
  expect(tree).toMatch(/Comando Enter/u);
  expect(tree).not.toMatch(/⌘|↵/u);
  await expectAccessible(fixture);
});

function caps(host: HTMLElement): HTMLElement[] {
  return Array.from(host.shadowRoot?.querySelectorAll<HTMLElement>('[part="key"]') ?? []);
}

it('clears mounted keycaps when keys is removed', async () => {
  const host = mount('<ki-kbd keys="K"></ki-kbd>');
  await expect.poll(() => caps(host).length).toBe(1);
  host.removeAttribute('keys');
  await expect.poll(() => caps(host).length).toBe(0);
});
