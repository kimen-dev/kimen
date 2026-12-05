// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page } from 'vitest/browser';
import { defineCustomElement as defineCalendar } from '../dist/components/ki-calendar.js';
import { defineCustomElement as defineDatePicker } from '../dist/components/ki-date-picker.js';
import { expectFocused } from './release-focus';

it('S1 S8 S11 S29 commits November 20 when the week data arrives during the press', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  const mouse = commands as unknown as {
    setMousePressed(selector: string | null): Promise<void>;
  };
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk();
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineCalendar();
    defineDatePicker();
    fixture.innerHTML = `
      <ki-date-picker id="pressed-picker" label="Departure" locale="en-GB-u-rg-usca" value="2026-11-12"></ki-date-picker>
      <ki-calendar data-testid="peer-grid" locale="en-GB-u-rg-usca" date="2026-11-18" view="week"></ki-calendar>`;
    const changed = vi.fn();
    fixture.addEventListener('ki-change', changed);
    document.head.append(styles);
    document.body.append(fixture);
    const trigger = page.getByRole('button', { name: /^Change date,/u });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    const heading = dialog.getByRole('columnheader').first();
    const peerHeading = page.getByTestId('peer-grid').getByRole('columnheader').first();
    const day = dialog.getByRole('button', { name: /(?:20 November|November 20),? 2026/u });
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expect.element(peerHeading).toHaveAccessibleName('Monday');
    await expect.element(day).toBeVisible();
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);

    const pressed = day.element();
    await mouse.setMousePressed('#pressed-picker button[data-date="2026-11-20"]');
    let dateWhileHeld: string | null;
    let headingWhileHeld: string | null;
    try {
      await commands.releaseDatePickerSubdivisionChunk();
      await expect.element(peerHeading).toHaveAccessibleName('Sunday');
      dateWhileHeld = pressed.getAttribute('data-date');
      headingWhileHeld = heading.element().getAttribute('aria-label');
    } finally {
      await mouse.setMousePressed(null);
    }

    expect(changed).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { value: '2026-11-20' } }),
    );
    expect(dateWhileHeld).toBe('2026-11-20');
    expect(headingWhileHeld).toBe('Monday');
    await trigger.click();
    await expect.element(heading).toHaveAccessibleName('Sunday');
    await expectFocused(day);
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
