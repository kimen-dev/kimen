import { expectFocusRing } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:081-ki-menu
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineDivider } from '../../../dist/components/ki-divider.js';
import { defineCustomElement as defineGroup } from '../../../dist/components/ki-menu-group.js';
import { defineCustomElement as defineItem } from '../../../dist/components/ki-menu-item.js';
import { defineCustomElement as defineMenu } from '../../../dist/components/ki-menu.js';

import { defineCustomElement as defineOverlay0 } from '../../../dist/components/ki-command-palette.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const trigger = () => page.getByRole('button', { name: 'Actions' });
const popup = () => page.getByRole('menu', { name: 'Actions' });
const action = (name: string) => page.getByRole('menuitem', { name });
const checkbox = () => page.getByRole('menuitemcheckbox', { name: 'Pin to sidebar' });
const filter = () => page.getByRole('searchbox', { name: 'Filter actions' });
const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  ariaSnapshot: (selector: string) => Promise<string>;
};

beforeAll(() => {
  defineOverlay0();
  defineButton();
  defineDivider();
  defineGroup();
  defineItem();
  defineMenu();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  fixture.removeAttribute('style');
  document.documentElement.style.removeProperty('--ki-surface-raised');
  await parkPointer();
});
afterAll(() => {
  fixture.remove();
  style.remove();
});

function mount(
  attributes = '',
  button = '<ki-button id="actions" type="button">Actions</ki-button>',
) {
  fixture.innerHTML = `
    <input aria-label="Before">
    ${button}
    <input aria-label="After">
    <ki-menu id="actions-menu" anchor="actions" ${attributes}>
      <span slot="header">Editing a row</span>
      <ki-menu-group label="Edit">
        <ki-menu-item value="rename" shortcut="F2">Rename</ki-menu-item>
        <ki-menu-item value="move" disabled>Move to…</ki-menu-item>
        <ki-menu-item value="pin" type="checkbox" checked>Pin to sidebar</ki-menu-item>
      </ki-menu-group>
      <ki-menu-group label="View">
        <ki-menu-item value="compact" type="radio" checked>Compact</ki-menu-item>
        <ki-menu-item value="comfortable" type="radio">Comfortable</ki-menu-item>
      </ki-menu-group>
      <ki-divider></ki-divider>
      <ki-menu-item value="delete" tone="danger">Delete</ki-menu-item>
    </ki-menu>
  `;
  const menu = fixture.querySelector('ki-menu');
  if (!menu) throw new Error('Missing menu');
  const events: unknown[] = [];
  menu.addEventListener('ki-select', (event) =>
    events.push((event as CustomEvent<unknown>).detail),
  );
  return { menu, events };
}

async function openMenu() {
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  await trigger().click();
  await expect.element(popup()).toBeVisible();
}

async function expectClosed(menu: HTMLElement) {
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  await expect.element(menu).not.toHaveAttribute('open');
  await expect.element(popup()).not.toBeInTheDocument();
}

it('S1 selects the action once, closes and returns focus', async () => {
  const { menu, events } = mount();
  await openMenu();
  await action('Rename').click();
  await expectClosed(menu);
  await expect.poll(() => trigger().query()?.matches(':focus')).toBe(true);
  expect(events).toEqual([{ value: 'rename' }]);
});

it('S2 toggles a checkbox without dismissing the menu', async () => {
  const { events } = mount();
  await openMenu();
  await checkbox().click();
  await expect.element(checkbox()).toHaveAttribute('aria-checked', 'false');
  await expect.element(popup()).toBeVisible();
  expect(events).toEqual([{ value: 'pin', checked: false }]);
});

it('S3 selects one radio in its group and closes', async () => {
  const { menu, events } = mount();
  await openMenu();
  await page.getByRole('menuitemradio', { name: 'Comfortable' }).click();
  await expectClosed(menu);
  expect(events).toEqual([{ value: 'comfortable', checked: true }]);
  await openMenu();
  await expect
    .element(page.getByRole('menuitemradio', { name: 'Compact' }))
    .toHaveAttribute('aria-checked', 'false');
  await expect
    .element(page.getByRole('menuitemradio', { name: 'Comfortable' }))
    .toHaveAttribute('aria-checked', 'true');
});

it('S4 dismisses outside without taking focus from the clicked control', async () => {
  const { menu } = mount();
  await openMenu();
  const after = page.getByRole('textbox', { name: 'After' });
  await after.click();
  await expectClosed(menu);
  await expect.poll(() => after.query()?.matches(':focus')).toBe(true);
});

it.each([
  ['{Enter}', 'Rename'],
  [' ', 'Rename'],
  ['{ArrowDown}', 'Rename'],
  ['{ArrowUp}', 'Delete'],
])('S5 %s opens at %s', async (key, label) => {
  const { menu } = mount();
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard(key);
  await expect.poll(() => action(label).query()?.matches(':focus')).toBe(true);
  await expect.element(menu).toHaveAttribute('open');
});

it.each([
  ['{End}', '{ArrowDown}', 'Rename'],
  ['', '{ArrowUp}', 'Delete'],
  ['', '{ArrowDown}', 'Move to…'],
  ['{End}', '{Home}', 'Rename'],
  ['', '{End}', 'Delete'],
])('S6 navigation from %s with %s focuses %s', async (setup, key, label) => {
  mount();
  await openMenu();
  if (setup) await userEvent.keyboard(setup);
  await userEvent.keyboard(key);
  await expect.poll(() => action(label).query()?.matches(':focus')).toBe(true);
});

it('S6 type-ahead finds the next label by initial', async () => {
  mount();
  await openMenu();
  await userEvent.keyboard('p');
  await expect.poll(() => checkbox().query()?.matches(':focus')).toBe(true);
});

it.each(['{Enter}', ' '])('S7 %s activates the focused action', async (key) => {
  const { menu, events } = mount();
  await openMenu();
  await userEvent.keyboard(key);
  await expectClosed(menu);
  expect(events).toEqual([{ value: 'rename' }]);
});

it('S8 Escape closes and focuses the trigger', async () => {
  const { menu } = mount();
  await openMenu();
  await userEvent.keyboard('{End}{Escape}');
  await expectClosed(menu);
  await expect.poll(() => trigger().query()?.matches(':focus')).toBe(true);
});

it.each([
  [false, 'After'],
  [true, 'Before'],
])('S9 Tab (shift=%s) exits to %s relative to the trigger', async (shift, label) => {
  const { menu } = mount();
  await openMenu();
  await userEvent.tab({ shift });
  await expectClosed(menu);
  await expect
    .poll(() => page.getByRole('textbox', { name: label }).query()?.matches(':focus'))
    .toBe(true);
});

it('S10 starts in the filter when present', async () => {
  mount('filter-label="Filter actions"');
  await openMenu();
  await expect.poll(() => filter().query()?.matches(':focus')).toBe(true);
});

it('S11 filters by label and updates the polite status, including zero results', async () => {
  mount('filter-label="Filter actions"');
  await openMenu();
  await filter().fill('PIN');
  await expect.element(checkbox()).toBeVisible();
  await expect.element(action('Rename')).not.toBeInTheDocument();
  await expect.element(page.getByRole('group', { name: 'View' })).not.toBeInTheDocument();
  await expect.element(page.getByRole('separator')).not.toBeInTheDocument();
  const status = page.getByRole('status').filter({ hasText: 'Matching actions:' });
  await expect.element(status).toHaveAttribute('aria-live', 'polite');
  await expect.element(status).toHaveTextContent('Matching actions: 1');
  await filter().fill('unknown');
  await expect.element(checkbox()).not.toBeInTheDocument();
  await expect.element(status).toHaveTextContent('Matching actions: 0');
  await userEvent.keyboard('{Escape}');
  await openMenu();
  await expect.element(filter()).toHaveValue('');
});

it('S12 Down moves from the filter into the results', async () => {
  mount('filter-label="Filter actions"');
  await openMenu();
  await filter().fill('PIN');
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(() => checkbox().query()?.matches(':focus')).toBe(true);
});

it('S19 clicking Clear filter restores the actions, count and field focus', async () => {
  mount('filter-label="Filter actions"');
  await openMenu();
  const clear = page.getByRole('button', { name: 'Clear filter' });
  await expect.element(clear).not.toBeInTheDocument();
  await filter().fill('PIN');
  await expect.element(action('Rename')).not.toBeInTheDocument();
  await clear.click();
  await expect.element(filter()).toHaveValue('');
  await expect.poll(() => filter().query()?.matches(':focus')).toBe(true);
  await expect.element(clear).not.toBeInTheDocument();
  await expect.element(action('Rename')).toBeVisible();
  await expect
    .element(page.getByRole('status').filter({ hasText: 'Matching actions:' }))
    .toHaveTextContent('Matching actions: 6');
});

it('S20 Tab reaches the localized clear control and Enter clears the filter', async () => {
  const { menu } = mount('filter-label="Filter actions" clear-label="Reset actions"');
  await openMenu();
  await filter().fill('PIN');
  const clear = page.getByRole('button', { name: 'Reset actions' });
  await userEvent.tab();
  await expect.poll(() => clear.query()?.matches(':focus')).toBe(true);
  await userEvent.tab({ shift: true });
  await expect.poll(() => filter().query()?.matches(':focus')).toBe(true);
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  await expect.element(filter()).toHaveValue('');
  await expect.poll(() => filter().query()?.matches(':focus')).toBe(true);
  await filter().fill('PIN');
  await userEvent.tab();
  await userEvent.tab();
  await expectClosed(menu);
  await expectFocused(page.getByRole('textbox', { name: 'After' }));
});

it('S20 a Tab typed in the same burst as the query reaches the clear control', async () => {
  mount('filter-label="Filter actions"');
  await openMenu();
  await expect.poll(() => filter().query()?.matches(':focus')).toBe(true);
  // One keyboard command lands the query and the Tab before the next frame.
  await userEvent.keyboard('PIN{Tab}');
  const clear = page.getByRole('button', { name: 'Clear filter' });
  await expect.poll(() => clear.query()?.matches(':focus')).toBe(true);
  await expect.element(popup()).toBeVisible();
});

it('S21 the inset matches an action and the divider is centered below the focused filter row', async () => {
  const { menu } = mount('filter-label="Filter actions"');
  await openMenu();
  const field = filter().element();
  const padding = getComputedStyle(action('Rename').element()).paddingInlineStart;
  expect(Number.parseFloat(padding)).toBeGreaterThan(0);
  expect(getComputedStyle(field).paddingInlineStart).toBe(padding);
  expect(getComputedStyle(field).outlineStyle).toBe('none');
  const filterRow = menu.shadowRoot?.querySelector('[part="filter-row"]');
  if (!filterRow?.parentElement) throw new Error('Missing filter row');
  expect(getComputedStyle(filterRow).outlineStyle).toBe('solid');
  expect(filterRow.contains(field)).toBe(true);
  await expect
    .poll(() => Boolean(filterRow.querySelector('ki-icon')?.shadowRoot?.querySelector('svg')))
    .toBe(true);
  // The outline is drawn on the filter row box, so every control must lie
  // inside it and the slotted header content outside it.
  const headerContent = menu.querySelector('[slot="header"]');
  if (!headerContent) throw new Error('Missing header content');
  expect(headerContent.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    filterRow.getBoundingClientRect().top,
  );
  const withinOutline = (control: Element) => {
    const box = filterRow.getBoundingClientRect();
    const rect = control.getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.left >= box.left &&
      rect.right <= box.right &&
      rect.top >= box.top &&
      rect.bottom <= box.bottom
    );
  };
  const searchIcon = filterRow.querySelector('ki-icon');
  if (!searchIcon) throw new Error('Missing search icon');
  expect(withinOutline(searchIcon)).toBe(true);
  expect(withinOutline(field)).toBe(true);
  const panel = menu.shadowRoot?.querySelector('[part="popup"]');
  if (!panel) throw new Error('Missing popup');
  const emptyWidth = panel.getBoundingClientRect().width;

  const dividerRow = filterRow.parentElement;
  const dividerEnd = dividerRow.getBoundingClientRect().bottom;
  const dividerStart =
    dividerEnd - Number.parseFloat(getComputedStyle(dividerRow).borderBlockEndWidth);
  const gapAbove = dividerStart - field.getBoundingClientRect().bottom;
  const gapBelow = popup().element().getBoundingClientRect().top - dividerEnd;
  expect(gapAbove).toBeGreaterThan(0);
  expect(gapBelow).toBeCloseTo(gapAbove, 1);

  await filter().fill('PIN');
  const clear = page.getByRole('button', { name: 'Clear filter' });
  await expect.element(clear).toBeVisible();
  expect(filterRow.contains(clear.element())).toBe(true);
  expect(withinOutline(clear.element())).toBe(true);
  // The clear control takes room from the field, never from the menu width.
  expect(panel.getBoundingClientRect().width).toBe(emptyWidth);
  await expect
    .poll(() => Boolean(clear.element().querySelector('ki-icon')?.shadowRoot?.querySelector('svg')))
    .toBe(true);
  // WebKit parses this pseudo-element but computes no style for it (length 0).
  const nativeClear = getComputedStyle(field, '::-webkit-search-cancel-button');
  if (CSS.supports('selector(::-webkit-search-cancel-button)') && nativeClear.length > 0) {
    expect(nativeClear.appearance).toBe('none');
  }
});

it('S21 focusing header content outlines neither the header nor the filter row', async () => {
  const { menu } = mount('filter-label="Filter actions"');
  const headerContent = menu.querySelector('[slot="header"]');
  if (!headerContent) throw new Error('Missing header content');
  headerContent.innerHTML = '<a href="#account">Account settings</a>';
  await openMenu();
  const header = menu.shadowRoot?.querySelector('[part="header"]');
  if (!header) throw new Error('Missing header');
  const link = page.getByRole('link', { name: 'Account settings' });
  (link.element() as HTMLAnchorElement).focus();
  await expect.poll(() => link.query()?.matches(':focus')).toBe(true);
  expect(getComputedStyle(header).outlineStyle).toBe('none');
  const filterRow = menu.shadowRoot?.querySelector('[part="filter-row"]');
  if (!filterRow) throw new Error('Missing filter row');
  expect(getComputedStyle(filterRow).outlineStyle).toBe('none');
  await expect.element(popup()).toBeVisible();
  // The same row is outlined once the field has focus again.
  filter().element().focus();
  await expect.poll(() => getComputedStyle(filterRow).outlineStyle).toBe('solid');
  expect(getComputedStyle(header).outlineStyle).toBe('none');
});

it('keeps the filter row and clear button focus visible in forced colors', async (context) => {
  const { menu } = mount('filter-label="Filter actions"');
  try {
    await browserCommands.emulateForcedColors('active');
    if (!matchMedia('(forced-colors: active)').matches) {
      markBrowserNotApplicable(context, 'forced-colors-query');
    }
    await openMenu();
    const filterRow = menu.shadowRoot?.querySelector('[part="filter-row"]');
    if (!filterRow) throw new Error('Missing filter row');
    const reference = document.createElement('span');
    reference.style.outlineColor = 'Highlight';
    fixture.append(reference);
    const highlight = getComputedStyle(reference).outlineColor;
    expect(getComputedStyle(filterRow).outlineColor).toBe(highlight);
    await filter().fill('PIN');
    await userEvent.tab();
    const clear = page.getByRole('button', { name: 'Clear filter' });
    await expect.poll(() => clear.query()?.matches(':focus')).toBe(true);
    expect(getComputedStyle(clear.element()).outlineColor).toBe(highlight);
    expect(getComputedStyle(filterRow).outlineColor).toBe(highlight);
  } finally {
    await browserCommands.emulateForcedColors(null);
  }
});

it('S22 a group title after a divider is spaced at least as far apart as adjacent actions', async () => {
  const { menu } = mount('filter-label="Filter actions"');
  const divider = menu.querySelector('ki-divider');
  const groups = [...menu.querySelectorAll('ki-menu-group')];
  if (!divider || !groups[1]) throw new Error('Missing divider or groups');
  groups[1].before(divider);
  await openMenu();
  const textBounds = (element: Element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getBoundingClientRect();
  };
  for (const group of groups) {
    const label = group.shadowRoot?.querySelector('[part="label"]');
    const [first, second] = group.querySelectorAll('ki-menu-item');
    if (!label || !first || !second) throw new Error('Missing title or actions');
    const firstText = textBounds(first);
    expect(firstText.top - textBounds(label).bottom).toBeGreaterThanOrEqual(
      textBounds(second).top - firstText.bottom,
    );
  }
  try {
    await browserCommands.emulateReducedMotion('reduce');
    menu.style.setProperty('--ki-menu-group-label-padding-block-start', '18px');
    menu.style.setProperty('--ki-menu-group-label-padding-block-end', '10px');
    const label = page.getByText('View', { exact: true }).element();
    expect(getComputedStyle(label).paddingBlockStart).toBe('18px');
    expect(getComputedStyle(label).paddingBlockEnd).toBe('10px');
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S13 disabled actions remain focusable and inert under keyboard and click', async () => {
  const { events } = mount();
  await openMenu();
  await userEvent.keyboard('{ArrowDown}');
  const disabled = action('Move to…');
  await expect.poll(() => disabled.query()?.matches(':focus')).toBe(true);
  await expect.element(disabled).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{Enter} ');
  const disabledHost = fixture.querySelector<HTMLElement>('ki-menu-item[disabled]');
  if (!disabledHost) throw new Error('Missing disabled item');
  let observedClicks = 0;
  disabledHost.addEventListener('click', () => {
    observedClicks += 1;
  });
  (disabled.element() as HTMLButtonElement).click();
  disabledHost.click();
  expect(observedClicks).toBe(0);
  expect(events).toEqual([]);
  await expect.element(popup()).toBeVisible();
});

it('S14 exposes a named menu, groups and check states and passes axe', async () => {
  const { menu } = mount(
    '',
    '<ki-button id="actions" type="button" aria-haspopup="menu">Actions</ki-button>',
  );
  await openMenu();
  await expect.poll(() => menu.matches('ki-menu[open]')).toBe(true);
  await expect.poll(() => action('Rename').query()?.matches(':focus')).toBe(true);
  const button = trigger().element();
  if (!(button instanceof HTMLButtonElement)) throw new Error('Missing native trigger');
  const host = fixture.querySelector('#actions');
  expect(host?.hasAttribute('aria-controls')).toBe(false);
  expect(host?.hasAttribute('aria-expanded')).toBe(false);
  await expect.element(button).toHaveAttribute('aria-haspopup', 'menu');
  await expect.element(button).toHaveAttribute('aria-expanded', 'true');
  expect(button.ariaControlsElements).toEqual([menu]);
  const snapshot = await browserCommands.ariaSnapshot('main');
  expect(snapshot).toContain('menu "Actions"');
  expect(snapshot).toContain('group "Edit"');
  expect(snapshot).toContain('menuitemcheckbox "Pin to sidebar" [checked]');
  expect(snapshot).toContain('menuitemradio "Compact" [checked]');
  expect(snapshot).toContain('separator');
  await expectAccessible(fixture);
});

it('S15 the popup uses the raised surface semantic token', async () => {
  mount();
  document.documentElement.style.setProperty('--ki-surface-raised', 'rgb(220, 230, 240)');
  await openMenu();
  const surface = fixture
    .querySelector('ki-menu')
    ?.shadowRoot?.querySelector<HTMLElement>('[part="popup"]');
  if (!surface) throw new Error('Missing popup');
  expect(getComputedStyle(surface).backgroundColor).toBe('rgb(220, 230, 240)');
});

it('S16 flips above a trigger near the bottom of the viewport', async () => {
  mount();
  const anchor = fixture.querySelector<HTMLElement>('#actions');
  if (!anchor) throw new Error('Missing trigger');
  anchor.style.cssText = 'position:fixed;inset-block-end:0;inset-inline-start:0';
  await openMenu();
  const menuRect = popup().element().getBoundingClientRect();
  expect(menuRect.bottom).toBeLessThan(anchor.getBoundingClientRect().top);
  expect(menuRect.top).toBeGreaterThanOrEqual(0);
});

it('S17 bottom-start aligns to the right edge in RTL', async () => {
  fixture.dir = 'rtl';
  mount(
    '',
    '<button id="actions" type="button" style="position:fixed;inset-inline-start:2rem;inset-block-start:2rem">Actions</button>',
  );
  await openMenu();
  const menuRect = fixture
    .querySelector('ki-menu')
    ?.shadowRoot?.querySelector('[part="popup"]')
    ?.getBoundingClientRect();
  expect(menuRect?.right).toBeCloseTo(trigger().element().getBoundingClientRect().right, 0);
});

it('binds a trigger in the same containing shadow root', async () => {
  const outer = document.createElement('section');
  fixture.append(outer);
  const root = outer.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <button id="actions" type="button" aria-label="More actions">⋯</button>
    <ki-menu anchor="actions"><ki-menu-item value="rename">Rename</ki-menu-item></ki-menu>
  `;
  const button = page.getByRole('button', { name: 'More actions' });
  await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect.element(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
  await expect.poll(() => action('Rename').query()?.matches(':focus')).toBe(true);
});

it('S18 the menu themes action, shortcut, filter and group label backgrounds', async () => {
  const { menu } = mount('filter-label="Filter actions"');
  const rest = 'rgb(210, 235, 250)';
  const dangerRest = 'rgb(250, 220, 210)';
  const dangerFocused = 'rgb(250, 205, 195)';
  const meta = 'rgb(220, 240, 230)';
  const metaFocused = 'rgb(200, 230, 215)';
  const group = 'rgb(235, 225, 250)';
  try {
    await browserCommands.emulateReducedMotion('reduce');
    menu.style.setProperty('--ki-menu-item-bg', rest);
    menu.style.setProperty('--ki-menu-item-danger-bg', dangerRest);
    menu.style.setProperty('--ki-menu-item-danger-hover-bg', dangerFocused);
    menu.style.setProperty('--ki-menu-meta-bg', meta);
    menu.style.setProperty('--ki-menu-meta-hover-bg', metaFocused);
    menu.style.setProperty('--ki-menu-group-bg', group);
    await openMenu();
    const rename = action('Rename').element() as HTMLElement;
    const remove = action('Delete').element() as HTMLElement;
    const shortcut = page.getByText('F2', { exact: true }).element();
    const groupLabel = page.getByText('Edit', { exact: true }).element();
    expect(getComputedStyle(rename).backgroundColor).toBe(rest);
    expect(getComputedStyle(remove).backgroundColor).toBe(dangerRest);
    expect(getComputedStyle(shortcut).backgroundColor).toBe(meta);
    expect(getComputedStyle(filter().element()).backgroundColor).toBe(meta);
    expect(getComputedStyle(groupLabel).backgroundColor).toBe(group);

    // Start in the filter with keyboard modality, then move to the first item.
    const search = filter().element() as HTMLElement;
    search.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => rename.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(shortcut).backgroundColor).toBe(metaFocused);
    await userEvent.keyboard('{End}');
    await expect.poll(() => remove.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(remove).backgroundColor).toBe(dangerFocused);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('lets the higher surface own dismissal and keeps the lower surface usable', async () => {
  mount();
  fixture.insertAdjacentHTML('beforeend', '<ki-command-palette></ki-command-palette>');
  const palette = fixture.querySelector('ki-command-palette');
  if (!palette) throw new Error('Missing palette fixture');
  await palette.setGlobalShortcut();
  await openMenu();
  await expectFocused(action('Rename'));
  const apple = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  await userEvent.keyboard(apple ? '{Meta>}k{/Meta}' : '{Control>}k{/Control}');
  const dialog = page.getByRole('dialog', { name: 'Command palette' });
  await expect.element(dialog).toBeVisible();
  await page.getByRole('button', { name: 'Close, Esc', exact: true }).click();
  await expectFocused(action('Rename'));
  await userEvent.keyboard('{Escape}');
  await expect.element(popup()).not.toBeInTheDocument();
});

it('S23: an explicit name labels the open menu and can be updated', async () => {
  const { menu } = mount('label="Row actions"');
  await trigger().click();
  await expect.element(page.getByRole('menu', { name: 'Row actions' })).toBeVisible();
  await expectAccessible(fixture);

  menu.setAttribute('label', 'Document actions');
  await expect.element(page.getByRole('menu', { name: 'Document actions' })).toBeVisible();
});

it('S23: preserves the legacy name and falls back to the trigger when both names are blank', async () => {
  const { menu } = mount('aria-label="Legacy actions" label=" "');
  await trigger().click();
  await expect.element(page.getByRole('menu', { name: 'Legacy actions' })).toBeVisible();
  menu.removeAttribute('aria-label');
  await expect.element(page.getByRole('menu', { name: 'Actions', exact: true })).toBeVisible();
});

it('S23: an explicit name wins when both names are present', async () => {
  mount('label="Row actions" aria-label="Legacy actions"');
  await trigger().click();
  await expect.element(page.getByRole('menu', { name: 'Row actions' })).toBeVisible();
});

it('keeps checked menu rows visible and focuses inside the row', async () => {
  mount();
  await expect.element(trigger()).toBeVisible();
  trigger().element().focus();
  await userEvent.keyboard('{ArrowDown}');
  await expectFocused(action('Rename'));
  const checked = checkbox().element();
  const rename = action('Rename').element();
  expect(getComputedStyle(checked).backgroundColor).not.toBe(
    getComputedStyle(rename).backgroundColor,
  );
  expectFocusRing(rename, { inset: true });
});

function recordActivations(menu: HTMLElement) {
  const log: unknown[] = [];
  fixture.addEventListener('ki-activate', (event) => {
    const { target, detail } = event as CustomEvent<unknown>;
    log.push(['ki-activate', (target as HTMLElement).localName, detail]);
  });
  menu.addEventListener('ki-select', (event) =>
    log.push(['ki-select', (event as CustomEvent<unknown>).detail]),
  );
  return log;
}

it.each([
  ['pointer', async () => action('Rename').click()],
  ['Enter', async () => userEvent.keyboard('{Enter}')],
  ['Space', async () => userEvent.keyboard(' ')],
])('S24 the chosen item reports itself before the menu does by %s', async (_input, choose) => {
  const { menu } = mount();
  const log = recordActivations(menu);
  await openMenu();
  await choose();
  await expectClosed(menu);
  expect(log).toEqual([
    ['ki-activate', 'ki-menu-item', { value: 'rename' }],
    ['ki-select', { value: 'rename' }],
  ]);
});

it('S25 a disabled item reports nothing, to the item or to the menu', async () => {
  const { menu } = mount();
  const log = recordActivations(menu);
  await openMenu();
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(() => action('Move to…').query()?.matches(':focus')).toBe(true);
  await userEvent.keyboard('{Enter} ');
  (action('Move to…').element() as HTMLButtonElement).click();
  expect(log).toEqual([]);
  await expect.element(popup()).toBeVisible();
});
