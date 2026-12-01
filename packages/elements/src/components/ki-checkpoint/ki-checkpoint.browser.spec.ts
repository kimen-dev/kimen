// @spec:210-ki-checkpoint
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';
import { defineCustomElement } from '../../../dist/components/ki-checkpoint.js';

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
  fixture.innerHTML =
    '<p>Earlier message</p><ki-checkpoint checkpoint-id="c42" label="Before edits" time="14:02" restorable></ki-checkpoint><p>Later message</p>';
  const checkpoint = fixture.querySelector('ki-checkpoint');
  if (!checkpoint) throw new Error('Missing checkpoint');
  return checkpoint;
}

it('S1: shows the checkpoint name and time', async () => {
  const checkpoint = mount();
  await expect.element(page.getByText('Before edits', { exact: false })).toBeVisible();
  await expect.element(page.getByText('14:02', { exact: false })).toBeVisible();
  expect(fixture.children[1]).toBe(checkpoint);
});

it('S2: restores only after keyboard approval', async () => {
  const checkpoint = mount();
  const restore = vi.fn<(event: Event) => void>();
  checkpoint.addEventListener('ki-restore', restore);
  const trigger = page.getByRole('button', { name: 'Restore', exact: true });
  await expect.element(trigger).toBeVisible();
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(restore).not.toHaveBeenCalled();
  const dialog = page.getByRole('dialog', { name: 'Restore this checkpoint?' });
  await expect.element(dialog).toBeVisible();
  // The confirmation is slotted into the native dialog from its host.
  const approve = page
    .getByRole('group', { name: 'Before edits', exact: true })
    .getByRole('button', { name: 'Restore', exact: true });
  await expect.element(approve).toBeVisible();
  (approve.element() as HTMLElement).focus();
  await expectFocused(approve);
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => restore.mock.calls.length).toBe(1);
  expect((restore.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    id: 'c42',
  });
});

it('S3: dismisses with Escape and returns focus', async () => {
  const checkpoint = mount();
  const restore = vi.fn<(event: Event) => void>();
  checkpoint.addEventListener('ki-restore', restore);
  const trigger = page.getByRole('button', { name: 'Restore', exact: true });
  await expect.element(trigger).toBeVisible();
  const opener = trigger.element();
  await trigger.click();
  await expect.element(page.getByRole('dialog')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => opener.matches(':focus')).toBe(true);
  expect(restore).not.toHaveBeenCalled();
});

it('S4: exposes a named separator', async () => {
  mount();
  await expect.element(page.getByRole('separator', { name: 'Before edits' })).toBeInTheDocument();
  await expectAccessible(fixture);
});

it('S5: paints the custom label foreground', async () => {
  const checkpoint = mount();
  checkpoint.style.setProperty('--ki-checkpoint-fg', 'rgb(15, 35, 55)');
  await expect
    .element(page.getByText('Before edits', { exact: false }))
    .toHaveStyle({ color: 'rgb(15, 35, 55)' });
});
