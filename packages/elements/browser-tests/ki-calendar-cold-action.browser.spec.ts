// @spec:234-ki-calendar
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';
import { settleFrames } from './visual/fixtures';
import { expectFocused } from './release-focus';

it('S2 S9 S12 retries on F2 and keeps the event action focused when the week redraws', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk(true);
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineAllComponents();
    fixture.innerHTML = `
      <ki-calendar locale="en-GB-u-rg-usca" view="week" date="2026-11-18">
        <ki-calendar-event event-id="planning" heading="Planning" start="2026-11-18"></ki-calendar-event>
        <ki-calendar-event event-id="release" heading="Release" start="2026-11-18"></ki-calendar-event>
      </ki-calendar>`;
    const activated = vi.fn();
    fixture.addEventListener('ki-event-activate', activated);
    document.head.append(styles);
    document.body.append(fixture);

    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    const heading = page.getByRole('columnheader').first();
    await expect.element(heading).toHaveAccessibleName('Monday');
    await commands.releaseDatePickerSubdivisionChunk();
    await commands.holdDatePickerSubdivisionChunk(false, true);
    await settleFrames(2);

    const cell = page.getByRole('gridcell', { name: /18 November 2026/u });
    const release = cell.getByRole('button', { name: /Release/u });
    (cell.element() as HTMLElement).focus();
    await userEvent.keyboard('{F2}');
    await expectFocused(cell.getByRole('button', { name: /Planning/u }));
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expectFocused(release);

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(heading).toHaveAccessibleName('Sunday');
    await expectFocused(release);
    await userEvent.keyboard('{Enter}');
    expect(activated).toHaveBeenCalledTimes(1);
    expect(activated).toHaveBeenCalledWith(expect.objectContaining({ detail: { id: 'release' } }));
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
