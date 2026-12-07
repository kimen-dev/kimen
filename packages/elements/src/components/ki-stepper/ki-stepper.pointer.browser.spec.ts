import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:092-ki-stepper
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineStep } from '../../../dist/components/ki-step.js';
import { defineCustomElement } from '../../../dist/components/ki-stepper.js';

const browser = commands as unknown as {
  emulateHoverCapability: (value: 'hover' | 'none' | null) => Promise<boolean>;
};
const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineStep();
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  await browser.emulateHoverCapability(null);
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S9 gives the completed link a 44-by-44 CSS pixel target at touch density', async (context) => {
  const emulated = await browser.emulateHoverCapability('none');
  if (!emulated && !navigator.userAgent.includes('Chrome/')) {
    markBrowserNotApplicable(context, 'chromium-cdp-axis');
  }
  await expect.poll(() => matchMedia('(pointer: coarse)').matches).toBe(true);
  fixture.setAttribute('data-ki-density', 'touch');
  fixture.innerHTML = `
    <ki-stepper label="Setup progress" orientation="vertical">
      <ki-step state="done" href="#account">Account</ki-step>
    </ki-stepper>
  `;

  const link = page.getByRole('link', { name: /Account/ });
  await expect.element(link).toBeVisible();
  const { width, height } = link.element().getBoundingClientRect();
  expect(width).toBeGreaterThanOrEqual(44);
  expect(height).toBeGreaterThanOrEqual(44);
});

it('S9 honors an ancestor target minimum for the compact summary on a coarse pointer', async (context) => {
  if (!(await browser.emulateHoverCapability('none'))) {
    markBrowserNotApplicable(context, 'chromium-cdp-axis');
  }
  fixture.innerHTML = `<div style="width: 200px; --ki-density-target-min: 56px">
    <ki-stepper label="Setup progress"><ki-step state="done">Account</ki-step></ki-stepper>
  </div>`;
  const stepper = fixture.querySelector('ki-stepper');
  if (!stepper) throw new Error('Missing stepper');
  const summary = page.elementLocator(stepper).getByRole('button');
  await expect.element(summary).toBeVisible();
  expect(summary.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(56);
});
