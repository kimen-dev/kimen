// @spec:229-ki-test-results
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-test-results.js';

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const report = document.createElement('ki-test-results');
  report.runner = 'vitest';
  report.suites = [
    {
      name: 'Chart',
      duration: 52,
      tests: [
        { name: 'Passing test', status: 'passed', duration: 10 },
        {
          name: 'Failing test',
          status: 'failed',
          duration: 42,
          error: {
            message: 'Assertion failed',
            expected: '8',
            received: '10',
            stack: 'at check (chart.ts:4:2)',
          },
        },
        { name: 'Skipped test', status: 'skipped' },
      ],
    },
  ];
  fixture.append(report);
  return report;
}

it('S1: shows the failing test first with its assertion and stack', async () => {
  const report = mount();
  await expect.element(page.getByText('Assertion failed', { exact: true })).toBeVisible();
  await expect.element(page.getByText(/chart.ts:4:2/)).toBeVisible();
  expect(report.shadowRoot?.querySelector('[part~="test"]')?.textContent).toContain('Failing test');
});

it('S2: Enter on Re-run failed sends a host request', async () => {
  const report = mount();
  const rerun = vi.fn();
  report.addEventListener('ki-rerun-failed', rerun);
  const button = page.getByRole('button', { name: 'Re-run failed' });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(rerun).toHaveBeenCalledOnce();
});

it('S3: lists the three status names in both the totals and the rows', async () => {
  const report = mount();
  await expect.element(page.getByRole('list', { name: 'Summary' })).toBeVisible();
  const totals = report.shadowRoot?.querySelector('[part="totals"]');
  for (const [index, status] of ['failed', 'passed', 'skipped'].entries()) {
    expect(totals?.textContent).toContain(status);
    expect(report.shadowRoot?.querySelectorAll('[part~="test"]')[index]?.textContent).toContain(
      status,
    );
  }
  await expectAccessible(fixture);
});

it('pairs the unselected test filter corner with its small control height', async () => {
  mount();
  const passed = page.getByRole('button', { name: 'Passed', exact: true });
  await expect.element(passed).toBeVisible();
  expect(passed.element().getBoundingClientRect().height).toBe(32);
  expect(getComputedStyle(passed.element()).borderStartStartRadius).toBe('8px');
});

it('S4: filters tests without changing the report totals', async () => {
  mount();
  await page.getByRole('button', { name: 'Skipped', exact: true }).click();
  await expect.element(page.getByText('Skipped test', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Failing test', { exact: true })).not.toBeInTheDocument();
  await expect.element(page.getByText('Passing test', { exact: true })).not.toBeInTheDocument();
  const totals = page.getByRole('list', { name: 'Summary' }).getByRole('listitem').elements();
  expect(totals.map((entry) => entry.textContent.trim().replace(/\s+/gu, ' '))).toEqual([
    '1 passed',
    '1 failed',
    '1 skipped',
  ]);
});

it('S5: repaints the failure from its surface token', async () => {
  const report = mount();
  await expect.element(page.getByText('Assertion failed', { exact: true })).toBeVisible();
  expectTokenPaint(report, 'failure', '--ki-test-results-failure-danger-bg', 'backgroundColor');
});
