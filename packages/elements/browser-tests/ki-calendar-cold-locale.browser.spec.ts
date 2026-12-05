// @spec:234-ki-calendar
import tokensCss from '@kimen/tokens/css?raw';
import { expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';
import { expectFocused } from './release-focus';

it('S2 Home follows the rendered week before and after a live locale finishes loading', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'Locale');
  const fixture = document.createElement('main');
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  await commands.holdDatePickerSubdivisionChunk();
  Reflect.deleteProperty(Intl, 'Locale');
  try {
    defineAllComponents();
    fixture.innerHTML = `
      <ki-calendar locale="en-US" view="week" date="2026-11-18"></ki-calendar>
      <label>Next field <input /></label>`;
    document.head.append(styles);
    document.body.append(fixture);

    const heading = page.getByRole('columnheader').first();
    const dayNames = {
      15: /(?:15 November|November 15),? 2026/u,
      16: /(?:16 November|November 16),? 2026/u,
      18: /(?:18 November|November 18),? 2026/u,
    };
    const day = (dayOfMonth: keyof typeof dayNames) =>
      page.getByRole('gridcell', { name: dayNames[dayOfMonth] });
    await expect.element(heading).toHaveAccessibleName('Sunday');
    (day(18).element() as HTMLElement).focus();
    fixture.firstElementChild?.setAttribute('locale', 'en-GB-u-rg-usca');
    await expect.poll(() => commands.datePickerSubdivisionChunkRequested()).toBe(true);
    await expect.element(heading).toHaveAccessibleName('Monday');
    await expectFocused(day(18));
    await userEvent.keyboard('{Home}');
    await expectFocused(day(16));

    await commands.releaseDatePickerSubdivisionChunk();
    await expect.element(heading).toHaveAccessibleName('Sunday');
    await expectFocused(day(16));
    await userEvent.keyboard('{Home}');
    await expectFocused(day(15));
    day(15)
      .element()
      .dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true,
          composed: true,
          cancelable: true,
        }),
      );
    const nextField = page.getByRole('textbox', { name: 'Next field' });
    (nextField.element() as HTMLInputElement).focus();
    await expect.element(day(16)).toHaveAttribute('tabindex', '0');
    await expectFocused(nextField);
  } finally {
    await commands.releaseDatePickerSubdivisionChunk();
    fixture.remove();
    styles.remove();
    if (descriptor) Object.defineProperty(Intl, 'Locale', descriptor);
  }
});
