// @spec:212-ki-plan
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-plan-step.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.appendChild(styles);
  document.body.appendChild(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S4: a declarative step exposes its failure and detail', async () => {
  fixture.innerHTML = '<ki-plan-step state="failed" detail="Read timed out">Read</ki-plan-step>';
  await expect.element(page.getByText('Failed')).toBeInTheDocument();
  await expect.element(page.getByText('Read timed out')).toBeVisible();
  await expectAccessible(fixture);
});
