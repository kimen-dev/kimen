// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-date-picker.js';

it('S11 S12 S13 keeps the editor and form state ready while subdivision data is pending', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const form = document.createElement('form');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk();
  Reflect.deleteProperty(Intl, 'Locale');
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
    form.addEventListener('submit', submitted);
    document.head.append(styles);
    document.body.append(form);

    await expect.poll(() => new FormData(form).get('departure')).toBe('2026-11-12');
    expect(form.checkValidity()).toBe(false);
    await expect.element(page.getByRole('textbox', { name: 'Departure' })).toBeVisible();
    await page.getByRole('button', { name: 'Book' }).click();
    expect(submitted).not.toHaveBeenCalled();
    expect(await commands.datePickerSubdivisionChunkRequested()).toBe(false);

    await page.getByRole('button', { name: /^Change date,/u }).click();
    const firstWeekday = page.getByRole('columnheader').first();
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(firstWeekday).toHaveAccessibleName('Monday');
    expect(new FormData(form).get('departure')).toBe('2026-11-12');
    expect(form.checkValidity()).toBe(false);

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(firstWeekday).toHaveAccessibleName('Sunday');
    expect(new FormData(form).get('departure')).toBe('2026-11-12');
    expect(form.checkValidity()).toBe(false);
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    styles.remove();
    form.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
