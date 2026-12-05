// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-date-picker.js';

it('S6 S8 S11 S12 S13 queues calendar keys while keeping the editor and form ready', async () => {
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
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(dialog).toHaveAttribute('aria-busy', 'true');
    // The document retargets focus to the host. The popup must own it inside
    // the shadow root so the queued keys reach the calendar.
    await expect.poll(() => dialog.query()?.matches(':focus')).toBe(true);
    expect(dialog.getByRole('grid').query()).toBeNull();
    await userEvent.keyboard('{Home}{Enter}');
    expect(new FormData(form).get('departure')).toBe('2026-11-12');
    expect(form.checkValidity()).toBe(false);

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.poll(() => new FormData(form).get('departure')).toBe('2026-11-08');
    await expect.element(dialog).not.toBeInTheDocument();
    expect(form.checkValidity()).toBe(false);

    await page.getByRole('button', { name: /^Change date,/u }).click();
    const firstWeekday = dialog.getByRole('columnheader').first();
    await expect.element(firstWeekday).toHaveAccessibleName('Sunday');
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    styles.remove();
    form.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
