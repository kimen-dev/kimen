// @spec:233-ki-board
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';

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

it('S5: an over-limit lane updates its count after a card leaves', async () => {
  fixture.innerHTML =
    '<ki-board label="Sprint"><ki-board-column label="Doing" wip-limit="1"><ki-board-card>Plan</ki-board-card><ki-board-card>Build</ki-board-card></ki-board-column></ki-board>';
  await expect.element(page.getByText('2 cards, limit 1, over limit')).toBeVisible();
  fixture.querySelector('ki-board-card')?.remove();
  await expect.element(page.getByText('1 cards, limit 1')).toBeVisible();
});
