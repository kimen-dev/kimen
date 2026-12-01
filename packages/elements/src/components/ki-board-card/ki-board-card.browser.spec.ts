// @spec:233-ki-board
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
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

it('S3: keyboard instructions stay with the movement control and Escape cancels', async () => {
  fixture.innerHTML =
    '<ki-board label="Sprint"><ki-board-column label="To do"><ki-board-card heading="Plan"></ki-board-card></ki-board-column></ki-board>';
  const handle = page.getByRole('button', { name: 'Move Plan' });
  await expect.element(handle).toBeVisible();
  expect(handle.element().getAttribute('aria-describedby')).toBe('instructions');
  (handle.element() as HTMLElement).focus();
  await userEvent.keyboard(' [Escape]');
  await expect
    .element(page.getByRole('status').filter({ hasText: 'Move cancelled: Plan' }))
    .toHaveTextContent('Move cancelled: Plan');
});
