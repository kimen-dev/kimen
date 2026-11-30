// @spec:198-ki-notification-center
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as define0 } from '../../../dist/components/ki-notification-center.js';

import type { KiNotificationSelectDetail } from './ki-notification-center';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  define0();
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

const dialog = () => page.getByRole('dialog', { name: 'Notifications' });

function mount(external = false) {
  fixture.innerHTML = external
    ? '<button id="outside-bell" type="button">Notifications</button><ki-notification-center for="outside-bell"></ki-notification-center>'
    : '<ki-notification-center></ki-notification-center>';
  const center = fixture.querySelector('ki-notification-center');
  if (!center) throw new Error('Missing fixture center.');
  center.items = [
    { id: 'mention', title: 'Ana mentioned you', group: 'Today', read: false, mention: true },
    {
      id: 'deploy',
      title: 'Deploy failed',
      group: 'Earlier',
      read: true,
      actions: [{ id: 'retry', label: 'Retry' }],
    },
  ];
  return center;
}

async function open() {
  await page.getByRole('button', { name: /^Notifications/ }).click();
  await expect.element(dialog()).toBeVisible();
}

it('S1: shows the grouped notification feed', async () => {
  mount();
  await open();
  const today = dialog().getByRole('region', { name: 'Today' });
  const earlier = dialog().getByRole('region', { name: 'Earlier' });
  await expect
    .element(today.getByRole('button', { name: 'Ana mentioned you, unread' }))
    .toBeVisible();
  await expect.element(earlier.getByRole('button', { name: 'Deploy failed' })).toBeVisible();
});

it('S2: filters unread items with the keyboard', async () => {
  mount();
  await open();
  const all = dialog().getByRole('radio', { name: 'All' });
  (all.element() as HTMLElement).focus();
  await userEvent.keyboard('{End}');
  await expect
    .element(dialog().getByRole('radio', { name: /^Unread/ }))
    .toHaveAttribute('aria-checked', 'true');
  await expect
    .element(dialog().getByRole('button', { name: 'Ana mentioned you, unread' }))
    .toBeVisible();
  await expect
    .element(dialog().getByRole('button', { name: 'Deploy failed' }))
    .not.toBeInTheDocument();
});

it('S3: announces the new read state', async () => {
  mount();
  await open();
  await dialog().getByRole('button', { name: 'Mark all as read' }).click();
  await expect
    .element(dialog().getByRole('status'))
    .toHaveTextContent('Notifications marked as read: 1.');
  await expect
    .element(dialog().getByRole('button', { name: 'Ana mentioned you', exact: true }))
    .toBeVisible();
});

it('S4: identifies the row and its action', async () => {
  const center = mount();
  const report = vi.fn();
  center.addEventListener('ki-select', (event: CustomEvent<KiNotificationSelectDetail>) => {
    report(event.detail);
  });
  await open();
  await dialog().getByRole('button', { name: 'Retry' }).click();
  expect(report).toHaveBeenCalledExactlyOnceWith({ value: 'retry', id: 'deploy' });
});

it('S5: exposes a named dialog with an unread row', async () => {
  mount();
  await open();
  await expect
    .element(dialog().getByRole('button', { name: 'Ana mentioned you, unread' }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S6: uses an overridden notification surface', async () => {
  const center = mount();
  const color = 'rgb(225, 238, 241)';
  center.style.setProperty('--ki-notification-center-panel-bg', color);
  try {
    await media.emulateReducedMotion('reduce');
    await open();
    expect(getComputedStyle(dialog().element()).backgroundColor).toBe(color);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S7: Escape returns focus to the external bell', async () => {
  mount(true);
  await open();
  await expect.element(dialog()).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  const bell = page.getByRole('button', { name: 'Notifications', exact: true });
  await expect.element(bell).toHaveFocus();
  await expect.element(bell).toHaveAttribute('aria-expanded', 'false');
});
