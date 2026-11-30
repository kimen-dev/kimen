// @spec:212-ki-plan
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-plan.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.appendChild(styles);
  document.body.appendChild(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const plan = document.createElement('ki-plan');
  plan.heading = 'Migration';
  plan.state = 'running';
  plan.steps = [
    { text: 'Read', state: 'done' },
    { text: 'Chart', state: 'running' },
  ];
  fixture.append(plan);
  return plan;
}

it('S1: shows ordered steps and completed progress', async () => {
  mount();
  await expect
    .element(page.getByRole('progressbar', { name: 'Plan progress' }))
    .toHaveAttribute('aria-valuenow', '1');
  const list = page.getByRole('list', { name: 'Migration' });
  await expect.element(list).toBeVisible();
  expect(list.getByRole('listitem').all()).toHaveLength(2);
  await expect.element(list.getByRole('listitem').nth(0)).toHaveTextContent('Read');
  await expect.element(list.getByRole('listitem').nth(1)).toHaveTextContent('Chart');
  await expectAccessible(fixture);
});

it('S2: authorizes a proposed plan using Enter', async () => {
  const plan = mount();
  plan.state = 'proposed';
  const action = vi.fn<(event: Event) => void>();
  plan.addEventListener('ki-plan-action', action);
  const approve = page.getByRole('button', { name: 'Approve Migration' });
  await expect.element(approve).toBeVisible();
  (approve.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect((action.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    action: 'approve',
    heading: 'Migration',
  });
});

it('S3: announces the new running declarative step', async () => {
  fixture.innerHTML =
    '<ki-plan heading="Migration" state="running"><ki-plan-step state="running">Read</ki-plan-step><ki-plan-step>Chart</ki-plan-step></ki-plan>';
  await expect.element(page.getByText('Read')).toBeVisible();
  const [read, chart] = fixture.querySelectorAll('ki-plan-step');
  if (!read || !chart) throw new Error('Missing plan steps');
  read.state = 'done';
  chart.state = 'running';
  await expect
    .element(page.getByRole('status', { name: 'Plan updates' }))
    .toHaveTextContent('Running: Chart');
});

it('S4: represents failed and skipped outcomes in words', async () => {
  const plan = mount();
  plan.steps = [
    { text: 'Read', state: 'failed' },
    { text: 'Chart', state: 'skipped' },
  ];
  await expect.element(page.getByText('Failed')).toBeInTheDocument();
  await expect.element(page.getByText('Skipped')).toBeInTheDocument();
});

it('S5: paints the custom enclosure background', async () => {
  const plan = mount();
  plan.style.setProperty('--ki-plan-bg', 'rgb(236, 228, 219)');
  await expect
    .element(page.getByRole('region', { name: 'Migration' }))
    .toHaveStyle({ backgroundColor: 'rgb(236, 228, 219)' });
});
