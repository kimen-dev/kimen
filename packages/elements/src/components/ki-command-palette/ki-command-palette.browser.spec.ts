// @spec:196-ki-command-palette
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as define0 } from '../../../dist/components/ki-command-palette.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-command.js';

import type { KiCommandDetail } from './ki-command-palette';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  define0();
  define1();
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
  await expect.element(combobox()).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(report).toHaveBeenCalledExactlyOnceWith({ id: 'settings' });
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

it('S5: ignores an unconfigured document shortcut', () => {
  const palette = mount();
  palette.shortcut = 'Ctrl+Shift+K';
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'K', ctrlKey: true, shiftKey: true }));
  expect(palette.open).toBe(false);
});

it('S6: opens with the opted-in shortcut and focuses search', async () => {
  const palette = mount();
  palette.shortcut = 'Ctrl+Shift+K';
  await palette.setGlobalShortcut();
  await expect.element(page.getByRole('button', { name: 'Search commands' })).toBeVisible();
  await userEvent.keyboard('{Control>}{Shift>}k{/Shift}{/Control}');
  await expect.element(combobox()).toHaveFocus();
});

it('S7: Escape restores focus to the invoker', async () => {
  mount();
  const trigger = page.getByRole('button', { name: 'Search commands' });
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(combobox()).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
});

it('S8: shows a previously used command in Recent', async () => {
  const palette = mount();
  palette.open = true;
  await page.getByRole('option', { name: 'Settings' }).click();
  await expect.element(paletteDialog()).not.toBeInTheDocument();
  palette.open = true;
  const recent = page.getByRole('group', { name: 'Recent' });
  await expect.element(recent.getByRole('option', { name: 'Settings' })).toBeVisible();
});

it('S9: exposes the empty-search message in a live status', async () => {
  const palette = mount();
  palette.open = true;
  await combobox().fill('billing');
  await expect.element(paletteDialog().getByRole('status')).toHaveTextContent('No commands match.');
});
