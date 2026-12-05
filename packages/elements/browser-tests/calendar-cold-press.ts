import tokensCss from '@kimen/tokens/css?raw';
import { expect, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';
import { settleFrames } from './visual/fixtures';
import { expectFocused } from './release-focus';

export async function assertCalendarActivationSurvivesRedraw(
  press: 'pointer' | 'space' | 'enter',
): Promise<void> {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  const mouse = commands as unknown as {
    setMousePressed(selector: string | null): Promise<void>;
  };
  await commands.holdDatePickerSubdivisionChunk(true);
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineAllComponents();
    fixture.innerHTML = `
      <ki-calendar id="pressed-calendar" data-testid="pressed-calendar" locale="en-GB-u-rg-usca" view="week" date="2026-11-18">
        <ki-calendar-event event-id="release" heading="Release" start="2026-11-18"></ki-calendar-event>
      </ki-calendar>
      <ki-calendar data-testid="other-calendar" locale="en-GB-u-rg-usca" view="week" date="2026-11-18"></ki-calendar>`;
    const activated = vi.fn();
    fixture.addEventListener('ki-event-activate', activated);
    document.head.append(styles);
    document.body.append(fixture);
    const heading = page.getByTestId('pressed-calendar').getByRole('columnheader').first();
    const otherHeading = page.getByTestId('other-calendar').getByRole('columnheader').first();
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expect.element(otherHeading).toHaveAccessibleName('Monday');
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await commands.releaseDatePickerSubdivisionChunk();
    await commands.holdDatePickerSubdivisionChunk(false, true);
    await settleFrames(2);

    const cell = page
      .getByTestId('pressed-calendar')
      .getByRole('gridcell', { name: /18 November 2026/u });
    const button = page.getByRole('button', { name: /Release/u });
    (cell.element() as HTMLElement).focus();
    await userEvent.keyboard('{F2}');
    await expectFocused(button);
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);

    const original = button.element();
    try {
      if (press === 'pointer') {
        await mouse.setMousePressed('#pressed-calendar button[data-action="release"]');
      } else {
        await userEvent.keyboard(press === 'space' ? '{ >}' : '{Enter>}');
      }

      await commands.releaseDatePickerSubdivisionChunk();
      await expect.element(otherHeading).toHaveAccessibleName('Sunday');
      expect(heading.element().getAttribute('aria-label')).toBe('Monday');
      expect(button.element()).toBe(original);
      expect(activated).toHaveBeenCalledTimes(press === 'enter' ? 1 : 0);
    } finally {
      if (press === 'pointer') await mouse.setMousePressed(null);
      else await userEvent.keyboard(press === 'space' ? '{/ }' : '{/Enter}');
    }

    expect(activated).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ detail: { id: 'release' } }),
    );
    await expect.element(heading).toHaveAccessibleName('Sunday');
    if (press !== 'pointer') await expectFocused(button);
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
}
