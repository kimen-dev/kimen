// @spec:197-ki-user-menu
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible } from '../../../browser-tests/axe';
import { contrast, parseColor, surfaceOf } from '../../../browser-tests/modes';
import { defineCustomElement as define0 } from '../../../dist/components/ki-user-menu.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-menu-item.js';

import type { KiUserMenuSelectDetail } from './ki-user-menu';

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

const trigger = () => page.getByRole('button', { name: 'Account: Mars, M' });
const menu = () => page.getByRole('menu', { name: 'Account' });

function mount(workspace = '') {
  fixture.innerHTML = `<ki-user-menu name="Mars" email="mars@example.com" theme="system">
    <ki-menu-item value="settings" shortcut="Mod+,">Settings</ki-menu-item>
  </ki-user-menu>`;
  const account = fixture.querySelector('ki-user-menu');
  if (!account) throw new Error('Missing fixture account.');
  account.workspace = workspace;
  return account;
}

it('S1: shows the identity, workspace and sign-out action', async () => {
  mount('Acme Studio');
  await trigger().click();
  await expect.element(menu()).toBeVisible();
  await expect.element(page.getByText('Mars', { exact: true })).toBeVisible();
  await expect.element(page.getByText('mars@example.com')).toBeVisible();
  await expect.element(menu().getByRole('menuitem', { name: 'Acme Studio' })).toBeVisible();
  await expect.element(page.getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S2: reports a workspace selection', async () => {
  const account = mount('Acme Studio');
  const report = vi.fn();
  account.addEventListener('ki-select', (event: CustomEvent<KiUserMenuSelectDetail>) => {
    report(event.detail);
  });
  await trigger().click();
  await page.getByRole('menuitem', { name: 'Acme Studio' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ value: 'workspace' });
});

it('S3: exposes and reports a checked scheme choice', async () => {
  const account = mount();
  const report = vi.fn();
  account.addEventListener('ki-select', (event: CustomEvent<KiUserMenuSelectDetail>) => {
    report(event.detail);
  });
  await trigger().click();
  const group = menu().getByRole('group', { name: 'Theme' });
  const dark = group.getByRole('menuitemradio', { name: 'Dark' });
  await dark.click();
  await expect.element(dark).toHaveAttribute('aria-checked', 'true');
  await expect
    .element(group.getByRole('menuitemradio', { name: 'System' }))
    .toHaveAttribute('aria-checked', 'false');
  expect(report).toHaveBeenCalledExactlyOnceWith({ value: 'dark' });
});

it('S4: Escape returns focus to the collapsed trigger', async () => {
  mount();
  await expect.element(trigger()).toBeVisible();
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  await expectFocused(menu().getByRole('menuitemradio', { name: 'Light' }));
  await userEvent.keyboard('{End}{ArrowUp}');
  await expectFocused(page.getByRole('menuitem', { name: /^Settings/ }));
  await userEvent.keyboard('{Escape}');
  await expectFocused(trigger());
  await expect.element(trigger()).toHaveAttribute('aria-expanded', 'false');
});

it('S5: uses the overridden panel surface', async () => {
  const account = mount();
  const color = 'rgb(225, 238, 241)';
  account.style.setProperty('--ki-user-menu-panel-bg', color);
  try {
    await media.emulateReducedMotion('reduce');
    await trigger().click();
    await expect.element(menu()).toBeVisible();
    const surface = account.shadowRoot?.querySelector('[part="panel"]');
    expect(getComputedStyle(surface as HTMLElement).backgroundColor).toBe(color);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S6: activates the final action with the keyboard', async () => {
  const account = mount();
  const report = vi.fn();
  account.addEventListener('ki-select', (event: CustomEvent<KiUserMenuSelectDetail>) => {
    report(event.detail);
  });
  await expect.element(trigger()).toBeVisible();
  (trigger().element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}');
  await expectFocused(menu().getByRole('menuitem', { name: 'Sign out' }));
  await userEvent.keyboard('{Enter}');
  expect(report).toHaveBeenCalledExactlyOnceWith({ value: 'sign-out' });
});

it('S7: excludes declarative and dynamically changed checkable account actions', async () => {
  const account = mount();
  account.insertAdjacentHTML(
    'beforeend',
    '<ki-menu-item value="pin" type="checkbox">Pin</ki-menu-item>',
  );
  await trigger().click();
  await expect.element(page.getByRole('menuitem', { name: /^Settings/ })).toBeVisible();
  await expect.element(page.getByRole('menuitemcheckbox', { name: 'Pin' })).not.toBeInTheDocument();

  const settings = account.querySelector<HTMLKiMenuItemElement>('[value="settings"]');
  if (!settings) throw new Error('Missing Settings fixture');
  settings.type = 'radio';
  await expect.element(settings).toHaveAttribute('type', 'radio');
  await expect
    .element(page.getByRole('menuitemradio', { name: /^Settings/ }))
    .not.toBeInTheDocument();
  settings.type = 'item';
  await expect.element(page.getByRole('menuitem', { name: /^Settings/ })).toBeVisible();
});

it.each(['light', 'dark'])('keeps an outline on the checked theme in %s', async (scheme) => {
  const account = mount();
  account.setAttribute('data-ki-color-scheme', scheme);
  await trigger().click();
  try {
    await media.emulateReducedMotion('reduce');
    const selected = menu().getByRole('menuitemradio', { name: 'System', checked: true });
    const settings = page.getByRole('menuitem', { name: /^Settings/ });
    settings.element().focus();
    await expectFocused(settings);
    const element = selected.element();
    const style = getComputedStyle(element);
    expect(style.outlineStyle).toBe('solid');
    expect(contrast(parseColor(style.outlineColor), surfaceOf(element))).toBeGreaterThanOrEqual(3);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S8: the account menu opens from markup without moving page focus', async () => {
  fixture.innerHTML = '<input aria-label="Page search">';
  const search = fixture.querySelector('input');
  search?.focus();
  fixture.insertAdjacentHTML('beforeend', '<ki-user-menu name="Mars" open></ki-user-menu>');

  await expect.element(menu().getByRole('menuitem', { name: 'Sign out' })).toBeVisible();
  expect(document.activeElement).toBe(search);

  await trigger().click();
  await trigger().click();
  await expectFocused(menu().getByRole('menuitem', { name: 'Sign out' }));
});

it('S9: opening a loaded account menu from application code focuses its first action', async () => {
  const account = mount('Acme Studio');
  await expect.element(trigger()).toBeVisible();
  (trigger().element() as HTMLElement).focus();
  account.open = true;
  await expectFocused(menu().getByRole('menuitem', { name: 'Acme Studio' }));
});

it('S9 S10: an application open preserves entry focus when the menu moves in the same task', async () => {
  const account = mount('Acme Studio');
  const destination = document.createElement('div');
  fixture.append(destination);
  await expect.element(trigger()).toBeVisible();
  const entry = vi.fn();
  account.addEventListener('focusin', entry);

  account.open = true;
  destination.append(account);

  await expectFocused(menu().getByRole('menuitem', { name: 'Acme Studio' }));
  expect(entry).toHaveBeenCalledOnce();
});
