// @spec:235-ki-lightbox
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';

import { coast, hills } from './gallery';

const fixture = document.createElement('main');
const styles = document.createElement('style');

beforeAll(() => {
  defineAllComponents();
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

it('S1: an authored item supplies the caption when it becomes active', async () => {
  fixture.innerHTML = `<ki-lightbox open><ki-lightbox-item src="${hills}" alt="Hills"></ki-lightbox-item><ki-lightbox-item src="${coast}" alt="Coast" caption="View from the ridge"></ki-lightbox-item></ki-lightbox>`;
  await page.getByRole('button', { name: 'Next image' }).click();
  await expect.element(page.getByRole('dialog', { name: 'Coast' })).toBeVisible();
  await expect.element(page.getByText('View from the ridge')).toBeVisible();
});
