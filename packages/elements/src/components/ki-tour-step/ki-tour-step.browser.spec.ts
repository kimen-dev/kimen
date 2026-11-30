// @spec:200-ki-tour-step
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as define0 } from '../../../dist/components/ki-tour.js';
import { defineCustomElement as define1 } from '../../../dist/components/ki-tour-step.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  define0();
  define1();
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

it('S1: uses the authored target and accessible instructions', async () => {
  fixture.innerHTML = `<button type="button" id="import">Import</button><ki-tour open>
    <ki-tour-step for="import" heading="Import data">Choose a CSV.</ki-tour-step>
  </ki-tour>`;
  const dialog = page.getByRole('dialog', { name: 'Import data' });
  await expect.element(dialog).toHaveAccessibleDescription('Choose a CSV.');
  const spotlight = fixture
    .querySelector('ki-tour')
    ?.shadowRoot?.querySelector('[part="spotlight"]');
  const target = page.getByRole('button', { name: 'Import' }).element();
  expect(spotlight?.getBoundingClientRect().left).toBeCloseTo(
    target.getBoundingClientRect().left,
    1,
  );
});
