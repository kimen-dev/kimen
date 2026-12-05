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
  ).toBe(host.shadowRoot?.querySelector('[part="content"]'));
  const clip = required(host.shadowRoot?.querySelector('[part="content"]'));
  expect(clip.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    toggle.element().getBoundingClientRect().top,
  );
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

it('allows a keyboard reader to scroll a long single code line without expanding', async () => {
  mount(
    '<input aria-label="Before"><ki-show-more variant="code" style="inline-size:12rem">curl ' +
      'x'.repeat(200) +
      '</ki-show-more>',
  );
  const preview = page.getByRole('region', { name: 'Code preview' });
  await expect.element(preview).toBeVisible();
  await expect.element(page.getByRole('button', { name: /Show all/u })).not.toBeInTheDocument();
  required(fixture.querySelector('input')).focus();
  await userEvent.tab();
  expect(fixture.querySelector('ki-show-more')?.shadowRoot?.activeElement).toBe(preview.element());
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => preview.element().scrollLeft).toBeGreaterThan(0);
});

it('restores the line-count label after removing a custom label', async () => {
  const host = mount(
    '<ki-show-more variant="code" lines="1" all-lines-label="Read {count} lines">one\ntwo</ki-show-more>',
  );
  await expect.element(page.getByRole('button', { name: 'Read 2 lines' })).toBeVisible();
  host.removeAttribute('all-lines-label');
  await expect.element(page.getByRole('button', { name: 'Show all 2 lines' })).toBeVisible();
});

it('counts prose lines independently of paragraph margins and updates on replacement', async () => {
  const host = mount('<ki-show-more style="inline-size:30rem"><p>One<br>Two</p></ki-show-more>');
  const toggle = page.getByRole('button', { name: 'Show more' });
  await expect.element(page.getByText(/One.*Two/su)).toBeVisible();
  await expect.element(toggle).not.toBeInTheDocument();
  host.innerHTML = '<p>One<br>Two<br>Three<br>Four</p>';
  await expect.element(toggle).toBeVisible();
  host.innerHTML = '<p>One<br>Two</p>';
  await expect.element(toggle).not.toBeInTheDocument();
});
