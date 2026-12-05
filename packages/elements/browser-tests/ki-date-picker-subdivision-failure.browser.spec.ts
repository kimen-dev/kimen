// @spec:124-ki-date-picker
// @spec:234-ki-calendar
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';

it('S11 S28 234 S2 S11 keeps both fallback grids usable after both subdivision requests fail', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const form = document.createElement('form');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk(true);
  Reflect.deleteProperty(Intl, 'Locale');

  try {
    defineAllComponents();
    form.innerHTML = `
      <ki-calendar locale="en-GB-u-rg-usca" view="week" date="2026-11-18"></ki-calendar>
      <ki-date-picker label="Departure" name="departure" locale="en-GB-u-rg-usca"
        value="2026-11-12"></ki-date-picker>`;
    const calendar = form.querySelector('ki-calendar');
    const changed = vi.fn();
    form.addEventListener('ki-change', changed);
    document.head.append(styles);
    document.body.append(form);

    const trigger = page.getByRole('button', { name: /^Change date,/u });
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    const heading = dialog.getByRole('columnheader').first();
    const selected = dialog.getByRole('button', { name: '12 November 2026' });
    await expect.element(trigger).toBeVisible();
    const glyph = trigger.element().querySelector('ki-icon');
    if (!glyph) throw new Error('The calendar trigger is missing its icon.');

    for (const retry of [false, true]) {
      if (retry) await commands.holdDatePickerSubdivisionChunk(true, true);
      await userEvent.click(glyph);
      await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
      await expect.element(heading).toHaveAccessibleName('Monday');
      await expect.element(selected).toHaveFocus();
      await commands.releaseDatePickerSubdivisionChunk();
      await userEvent.keyboard('{Escape}');
      await expect.element(dialog).not.toBeInTheDocument();
    }

    await userEvent.click(glyph);
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expect
      .poll(() =>
        calendar?.shadowRoot?.querySelector('[role="columnheader"]')?.getAttribute('aria-label'),
      )
      .toBe('Monday');
    await expect.element(selected).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect.element(dialog.getByRole('button', { name: '9 November 2026' })).toHaveFocus();
    expect(new FormData(form).get('departure')).toBe('2026-11-12');
    expect(changed).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    const anchor = page.getByRole('gridcell', { name: /18 November 2026/u });
    (anchor.element() as HTMLElement).focus();
    await userEvent.keyboard('{Home}');
    await expect.element(page.getByRole('gridcell', { name: /16 November 2026/u })).toHaveFocus();
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    form.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
