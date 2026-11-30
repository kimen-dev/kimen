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
  mount();
  await expect
    .element(page.getByRole('list', { name: 'Pinned' }))
    .toHaveTextContent('Release notes');
  await expect.element(page.getByRole('list', { name: 'Today' })).toHaveTextContent('Chart review');
});

it('S2: filters conversations by name', async () => {
  mount();
  await page.getByRole('searchbox').fill('chart');
  await expect
    .element(page.getByRole('button', { name: 'Chart review', exact: true }))
    .toBeVisible();
  expect(page.getByRole('button', { name: 'Release notes', exact: true }).query()).toBeNull();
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
  history.addEventListener('ki-delete', request);
  await page.getByRole('button', { name: 'Options for Release notes' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  expect(request).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  expect(request).toHaveBeenCalledTimes(1);
  expect((request.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'release',
  });
});

it('S7: paints the custom enclosure background', async () => {
  const history = mount();
  history.style.setProperty('--ki-conversation-list-bg', 'rgb(236, 228, 219)');
  await expect
    .element(page.getByRole('navigation'))
    .toHaveStyle({ backgroundColor: 'rgb(236, 228, 219)' });
});
