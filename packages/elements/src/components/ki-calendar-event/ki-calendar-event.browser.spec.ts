// @spec:234-ki-calendar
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

it('S3: a declarative event supplies the interactive event name and time', async () => {
  fixture.innerHTML =
    '<ki-calendar date="2026-11-18" view="day" locale="en-GB"><ki-calendar-event event-id="review" heading="Release review" start="2026-11-18T14:30"></ki-calendar-event></ki-calendar>';
  await expect
    .element(
      page.getByRole('button', { name: 'Release review, 14:30, 18 November 2026', exact: true }),
    )
    .toBeVisible();
});
