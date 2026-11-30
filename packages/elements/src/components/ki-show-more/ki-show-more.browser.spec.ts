// @spec:190-ki-show-more
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-show-more.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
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
  return required(fixture.querySelector('ki-show-more'));
}

const output =
  'The billing service is now available in the three regions listed in the report. '.repeat(7);
const long = (attrs = '') =>
  '<ki-show-more style="inline-size: 15rem" ' + attrs + '>' + output + '</ki-show-more>';

it('S1: offers a toggle only when the text exceeds the collapsed block', async () => {
  mount('<ki-show-more>Short output</ki-show-more>' + long());
  await expect.element(page.getByRole('button', { name: 'Show more' })).toBeVisible();
  expect(page.getByRole('button', { name: 'Show more' }).elements()).toHaveLength(1);
});

it('S2: expands and keeps the same focus when activated with Space', async () => {
  const host = mount(long());
  const more = page.getByRole('button', { name: 'Show more' });
  await expect.element(more).toBeVisible();
  (more.element() as HTMLElement).focus();
  const before = host.getBoundingClientRect().height;
  await userEvent.keyboard(' ');
  const less = page.getByRole('button', { name: 'Show less' });
  await expect.element(less).toBeVisible();
  expect(host.shadowRoot?.activeElement).toBe(less.element());
  expect(host.getBoundingClientRect().height).toBeGreaterThan(before);
});

it('S3: exposes the localized name, expanded state and controlled content', async () => {
  const host = mount(long('more-label="Ver más"'));
  const toggle = page.getByRole('button', { name: 'Ver más' });
  await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(
    host.shadowRoot?.getElementById(required(toggle.element().getAttribute('aria-controls'))),
  ).toBeTruthy();
  await expectAccessible(fixture);
});

it('S4: paints reassigned text ink', async () => {
  const host = mount(
    '<ki-show-more style="--ki-show-more-content-fg: rgb(33, 54, 80)">Output</ki-show-more>',
  );
  await expect
    .poll(
      () =>
        getComputedStyle(required(required(host.shadowRoot).querySelector('[part="content"]')))
          .color,
    )
    .toBe('rgb(33, 54, 80)');
});

it('S5: offers the total count for collapsed code output', async () => {
  mount(`<ki-show-more variant="code">one
two
three
four
five
six
seven
eight</ki-show-more>`);
  await expect.element(page.getByRole('button', { name: 'Show all 8 lines' })).toBeVisible();
});
