// @spec:180-ki-chart
import tokens from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-chart.js';
import { chartExamples, chartExampleType } from './chart-example';

const fixture = document.createElement('main');
const style = document.createElement('style');

function mount(example: keyof typeof chartExamples, props: Partial<HTMLKiChartElement> = {}) {
  const chart = document.createElement('ki-chart');
  Object.assign(chart, {
    type: chartExampleType(example),
    heading: 'Agent runs',
    description: 'Thursday had the most runs.',
    ...chartExamples[example],
    ...props,
  });
  fixture.append(chart);
  return chart;
}

function part(chart: HTMLKiChartElement, name: string) {
  const result = chart.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  if (!result) throw new Error(`Chart has no ${name} part`);
  return result;
}

const count = (chart: HTMLKiChartElement, selector: string) =>
  expect.poll(() => chart.shadowRoot?.querySelectorAll(selector).length);

beforeAll(() => {
  defineCustomElement();
  style.textContent = tokens;
  document.head.append(style);
  fixture.lang = 'en-US';
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

it('S1 draws single, grouped, stacked and horizontal bars with the comparison intact', async () => {
  const single = mount('single');
  const grouped = mount('bar');
  const stacked = mount('stacked');
  const horizontal = mount('horizontal');
  await count(single, '.bar').toBe(4);
  await count(grouped, '.bar').toBe(8);
  await count(stacked, '.hatch').toBe(8);
  await count(horizontal, 'g[transform^="matrix"] .bar').toBe(8);
  await expect
    .element(page.elementLocator(single).getByText('2,104', { exact: true }))
    .toBeVisible();
});

it('S2 draws a line, a filled area and scatter dots on shared axes', async () => {
  const line = mount('line');
  const area = mount('area');
  const scatter = mount('scatter');
  await count(line, '.line').toBe(2);
  await count(line, '.axis').toBe(1);
  await count(area, '.area').toBe(1);
  await count(scatter, 'circle.marker').toBe(4);
  await expect
    .element(page.elementLocator(scatter).getByText('Latency (ms)', { exact: true }))
    .toBeVisible();
});

it('S3 shows the total and named shares for a donut', async () => {
  const chart = mount('donut');
  await count(chart, 'path.slice').toBe(2);
  await expect
    .element(page.elementLocator(chart).getByText('10,044', { exact: true }))
    .toBeVisible();
  expect(part(chart, 'legend').textContent).toContain('Platform');
  expect(part(chart, 'legend').textContent).toContain('%');
});

it('S4 inspects and clicks the empty space in a category band', async () => {
  const chart = mount('single');
  chart.style.inlineSize = '480px';
  const selected = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', selected);
  await count(chart, 'path.bar').toBe(4);
  const plot = part(chart, 'plot');
  const bar = chart.shadowRoot?.querySelector('path.bar')?.getBoundingClientRect();
  if (!bar) throw new Error('No bar');
  const position = { x: bar.x + bar.width / 2 - plot.getBoundingClientRect().x, y: 17 };
  await page.elementLocator(plot).hover({ position });
  await expect
    .element(page.elementLocator(chart).getByText('1,250', { exact: true }))
    .toBeVisible();
  await page.elementLocator(plot).click({ position });
  const event = selected.mock.calls[0]?.[0] as
    | CustomEvent<{ datum: { period: string; value: number } }>
    | undefined;
  expect(event?.detail.datum).toMatchObject({ period: 'Mon', value: 1250 });
});

it('S5 announces keyboard navigation, selects a value and dismisses on Escape', async () => {
  const chart = mount('line');
  const selected = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', selected);
  await count(chart, '.line').toBe(2);
  const plot = part(chart, 'plot');
  expect(plot.getAttribute('aria-roledescription')).toBe('chart');
  expect(plot.tabIndex).toBe(0);
  plot.focus();
  await userEvent.keyboard('{End}');
  expect(chart.shadowRoot?.querySelector('[aria-live]')?.textContent).toContain('Thu');
  await count(chart, 'line.crosshair').toBe(1);
  await userEvent.keyboard('{Enter}');
  expect(selected).toHaveBeenCalledTimes(1);
  await userEvent.keyboard('{Home}{ArrowRight}');
  expect(chart.shadowRoot?.querySelector('[aria-live]')?.textContent).toContain('Tue');
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
});

it('S6 toggles a labelled compact data table and passes axe in the open state', async () => {
  const chart = mount('bar');
  const host = page.elementLocator(chart);
  await host.getByRole('button', { name: 'View data' }).click();
  await expect.element(host.getByRole('table', { name: 'Agent runs' })).toBeVisible();
  await expect.element(host.getByRole('cell', { name: '2,104' })).toBeVisible();
  await expectAccessible(fixture);
  await host.getByRole('button', { name: 'Hide data' }).click();
  await count(chart, 'table').toBe(0);
});

it('S7 reads a dataset through the supplied resolver', async () => {
  const resolveSource = vi.fn(() => chartExamples.single.data.rows);
  const chart = mount('single', { data: { source: 'weekly-runs' }, resolveSource });
  await count(chart, 'path.bar').toBe(4);
  expect(resolveSource).toHaveBeenCalledWith('weekly-runs');
});

it('S8 displays a named empty state for an unresolved dataset', async () => {
  const chart = mount('single', { data: { source: 'missing' } });
  await expect.element(page.elementLocator(chart).getByText('No data to display')).toBeVisible();
  expect(part(chart, 'plot').tabIndex).toBe(-1);
});

it('S9 reflows the SVG and presents the first category at the right edge in RTL', async () => {
  const chart = mount('single', { dir: 'rtl' });
  chart.style.inlineSize = '480px';
  await count(chart, 'path.bar').toBe(4);
  chart.style.inlineSize = '300px';
  const plot = part(chart, 'plot');
  await expect.poll(() => plot.querySelector('svg')?.viewBox.baseVal.width).toBeLessThan(290);
  const bars = [...plot.querySelectorAll('path.bar')];
  expect(bars[0]?.getBoundingClientRect().x ?? 0).toBeGreaterThan(
    bars.at(-1)?.getBoundingClientRect().x ?? 0,
  );
});

it('S10 strengthens the grid and baseline when the page requests more contrast', async () => {
  const chart = mount('stacked');
  await count(chart, 'line.axis').toBe(1);
  const grid = chart.shadowRoot?.querySelector('line.grid');
  const baseline = chart.shadowRoot?.querySelector('line.axis');
  if (!grid || !baseline) throw new Error('Chart axes did not render');
  const before = [getComputedStyle(grid).stroke, getComputedStyle(baseline).stroke];
  try {
    fixture.setAttribute('data-ki-contrast', 'more');
    await expect
      .poll(() => [getComputedStyle(grid).stroke, getComputedStyle(baseline).stroke])
      .not.toEqual(before);
    expect(getComputedStyle(grid).stroke).toBe(getComputedStyle(baseline).stroke);
  } finally {
    fixture.removeAttribute('data-ki-contrast');
  }
});
