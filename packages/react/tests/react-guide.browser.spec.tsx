// @spec:003-ki-input
// @spec:005-ki-select
// @spec:012-ki-dialog
// @spec:034-framework-wrappers
// @spec:046-button-loading
// @spec:049-ki-toast
// @spec:080-ki-popover
// @spec:084-ki-skeleton
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, assert, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { ArchiveNotice } from './examples/archive-notice';
import { CountryPicker } from './examples/country-picker';
import { DialogFields } from './examples/dialog-fields';
import { Filters } from './examples/filters';
import { LoadingStatus } from './examples/loading-status';
import { Notifications } from './examples/notifications';
import { ProfileForm } from './examples/profile-form';

let cleanup: (() => void) | undefined;
let stylesheet: HTMLLinkElement | undefined;

beforeEach(async () => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../../tokens/dist/css/tokens.css', import.meta.url).href;
  stylesheet = link;
  await new Promise<void>((resolve, reject) => {
    function onLoad() {
      resolve();
    }
    function onError() {
      reject(new Error('Could not load the guide token stylesheet'));
    }
    link.addEventListener('load', onLoad, { once: true });
    link.addEventListener('error', onError, { once: true });
    document.head.append(link);
  });
});

function mount(example: ReactNode) {
  const surface = document.createElement('main');
  document.body.append(surface);
  const root = createRoot(surface);
  const render = (next: ReactNode) => {
    flushSync(() => {
      root.render(next);
    });
  };
  cleanup = () => {
    root.unmount();
    surface.remove();
  };
  render(example);
  return { render, surface };
}

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  stylesheet?.remove();
  stylesheet = undefined;
});

it('S8 S12 S13 S14: submits the same intent by click and Enter, validates and resets', async () => {
  mount(<ProfileForm />);
  const field = page.getByRole('textbox', { name: 'Name' });
  const result = page.getByRole('status', { name: 'Last submission' });
  const save = page.getByRole('button', { name: 'Save', exact: true });

  await save.click();
  await expect.element(field).toBeInvalid();
  await expect.element(result).toBeEmptyDOMElement();
  await field.fill('Ana');
  await save.click();
  await expect.element(result).toHaveTextContent('Ana (save)');

  await field.fill('Sam');
  await userEvent.keyboard('{Enter}');
  await expect.element(result).toHaveTextContent('Sam (save)');

  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect.element(result).toHaveTextContent('Sam (No submitter intent)');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect.element(field).toHaveValue('');
  await expect.element(result).toBeEmptyDOMElement();
});

it('S7: accepts switch input into React state', async () => {
  const { render } = mount(<Notifications />);
  const control = page.getByRole('switch', { name: 'Email notifications' });
  await expect.element(control).not.toBeChecked();
  await control.click();
  await expect.element(control).toBeChecked();
  render(<Notifications />);
  await expect.element(control).toBeChecked();
});

it('S4: dismisses the popover on Escape and keeps it closed after a React commit', async () => {
  const { render } = mount(<Filters />);
  const trigger = page.getByRole('button', { name: 'Filters' });
  await trigger.click();
  const field = page.getByRole('textbox', { name: 'Owner' });
  await field.click();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  render(<Filters />);
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(field).not.toBeVisible();
});

it('S6: focuses the collapsed select through the forwarded ref', async () => {
  const { surface } = mount(<CountryPicker />);
  const combobox = page.getByRole('combobox', { name: 'Country' });
  await expect.element(combobox).toBeVisible();
  await page.getByRole('button', { name: 'Focus country picker' }).click();
  const select = surface.querySelector('ki-select');
  assert.exists(select?.shadowRoot);
  expect(document.activeElement).toBe(select);
  expect(select.shadowRoot.activeElement).toBe(combobox.element());
  await expect.element(combobox).toHaveAttribute('aria-expanded', 'false');
});

it.each(['Undo', 'Dismiss'])(
  'S9 S10: keeps the toast dismissed after %s and a React commit',
  async (action) => {
    const undoUntil = Date.now() + 60_000;
    const onUndo = vi.fn();
    const { render, surface } = mount(<ArchiveNotice undoUntil={undoUntil} onUndo={onUndo} />);

    await page.getByRole('button', { name: action }).click();
    expect(onUndo).toHaveBeenCalledTimes(action === 'Undo' ? 1 : 0);
    render(<ArchiveNotice undoUntil={undoUntil} onUndo={() => undefined} />);
    await expect
      .poll(() => surface.querySelector('ki-toast')?.hasAttribute('dismissed'))
      .toBe(true);
    await expect.element(page.getByRole('button', { name: 'Undo' })).not.toBeVisible();
  },
);

it('S5: keeps the toast action available until the host deadline', async () => {
  const onUndo = vi.fn();
  const { render } = mount(<ArchiveNotice undoUntil={Date.now() + 60_000} onUndo={onUndo} />);
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect.element(undo).toBeVisible();
  render(<ArchiveNotice undoUntil={Date.now() - 1} onUndo={onUndo} />);
  await expect.element(undo).not.toBeVisible();
  expect(onUndo).not.toHaveBeenCalled();
});

it('S6 S7 S9: fills the slotted form, contains focus and restores the opener', async () => {
  mount(<DialogFields />);
  const opener = page.getByRole('button', { name: 'Edit decision' });
  (await opener.findElement()).focus();
  await userEvent.keyboard('{Enter}');

  const host = page.getByTestId('decision-dialog');
  const modal = host.getByRole('dialog', { name: 'Edit decision' });
  const title = host.getByRole('textbox', { name: 'Title' });
  const save = host.getByRole('button', { name: 'Save' });
  await expect.element(modal).toBeVisible();
  await expect.element(title).toHaveFocus();
  await title.fill('Updated decision');
  const form = title.element().closest('form');
  assert.isNotNull(form);
  expect(Array.from(new FormData(form))).toEqual([['title', 'Updated decision']]);
  await userEvent.keyboard('{Tab}');
  await expect.element(save).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  await expect.poll(() => host.element().contains(document.activeElement)).toBe(true);

  await save.click();
  await expect
    .element(page.getByRole('status', { name: 'Saved decision' }))
    .toHaveTextContent('Updated decision');
  await expect.element(modal).not.toBeVisible();
  await expect.element(opener).toHaveFocus();
});

it('S1 S2 S4 S6 S11 S12 S13: paints the skeleton shape and scopes the two status regions', async () => {
  const { render, surface } = mount(<LoadingStatus loading={false} saving={false} />);
  const appStatus = page.getByTestId('catalog-loading').getByRole('status');
  const results = page.getByRole('region', { name: 'Resultados' });
  const button = page.getByRole('button', { name: 'Guardar' });
  const buttonStatus = () =>
    surface.querySelector('ki-button')?.shadowRoot?.querySelector('[role="status"]');

  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  await expect.element(appStatus).toBeEmptyDOMElement();
  render(<LoadingStatus loading saving={false} />);
  await expect.element(results).toHaveAttribute('aria-busy', 'true');
  await expect.element(appStatus).toHaveTextContent('Cargando resultados');
  expect(results.element().contains(appStatus.element())).toBe(false);
  const skeleton = surface.querySelector('ki-skeleton');
  await expect.poll(() => skeleton?.shadowRoot?.querySelector('[part="shape"]')).toBeTruthy();
  assert.isNotNull(skeleton);
  expect(skeleton.getAttribute('aria-hidden')).toBe('true');
  expect(skeleton.hasAttribute('shape')).toBe(false);
  const shape = skeleton.shadowRoot?.querySelector('[part="shape"]');
  assert.exists(shape);
  const { width, height } = shape.getBoundingClientRect();
  expect(width).toBeGreaterThan(0);
  expect(width).toBeCloseTo(height);

  await expect.element(button).toBeVisible();
  const region = buttonStatus();
  assert.exists(region);
  expect(region.textContent).toBe('');
  render(<LoadingStatus loading={false} saving />);
  await expect.element(results).toHaveAttribute('aria-busy', 'false');
  await expect.element(appStatus).toBeEmptyDOMElement();
  expect(surface.querySelector('ki-skeleton')).toBeNull();
  await expect.poll(() => region.textContent).toBe('Guardando');
  expect(buttonStatus()).toBe(region);
  await expect.element(button).toHaveAccessibleName('Guardar');
  render(<LoadingStatus loading={false} saving={false} />);
  await expect.poll(() => region.textContent).toBe('');
});
