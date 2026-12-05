// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-date-picker.js';

it('S6 S11 keeps outside focus and the selected date as the week order changes', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk();
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineCustomElement();
    fixture.innerHTML = `
      <ki-date-picker label="Departure" locale="en-GB-u-rg-usca" value="2026-11-12"></ki-date-picker>
      <label>Next field <input /></label>`;
    const picker = fixture.querySelector('ki-date-picker');
    const changed = vi.fn();
    picker?.addEventListener('ki-change', changed);
    document.head.append(styles);
    document.body.append(fixture);

    await page.getByRole('button', { name: /^Change date,/u }).click();
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    const heading = dialog.getByRole('columnheader').first();
    const activeDay = dialog.getByRole('button', { name: /(?:9 November|November 9),? 2026/u });
    const nextField = page.getByRole('textbox', { name: 'Next field' });
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(heading).toHaveAccessibleName('Monday');
    await userEvent.keyboard('{Home}');
    await expect.element(activeDay).toHaveFocus();
    activeDay
      .element()
      .dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'End',
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
    (nextField.element() as HTMLInputElement).focus();
    await expect
      .element(dialog.getByRole('button', { name: /(?:15 November|November 15),? 2026/u }))
      .toHaveAttribute('tabindex', '0');

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(heading).toHaveAccessibleName('Sunday');
    await expect.element(nextField).toHaveFocus();
    expect(picker?.value).toBe('2026-11-12');
    expect(changed).not.toHaveBeenCalled();

    // Changing the week with focus still in the grid retains that exact day.
    (activeDay.element() as HTMLButtonElement).focus();
    picker?.setAttribute('first-day-of-week', '1');
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expect.element(activeDay).toHaveFocus();
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
