// @spec:218-ki-wizard
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-wizard-step.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
beforeAll(() => {
  defineCustomElement();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  style.remove();
});

it('S3: a step exposes a named region and focuses its heading on request', async () => {
  const step = document.createElement('ki-wizard-step');
  step.label = 'Review';
  fixture.append(step);
  await expect.element(page.getByRole('region', { name: 'Review' })).toBeVisible();
  await step.focusStep();
  await expect.element(page.getByRole('heading', { name: 'Review' })).toHaveFocus();
  await expectAccessible(fixture);
});
