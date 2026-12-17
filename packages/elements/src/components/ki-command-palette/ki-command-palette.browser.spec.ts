import { required } from '../../../browser-tests/display-structure';
import { expectFocusRing } from '../../../browser-tests/design-rules';
// @spec:196-ki-command-palette
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible } from '../../../browser-tests/axe';
import { contrast, parseColor, settleAnimations, surfaceOf } from '../../../browser-tests/modes';
import { defineCustomElement as define0 } from '../../../dist/components/ki-command-palette.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-command.js';
import { defineCustomElement as defineMenu } from '../../../dist/components/ki-menu.js';
import { defineCustomElement as defineMenuItem } from '../../../dist/components/ki-menu-item.js';

import type { KiCommandDetail } from './ki-command-palette';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  define0();
  define1();
  defineMenu();
  defineMenuItem();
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

const combobox = () => page.getByRole('combobox', { name: 'Command' });
const paletteDialog = () => page.getByRole('dialog', { name: 'Command palette' });

function mount() {
  fixture.innerHTML = `<button type="button">Search commands</button><ki-command-palette>
    <ki-command value="overview" group="Go to">Overview</ki-command>
    <ki-command value="settings" group="Go to" shortcut="Mod+,">Settings</ki-command>
  </ki-command-palette>`;
  const palette = fixture.querySelector('ki-command-palette');
  if (!palette) throw new Error('Missing fixture palette.');
  const trigger = fixture.querySelector('button');
  if (!trigger) throw new Error('Missing fixture trigger.');
  trigger.addEventListener('click', () => {
    palette.open = true;
  });
  return palette;
}

it('S1: shows the only fuzzy match', async () => {
  const palette = mount();
  palette.open = true;
  await combobox().fill('stng');
  await expect.element(page.getByRole('option', { name: 'Settings' })).toBeVisible();
  await expect.element(page.getByRole('option', { name: 'Overview' })).not.toBeInTheDocument();
});

it('S2: runs the keyboard-selected action and closes', async () => {
  const palette = mount();
  const report = vi.fn();
  palette.addEventListener('ki-command', (event: CustomEvent<KiCommandDetail>) => {
    report(event.detail);
  });
  palette.open = true;
  await expectFocused(combobox());
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await expect.poll(() => report.mock.calls).toEqual([[{ id: 'settings' }]]);
  await expect.element(paletteDialog()).not.toBeInTheDocument();
});

it('S3: names the modal, group and active option', async () => {
  const palette = mount();
  palette.open = true;
  await expect.element(paletteDialog()).toBeVisible();
  await expect.element(page.getByRole('listbox', { name: 'Commands' })).toBeVisible();
  await expect.element(page.getByRole('group', { name: 'Go to' })).toBeVisible();
  const option = page.getByRole('option', { name: 'Overview', selected: true });
  await expect.element(combobox()).toHaveAttribute('aria-activedescendant', option.element().id);
  await expect.element(page.getByRole('button', { name: 'Close, Esc' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S4: follows the selected background token', async () => {
  const palette = mount();
  const color = 'rgb(225, 238, 241)';
  palette.style.setProperty('--ki-command-palette-option-selected-bg', color);
  try {
    await media.emulateReducedMotion('reduce');
    palette.open = true;
    const option = page.getByRole('option', { name: 'Overview' });
    await expect.element(option).toBeVisible();
    expect(getComputedStyle(option.element()).backgroundColor).toBe(color);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('resizes the search row for compact and touch density at 320px', async () => {
  const original = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(320, 800);
    const palette = mount();
    palette.open = true;
    await expect.element(combobox()).toBeVisible();
    const search = required(palette.shadowRoot?.querySelector('[part="search"]'));
    // The dialog scales in: measure the row at rest, not mid-entrance.
    await settleAnimations();
    const height = search.getBoundingClientRect().height;
    const padding = Number.parseFloat(getComputedStyle(search).paddingInlineStart);

    fixture.dataset.kiDensity = 'compact';
    expect(search.getBoundingClientRect().height).toBe(height - 8);
    expect(Number.parseFloat(getComputedStyle(search).paddingInlineStart)).toBe(padding * 0.75);
    expect(combobox().element().getBoundingClientRect().height).toBeGreaterThanOrEqual(24);

    fixture.dataset.kiDensity = 'touch';
    expect(search.getBoundingClientRect().height).toBe(height + 4);
    expect(combobox().element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  } finally {
    delete fixture.dataset.kiDensity;
    await page.viewport(...original);
  }
});

it('S5: ignores the default document shortcut after hydration without opt-in', async () => {
  const palette = mount();
  await expect
    .poll(() => palette.shadowRoot?.querySelector('ki-dialog')?.shadowRoot?.querySelector('dialog'))
    .toBeTruthy();
  const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  const event = new KeyboardEvent('keydown', {
    key: 'k',
    ctrlKey: !apple,
    metaKey: apple,
    bubbles: true,
    cancelable: true,
  });
  fixture.querySelector('button')?.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(false);
  expect(palette.open).toBe(false);
});

it('S6: opens with the opted-in shortcut and focuses search', async () => {
  const palette = mount();
  palette.shortcut = 'Ctrl+Shift+K';
  await palette.setGlobalShortcut();
  await expect.element(page.getByRole('button', { name: 'Search commands' })).toBeVisible();
  await userEvent.keyboard('{Control>}{Shift>}k{/Shift}{/Control}');
  await expectFocused(combobox());
});

it('S7: Escape restores focus to the invoker', async () => {
  mount();
  const trigger = page.getByRole('button', { name: 'Search commands' });
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expectFocused(combobox());
  await userEvent.keyboard('{Escape}');
  await expectFocused(trigger);
});

it('S8: shows a previously used command in Recent', async () => {
  const palette = mount();
  palette.open = true;
  await page.getByRole('option', { name: 'Settings' }).click();
  await expect.poll(() => palette.value).toBe('settings');
  await expect.element(paletteDialog()).not.toBeInTheDocument();
  palette.open = true;
  const recent = page.getByRole('group', { name: 'Recent' });
  await expect.element(recent.getByRole('option', { name: 'Settings' })).toBeVisible();
});

it('S9: exposes the empty-search message in a live status', async () => {
  const palette = mount();
  palette.open = true;
  await combobox().fill('billing');
  await expect.element(page.getByRole('status')).toHaveTextContent('No commands match.');
});

it('S11: hands off focus synchronously after a selected command closes the modal', async () => {
  const palette = mount();
  const destination = document.createElement('input');
  fixture.append(destination);
  const focusAtDispatch = vi.fn();
  palette.addEventListener('ki-command', () => {
    destination.focus();
    focusAtDispatch(document.activeElement);
  });
  palette.open = true;
  await expectFocused(combobox());
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => focusAtDispatch.mock.calls).toEqual([[destination]]);
  await expectFocused(destination);
});

it('S10: leaves opted-in shortcuts to shadow editors and ignores IME keys', async () => {
  const palette = mount();
  const editorHost = document.createElement('div');
  const root = editorHost.attachShadow({ mode: 'open' });
  root.innerHTML = '<div contenteditable="true"><span>Link text</span></div><input>';
  fixture.append(editorHost);
  palette.shortcut = 'Ctrl+K';
  await palette.setGlobalShortcut();

  const editor = root.querySelector('div');
  editor?.focus();
  for (const target of [root.querySelector('span'), root.querySelector('input'), fixture]) {
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    if (target === fixture) Object.defineProperty(event, 'keyCode', { value: 229 });
    target?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(palette.open).toBe(false);
  }
  expect(root.activeElement).toBe(editor);

  await palette.setGlobalShortcut(true, { inEditable: true });
  root.querySelector('span')?.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    }),
  );
  await expectFocused(combobox());
});

it('marks original matching text without interpreting command labels as HTML', async () => {
  const palette = mount();
  palette.commands = [{ id: 'unsafe', label: '<b>Sét</b>tings' }];
  palette.open = true;
  await combobox().fill('set');
  const option = page.getByRole('option', { name: '<b>Sét</b>tings' });
  await expect.poll(() => option.query()?.querySelector('mark')?.textContent).toBe('Sét');
  expect(option.element().querySelector('b')).toBeNull();
});

it.each(['light', 'dark'])('draws a persistent active outline in %s', async (scheme) => {
  const palette = mount();
  palette.setAttribute('data-ki-color-scheme', scheme);
  palette.open = true;
  try {
    await media.emulateReducedMotion('reduce');
    await expectFocused(combobox());
    const option = page.getByRole('option', { name: 'Overview', selected: true });
    await expect.element(option).toBeVisible();
    const element = option.element();
    const style = getComputedStyle(element);
    expect(style.outlineStyle).toBe('solid');
    expect(contrast(parseColor(style.outlineColor), surfaceOf(element))).toBeGreaterThanOrEqual(3);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('returns to the connected menu trigger when the focused row disappears under the palette', async () => {
  const palette = mount();
  fixture.insertAdjacentHTML(
    'beforeend',
    `<button id="actions" type="button">Actions</button>
    <ki-menu anchor="actions"><ki-menu-item value="edit">Edit</ki-menu-item></ki-menu>`,
  );
  const trigger = page.getByRole('button', { name: 'Actions' });
  await trigger.click();
  const row = page.getByRole('menuitem', { name: 'Edit' });
  await expectFocused(row);
  palette.open = true;
  await expectFocused(combobox());
  fixture.querySelector('ki-menu-item')?.remove();
  await page.getByRole('button', { name: 'Close, Esc', exact: true }).click();
  await expectFocused(trigger);
});

it.each([
  { platform: 'MacIntel', modifier: '⌘' },
  { platform: 'Linux x86_64', modifier: 'Ctrl' },
])('S12: shows separate shortcut keys on $platform', async ({ platform, modifier }) => {
  const mockPlatform = vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
  try {
    const palette = mount();
    palette.commands = [
      { id: 'download', label: 'Download', shortcut: 'Mod+D' },
      { id: 'bookmark', label: 'Bookmark', shortcut: '⌘B' },
      { id: 'zoom', label: 'Zoom in', shortcut: '⌘+' },
    ];
    palette.open = true;

    const option = page.getByRole('option', { name: 'Download' });
    await expect.element(option).toBeVisible();
    const keys = (scope: Element) =>
      Array.from(
        scope.querySelector('ki-kbd')?.shadowRoot?.querySelectorAll('kbd[part="key"]') ?? [],
        (key) => key.querySelector('[aria-hidden="true"]')?.textContent ?? key.textContent,
      );
    await expect.poll(() => keys(option.element())).toEqual([modifier, 'D']);
    await expect
      .poll(() => keys(page.getByRole('option', { name: 'Bookmark' }).element()))
      .toEqual(['⌘', 'B']);
    await expect
      .poll(() => keys(page.getByRole('option', { name: 'Zoom in' }).element()))
      .toEqual(['⌘', '+']);
    const footer = palette.shadowRoot?.querySelector('[part="footer"]');
    if (!footer) throw new Error('Missing keyboard legend');
    await expect.poll(() => keys(footer)).toEqual(['↑', '↓']);
    await expectAccessible(fixture);
  } finally {
    mockPlatform.mockRestore();
  }
});

it('S12: draws every keyboard hint with the same keycap and keeps the localized Escape label', async () => {
  const palette = mount();
  palette.escapeLabel = 'Escape';
  palette.style.setProperty('--key-test-radius', '3px');
  const style = document.createElement('style');
  style.textContent = 'ki-command-palette::part(key) { border-radius: var(--key-test-radius); }';
  fixture.prepend(style);
  palette.open = true;
  await expect.element(page.getByRole('button', { name: 'Close, Escape' })).toBeVisible();
  const root = palette.shadowRoot;
  if (!root) throw new Error('Missing palette shadow root');
  const caps = (selector: string) => [
    ...root.querySelectorAll(`${selector} kbd[part="key"]`),
    ...[...root.querySelectorAll(`${selector} ki-kbd`)].flatMap((shortcut) => [
      ...(shortcut.shadowRoot?.querySelectorAll('kbd[part="key"]') ?? []),
    ]),
  ];
  await expect
    .poll(() => caps('[part="search"]').map((key) => key.textContent))
    .toEqual(['Escape']);
  await expect
    .poll(() =>
      caps('[part="footer"]').map(
        (key) => key.querySelector('[aria-hidden="true"]')?.textContent ?? key.textContent,
      ),
    )
    .toEqual(['Escape', '↑', '↓', '↵']);
  const commands = caps('[part="option"]');
  const legend = [...caps('[part="search"]'), ...caps('[part="footer"]')];
  expect(commands.length).toBeGreaterThan(0);
  const reference = commands[0];
  if (!reference) throw new Error('Missing command shortcut');
  for (const key of [...legend, ...commands]) {
    const computed = getComputedStyle(key);
    expect(computed.backgroundColor).toBe(getComputedStyle(reference).backgroundColor);
    expect(computed.color).toBe(getComputedStyle(reference).color);
    expect(computed.minBlockSize).toBe('18px');
    expect(computed.borderBlockEndWidth).toBe('2px');
    expect(computed.borderStartStartRadius).toBe('3px');
  }
  fixture.style.setProperty('--ki-kbd-cap-bg', '#123456');
  fixture.style.setProperty('--ki-kbd-cap-fg', '#fedcba');
  fixture.style.setProperty('--ki-command-palette-key-bg', '#654321');
  fixture.style.setProperty('--ki-command-palette-key-fg', '#abcdef');
  for (const key of legend) {
    expect(getComputedStyle(key).backgroundColor).toBe('rgb(101, 67, 33)');
    expect(getComputedStyle(key).color).toBe('rgb(171, 205, 239)');
  }
  for (const key of commands) {
    expect(getComputedStyle(key).backgroundColor).toBe('rgb(18, 52, 86)');
    expect(getComputedStyle(key).color).toBe('rgb(254, 220, 186)');
  }
});

it('S13: aligns labels across commands with and without icons', async () => {
  const palette = mount();
  palette.commands = [
    { id: 'find', label: 'Find file', group: 'Search', icon: 'search' },
    { id: 'open', label: 'Open file', group: 'File' },
  ];
  palette.open = true;
  const find = page.getByText('Find file', { exact: true });
  const open = page.getByText('Open file', { exact: true });
  await expect.element(find).toBeVisible();
  await expect.element(open).toBeVisible();
  const withIcon = find.element().getBoundingClientRect().left;
  const withoutIcon = open.element().getBoundingClientRect().left;
  expect(Math.abs(withIcon - withoutIcon)).toBeLessThan(1);
});

it('S13: starts every label at the list padding when the commands have no icons', async () => {
  const palette = mount();
  palette.open = true;
  const option = page.getByRole('option', { name: 'Overview', exact: true });
  const overview = option.getByText('Overview', { exact: true });
  await expect.element(overview).toBeVisible();
  const row = option.element();
  const start = row.getBoundingClientRect().left;
  const padding = Number.parseFloat(getComputedStyle(row).paddingInlineStart);
  expect(overview.element().getBoundingClientRect().left).toBeCloseTo(start + padding, 0);
});

it('S14 paints a complete outer ring when the search receives keyboard focus', async () => {
  const palette = mount();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await expectFocused(combobox());
  const search = required(palette.shadowRoot?.querySelector('[part="search"]'));
  expectFocusRing(search);
  expect(Number.parseFloat(getComputedStyle(search).borderStartStartRadius)).toBeGreaterThan(0);
});
