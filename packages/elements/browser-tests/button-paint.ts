import { expect } from 'vitest';
import { type Locator, userEvent } from 'vitest/browser';

import { parkPointer } from './axe';

function paint(button: Locator) {
  const { backgroundColor, borderColor, boxShadow, color } = getComputedStyle(button.element());
  return { backgroundColor, borderColor, boxShadow, color };
}

export async function expectMatchingButtonPaint(
  button: Locator,
  reference: Locator,
): Promise<void> {
  await expect.element(button).toBeVisible();
  await expect.element(reference).toBeVisible();
  await parkPointer();
  const rest = paint(reference);
  expect(paint(button), 'resting paint').toEqual(rest);

  await userEvent.hover(reference);
  let previous = '';
  await expect
    .poll(
      () => {
        const now = JSON.stringify(paint(reference));
        const settled = now === previous && now !== JSON.stringify(rest);
        previous = now;
        return settled;
      },
      { interval: 150, message: 'reference hover paint settles' },
    )
    .toBe(true);
  const hover = paint(reference);
  await userEvent.hover(button);
  await expect.poll(() => paint(button), { message: 'hover paint' }).toEqual(hover);
}
