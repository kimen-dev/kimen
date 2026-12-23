import { expectTextWeight } from '../../../browser-tests/design-rules';
// @spec:209-ki-conversation-list
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-conversation-list.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.appendChild(styles);
  document.body.appendChild(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const history = document.createElement('ki-conversation-list');
  history.items = [
    { id: 'release', title: 'Release notes', updated: Date.now(), pinned: true },
    { id: 'chart', title: 'Chart review', updated: Date.now() },
  ];
  history.current = 'release';
  history.searchable = true;
  fixture.append(history);
  return history;
}

it('S1: groups current and pinned conversations', async () => {
  const history = mount();
  history.current = 'chart';
  await expect
    .element(
      page
        .getByRole('list', { name: 'Pinned' })
        .getByRole('button', { name: 'Release notes', exact: true }),
    )
    .toBeVisible();
  await expect
    .element(
      page
        .getByRole('list', { name: 'Today' })
        .getByRole('button', { name: 'Chart review', exact: true }),
    )
    .toHaveAttribute('aria-current', 'page');
});

it.each([
  ['default', 32, '8px'],
  ['compact', 24, '6px'],
  ['touch', 44, '8px'],
] as const)('sizes the conversation control in %s density', async (density, height, padding) => {
  const history = mount();
  history.dataset.kiDensity = density;
  const row = page.getByRole('button', { name: 'Chart review', exact: true });
  await expect.element(row).toBeVisible();
  expect(row.element().getBoundingClientRect().height).toBe(height);
  expect(getComputedStyle(row.element()).paddingInlineStart).toBe(padding);
});

it('S2: filters conversations by name', async () => {
  mount();
  await page.getByRole('searchbox').fill('chart');
  await expect
    .element(page.getByRole('button', { name: 'Chart review', exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Release notes', exact: true }))
    .not.toBeInTheDocument();
});

it('S3: opens the focused conversation', async () => {
  const history = mount();
  const open = vi.fn<(event: Event) => void>();
  history.addEventListener('ki-open-conversation', open);
  const control = page.getByRole('button', { name: 'Chart review', exact: true });
  await expect.element(control).toBeVisible();
  (control.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect((open.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'chart',
  });
});

it('S4: exposes a navigation landmark, current item and independent options', async () => {
  mount();
  await expect.element(page.getByRole('navigation', { name: 'Chats' })).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Release notes', exact: true }))
    .toHaveAttribute('aria-current', 'page');
  await expect
    .element(page.getByRole('button', { name: 'Options for Release notes' }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S5: commits a replacement name from the editor', async () => {
  const history = mount();
  const rename = vi.fn<(event: Event) => void>();
  history.addEventListener('ki-rename', rename);
  await page.getByRole('button', { name: 'Options for Release notes' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Chat name' }).fill('Release draft');
  await userEvent.keyboard('{Enter}');
  expect((rename.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'release',
    title: 'Release draft',
  });
});

it('S6: only requests deletion when the confirmation is approved', async () => {
  const history = mount();
  const request = vi.fn<(event: Event) => void>();
  history.addEventListener('ki-delete', (event) => {
    request(event);
    history.items = history.items?.filter(({ id }) => id !== event.detail.id) ?? [];
  });
  await page.getByRole('button', { name: 'Options for Release notes' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  expect(request).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect
    .poll(() =>
      page.getByRole('button', { name: 'Options for Release notes' }).query()?.matches(':focus'),
    )
    .toBe(true);
  expect(request).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Options for Release notes' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  expect(request).toHaveBeenCalledTimes(1);
  expect((request.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'release',
  });
  await expect
    .element(page.getByRole('button', { name: 'Release notes', exact: true }))
    .not.toBeInTheDocument();
  await expect
    .poll(() =>
      page.getByRole('button', { name: 'Chart review', exact: true }).query()?.matches(':focus'),
    )
    .toBe(true);
});

it('preserves the focused rename draft when a live update regroups its conversation', async () => {
  const history = mount();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  history.items = [{ id: 'chart', title: 'Chart review', updated: yesterday.getTime() }];
  await page.getByRole('button', { name: 'Options for Chart review' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  const editor = page.getByRole('textbox', { name: 'Chat name' });
  await editor.fill('Chart draft');
  history.items = [{ id: 'chart', title: 'Chart review', updated: Date.now() }];
  await expect.element(page.getByRole('list', { name: 'Yesterday' })).not.toBeInTheDocument();
  const regrouped = page
    .getByRole('list', { name: 'Today' })
    .getByRole('textbox', { name: 'Chat name' });
  await expect.element(regrouped).toHaveValue('Chart draft');
  await expect.poll(() => regrouped.query()?.matches(':focus')).toBe(true);
  const rename = vi.fn<(detail: unknown) => void>();
  history.addEventListener('ki-rename', (event) => {
    rename((event as CustomEvent<unknown>).detail);
  });
  await userEvent.keyboard('{Enter}');
  expect(rename.mock.calls).toEqual([[{ id: 'chart', title: 'Chart draft' }]]);
});

it('S7: paints the custom enclosure background', async () => {
  const history = mount();
  history.style.setProperty('--ki-conversation-list-bg', 'rgb(236, 228, 219)');
  await expect
    .element(page.getByRole('navigation'))
    .toHaveStyle({ backgroundColor: 'rgb(236, 228, 219)' });
});

it('S8: follows a current link by keyboard and keeps open requests for button rows', async () => {
  const history = mount();
  const open = vi.fn<(event: Event) => void>();
  const destination = document.createElement('div');
  destination.id = 'release-thread';
  fixture.append(destination);
  history.addEventListener('ki-open-conversation', open);
  history.items = (history.items ?? []).map((row) =>
    row.id === 'release' ? { ...row, href: '#release-thread' } : row,
  );
  history.readOnly = true;
  const link = page.getByRole('link', { name: 'Release notes', exact: true });
  await expect.element(link).toHaveAttribute('aria-current', 'page');
  await expect.element(link).toHaveAttribute('href', '#release-thread');
  await expect
    .element(page.getByRole('button', { name: 'Options for Release notes' }))
    .not.toBeInTheDocument();
  const originalUrl = location.href;
  try {
    (link.element() as HTMLAnchorElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => location.hash).toBe('#release-thread');
  } finally {
    window.history.replaceState(window.history.state, '', originalUrl);
  }
  expect(open).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Chart review', exact: true }).click();
  expect(open).toHaveBeenCalledOnce();
});

it('S8: leaves a JSON destination as an open button', async () => {
  const history = document.createElement('ki-conversation-list');
  const chart = { id: 'chart', title: 'Chart review', updated: Date.now() };
  history.itemsJson = JSON.stringify([{ ...chart, href: '/chart' }]);
  fixture.append(history);
  const button = page.getByRole('button', { name: 'Chart review', exact: true });
  await expect.element(button).toBeVisible();
  expect(history.shadowRoot?.querySelector('a')).toBeNull();
});

it.each([
  ['Script destination', ' java\tscript:invalid'],
  ['Protocol-relative destination', '//example.org/chart'],
  ['Out-of-range port', 'https://example.com:99999/help'],
  ['Invalid hostname', 'https://%00.example/help'],
] as const)('S8: leaves a typed %s as an open button', async (title, href) => {
  const history = document.createElement('ki-conversation-list');
  history.itemsJson = JSON.stringify([
    { id: 'chart', title: 'Chart review', updated: Date.now(), href: '/chart' },
  ]);
  fixture.append(history);
  await expect
    .element(page.getByRole('button', { name: 'Chart review', exact: true }))
    .toBeVisible();

  history.items = [{ id: 'chart', title, updated: Date.now(), href }];
  await expect.element(page.getByRole('button', { name: title, exact: true })).toBeVisible();
  expect(history.shadowRoot?.querySelector('a')).toBeNull();
});

it('S8: opens the conversation when a control prefixes a scheme-relative destination', async () => {
  const history = document.createElement('ki-conversation-list');
  const open = vi.fn();
  history.addEventListener('ki-open-conversation', open);
  history.items = [
    { id: 'chart', title: 'Chart review', updated: Date.now(), href: '\u0001//example.org/chart' },
  ];
  fixture.append(history);

  await page.getByRole('button', { name: 'Chart review', exact: true }).click();
  expect(open).toHaveBeenCalledOnce();
  expect(open).toHaveBeenCalledWith(expect.objectContaining({ detail: { id: 'chart' } }));
});

it('S8: uses the normalized address of a typed link', async () => {
  const history = mount();
  history.items = [
    {
      id: 'release',
      title: 'Release notes',
      updated: Date.now(),
      href: 'https://example.com/Draft notes',
    },
  ];
  await expect
    .element(page.getByRole('link', { name: 'Release notes', exact: true }))
    .toHaveAttribute('href', 'https://example.com/Draft%20notes');
});

it('S8: exposes the browser-resolved relative path for a colon after a space', async () => {
  const history = mount();
  const href = 'Release notes: v2';
  history.items = [{ id: 'release', title: 'Release notes', updated: Date.now(), href }];
  const link = page.getByRole('link', { name: 'Release notes', exact: true });
  await expect.element(link).toHaveAttribute('href', 'Release%20notes:%20v2');
  expect((link.element() as HTMLAnchorElement).href).toBe(new URL(href, document.baseURI).href);
});

it('S8: links to the replacement character for an unmatched surrogate', async () => {
  const history = mount();
  history.items = [
    {
      id: 'release',
      title: 'Release notes',
      updated: Date.now(),
      href: 'https://example.org/notes-\ud800',
    },
  ];
  await expect
    .element(page.getByRole('link', { name: 'Release notes', exact: true }))
    .toHaveAttribute('href', 'https://example.org/notes-%EF%BF%BD');
});

it('S8: keeps a link when the username and password contain unmatched surrogates', async () => {
  const history = mount();
  history.items = [
    {
      id: 'release',
      title: 'Release notes',
      updated: Date.now(),
      href: 'https://name\ud800:pw\udc00@example.org/notes',
    },
  ];
  await expect
    .element(page.getByRole('link', { name: 'Release notes', exact: true }))
    .toHaveAttribute('href', 'https://name%EF%BF%BD:pw%EF%BF%BD@example.org/notes');
});

it('S9: shows plain metadata and describes the title without renaming it', async () => {
  const history = mount();
  history.items = (history.items ?? []).map((row) =>
    row.id === 'release' ? { ...row, metadata: '4 Dec · Ada <3' } : row,
  );
  await expect.element(page.getByText('4 Dec · Ada <3', { exact: true })).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Release notes', exact: true }))
    .toHaveAccessibleDescription('4 Dec · Ada <3');
  await expect
    .element(page.getByRole('button', { name: 'Chart review', exact: true }))
    .not.toHaveAccessibleDescription();
});

it('S4 S9: distinguishes options for conversations with the same title', async () => {
  const history = mount();
  history.items = (history.items ?? []).map((row) => ({
    ...row,
    title: 'Release notes',
    metadata: row.id === 'release' ? '4 Dec · Ada' : '2 Dec · Sam',
  }));
  const pin = vi.fn();
  history.addEventListener('ki-pin', pin);

  for (const [metadata, label, detail] of [
    ['4 Dec · Ada', 'Unpin', { id: 'release', pinned: false }],
    ['2 Dec · Sam', 'Pin', { id: 'chart', pinned: true }],
  ] as const) {
    await page.getByRole('button', { name: `Options for Release notes, ${metadata}` }).click();
    await page.getByRole('menuitem', { name: label, exact: true }).click();
    expect(pin).toHaveBeenLastCalledWith(expect.objectContaining({ detail }));
  }
  expect(pin).toHaveBeenCalledTimes(2);
});

it('S10: keeps keyboard focus when a row changes from a button to a link and back', async () => {
  const history = mount();
  const items = history.items ?? [];
  const name = 'Release notes';
  const button = page.getByRole('button', { name, exact: true });
  const link = page.getByRole('link', { name, exact: true });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  history.items = items.map((item) =>
    item.id === 'release' ? { ...item, href: '#release-thread' } : item,
  );
  await expect.poll(() => link.query()?.matches(':focus')).toBe(true);
  history.items = items;
  await expect.poll(() => button.query()?.matches(':focus')).toBe(true);

  const opened = vi.fn<(event: Event) => void>();
  history.addEventListener('ki-open-conversation', opened);
  await userEvent.keyboard('{Enter}');
  expect(opened).toHaveBeenCalledOnce();
});

it('S8: keeps the URL engine normalization for an international hostname', async () => {
  const history = mount();
  const href = 'https://bücher.example/Release notes';
  history.items = [{ id: 'release', title: 'Release notes', updated: Date.now(), href }];
  await expect
    .element(page.getByRole('link', { name: 'Release notes', exact: true }))
    .toHaveAttribute('href', new URL(href).href);
});

it('wraps a conversation title within a narrow history row', async () => {
  const host = mount();
  host.style.inlineSize = '320px';
  const title = 'Follow-up on launch readiness and unresolved accessibility findings';
  host.items = [{ id: 'release', title, updated: Date.now() }];
  const open = page.getByRole('button', { name: title, exact: true });
  await expect.element(open).toBeVisible();
  const label = open.element().querySelector('.title');
  if (!label) throw new Error('Missing conversation title');
  expectTextWeight(open.element(), 'control');
  expect(label.getBoundingClientRect().height).toBeGreaterThan(20);
  expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
});

it('S2: finds an accented title from an unaccented search', async () => {
  const history = mount();
  history.items = [
    { id: 'song', title: 'Canción nueva', updated: Date.now() },
    { id: 'chart', title: 'Chart review', updated: Date.now() },
  ];
  await page.getByRole('searchbox').fill('cancion');
  await expect
    .element(page.getByRole('button', { name: 'Chart review', exact: true }))
    .not.toBeInTheDocument();
  await expect
    .element(page.getByRole('button', { name: 'Canción nueva', exact: true }))
    .toBeVisible();
});

it('names the conversation to delete without showing its identifier', async () => {
  const history = mount();
  history.items = [{ id: 'conv_8f3a21', title: 'Release notes', updated: Date.now() }];
  await page.getByRole('button', { name: 'Options for Release notes' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect.element(page.getByRole('button', { name: 'Delete', exact: true })).toBeVisible();
  await expect
    .element(page.getByRole('dialog', { name: 'Delete this conversation?' }))
    .toBeVisible();
  const dialog = history.shadowRoot?.querySelector('ki-dialog') as HTMLElement;
  expect(dialog.textContent).toContain('Release notes');
  // Nothing in the dialog, its open shadow roots included, spells the identifier.
  const painted = (root: Element | ShadowRoot): string =>
    [...root.querySelectorAll('*')].reduce(
      (text, element) => text + (element.shadowRoot ? painted(element.shadowRoot) : ''),
      root.textContent,
    );
  expect(painted(dialog)).not.toContain('conv_8f3a21');
});
