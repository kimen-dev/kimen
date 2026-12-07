import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:124-ki-date-picker
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-date-picker.js';

const browser = commands as unknown as {
  emulateHoverCapability: (value: 'none' | null) => Promise<boolean>;
};

beforeAll(() => {
  defineCustomElement();
});

afterEach(async () => {
  await browser.emulateHoverCapability(null);
  document.body.replaceChildren();
  await parkPointer();
});

it('S19 gives coarse-pointer days at least 44 CSS pixels in both dimensions', async (context) => {
  const emulated = await browser.emulateHoverCapability('none');
  if (
    !emulated &&
    !navigator.userAgent.includes('Chrome/') &&
    !matchMedia('(pointer: coarse)').matches
  ) {
    markBrowserNotApplicable(context, 'chromium-cdp-axis');
  }
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  const style = document.createElement('style');
  style.textContent = tokensCss;
  const fixture = document.createElement('main');
  fixture.innerHTML =
    '<ki-date-picker label="Departure" locale="en-GB" value="2026-11-12"></ki-date-picker>';
  fixture.dataset.kiDensity = 'touch';
  document.body.append(style, fixture);
  await page.getByRole('button', { name: 'Change date, 12 Nov 2026' }).click();
  const target = page.getByRole('button', { name: '12 November 2026' });
  await expect.element(target).toBeVisible();
  await expect
    .poll(() => {
      const { width, height } = target.element().getBoundingClientRect();
      return Math.min(width, height);
    })
    .toBeGreaterThanOrEqual(44);
});

it('S19 fits all seven touch targets and their focus rings at 320 pixels', async (context) => {
  if (!(await browser.emulateHoverCapability('none')) && !matchMedia('(pointer: coarse)').matches) {
    markBrowserNotApplicable(context, 'chromium-cdp-axis');
  }
  const original = [window.innerWidth, window.innerHeight] as const;
  try {
    await page.viewport(320, 800);
    const style = document.createElement('style');
    style.textContent = tokensCss;
    const fixture = document.createElement('main');
    fixture.dataset.kiDensity = 'touch';
    fixture.innerHTML =
      '<ki-date-picker label="Departure" locale="en-GB" value="2026-11-12"></ki-date-picker>';
    document.body.append(style, fixture);
    await page.getByRole('button', { name: 'Change date, 12 Nov 2026' }).click();
    const dialog = page.getByRole('dialog', { name: 'Choose date' });
    await expect.element(dialog).toBeVisible();
    const popup = dialog.element();
    const day = page.getByRole('button', { name: '15 November 2026' }).element();
    const available = popup.getBoundingClientRect();
    const target = day.getBoundingClientRect();
    expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
    expect(target.width).toBeGreaterThanOrEqual(44);
    expect(target.right + 4).toBeLessThanOrEqual(available.right);
    expect(available.right).toBeLessThanOrEqual(320);
  } finally {
    await page.viewport(...original);
  }
});
