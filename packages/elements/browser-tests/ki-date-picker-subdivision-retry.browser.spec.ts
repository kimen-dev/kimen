// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';
import { expectFocused } from './release-focus';

it('S11 reopening retries the download and updates another calendar without moving focus', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk(true);
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineAllComponents();
    fixture.innerHTML = `
      <ki-calendar locale="en-GB-u-rg-usca" view="week" date="2026-11-18"></ki-calendar>
      <ki-date-picker label="Departure" locale="en-GB-u-rg-usca" value="2026-11-12"></ki-date-picker>`;
    const picker = fixture.querySelector('ki-date-picker');
    const calendar = fixture.querySelector('ki-calendar');
    const changed = vi.fn();
    picker?.addEventListener('ki-change', changed);
    document.head.append(styles);
    document.body.append(fixture);

    const button = page.getByRole('button', { name: /^Change date,/u });
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    const pickerHeading = dialog.getByRole('columnheader').first();
    await button.click();
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(pickerHeading).toHaveAccessibleName('Monday');
    await commands.releaseDatePickerSubdivisionChunk();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();

    await commands.holdDatePickerSubdivisionChunk(false, true);
    const glyph = button.element().querySelector('ki-icon');
    if (!glyph) throw new Error('The calendar trigger is missing its icon.');
    await userEvent.click(glyph);
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(pickerHeading).toHaveAccessibleName('Monday');
    const date = dialog.getByRole('button', { name: '12 November 2026' });
    await expectFocused(date);
    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(pickerHeading).toHaveAccessibleName('Sunday');
    await expect
      .poll(() =>
        calendar?.shadowRoot?.querySelector('[role="columnheader"]')?.getAttribute('aria-label'),
      )
      .toBe('Sunday');
    await expectFocused(date);
    expect(picker?.value).toBe('2026-11-12');
    expect(changed).not.toHaveBeenCalled();
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
