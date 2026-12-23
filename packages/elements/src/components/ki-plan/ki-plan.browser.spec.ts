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
  const progress = page.getByRole('progressbar', { name: 'Plan progress' });
  await expect.element(progress).toHaveAttribute('aria-valuenow', '1');
  await expect.element(progress).toHaveAttribute('aria-valuemin', '0');
  await expect.element(progress).toHaveAttribute('aria-valuemax', '2');
  const list = page.getByRole('list', { name: 'Migration' });
  await expect.element(list).toBeVisible();
  expect(list.getByRole('listitem').all()).toHaveLength(2);
  await expect
    .element(list.getByRole('listitem').nth(0).getByText('Read', { exact: true }))
    .toBeVisible();
  await expect
    .element(list.getByRole('listitem').nth(1).getByText('Chart', { exact: true }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S2: authorizes a proposed plan using Enter', async () => {
  const plan = mount();
  plan.state = 'proposed';
  const action = vi.fn<(event: Event) => void>();
  plan.addEventListener('ki-plan-approve', action);
  const approve = page.getByRole('button', { name: 'Approve Migration' });
  await expect.element(approve).toBeVisible();
  (approve.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(action).toHaveBeenCalledOnce();
  expect((action.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    heading: 'Migration',
  });
});

it('S3: announces the new running declarative step', async () => {
  fixture.innerHTML =
    '<ki-plan heading="Migration" state="running"><ki-plan-step state="running">Read</ki-plan-step><ki-plan-step>Chart</ki-plan-step></ki-plan>';
  await expect
    .element(page.getByRole('progressbar', { name: 'Plan progress' }))
    .toHaveAttribute('aria-valuemax', '2');
  const [read, chart] = fixture.querySelectorAll('ki-plan-step');
  if (!read || !chart) throw new Error('Missing plan steps');
  read.state = 'done';
  chart.state = 'running';
  await expect
    .element(page.getByRole('status', { name: 'Plan updates' }))
    .toHaveTextContent('Running: Chart (2/2)');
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

it('announces different running steps with the same title', async () => {
  const plan = mount();
  plan.steps = [
    { text: 'Validate', detail: 'Staging', state: 'pending' },
    { text: 'Validate', detail: 'Production', state: 'pending' },
  ];
  await expect.element(page.getByRole('list', { name: 'Migration' })).toBeVisible();
  plan.steps = [
    { text: 'Validate', detail: 'Staging', state: 'running' },
    { text: 'Validate', detail: 'Production', state: 'pending' },
  ];
  const status = page.getByRole('status', { name: 'Plan updates' });
  await expect.element(status).toHaveTextContent('Running: Validate (1/2)');
  plan.steps = [
    { text: 'Validate', detail: 'Staging', state: 'done' },
    { text: 'Validate', detail: 'Production', state: 'running' },
  ];
  await expect.element(status).toHaveTextContent('Running: Validate (2/2)');
});

it('offers no approval when a proposed plan has an invalid step', async () => {
  const plan = document.createElement('ki-plan');
  plan.heading = 'Migration';
  plan.stepsJson = '[{"text":"Validate","state":"finished"}]';
  plan.state = 'proposed';
  fixture.append(plan);
  await expect.element(page.getByRole('region', { name: 'Migration' })).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Approve Migration' }))
    .not.toBeInTheDocument();
});

it.each([
  ['Edit', 'ki-plan-edit'],
  ['Reject', 'ki-plan-reject'],
])('emits the declared %s decision only once', async (decision, eventName) => {
  const plan = mount();
  plan.state = 'proposed';
  const event = vi.fn<(event: Event) => void>();
  for (const name of ['ki-plan-approve', 'ki-plan-edit', 'ki-plan-reject']) {
    plan.addEventListener(name, event);
  }
  await page.getByRole('button', { name: `${decision} Migration` }).click();
  expect(event).toHaveBeenCalledOnce();
  const dispatched = event.mock.calls[0]?.[0] as CustomEvent<unknown>;
  expect(dispatched.type).toBe(eventName);
  expect(dispatched.detail).toEqual({ heading: 'Migration' });
});

/** The value a query found; a missing element fails the test. */
function found<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the element to be rendered');
  return value;
}

it('centres each step mark on the first line of its text', async () => {
  const plan = mount();
  const steps = () => [...(plan.shadowRoot?.querySelectorAll('ki-plan-step') ?? [])];
  await expect.poll(() => steps()[0]?.shadowRoot?.querySelector('.text')).toBeTruthy();
  for (const step of steps()) {
    const marker = found(step.shadowRoot?.querySelector('.marker'));
    const text = found(step.shadowRoot?.querySelector('.text'));
    const range = document.createRange();
    range.selectNodeContents(text);
    const line = found(range.getClientRects()[0]);
    const mark = marker.getBoundingClientRect();
    expect(Math.abs(mark.top + mark.height / 2 - (line.top + line.height / 2))).toBeLessThanOrEqual(
      1,
    );
  }
});
