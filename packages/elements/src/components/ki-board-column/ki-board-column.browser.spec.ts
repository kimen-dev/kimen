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
  await expect
    .element(page.getByText('2 cards, limit 1, over limit', { exact: true }))
    .toBeVisible();
  fixture.querySelector('ki-board-card')?.remove();
  await expect.element(page.getByText('1 card, limit 1', { exact: true })).toBeVisible();
});

it.each([
  ['', '1 card'],
  ['wip-limit="1"', '1 card, limit 1'],
  ['wip-limit="0"', '1 card, limit 0, over limit'],
] as const)('S10: shows the singular count as %s %s', async (attributes, label) => {
  fixture.innerHTML = `<ki-board label="Sprint"><ki-board-column label="Doing" ${attributes}>
    <ki-board-card>Plan</ki-board-card>
  </ki-board-column></ki-board>`;
  await expect.element(page.getByText(label, { exact: true })).toBeVisible();
});

it('S10: uses the plural for an empty lane', async () => {
  fixture.innerHTML =
    '<ki-board label="Sprint"><ki-board-column label="Doing"></ki-board-column></ki-board>';
  await expect.element(page.getByText('0 cards', { exact: true })).toBeVisible();
});

it('S10 S11: a supplied count template leaves the omitted limit template singular', async () => {
  fixture.innerHTML = `<ki-board label="Sprint">
    <ki-board-column label="Doing" wip-limit="1" count-label="{count} cards">
      <ki-board-card>Plan</ki-board-card>
    </ki-board-column>
  </ki-board>`;
  await expect.element(page.getByText('1 card, limit 1', { exact: true })).toBeVisible();
  fixture.querySelector('ki-board-column')?.removeAttribute('wip-limit');
  await expect.element(page.getByText('1 cards', { exact: true })).toBeVisible();
});

const defaultTemplates = [
  [undefined, 'count-label', 'countLabel', '{count} cards', '1 card', '1 cards'],
  [
    1,
    'limit-label',
    'limitLabel',
    '{count} cards, limit {limit}',
    '1 card, limit 1',
    '1 cards, limit 1',
  ],
  [
    0,
    'over-limit-label',
    'overLimitLabel',
    '{count} cards, limit {limit}, over limit',
    '1 card, limit 0, over limit',
    '1 cards, limit 0, over limit',
  ],
] as const;

it.each(defaultTemplates)(
  'S11: preserves the default wording when explicitly supplied via %s %s',
  async (limit, attribute, prop, template, singular, explicit) => {
    const attributes = limit === undefined ? '' : `wip-limit="${String(limit)}"`;
    fixture.innerHTML = `<ki-board label="Sprint"><ki-board-column label="Doing" ${attributes} ${attribute}="${template}">
      <ki-board-card>Plan</ki-board-card>
    </ki-board-column></ki-board>`;
    const column = fixture.querySelector('ki-board-column');
    if (!column) throw new Error('Missing board column');
    await expect.element(page.getByText(explicit, { exact: true })).toBeVisible();

    column.removeAttribute(attribute);
    await expect.element(page.getByText(singular, { exact: true })).toBeVisible();
    expect(column[prop]).toBe(template);

    column[prop] = template;
    await expect.element(page.getByText(explicit, { exact: true })).toBeVisible();
  },
);

it.each(defaultTemplates)(
  'S11: preserves a default template assigned before mounting for limit %s (%s)',
  async (limit, _attribute, prop, template, _singular, explicit) => {
    const column = document.createElement('ki-board-column');
    expect(column[prop].trim()).toBe(template);
    column[prop] = template;
    column.label = 'Doing';
    if (limit !== undefined) column.wipLimit = limit;
    column.innerHTML = '<ki-board-card>Plan</ki-board-card>';
    fixture.append(column);
    await expect.element(page.getByText(explicit, { exact: true })).toBeVisible();
  },
);

it.each([
  {
    attributes: '',
    template: 'count-label',
    existing: '{count} tasks',
    singular: '{count} task',
    current: '1 tasks',
    updated: '1 task',
  },
  {
    attributes: 'wip-limit="1"',
    template: 'limit-label',
    existing: '{count} tasks of {limit}',
    singular: '{count} task of {limit}',
    current: '1 tasks of 1',
    updated: '1 task of 1',
  },
  {
    attributes: 'wip-limit="0"',
    template: 'over-limit-label',
    existing: '{count} tasks beyond {limit}',
    singular: '{count} task beyond {limit}',
    current: '1 tasks beyond 0',
    updated: '1 task beyond 0',
  },
])(
  'S11: supports both the existing and singular $template templates',
  async ({ attributes, template, existing, singular, current, updated }) => {
    fixture.innerHTML = `<ki-board label="Sprint"><ki-board-column label="Doing" ${attributes} ${template}="${existing}">
    <ki-board-card>Plan</ki-board-card>
  </ki-board-column></ki-board>`;
    await expect.element(page.getByText(current, { exact: true })).toBeVisible();
    fixture.querySelector('ki-board-column')?.setAttribute(`singular-${template}`, singular);
    await expect.element(page.getByText(updated, { exact: true })).toBeVisible();
  },
);

it('reserves the full touch area for the lane add control', async () => {
  fixture.innerHTML =
    '<ki-board-column label="Backlog" addable data-ki-density="touch"></ki-board-column>';
  const column = fixture.querySelector('ki-board-column');
  if (!column) throw new Error('Missing board column');
  const control = () =>
    column.shadowRoot?.querySelector('ki-icon-button')?.shadowRoot?.querySelector('button');
  await expect.poll(control).toBeTruthy();
  const button = control();
  if (!button) throw new Error('Missing add button');
  const { width, height } = button.getBoundingClientRect();
  expect([width, height]).toEqual([44, 44]);
});
