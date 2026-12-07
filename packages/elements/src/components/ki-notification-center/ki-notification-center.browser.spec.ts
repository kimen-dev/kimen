import { required } from '../../../browser-tests/display-structure';
// @spec:198-ki-notification-center
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as define0 } from '../../../dist/components/ki-notification-center.js';

import { defineCustomElement as defineNotification } from '../../../dist/components/ki-notification.js';

import type { KiNotificationSelectDetail } from './ki-notification-center';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  define0();
  defineNotification();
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
  await userEvent.keyboard('{ArrowLeft}');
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

it('S2 S13: queued entry focus preserves keyboard use of a filter', async () => {
  const center = mount();
  const bell = page.getByRole('button', { name: /^Notifications/ });
  await expect.element(bell).toHaveAttribute('aria-expanded', 'false');
  const segmented = center.shadowRoot?.querySelector('ki-segmented-control');
  await expect
    .poll(() => segmented?.querySelector('ki-segment')?.shadowRoot?.querySelector('button') ?? null)
    .not.toBeNull();
  const frames = new Map<number, FrameRequestCallback>();
  let next = 0;
  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++next, callback);
    return next;
  });
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  const all = dialog().getByRole('radio', { name: 'All' });
  try {
    center.open = true;
    (all.element() as HTMLElement).focus();
    for (const [id, callback] of [...frames]) {
      if (frames.delete(id)) callback(performance.now());
    }
    expect(all.element().matches(':focus')).toBe(true);
  } finally {
    request.mockRestore();
    cancel.mockRestore();
  }
  await userEvent.keyboard('{ArrowLeft}');
  const unread = dialog().getByRole('radio', { name: /^Unread/ });
  await expect.element(unread).toHaveAttribute('aria-checked', 'true');
  await expectFocused(unread);
});

it('S3: announces the new read state', async () => {
  const center = mount();
  center.addEventListener('ki-select', (event: CustomEvent<KiNotificationSelectDetail>) => {
    center.items = (center.items ?? []).map((item) =>
      event.detail.readIds?.includes(item.id) ? { ...item, read: true } : item,
    );
  });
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
  const center = mount();
  center.items = [
    {
      id: 'mention',
      actor: 'AG',
      title: 'Ana mentioned you',
      body: 'Review the palette',
      time: 'Now',
      read: false,
    },
  ];
  await open();
  await expect
    .element(
      dialog().getByRole('button', { name: 'AG Ana mentioned you Review the palette Now, unread' }),
    )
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
  await expectFocused(dialog());
  await userEvent.keyboard('{Escape}');
  const bell = page.getByRole('button', { name: 'Notifications', exact: true });
  await expectFocused(bell);
  await expect.element(bell).toHaveAttribute('aria-expanded', 'false');
});

it('retains declarative reads on append and updates the same-count live status again', async () => {
  fixture.innerHTML =
    '<ki-notification-center><ki-notification value="first" heading="First"></ki-notification></ki-notification-center>';
  const center = fixture.querySelector('ki-notification-center');
  await open();
  const markAll = dialog().getByRole('button', { name: 'Mark all as read' });
  const status = dialog().getByRole('status');
  await markAll.click();
  await expect.element(status).toHaveTextContent('Notifications marked as read: 1.');
  const updates = vi.fn();
  const observer = new MutationObserver(updates);
  observer.observe(status.element(), { childList: true, characterData: true, subtree: true });
  try {
    center?.insertAdjacentHTML(
      'beforeend',
      '<ki-notification value="second" heading="Second"></ki-notification>',
    );
    await expect.element(dialog().getByRole('button', { name: 'Second, unread' })).toBeVisible();
    await expect
      .element(dialog().getByRole('button', { name: 'First', exact: true }))
      .toBeVisible();
    expect(updates).not.toHaveBeenCalled();

    await markAll.click();
    await expect
      .element(dialog().getByRole('button', { name: 'Second', exact: true }))
      .toBeVisible();
    await expect.element(status).toHaveTextContent('Notifications marked as read: 1.');
    expect(updates).toHaveBeenCalledTimes(1);
  } finally {
    observer.disconnect();
  }
});

it('S9: keeps the open panel synchronized when switching to the built-in bell', async () => {
  const center = mount(true);
  await open();
  center.removeAttribute('for');
  const bell = page.getByRole('button', { name: /^Notifications.*1/ });
  await expect.element(bell).toHaveAttribute('aria-expanded', 'true');
  await expect.element(dialog()).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expectFocused(bell);
  await expect.element(bell).toHaveAttribute('aria-expanded', 'false');
  await bell.click();
  await expect.element(dialog()).toBeVisible();
});

it.each(['', 'for="outside-bell"'])(
  'S10: notifications open from markup without moving page focus (%s)',
  async (anchor) => {
    fixture.innerHTML = '<input aria-label="Page search">';
    const search = fixture.querySelector('input');
    search?.focus();
    fixture.insertAdjacentHTML(
      'beforeend',
      `${anchor ? '<button id="outside-bell" type="button">Notifications</button>' : ''}
      <ki-notification-center ${anchor} open></ki-notification-center>`,
    );

    await expect.element(dialog()).toBeVisible();
    expect(document.activeElement).toBe(search);

    const bell = page.getByRole('button', { name: /^Notifications/ });
    await bell.click();
    await bell.click();
    await expectFocused(dialog());
  },
);

it('S11: opening a loaded notification center from application code focuses its panel', async () => {
  const center = mount(true);
  const bell = page.getByRole('button', { name: 'Notifications' });
  await expect.element(bell).toHaveAttribute('aria-expanded', 'false');
  (bell.element() as HTMLElement).focus();
  center.open = true;
  await expectFocused(dialog());
});

it('S10: a bound external bell can request focus before the panel renders', async () => {
  const center = mount(true);
  const bell = fixture.querySelector('button');
  bell?.focus();
  expect(bell?.getAttribute('aria-expanded')).toBe('false');
  expect(center.shadowRoot?.querySelector('[part="panel"]')).toBeFalsy();
  bell?.click();
  await expectFocused(dialog());
});

it('S11 S12: an application open uses the bell in its new container and focuses the feed once', async () => {
  const center = mount(true);
  const previousBell = page.getByRole('button', { name: 'Notifications' });
  await expect.element(previousBell).toHaveAttribute('aria-expanded', 'false');
  const destination = document.createElement('div');
  const root = destination.attachShadow({ mode: 'open' });
  const bell = document.createElement('button');
  bell.textContent = 'New bell';
  bell.id = 'outside-bell';
  root.append(bell);
  fixture.append(destination);
  const entry = vi.fn();
  center.addEventListener('focusin', entry);

  center.open = true;
  root.append(center);

  await expectFocused(dialog());
  expect(bell.getAttribute('aria-expanded')).toBe('true');
  await expect.element(previousBell).not.toHaveAttribute('aria-expanded');
  expect(entry).toHaveBeenCalledOnce();
});

it('S14 uses the inner menu radius for feed rows', async () => {
  const center = mount();
  await open();
  const row = required(center.shadowRoot?.querySelector('[part="row-action"]'));
  expect(getComputedStyle(row).borderTopLeftRadius).toBe('8px');
});
