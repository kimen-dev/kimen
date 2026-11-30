// @spec:189-ki-description-list
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-description.js';
import { defineCustomElement as defineRelated } from '../../../dist/components/ki-description-list.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineRelated();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(markup: string): HTMLElement {
  fixture.innerHTML = markup;
  return required(fixture.querySelector('ki-description'));
}

it('projects rich values without duplicating text or changing markup', async () => {
  mount(
    '<ki-description-list label="Deployment"><ki-description name="Status"><strong>Passed</strong></ki-description></ki-description-list>',
  );
  await expect.element(page.getByText('Status', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Passed', { exact: true })).toBeVisible();
  expect(fixture.querySelectorAll('strong')).toHaveLength(1);
  await expectAccessible(fixture);
});
