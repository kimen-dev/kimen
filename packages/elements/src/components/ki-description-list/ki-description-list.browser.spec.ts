// @spec:189-ki-description-list
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { required } from '../../../browser-tests/display-structure';
import { defineCustomElement } from '../../../dist/components/ki-description-list.js';
import { defineCustomElement as defineRelated } from '../../../dist/components/ki-description.js';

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
  return required(fixture.querySelector('ki-description-list'));
}

const record =
  '<ki-description-list label="Deployment"><ki-description name="Service">Billing API</ki-description><ki-description name="Status">Passed</ki-description></ki-description-list>';

it('S1: pairs the terms with their slotted values in author order', async () => {
  const host = mount(record);
  await expect.element(page.getByText('Service', { exact: true })).toBeVisible();
  expect(
    Array.from(required(host.shadowRoot).querySelectorAll('dt'), (term) => term.textContent),
  ).toEqual(['Service', 'Status']);
  const values = Array.from(
    required(host.shadowRoot).querySelectorAll<HTMLSlotElement>('dd slot'),
    (slot) => slot.assignedElements()[0]?.textContent,
  );
  expect(values).toEqual(['Billing API', 'Passed']);
  required(fixture.querySelector('ki-description')).setAttribute('name', 'Updated service');
  await expect.element(page.getByText('Updated service', { exact: true })).toBeVisible();
});

it('S2: preserves the keyboard path to a control in the value', async () => {
  mount(
    '<input aria-label="Before"><ki-description-list label="Deployment"><ki-description name="Commit"><button tabindex="0">Copy commit</button></ki-description></ki-description-list>',
  );
  await expect.element(page.getByRole('button', { name: 'Copy commit' })).toBeVisible();
  required(fixture.querySelector('input')).focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(page.getByRole('button', { name: 'Copy commit' }).element());
});

it('S3: exposes native description terms and definitions', async () => {
  mount(record);
  await expect.element(page.getByRole('term').first()).toHaveTextContent('Service');
  await expect.element(page.getByRole('definition').first()).toBeVisible();
  const { ariaSnapshot, accessibilityTree } = commands as unknown as {
    ariaSnapshot: (selector: string) => Promise<string>;
    accessibilityTree: () => Promise<{ role: string; name: string }[] | null>;
  };
  const tree = await ariaSnapshot('ki-description-list dl');
  expect(tree).toMatch(/term\b[\s\S]*?Service[\s\S]*?definition\b[\s\S]*?Billing API/u);
  if (navigator.userAgent.includes('Chrome/')) {
    expect(await accessibilityTree()).toContainEqual(
      expect.objectContaining({ name: 'Deployment', role: 'DescriptionList' }),
    );
  }
  await expectAccessible(fixture);
});

it('S4: renders the reassigned term ink', async () => {
  const host = mount(record);
  host.style.setProperty('--ki-description-list-term-fg', 'rgb(33, 54, 80)');
  await expect.element(page.getByText('Service', { exact: true })).toBeVisible();
  expect(getComputedStyle(required(required(host.shadowRoot).querySelector('dt'))).color).toBe(
    'rgb(33, 54, 80)',
  );
});

it('S5: places each value below its term in compact columns', async () => {
  const host = mount(record);
  host.setAttribute('layout', 'columns');
  host.setAttribute('density', 'compact');
  await expect.element(page.getByText('Service', { exact: true })).toBeVisible();
  const term = required(required(host.shadowRoot).querySelector('dt')).getBoundingClientRect();
  const value = required(required(host.shadowRoot).querySelector('dd')).getBoundingClientRect();
  expect(value.top).toBeGreaterThanOrEqual(term.bottom - 0.1);
});
