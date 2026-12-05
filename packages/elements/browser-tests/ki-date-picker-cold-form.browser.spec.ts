// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-date-picker.js';
import { expectFocused } from './release-focus';

it('S6 S8 S11 S12 S13 uses the live fallback grid and keeps its date after a failed load', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const form = document.createElement('form');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk(true);
  Object.defineProperty(Intl, 'Locale', {
    ...descriptor,
    value: class extends Intl.Locale {
      getWeekInfo() {
        return { firstDay: 7 };
      }
    },
  });
  try {
    defineCustomElement();
    form.innerHTML = `
      <ki-date-picker name="departure" label="Departure" locale="en-GB-u-rg-usca"
        value="2026-11-12"></ki-date-picker>
      <ki-date-picker name="return" label="Return" locale="en-GB-u-rg-usca"
        required></ki-date-picker>
      <button type="submit">Book</button>`;
    const submitted = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });
    const changed = vi.fn();
    form.addEventListener('submit', submitted);
    form.addEventListener('ki-change', changed);
    document.head.append(styles);
    document.body.append(form);

    await expect.poll(() => new FormData(form).get('departure')).toBe('2026-11-12');
    expect(form.checkValidity()).toBe(false);
    await expect.element(page.getByRole('textbox', { name: 'Departure' })).toBeVisible();
    await page.getByRole('button', { name: 'Book' }).click();
    expect(submitted).not.toHaveBeenCalled();
    expect(await commands.datePickerSubdivisionChunkRequested()).toBe(false);

    await page.getByRole('button', { name: /^Change date,/u }).click();
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(dialog.getByRole('columnheader').first()).toHaveAccessibleName('Sunday');
    await expectFocused(dialog.getByRole('button', { name: '12 November 2026' }));
    await userEvent.keyboard('{Home}');
    await expectFocused(dialog.getByRole('button', { name: '8 November 2026' }));
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => new FormData(form).get('departure')).toBe('2026-11-08');
    expect(changed).toHaveBeenCalledTimes(1);
    expect(form.checkValidity()).toBe(false);

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(form.checkValidity()).toBe(false);

    await page.getByRole('button', { name: /^Change date,/u }).click();
    const firstWeekday = dialog.getByRole('columnheader').first();
    await expect.element(firstWeekday).toHaveAccessibleName('Sunday');
    expect(new FormData(form).get('departure')).toBe('2026-11-08');
    expect(changed).toHaveBeenCalledTimes(1);
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    styles.remove();
    form.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
