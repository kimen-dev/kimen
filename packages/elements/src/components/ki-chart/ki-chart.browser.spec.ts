import { requireForcedColorsQuery } from '../../../browser-tests/suite-applicability';
// @spec:180-ki-chart
import { render } from '@stencil/core';
import tokens from '@kimen/tokens/css?raw';
import material3 from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { contrast, over, parseColor } from '../../../browser-tests/modes';
import {
  expectCardSurface,
  expectFocusRing,
  expectTextWeight,
} from '../../../browser-tests/design-rules';
import { expectFocused } from '../../../browser-tests/release-focus';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { exampleSvgTextMeasurements, svgCharacterBoxes } from '../../../browser-tests/contracts';
import { verifiesPaintedLabel } from '../../../browser-tests/painted-label';
import { defineCustomElement } from '../../../dist/components/ki-chart.js';
import { defineCustomElement as defineSparkline } from '../../../dist/components/ki-sparkline.js';
import { chartExamples, chartExampleType } from './chart-example';
import { Playground } from './ki-chart.stories';

const fixture = document.createElement('main');
const style = document.createElement('style');

function tabThroughChart(shift = false): Promise<void> {
  // The macOS Safari default uses Option-Tab to include native buttons.
  if (server.browser !== 'webkit' || server.platform !== 'darwin') {
    return userEvent.tab({ shift });
  }
  return userEvent.keyboard(shift ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Alt>}{Tab}{/Alt}');
}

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

const tableRows = (chart: HTMLKiChartElement) =>
  [...part(chart, 'table').querySelectorAll('tbody tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );
const announcement = (chart: HTMLKiChartElement) =>
  expect.poll(() => chart.shadowRoot?.querySelector('[aria-live]')?.textContent);

async function openTable(chart: HTMLKiChartElement) {
  const host = page.elementLocator(chart);
  await host.getByRole('button', { name: 'View data' }).click();
  await expect.element(host.getByRole('table', { name: chart.heading })).toBeVisible();
}

const paintRatio = (ink: string, surface: string, opacity = 1) => {
  const rgba = parseColor(ink);
  const bg = parseColor(surface);
  return contrast(over({ ...rgba, a: rgba.a * opacity }, bg), bg);
};
const media = commands as unknown as {
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
};

const count = (chart: HTMLKiChartElement, selector: string) =>
  expect.poll(() => chart.shadowRoot?.querySelectorAll(selector).length);

beforeAll(() => {
  defineCustomElement();
  defineSparkline();
  style.textContent = tokens + material3;
  document.head.append(style);
  fixture.lang = 'en-US';
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('data-ki-color-scheme');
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
  const rects = (chart: HTMLKiChartElement) =>
    [...part(chart, 'plot').querySelectorAll('.bar')].map((bar) => bar.getBoundingClientRect());
  const [mon, tue, wed, thu] = rects(single);
  expect(thu?.height ?? 0).toBeGreaterThan(tue?.height ?? 0);
  expect(tue?.height ?? 0).toBeGreaterThan(wed?.height ?? 0);
  expect(wed?.height ?? 0).toBeGreaterThan(mon?.height ?? 0);
  const [a, b, c] = rects(grouped);
  expect(a?.right ?? 0).toBeLessThan(b?.left ?? 0);
  expect(b?.right ?? 0).toBeLessThan(c?.left ?? 0);
  const [base, top] = rects(stacked);
  expect(base?.x).toBeCloseTo(top?.x ?? 0);
  expect(top?.bottom ?? 0).toBeLessThan(base?.top ?? 0);
  const [first, second, next] = rects(horizontal);
  expect(first?.top ?? 0).toBeLessThan(second?.top ?? 0);
  expect(second?.top ?? 0).toBeLessThan(next?.top ?? 0);
  expect(first?.width ?? 0).toBeGreaterThan(second?.width ?? 0);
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
  const paths = [...part(line, 'plot').querySelectorAll('path.line')];
  const points = paths.map((path) =>
    [...(path.getAttribute('d') ?? '').matchAll(/[ML]([\d.]+),([\d.]+)/g)].map(([, x, y]) => [
      Number(x),
      Number(y),
    ]),
  );
  expect(points.map((series) => series.length)).toEqual([4, 4]);
  expect(points[0]?.map(([x]) => x)).toEqual(points[1]?.map(([x]) => x));
  expect(points[0]?.every(([, y], i) => (y ?? Infinity) < (points[1]?.[i]?.[1] ?? 0))).toBe(true);
  const areaPath = part(area, 'plot').querySelector('path.area')?.getAttribute('d');
  expect(areaPath).toMatch(/^M(?:[\d.,]+L){5}[\d.,]+Z$/);
  expect(
    areaPath?.startsWith(part(area, 'plot').querySelector('path.line')?.getAttribute('d') ?? '!'),
  ).toBe(true);
  const dots = [...part(scatter, 'plot').querySelectorAll<SVGCircleElement>('circle.marker')];
  expect(dots.map((dot) => dot.cx.baseVal.value)).toEqual(
    dots.map((dot) => dot.cx.baseVal.value).sort((a, b) => a - b),
  );
  expect(dots[1]?.cy.baseVal.value ?? 0).toBeLessThan(dots[2]?.cy.baseVal.value ?? 0);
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
  expect([...part(chart, 'legend').children].map((item) => item.textContent)).toEqual([
    'Platform6,644 · 66%',
    'Research3,400 · 34%',
  ]);
  await expect
    .element(page.elementLocator(chart).getByText('This week', { exact: true }))
    .toBeVisible();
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
  const previousFocus = document.activeElement;
  await page.elementLocator(plot).hover({ position });
  await expect
    .element(page.elementLocator(chart).getByText('1,250', { exact: true }))
    .toBeVisible();
  expect(selected).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(previousFocus);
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
  await announcement(chart).toBe('Thu: Platform 2,104, Research 960');
  await count(chart, 'line.crosshair').toBe(1);
  await userEvent.keyboard('{Enter}');
  expect(selected).toHaveBeenCalledTimes(1);
  expect(selected.mock.calls[0]?.[0]).toMatchObject({
    detail: {
      datum: { period: 'Thu', team: 'Platform', value: 2104 },
      category: 'Thu',
      series: 'Platform',
      value: 2104,
    },
  });
  await userEvent.keyboard('{Home}{ArrowRight}');
  await announcement(chart).toBe('Tue: Platform 1,710, Research 800');
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
});

it('S6 toggles a labelled compact data table and passes axe in the open state', async () => {
  const chart = mount('bar');
  const host = page.elementLocator(chart);
  await expect.element(host.getByRole('button', { name: 'View data' })).toBeVisible();
  const button = chart.shadowRoot?.querySelector<HTMLButtonElement>('.disclosure button');
  expect(button?.getAttribute('aria-expanded')).toBe('false');
  const target = button?.getAttribute('aria-controls') ?? '';
  expect(chart.shadowRoot?.getElementById(target)?.hidden).toBe(true);
  part(chart, 'plot').focus();
  await tabThroughChart();
  expect(chart.shadowRoot?.activeElement).toBe(button);
  await userEvent.keyboard(' ');
  await expect.element(host.getByRole('table', { name: 'Agent runs' })).toBeVisible();
  expect(chart.shadowRoot?.activeElement).toBe(button);
  expect(button?.getAttribute('aria-expanded')).toBe('true');
  expect(chart.shadowRoot?.getElementById(target)?.hidden).toBe(false);
  expect(tableRows(chart)).toEqual([
    ['Mon', 'Platform', '1,250'],
    ['Mon', 'Research', '620'],
    ['Tue', 'Platform', '1,710'],
    ['Tue', 'Research', '800'],
    ['Wed', 'Platform', '1,580'],
    ['Wed', 'Research', '1,020'],
    ['Thu', 'Platform', '2,104'],
    ['Thu', 'Research', '960'],
  ]);
  await expectAccessible(fixture);
  await userEvent.keyboard(' ');
  await count(chart, 'table').toBe(0);
  expect(button?.getAttribute('aria-expanded')).toBe('false');
});

it('S7 reads a dataset through the supplied resolver', async () => {
  const resolveSource = vi.fn(() => chartExamples.single.data.rows);
  const chart = mount('single', { data: { source: 'weekly-runs' }, resolveSource });
  await count(chart, 'path.bar').toBe(4);
  expect(resolveSource).toHaveBeenCalledWith('weekly-runs');
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['Mon', '1,250'],
    ['Tue', '1,710'],
    ['Wed', '1,580'],
    ['Thu', '2,104'],
  ]);
});

it('S8 displays a named empty state for an unresolved dataset', async () => {
  const chart = mount('single', { data: { source: 'missing' } });
  await expect.element(page.elementLocator(chart).getByText('No data to display')).toBeVisible();
  expect(part(chart, 'plot').tabIndex).toBe(-1);
  expect(part(chart, 'description').textContent).toBe('Thursday had the most runs.');
  expect(part(chart, 'plot').getAttribute('aria-describedby')).toBe(part(chart, 'description').id);
});

it.each(['single', 'bar-list'] as const)(
  'S8 removes the keyboard instructions when the %s plot becomes empty',
  async (kind) => {
    const chart = mount(kind);
    const host = page.elementLocator(chart);
    const plot = host.getByRole('group', { name: 'Agent runs' });
    const instructions = host.getByText('Use the arrow keys to inspect values.', { exact: false });
    await expect.element(plot).toHaveAccessibleDescription(/Use the arrow keys/u);
    chart.data = { rows: [] };
    await expect.element(host.getByText('No data to display')).toBeVisible();
    await expect.element(plot).toHaveAccessibleDescription('Thursday had the most runs.');
    await expect.element(instructions).not.toBeInTheDocument();
    await expect.element(host.getByRole('button', { name: 'View data' })).not.toBeInTheDocument();
    expect(part(chart, 'plot').tabIndex).toBe(-1);
  },
);

it('S9 reflows the SVG and presents the first category at the right edge in RTL', async () => {
  const chart = mount('single', { dir: 'rtl' });
  chart.style.inlineSize = '480px';
  await count(chart, 'path.bar').toBe(4);
  chart.style.inlineSize = '300px';
  const plot = part(chart, 'plot');
  await expect.poll(() => plot.querySelector('svg')?.viewBox.baseVal.width).toBeLessThan(290);
  const view = plot.getBoundingClientRect();
  const svgRect = plot.querySelector('svg')?.getBoundingClientRect();
  expect(svgRect?.width).toBeCloseTo(view.width);
  expect(svgRect?.right).toBeLessThanOrEqual(chart.getBoundingClientRect().right);
  const bars = [...plot.querySelectorAll('path.bar')];
  expect(
    bars.every((bar) => {
      const rect = bar.getBoundingClientRect();
      return rect.left >= view.left && rect.right <= view.right;
    }),
  ).toBe(true);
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
  const card = part(chart, 'card');
  const ratios = () => {
    const surface = getComputedStyle(card).backgroundColor;
    return [grid, baseline].map((rule) => paintRatio(getComputedStyle(rule).stroke, surface));
  };
  const root = document.documentElement;
  const previous = root.getAttribute('data-ki-contrast');
  await media.emulateReducedMotion('reduce');
  try {
    const before = ratios();
    root.setAttribute('data-ki-contrast', 'more');
    await expect
      .poll(() => ratios().every((ratio, i) => ratio >= 3 && ratio > (before[i] ?? 0)))
      .toBe(true);
  } finally {
    if (previous === null) root.removeAttribute('data-ki-contrast');
    else root.setAttribute('data-ki-contrast', previous);
    await media.emulateReducedMotion(null);
  }
});

it('keeps missing values in the table and breaks the trend at the missing category', async () => {
  const chart = mount('area', {
    type: 'line',
    data: {
      rows: [
        { period: 'Mon', value: 1 },
        { period: 'Mon', value: 30 },
        { period: 'Tue', value: null },
        { period: 'Wed', value: 2 },
        { period: 'Thu', value: 4 },
      ],
    },
  });
  await count(chart, 'circle.marker').toBe(1);
  await count(chart, 'path.line').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['Mon', '31'],
    ['Tue', '—'],
    ['Wed', '2'],
    ['Thu', '4'],
  ]);
});

it.each([
  ['min', '2'],
  ['max', '9'],
  ['mean', '5'],
] as const)('S6 discloses the %s of repeated observations', async (aggregate, expected) => {
  const chart = mount('single', {
    data: {
      rows: [
        { period: 'Mon', value: 2 },
        { period: 'Mon', value: 9 },
        { period: 'Mon', value: 4 },
      ],
    },
    y: { field: 'value', type: 'quantitative', aggregate },
  });
  await count(chart, '.bar').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([['Mon', expected]]);
});

it('S6 counts observations even when a measurement was not recorded', async () => {
  const chart = mount('single', {
    data: {
      rows: [{ period: 'Mon', value: 2 }, { period: 'Mon', value: null }, { period: 'Mon' }],
    },
    y: { field: 'value', type: 'quantitative', aggregate: 'count' },
  });
  await count(chart, '.bar').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([['Mon', '3']]);
});

it('S2 S6 orders temporal data chronologically and leaves impossible dates out', async () => {
  const chart = mount('area', {
    type: 'line',
    x: { field: 'period', type: 'temporal', format: { dateStyle: 'medium', timeZone: 'UTC' } },
    data: {
      rows: [
        { period: '2026-01-03', value: 9 },
        { period: '2026-02-31', value: 99 },
        { period: '2026-01-01', value: 2 },
        { period: '2026-01-02', value: 4 },
      ],
    },
  });
  await count(chart, 'path.line').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['Jan 1, 2026', '2'],
    ['Jan 2, 2026', '4'],
    ['Jan 3, 2026', '9'],
  ]);
});

it('S6 discloses an overflowing sum as missing and retains a finite total', async () => {
  const chart = mount('single', {
    data: {
      rows: [
        { period: 'Mon', value: 1e308 },
        { period: 'Mon', value: 1e308 },
        { period: 'Tue', value: 4 },
        { period: 'Tue', value: null },
        { period: 'Tue', value: 6 },
      ],
    },
  });
  await count(chart, '.bar').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['Mon', '—'],
    ['Tue', '10'],
  ]);
});

it('S2 S6 combines scatter x values by equal y and series, ordered by the aggregate', async () => {
  const chart = mount('scatter', {
    x: { field: 'duration', type: 'quantitative', aggregate: 'mean' },
    y: { field: 'value', type: 'quantitative' },
    color: { field: 'team' },
    data: {
      rows: [
        { duration: 30, value: 8, team: 'API', name: 'API high' },
        { duration: 100, value: 8, team: 'Web', name: 'Web high' },
        { duration: 10, value: 8, team: 'API', name: 'API high' },
        { duration: 5, value: 4, team: 'API', name: 'API low' },
      ],
    },
  });
  await count(chart, 'circle.marker').toBe(3);
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['API low', '5', 'API', '4'],
    ['API high', '20', 'API', '8'],
    ['Web high', '100', 'Web', '8'],
  ]);
});

it('keeps keyboard selection stable during pointer preview and lets Escape dismiss a hoverable popup', async () => {
  const chart = mount('single');
  const select = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', select);
  await count(chart, '.bar').toBe(4);
  const plot = part(chart, 'plot');
  const mon = plot.querySelector('path.bar')?.getBoundingClientRect();
  if (!mon) throw new Error('No Monday mark');
  const position = { x: mon.x + mon.width / 2 - plot.getBoundingClientRect().x, y: 17 };
  const tooltipTitle = () =>
    expect.poll(() => chart.shadowRoot?.querySelector('[part="tooltip"] strong')?.textContent);
  plot.focus();
  await userEvent.keyboard('{End}');
  await announcement(chart).toContain('Thu');
  await tooltipTitle().toBe('Thu');
  await page.elementLocator(plot).hover({ position });
  await tooltipTitle().toBe('Mon');
  await expect.element(part(chart, 'tooltip')).toBeVisible();
  await announcement(chart).toContain('Thu');
  await userEvent.keyboard('{Enter}');
  expect(select.mock.calls[0]?.[0]).toMatchObject({
    detail: { datum: { period: 'Thu', value: 2104 } },
  });
  const button = chart.shadowRoot?.querySelector<HTMLElement>('.disclosure button');
  button?.focus();
  await page.elementLocator(part(chart, 'tooltip')).hover();
  await tooltipTitle().toBe('Mon');
  await expect.element(part(chart, 'tooltip')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
  expect(chart.shadowRoot?.activeElement).toBe(button);
});

it('lists all donut categories and the size encoded by scatter area', async () => {
  const donut = mount('donut', {
    otherLabel: 'A',
    data: {
      rows: ['A', 'B', 'C', 'D', 'E', 'F'].map((team, value) => ({ team, value: value + 1 })),
    },
  });
  await count(donut, 'path.slice').toBe(5);
  await openTable(donut);
  expect(tableRows(donut)).toEqual([
    ['A', '1', '5%'],
    ['B', '2', '10%'],
    ['C', '3', '14%'],
    ['D', '4', '19%'],
    ['E', '5', '24%'],
    ['F', '6', '29%'],
  ]);
  const scatter = mount('scatter', {
    size: { field: 'samples' },
    data: { rows: [{ duration: 230, value: 81, team: 'Hosted', name: 'Hosted S', samples: 49 }] },
  });
  await openTable(scatter);
  expect(part(scatter, 'table').querySelector('thead')?.textContent).toContain('samples');
  expect(tableRows(scatter)).toEqual([['Hosted S', '230', 'Hosted', '81', '49']]);
});

it('S6 keeps exact scatter counts on one line in the table at 320px', async () => {
  const chart = mount('scatter', {
    x: { field: 'cost', type: 'quantitative', title: 'Cost per 1,000 calls (USD)' },
    y: { field: 'ms', type: 'quantitative', title: 'Median latency (ms)' },
    color: { field: 'tier' },
    size: { field: 'calls' },
    data: {
      rows: [
        { name: 'Small A', cost: 0.2, ms: 310, calls: 4200, tier: 'Small' },
        { name: 'Small B', cost: 0.35, ms: 380, calls: 2600, tier: 'Small' },
        { name: 'Medium A', cost: 1.1, ms: 620, calls: 3100, tier: 'Medium' },
        { name: 'Medium B', cost: 1.4, ms: 700, calls: 1500, tier: 'Medium' },
        { name: 'Large A', cost: 4.8, ms: 860, calls: 1900, tier: 'Large' },
        { name: 'Large B', cost: 6.1, ms: 1140, calls: 700, tier: 'Large' },
      ],
    },
  });
  chart.style.inlineSize = '320px';
  await openTable(chart);
  const table = page.elementLocator(chart).getByRole('table');
  // Every matching cell: 700 is both a latency and a call count.
  const lineCounts = (value: string) =>
    table
      .getByRole('cell', { name: value, exact: true })
      .elements()
      .map((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return new Set([...range.getClientRects()].map(({ top }) => top)).size;
      });
  expect([...lineCounts('4,200'), ...lineCounts('700')]).toEqual([1, 1, 1]);
});

it('S5 S6 formats scatter size as a plain number beside a currency measure', async () => {
  const chart = mount('scatter', {
    x: { field: 'price', type: 'quantitative' },
    y: { field: 'revenue', type: 'quantitative', format: { style: 'currency', currency: 'USD' } },
    size: { field: 'requests' },
    data: {
      rows: [
        { name: 'Basic', team: 'Plans', price: 2, revenue: 40, requests: 500 },
        { name: 'Plus', team: 'Plans', price: 4, revenue: 61, requests: 1200 },
      ],
    },
  });
  await count(chart, 'circle.marker').toBe(2);
  part(chart, 'plot').focus();
  await userEvent.keyboard('{Home}');
  await announcement(chart).toBe('Basic: price 2, revenue $40.00, requests 500');
  await expect
    .element(page.elementLocator(part(chart, 'tooltip')).getByText('500', { exact: true }))
    .toBeVisible();
  await userEvent.keyboard('{End}');
  await announcement(chart).toBe('Plus: price 4, revenue $61.00, requests 1,200');
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['Basic', '2', 'Plans', '$40.00', '500'],
    ['Plus', '4', 'Plans', '$61.00', '1,200'],
  ]);
});

it('S2 S6 restores fixed scatter dots and omits the size column for a text field', async () => {
  const chart = mount('scatter', { size: { field: 'duration' } });
  await count(chart, 'circle.marker').toBe(4);
  const diameters = () =>
    [...part(chart, 'plot').querySelectorAll<SVGCircleElement>('circle.marker')].map(
      (dot) => dot.getBBox().width,
    );
  expect(new Set(diameters()).size).toBe(4);

  chart.size = { field: 'name' };
  await expect.poll(diameters).toEqual([10, 10, 10, 10]);
  await openTable(chart);
  expect(
    [...part(chart, 'table').querySelectorAll('th[scope="col"]')].map((cell) => cell.textContent),
  ).toEqual(['name', 'Latency (ms)', 'team', 'Score']);
});

it('S13 scrolls dense grouped bars without losing widths or keyboard targets', async () => {
  const chart = mount('bar', {
    data: {
      rows: Array.from({ length: 120 }, (_, index) => [
        { period: String(index), team: 'A', value: 2 },
        { period: String(index), team: 'B', value: 4 },
      ]).flat(),
    },
  });
  chart.style.inlineSize = '300px';
  await count(chart, 'path.bar').toBe(240);
  expect(
    [...part(chart, 'plot').querySelectorAll('path.bar')].every(
      (mark) => mark.getBoundingClientRect().width > 0,
    ),
  ).toBe(true);
  const scroller = part(chart, 'plot').querySelector('.scroller.overflowing');
  if (!(scroller instanceof HTMLElement)) throw new Error('Missing scrollable plot');
  expect(scroller.scrollWidth).toBeGreaterThan(2800);
  expect(chart.getBoundingClientRect().width).toBe(300);
  scroller.focus();
  await userEvent.keyboard('{End}');
  await announcement(chart).toContain('119: A 2, B 4');
  expect(scroller.scrollLeft).toBeGreaterThan(0);
});

it('uses the scatter diameter token without resizing legend swatches', async () => {
  const chart = mount('scatter');
  await count(chart, 'circle.marker').toBe(4);
  const dot = part(chart, 'plot').querySelector<SVGCircleElement>('circle.marker');
  const swatch = part(chart, 'legend').querySelector('.swatch');
  const before = swatch?.getBoundingClientRect().width;
  chart.style.setProperty('--ki-chart-dot-size', '20px');
  // Measure the token-controlled fill. Firefox includes the stroke in the client rect.
  await expect.poll(() => dot?.getBBox().width).toBeCloseTo(20);
  expect(swatch?.getBoundingClientRect().width).toBe(before);
});

it.each([
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
])('keeps rendered active and inactive mark boundaries at 3:1 in %s %s', async (theme, scheme) => {
  const chart = mount('bar');
  fixture.setAttribute('data-ki-theme', theme);
  fixture.setAttribute('data-ki-color-scheme', scheme);
  await count(chart, 'path.bar').toBe(8);
  const bars = [...part(chart, 'plot').querySelectorAll('path.bar')];
  const [first] = bars;
  if (!first) throw new Error('No bar');
  const surface = getComputedStyle(part(chart, 'card')).backgroundColor;
  await media.emulateReducedMotion('reduce');
  try {
    for (const mode of ['standard', 'more']) {
      if (mode === 'more') fixture.setAttribute('data-ki-contrast', mode);
      await page.elementLocator(first).hover();
      await count(chart, '[part="tooltip"]').toBe(1);
      expect(getComputedStyle(first).fill).not.toBe('none');
      expect(bars.slice(2).every((bar) => getComputedStyle(bar).fill === 'none')).toBe(true);
      const ratios = bars.map((bar) => {
        const { fill, stroke, opacity } = getComputedStyle(bar);
        let alpha = Number(opacity);
        for (
          let ancestor = bar.parentElement;
          ancestor && ancestor !== part(chart, 'plot');
          ancestor = ancestor.parentElement
        ) {
          alpha *= Number(getComputedStyle(ancestor).opacity);
        }
        return paintRatio(fill === 'none' ? stroke : fill, surface, alpha);
      });
      expect(Math.min(...ratios)).toBeGreaterThanOrEqual(3);
    }
  } finally {
    fixture.removeAttribute('data-ki-theme');
    fixture.removeAttribute('data-ki-contrast');
    await media.emulateReducedMotion(null);
  }
});

it('distinguishes forced-color series at a crossing and in the legend', async (context) => {
  const chart = mount('line', {
    data: {
      rows: [
        { period: 'Mon', team: 'A', value: 1 },
        { period: 'Tue', team: 'A', value: 4 },
        { period: 'Mon', team: 'B', value: 4 },
        { period: 'Tue', team: 'B', value: 1 },
      ],
    },
  });
  await count(chart, 'path.line').toBe(2);
  try {
    await media.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    const patterns = [...part(chart, 'plot').querySelectorAll('.line')].map(
      (line) => getComputedStyle(line).strokeDasharray,
    );
    expect(new Set(patterns).size).toBe(2);
    const swatches = [...part(chart, 'legend').querySelectorAll('.swatch')].map(
      (swatch) => getComputedStyle(swatch).maskImage,
    );
    expect(new Set(swatches).size).toBe(2);
    expect(
      [...part(chart, 'plot').querySelectorAll('.direct')].map((label) => label.textContent),
    ).toEqual(expect.arrayContaining(['A', 'B']));
  } finally {
    await media.emulateForcedColors(null);
  }
});

it('S15 shows numeric scale endpoints and distinguishes an empty cell from zero', async () => {
  const chart = mount('heatmap');
  await count(chart, 'rect.cell').toBe(12);
  const legend = page.elementLocator(part(chart, 'legend'));
  await expect.element(legend.getByText('0', { exact: true })).toBeVisible();
  await expect.element(legend.getByText('2,104', { exact: true })).toBeVisible();
  const plot = part(chart, 'plot');
  expect(plot.querySelectorAll('.cell-empty')).toHaveLength(4);
  expect(plot.querySelector('.cell-empty path')).not.toBeNull();
  await openTable(chart);
  expect(tableRows(chart)).toContainEqual(['Support', 'Mon', '0']);
  expect(tableRows(chart)).toContainEqual(['Support', 'Tue', 'No data']);
});

it('S16 inspects a heatmap in two dimensions through one focus stop', async () => {
  const before = document.createElement('input');
  fixture.append(before);
  const chart = mount('heatmap');
  chart.style.inlineSize = '10rem';
  await count(chart, 'rect.cell').toBe(12);
  await count(chart, '.scroller.overflowing').toBe(1);
  before.focus();
  await tabThroughChart();
  expect(chart.shadowRoot?.activeElement).toBe(part(chart, 'plot').querySelector('.scroller'));
  await userEvent.keyboard('{Home}{ArrowRight}{ArrowDown}');
  await announcement(chart).toBe('Research · Tue: 800');
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
  await tabThroughChart();
  await expectFocused(page.elementLocator(chart).getByRole('button', { name: 'View data' }));
});

it('S17 ranks complete labels and printed values at narrow widths', async () => {
  const chart = mount('bar-list');
  chart.style.inlineSize = '16rem';
  await count(chart, 'ol li').toBe(3);
  const items = [...part(chart, 'plot').querySelectorAll('li')];
  expect(items.map((item) => item.textContent.trim())).toEqual([
    'Search across the documentation and examples12,840',
    'Create a support ticket9,320',
    'Render the agent workspace2,610',
  ]);
  const first = items.at(0);
  if (!first) throw new Error('Missing ranked row');
  expect(first.scrollWidth).toBeLessThanOrEqual(first.clientWidth);
  await expectAccessible(fixture);
});

it('S18 follows a ranked destination from the single plot Tab stop', async () => {
  const before = document.createElement('input');
  fixture.append(before);
  const chart = mount('bar-list');
  const target = document.createElement('div');
  target.id = 'examples';
  fixture.append(target);
  await count(chart, 'ol li').toBe(3);
  const host = page.elementLocator(chart);
  const destination = host.getByRole('link');
  await expect.element(destination).toHaveAttribute('href', '#examples');
  const followed = vi.fn();
  const selected = vi.fn();
  destination.element().addEventListener('click', followed);
  chart.addEventListener('ki-select', selected);
  const initialUrl = location.href;
  try {
    before.focus();
    await tabThroughChart();
    expect(chart.shadowRoot?.activeElement).toBe(part(chart, 'plot'));
    await tabThroughChart();
    await expectFocused(host.getByRole('button', { name: 'View data' }));
    await tabThroughChart(true);
    await userEvent.keyboard('{Home}{Enter}');
    await expect.poll(() => location.hash).toBe('#examples');
    expect(followed).toHaveBeenCalledOnce();
    expect(selected).not.toHaveBeenCalled();
  } finally {
    history.replaceState(history.state, '', initialUrl);
  }
});

it('S18 follows the bar-list Playground link to the example in its canvas', async () => {
  const canvas = document.createElement('div');
  fixture.append(canvas);
  render(Playground.render({ example: 'bar-list' }), canvas);
  const story = page.elementLocator(canvas);
  const link = story.getByRole('link', { name: 'Search across the documentation and examples' });
  const destination = story.getByRole('heading', { name: 'Link a ranked row' });
  const initialUrl = location.href;
  try {
    await link.click();
    await expect.poll(() => document.querySelector(':target')).toBe(destination.element());
  } finally {
    history.replaceState(history.state, '', initialUrl);
  }
});

it('S17 gives the bar-list Playground a finding supported by its rankings', async () => {
  const canvas = document.createElement('div');
  fixture.append(canvas);
  render(Playground.render({ example: 'bar-list' }), canvas);
  const story = page.elementLocator(canvas);
  await expect.element(story.getByRole('heading', { name: 'Most used agent tasks' })).toBeVisible();
  await expect
    .element(story.getByText('Documentation search leads with 12,840 uses.'))
    .toBeVisible();
});

it('S19 presents tracker status words in the legend, popup and table', async () => {
  const chart = mount('tracker');
  await count(chart, 'rect.cell').toBe(8);
  expect(part(chart, 'legend').textContent).toContain('Outage');
  const plot = part(chart, 'plot');
  const cell = [...plot.querySelectorAll('rect.cell')].at(5)?.getBoundingClientRect();
  if (!cell) throw new Error('Missing tracker cell');
  const { x, y } = plot.getBoundingClientRect();
  await page.elementLocator(plot).hover({
    position: { x: cell.x + cell.width / 2 - x, y: cell.y + cell.height / 2 - y },
  });
  await expect.poll(() => part(chart, 'tooltip').textContent).toBe('Search · TueOutage98.71%');
  await openTable(chart);
  expect(tableRows(chart)).toContainEqual(['Search', 'Tue', 'Outage', '98.71%']);
  await expectAccessible(fixture);
});

it('S20 repaints the highest value when the sequential token changes', async () => {
  const chart = mount('heatmap');
  await count(chart, 'rect.cell').toBe(12);
  const mark = [...part(chart, 'plot').querySelectorAll('rect.cell')].at(3);
  if (!mark) throw new Error('Missing heatmap peak');
  const before = getComputedStyle(mark).fill;
  chart.style.setProperty('--ki-chart-seq-6', 'rebeccapurple');
  await expect.poll(() => getComputedStyle(mark).fill).not.toBe(before);
  expect(getComputedStyle(mark).fill).toBe('rgb(102, 51, 153)');
});

it('S23 shows stage share and drop-off in the funnel', async () => {
  const chart = mount('funnel');
  const host = page.elementLocator(chart);
  await expect.element(host.getByText('Continue 40% · Drop-off 60%')).toBeVisible();
  await openTable(chart);
  expect(tableRows(chart)).toContainEqual(['Activated', '40', '40%', '40%', '60%']);
});

it('S24 bins the raw measurements and discloses the reference value', async () => {
  const chart = mount('histogram');
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['0–10', '1', '—'],
    ['10–20', '1', '—'],
    ['20–30', '2', '—'],
    ['Median', '—', '15'],
  ]);
});

it('S25 gives equal bar and line values the same height on one scale', async () => {
  const chart = mount('combo', {
    data: {
      rows: chartExamples.combo.data.rows.map((row) =>
        row.period === 'Tue' ? { ...row, average: 75 } : row,
      ),
    },
  });
  await count(chart, 'path.line').toBe(1);
  const plot = part(chart, 'plot');
  expect(plot.querySelectorAll('line.axis')).toHaveLength(1);
  const path = plot.querySelector<SVGPathElement>('path.line');
  if (!path) throw new Error('Missing moving average');
  const start = path.getPointAtLength(0);
  const end = path.getPointAtLength(path.getTotalLength());
  expect(start.y).toBeGreaterThanOrEqual(0);
  expect(start.y).toBeLessThan(end.y);
  const bar = plot.querySelectorAll('path.bar')[2];
  const svgRect = plot.querySelector('svg')?.getBoundingClientRect();
  expect(end.y).toBeCloseTo((bar?.getBoundingClientRect().top ?? 0) - (svgRect?.top ?? 0), 1);
  plot.focus();
  await userEvent.keyboard('{End}');
  await announcement(chart).toBe('Wed: Daily runs 30, Moving average 30');
  await userEvent.keyboard('{Home}');
  await announcement(chart).toBe('Mon: Daily runs 10, Moving average —');
});

it('S26 announces both radar scores at each spoke', async () => {
  const chart = mount('radar', {
    data: { source: 'scores' },
    resolveSource: () => [...chartExamples.radar.data.rows].reverse(),
  });
  await count(chart, 'polygon.line').toBe(2);
  part(chart, 'plot').focus();
  await userEvent.keyboard('{Home}{ArrowRight}');
  await announcement(chart).toMatch(/^Coding: (?=.*Model A 84)(?=.*Model B 83)/u);
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
  expectReadablePlotLabels(chart, 9);
  await expectAccessible(fixture);
});

function expectReadablePlotLabels(chart: HTMLKiChartElement, count: number) {
  const labels = part(chart, 'plot').querySelectorAll<SVGTextElement>(
    'svg > .plot-labels > text.chart-halo',
  );
  expect(labels).toHaveLength(count);
  for (const label of labels) {
    const stage = label.ownerSVGElement;
    if (!stage) throw new Error('Missing chart plot');
    const reading = exampleSvgTextMeasurements(stage)(label);
    expect(reading.ratio, label.textContent).toBeGreaterThanOrEqual(4.5);
  }
}

it('S26 rejects a chart label whose halo matches its ink or whose plot is covered', async () => {
  const chart = mount('radar');
  await count(chart, '.plot-labels > text').toBe(9);
  const label = part(chart, 'plot').querySelector<SVGTextElement>('.plot-labels > text');
  if (!label) throw new Error('Missing radar label');
  expect(await verifiesPaintedLabel(label, commands.captureLabelPaint)).toBe(true);
  label.style.fill = getComputedStyle(label).stroke;
  expect(await verifiesPaintedLabel(label, commands.captureLabelPaint)).toBe(false);
  label.style.removeProperty('fill');

  const cover = document.createElement('div');
  const rect = label.getBoundingClientRect();
  Object.assign(cover.style, {
    position: 'fixed',
    insetInlineStart: `${String(rect.left)}px`,
    insetBlockStart: `${String(rect.top)}px`,
    inlineSize: `${String(rect.width)}px`,
    blockSize: `${String(rect.height)}px`,
    background: getComputedStyle(label).fill,
    pointerEvents: 'none',
    zIndex: '1',
  });
  fixture.append(cover);
  expect(await verifiesPaintedLabel(label, commands.captureLabelPaint)).toBe(false);
});

it('S27 reaches source nodes, flows and destinations with the shared keyboard model', async () => {
  const chart = mount('sankey', {
    nodes: chartExamples.sankey.nodes.slice(0, 2),
    links: [{ source: 'intake', target: 'resolved', value: 100 }],
  });
  const selected = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', selected);
  await count(chart, '.flow-node').toBe(2);
  const plot = part(chart, 'plot');
  expect(plot.tabIndex).toBe(0);
  plot.focus();
  await userEvent.keyboard('{Home}');
  await announcement(chart).toBe('Intake: 100');
  await userEvent.keyboard('{ArrowRight}');
  await announcement(chart).toBe('Intake → Resolved: 100 · 100%');
  await userEvent.keyboard('{Enter}');
  expect(selected.mock.calls[0]?.[0]).toMatchObject({
    detail: { datum: { source: 'intake', target: 'resolved', value: 100 } },
  });
  await userEvent.keyboard('{ArrowRight}');
  await announcement(chart).toBe('Resolved: 100');
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
});

it('S28 discloses named Sankey flows and shares', async () => {
  const chart = mount('sankey');
  const host = page.elementLocator(chart);
  await host.getByRole('button', { name: 'View data' }).click();
  await expect.element(host.getByRole('table', { name: 'Request outcomes' })).toBeVisible();
  expect(tableRows(chart)).toEqual([
    ['Intake', 'Resolved', '75', '75%'],
    ['Intake', 'Escalated', '25', '25%'],
  ]);
  expectReadablePlotLabels(chart, 3);
  expect(
    part(chart, 'plot').querySelectorAll('svg > .plot-labels > text.chart-halo[data-target]'),
  ).toHaveLength(3);
  await expectAccessible(fixture);
});

it('S28 keeps the endpoint labels readable over an idle and active flow', async () => {
  const chart = mount('sankey', {
    nodes: chartExamples.sankey.nodes.slice(0, 2),
    links: [{ source: 'intake', target: 'resolved', value: 100 }],
  });
  await count(chart, '.plot-labels > text').toBe(2);
  const plot = part(chart, 'plot');
  const verify = async () => {
    for (const label of plot.querySelectorAll<SVGTextElement>('.plot-labels > text')) {
      expect(await verifiesPaintedLabel(label, commands.captureLabelPaint), label.textContent).toBe(
        true,
      );
    }
  };
  await verify();
  plot.focus();
  await userEvent.keyboard('{Home}{ArrowRight}');
  await count(chart, '.flow.flow-active').toBe(1);
  await verify();
});

it('S30 repaints histogram marks from the categorical chart token', async () => {
  const chart = mount('histogram');
  await count(chart, 'path.bar').toBe(3);
  const mark = part(chart, 'plot').querySelector('path.bar');
  if (!mark) throw new Error('Missing histogram bin');
  await media.emulateReducedMotion('reduce');
  try {
    const before = getComputedStyle(mark).fill;
    chart.style.setProperty('--ki-chart-1', 'rgb(48, 65, 120)');
    await expect.poll(() => getComputedStyle(mark).fill).not.toBe(before);
    expect(getComputedStyle(mark).fill).toBe('rgb(48, 65, 120)');
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S31 shows the finding and empty state when radar scores are incomplete', async () => {
  const chart = mount('radar', { data: { rows: chartExamples.radar.data.rows.slice(1) } });
  await expect.element(page.elementLocator(chart).getByText('No data to display')).toBeVisible();
  expect(part(chart, 'description').textContent).toBe(chartExamples.radar.description);
  expect(part(chart, 'plot').tabIndex).toBe(-1);
});

it('shows and selects the last populated histogram bin at a 320px width', async () => {
  const chart = mount('histogram', {
    data: { rows: [{ ms: 1 }] },
    binWidth: 0.333,
    domain: [0, 1],
    markers: [],
  });
  chart.style.inlineSize = '320px';
  const selected = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', selected);
  await count(chart, 'path.bar').toBe(4);
  const mark = part(chart, 'plot').querySelectorAll('path.bar')[3];
  if (!mark) throw new Error('Missing final bin');
  expect(mark.getBoundingClientRect().width).toBeGreaterThan(0.9);
  const target = part(chart, 'plot').querySelector('rect[data-target="3"]');
  if (!target) throw new Error('Missing final bin pointer target');
  await page.elementLocator(target).click();
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { datum: { count: 1 } } });
});

it('discloses distinct large histogram boundaries in the table and on the keyboard', async () => {
  const chart = mount('histogram', {
    data: { rows: [{ ms: 1000000 }, { ms: 1000002 }] },
    binWidth: 1,
    domain: [1000000, 1000002],
    markers: [],
  });
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['1,000,000–1,000,001', '1'],
    ['1,000,001–1,000,002', '1'],
  ]);
  part(chart, 'plot').focus();
  await userEvent.keyboard('{End}');
  await announcement(chart).toBe('1,000,001–1,000,002: 1');
});

it('selects the wide visible Sankey band where a narrow neighbor has an enlarged pointer target', async () => {
  const chart = mount('sankey', {
    links: chartExamples.sankey.links.map((link, index) => ({
      ...link,
      value: index === 0 ? 99 : 1,
    })),
    highlight: '',
  });
  const selected = vi.fn<(event: Event) => void>();
  chart.addEventListener('ki-select', selected);
  await count(chart, '.flow').toBe(2);
  const plot = part(chart, 'plot');
  const narrow = plot.querySelectorAll<SVGPathElement>('.flow-hit')[1];
  const wide = plot.querySelector<SVGPathElement>('.flow');
  if (!narrow || !wide) throw new Error('Missing flows');
  const mid = narrow.getPointAtLength(narrow.getTotalLength() / 2);
  // The destination lanes introduce a gap between the bands. Locate an
  // actual overlap so a click in that gap cannot satisfy the fixture.
  const overlap = Array.from({ length: 12 }, (_, index) => new DOMPoint(mid.x, mid.y - index)).find(
    (point) => narrow.isPointInStroke(point) && wide.isPointInFill(point),
  );
  if (!overlap) throw new Error('The narrow hit area must overlap the wide band');
  const matrix = narrow.getScreenCTM();
  if (!matrix) throw new Error('Missing screen transform');
  const client = overlap.matrixTransform(matrix);
  const rect = plot.getBoundingClientRect();
  await page
    .elementLocator(plot)
    .click({ position: { x: client.x - rect.left, y: client.y - rect.top } });
  expect(selected.mock.calls[0]?.[0]).toMatchObject({ detail: { datum: { value: 99 } } });
});

it('announces an isolated Sankey node and accounts for new inflow downstream', async () => {
  const before = document.createElement('input');
  fixture.append(before);
  const chart = mount('sankey', {
    nodes: [
      { id: 'a', label: 'Intake', column: 0 },
      { id: 'b', label: 'Joined', column: 1 },
      { id: 'c', label: 'Resolved', column: 2 },
      { id: 'd', label: 'Isolated', column: 3 },
    ],
    links: [
      { source: 'a', target: 'b', value: 100 },
      { source: 'b', target: 'c', value: 200 },
    ],
  });
  // Narrower than four columns can be drawn, so the plot scrolls.
  chart.style.inlineSize = '18rem';
  await count(chart, '.scroller.overflowing').toBe(1);
  await openTable(chart);
  expect(tableRows(chart)).toContainEqual(['Joined', 'Resolved', '200', '100%']);
  before.focus();
  await tabThroughChart();
  expect(chart.shadowRoot?.activeElement).toBe(part(chart, 'plot').querySelector('.scroller'));
  await userEvent.keyboard('{End}');
  await announcement(chart).toBe('Isolated: 0');
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  await announcement(chart).toBe('Joined → Resolved: 200 · 100%');
});

it('keeps Sankey boundaries and a route highlight visible without color', async (context) => {
  fixture.setAttribute('data-ki-theme', 'onmars');
  fixture.setAttribute('data-ki-color-scheme', 'light');
  const chart = mount('sankey', { highlight: 'Escalated' });
  await count(chart, '.flow').toBe(2);
  const plot = part(chart, 'plot');
  const neutral = plot.querySelector('.flow:not(.flow-highlight)');
  if (!neutral) throw new Error('Missing neutral flow');
  const { fill, fillOpacity, stroke } = getComputedStyle(neutral);
  const bg = parseColor(getComputedStyle(part(chart, 'card')).backgroundColor);
  const blended = over({ ...parseColor(fill), a: Number(fillOpacity) }, bg);
  expect(contrast(parseColor(stroke), blended)).toBeGreaterThanOrEqual(3);
  try {
    await media.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    const route = plot.querySelector('.flow-route');
    if (!route) throw new Error('Missing highlight pattern');
    expect(getComputedStyle(route).strokeDasharray).not.toBe('none');
    expect(getComputedStyle(route).stroke).not.toBe('none');
  } finally {
    await media.emulateForcedColors(null);
  }
});

it('retains the row summary in the keyboard reading and dense matrix fallback', async () => {
  const chart = mount('tracker');
  await count(chart, 'rect.cell').toBe(8);
  part(chart, 'plot').focus();
  await userEvent.keyboard('{End}');
  await announcement(chart).toContain('98.71%');

  chart.data = {
    rows: Array.from({ length: 65 }, (_, index) => ({
      period: String(index),
      team: String(index),
      state: 'ok',
      summary: '99.9%',
    })),
  };
  await expect.element(page.elementLocator(chart).getByText(chart.denseLabel)).toBeVisible();
  await openTable(chart);
  expect(tableRows(chart)).toContainEqual(['0', '0', 'Operational', '99.9%']);
});

it('preserves exact heatmap endpoints and readings unless the author rounds them', async () => {
  const chart = mount('heatmap', {
    data: {
      rows: [
        { period: 'Mon', team: 'API', value: 0.0001 },
        { period: 'Tue', team: 'API', value: 0.0004 },
      ],
    },
  });
  await count(chart, 'rect.cell').toBe(2);
  expect(part(chart, 'legend').textContent).toContain('0.0001');
  expect(part(chart, 'legend').textContent).toContain('0.0004');
  await openTable(chart);
  expect(tableRows(chart)).toEqual([
    ['API', 'Mon', '0.0001'],
    ['API', 'Tue', '0.0004'],
  ]);
  chart.color = { field: 'value', type: 'quantitative', format: { maximumFractionDigits: 2 } };
  await expect
    .poll(() => tableRows(chart))
    .toEqual([
      ['API', 'Mon', '0'],
      ['API', 'Tue', '0'],
    ]);
});

it('resizes matrix hit areas after touch density changes', async () => {
  const chart = mount('tracker', {
    data: {
      rows: Array.from({ length: 12 }, (_, index) => ({
        period: String(index),
        team: 'API',
        state: 'ok',
      })),
    },
  });
  chart.style.inlineSize = '18rem';
  await count(chart, 'rect.cell').toBe(12);
  fixture.setAttribute('data-ki-density', 'touch');
  try {
    const plot = part(chart, 'plot');
    const cell = plot.querySelector('rect.cell');
    if (!cell) throw new Error('Missing tracker cell');
    await expect.poll(() => cell.getBoundingClientRect().width).toBeGreaterThanOrEqual(42);
    await expect.poll(() => cell.getBoundingClientRect().height).toBeGreaterThanOrEqual(42);
    const { x, y } = plot.getBoundingClientRect();
    const box = cell.getBoundingClientRect();
    await page.elementLocator(plot).hover({ position: { x: box.x + 40 - x, y: box.y + 40 - y } });
    await expect.poll(() => part(chart, 'tooltip').textContent).toContain('API · 0');
  } finally {
    fixture.removeAttribute('data-ki-density');
  }
});

it.each([
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
])(
  'keeps matrix boundaries and highlighted ranking links readable in %s %s',
  async (theme, scheme) => {
    fixture.setAttribute('data-ki-theme', theme);
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const heat = mount('heatmap');
    const ranking = mount('bar-list');
    await count(heat, 'rect.cell').toBe(12);
    await count(ranking, 'li a').toBe(1);
    await media.emulateReducedMotion('reduce');
    try {
      for (const mode of ['standard', 'more']) {
        fixture.setAttribute('data-ki-contrast', mode);
        const chartSurface = getComputedStyle(part(heat, 'card')).backgroundColor;
        const cells = [...part(heat, 'plot').querySelectorAll('rect.cell')];
        const minMarkRatio = Math.min(
          ...cells.map((cell) => {
            const { fill, stroke } = getComputedStyle(cell);
            return Math.max(paintRatio(fill, chartSurface), paintRatio(stroke, chartSurface));
          }),
        );
        expect(minMarkRatio).toBeGreaterThanOrEqual(3);
        const empty = part(heat, 'plot').querySelector('.cell-empty');
        const pattern = empty?.querySelector('path');
        const base = empty?.querySelector('rect');
        if (!pattern || !base) throw new Error('Missing no-data pattern');
        expect(
          paintRatio(getComputedStyle(pattern).stroke, getComputedStyle(base).fill),
        ).toBeGreaterThanOrEqual(3);

        const link = page.elementLocator(ranking).getByRole('link').element();
        const fill = link.parentElement?.querySelector('.ranked-fill');
        if (!fill) throw new Error('Missing ranked fill');
        expect(fill.getBoundingClientRect().top).toBeGreaterThanOrEqual(
          link.getBoundingClientRect().bottom,
        );
        const surface = getComputedStyle(part(ranking, 'card')).backgroundColor;
        expect(paintRatio(getComputedStyle(link).color, surface)).toBeGreaterThanOrEqual(4.5);
        expect(paintRatio(getComputedStyle(fill).backgroundColor, surface)).toBeGreaterThanOrEqual(
          3,
        );
      }
    } finally {
      fixture.removeAttribute('data-ki-contrast');
      await media.emulateReducedMotion(null);
    }
  },
);

it('keeps heatmap steps, empty cells and tracker states distinct in forced colors', async (context) => {
  const heatmap = mount('heatmap');
  const tracker = mount('tracker');
  await count(heatmap, 'rect.cell').toBe(12);
  await count(tracker, 'rect.cell').toBe(8);
  try {
    await media.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    const heat = part(heatmap, 'plot');
    const steps = [...heat.querySelectorAll('.cell-step')].filter(
      (mark) => getComputedStyle(mark).display !== 'none',
    );
    expect(new Set(steps.map((mark) => mark.textContent)).size).toBeGreaterThan(1);
    expect(heat.querySelector('.cell-empty path')).not.toBeNull();
    const statuses = [...part(tracker, 'plot').querySelectorAll('.cell-status')];
    expect(new Set(statuses.map((mark) => mark.textContent)).size).toBe(3);
    expect(statuses.every((mark) => getComputedStyle(mark).display !== 'none')).toBe(true);
  } finally {
    await media.emulateForcedColors(null);
  }
});

it.each([
  ['donut', 'svg', 0.52, 0.12],
  ['funnel', '.bar', 0.5, 0.5],
  ['heatmap', 'rect.cell', 0.5, 0.5],
  ['line', 'path.line', 0.6, 0.4],
  ['radar', 'polygon', 0.5, 0.5],
  ['scatter', 'circle.marker', 0.5, 0.5],
  ['tracker', 'rect.cell', 0.5, 0.5],
] as const)(
  'S4 selects the hovered %s datum after its tooltip opens',
  async (example, selector, relativeX, relativeY) => {
    const chart = mount(example);
    const selected = vi.fn();
    chart.addEventListener('ki-select', selected);
    await expect.poll(() => chart.shadowRoot?.querySelector(selector)).toBeTruthy();
    const plot = part(chart, 'plot');
    const mark = plot.querySelector(selector);
    if (!mark) throw new Error('Missing mark');
    const box = mark.getBoundingClientRect();
    const bounds = plot.getBoundingClientRect();
    const position = {
      x: box.left + box.width * relativeX - bounds.left,
      y: box.top + box.height * relativeY - bounds.top,
    };
    const locator = page.elementLocator(plot);
    await locator.hover({ position });
    await count(chart, '[part="tooltip"]').toBe(1);
    await locator.click({ position });
    expect(selected).toHaveBeenCalledOnce();
  },
);

it('S4 dismisses a ranking pointer tooltip while focus is outside the chart', async () => {
  const before = document.createElement('input');
  fixture.append(before);
  const chart = mount('bar-list');
  await count(chart, '.ranked-row').toBe(3);
  before.focus();
  const row = part(chart, 'plot').querySelector('.ranked-row');
  if (!row) throw new Error('Missing ranked row');
  await page.elementLocator(row).hover();
  await count(chart, '[part="tooltip"]').toBe(1);
  await userEvent.keyboard('{Escape}');
  await count(chart, '[part="tooltip"]').toBe(0);
  expect(document.activeElement).toBe(before);
});

it.each(['funnel', 'sankey', 'scatter'] as const)(
  'S9 keeps %s labels inside the SVG after inherited direction changes',
  async (example) => {
    const parent = document.createElement('div');
    parent.style.inlineSize = '320px';
    fixture.append(parent);
    const chart = mount(example);
    parent.append(chart);
    await expect
      .poll(() => chart.shadowRoot?.querySelectorAll('svg text').length ?? 0)
      .toBeGreaterThan(0);
    const svg = part(chart, 'plot').querySelector('svg');
    if (!svg) throw new Error('Missing chart SVG');
    const fits = () => {
      const { left, right } = svg.getBoundingClientRect();
      return [...svg.querySelectorAll('text')].every((label) => {
        const matrix = label.getScreenCTM();
        if (!matrix) return false;
        // The text box can include extra font padding at the viewport edge.
        // Check the actual character extents with the same pixel tolerance.
        for (const box of svgCharacterBoxes(label)) {
          for (const x of [box.x, box.x + box.width]) {
            const edge = new DOMPoint(x, box.y).matrixTransform(matrix).x;
            if (edge < left - 1 || edge > right + 1) return false;
          }
        }
        return true;
      });
    };
    const x = () => svg.querySelector('text')?.getAttribute('x');
    const before = x();
    parent.dir = 'rtl';
    await expect.poll(() => svg.getAttribute('direction')).toBe('rtl');
    await expect.poll(x).not.toBe(before);
    expect(fits()).toBe(true);
    parent.dir = 'ltr';
    await expect.poll(x).toBe(before);
    expect(fits()).toBe(true);
  },
);

it.each(['heatmap', 'funnel', 'histogram', 'sankey', 'tracker'] as const)(
  'S13 gives a scrolling %s plot a named focus stop with an inset ring',
  async (type) => {
    const before = document.createElement('input');
    fixture.append(before);
    const chart = mount(type);
    chart.style.inlineSize = '220px';
    chart.setAttribute('data-ki-density', 'touch');
    if (type === 'tracker') {
      chart.data = {
        rows: Array.from({ length: 10 }, (_, index) => ({
          period: String(index),
          team: 'API',
          state: 'ok',
        })),
      };
    }
    await count(chart, '.scroller.overflowing').toBe(1);
    const group = page.elementLocator(chart).getByRole('group', { name: chart.heading });
    before.focus();
    await tabThroughChart();
    expect(chart.shadowRoot?.activeElement).toBe(group.element());
    expectFocusRing(group.element(), { inset: true });
    await userEvent.keyboard('{End}');
    await expect
      .poll(() => chart.shadowRoot?.querySelector('[aria-live]')?.textContent.length ?? 0)
      .toBeGreaterThan(0);
  },
);

it('S32 restores the configured count when bin-width is removed', async () => {
  const chart = mount('histogram', { bins: 2 });
  chart.setAttribute('bin-width', '10');
  await count(chart, 'path.bar').toBe(3);
  chart.removeAttribute('bin-width');
  await count(chart, 'path.bar').toBe(2);
});

it('S6 paints the chart card, text and disclosure from the design tokens', async () => {
  const chart = mount('bar');
  await count(chart, '.tick').toBeGreaterThan(0);
  expectCardSurface(part(chart, 'card'));
  const description = part(chart, 'description');
  expect(getComputedStyle(description).fontSize).toBe('13px');
  expectTextWeight(description, 'body');
  const tick = part(chart, 'plot').querySelector('.tick');
  if (!tick) throw new Error('Missing axis tick');
  expect(getComputedStyle(tick).fontSize).toBe('11px');
  expectTextWeight(tick, 'body');
  const disclosure = page.elementLocator(chart).getByRole('button', { name: 'View data' });
  expect(disclosure.element().getBoundingClientRect().height).toBe(24);
  expect(getComputedStyle(disclosure.element()).borderRadius).toBe('6px');
  part(chart, 'plot').focus();
  await tabThroughChart();
  await expect
    .poll(() => {
      expectFocusRing(disclosure.element());
      return true;
    })
    .toBe(true);
});

it('S1 wraps narrow horizontal labels and draws no vertical gridlines', async () => {
  const chart = mount('horizontal', {
    data: {
      rows: [
        { period: 'Search across all the documentation and examples', team: 'API', value: 42 },
      ],
    },
  });
  chart.style.inlineSize = '320px';
  await count(chart, 'path.bar').toBe(1);
  const plot = part(chart, 'plot');
  const svg = plot.querySelector('svg');
  if (!svg) throw new Error('Missing chart SVG');
  const labels = [...svg.querySelectorAll('text[text-anchor="end"]')];
  expect(labels.length).toBeGreaterThan(1);
  expect(
    labels
      .map((label) => label.textContent)
      .join('')
      .replace(/\s/gu, ''),
  ).toBe('Searchacrossallthedocumentationandexamples');
  expect(
    labels.every((label) => label.getBoundingClientRect().left >= svg.getBoundingClientRect().left),
  ).toBe(true);
  expect(
    [...svg.querySelectorAll('.grid')].every(
      (line) =>
        line.getAttribute('y1') === line.getAttribute('y2') ||
        getComputedStyle(line).opacity === '0',
    ),
  ).toBe(true);
});

it.each(['ltr', 'rtl'] as const)('S9 fits %s trend labels at 320px', async (dir) => {
  const chart = mount('line', {
    data: {
      rows: ['Mon', 'Tue', 'Wed', 'Thu'].flatMap((period, index) => [
        { period, team: 'Production', value: 10 + index },
        { period, team: 'Staging', value: index },
      ]),
    },
  });
  chart.dir = dir;
  chart.style.inlineSize = '320px';
  await count(chart, 'text.direct').toBe(2);
  const svg = part(chart, 'plot').querySelector('svg');
  if (!svg) throw new Error('Missing chart SVG');
  for (const label of svg.querySelectorAll('text.direct')) {
    expect(label.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      svg.getBoundingClientRect().left,
    );
    expect(label.getBoundingClientRect().right).toBeLessThanOrEqual(
      svg.getBoundingClientRect().right,
    );
  }
});

it('S25 follows the active combo band with a crosshair', async () => {
  const chart = mount('combo');
  await count(chart, 'path.line').toBe(1);
  part(chart, 'plot').focus();
  await userEvent.keyboard('{End}');
  await count(chart, 'line.crosshair').toBe(1);
});

it.each(['bar', 'combo', 'histogram'] as const)(
  'S13 gives a dense %s plot non-overlapping 44px bands in touch density',
  async (example) => {
    const chart = mount(example);
    chart.style.inlineSize = '210px';
    await expect
      .poll(() => part(chart, 'plot').querySelectorAll('path.bar').length)
      .toBeGreaterThan(0);
    chart.setAttribute('data-ki-density', 'touch');
    await count(chart, '.scroller.overflowing').toBe(1);
    const svg = part(chart, 'plot').querySelector('svg');
    if (!svg) throw new Error('Missing chart SVG');
    const bands = example === 'bar' ? 4 : 3;
    expect(svg.getBoundingClientRect().width).toBeGreaterThanOrEqual(bands * 44);
  },
);

it.each([
  ['light', 'rgb(138, 132, 124)', 'rgb(188, 76, 38)'],
  ['dark', 'rgb(125, 119, 111)', 'rgb(221, 111, 72)'],
] as const)(
  'S17 S21 S23 paints neutral marks and restores all series ink in %s',
  async (scheme, neutral, primary) => {
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const ranked = mount('bar-list');
    const funnel = mount('funnel');
    ranked.setAttribute('highlight', chartExamples['bar-list'].highlight);
    funnel.setAttribute('highlight', chartExamples.funnel.highlight);
    const donut = mount('donut', {
      data: {
        rows: Array.from({ length: 10 }, (_, index) => ({
          team: String(index),
          value: 10 + index,
        })),
      },
    });
    const spark = document.createElement('ki-sparkline');
    spark.label = 'Neutral trend';
    spark.tone = 'neutral';
    spark.values = [1, 3, 2];
    fixture.append(spark);

    const rgb = (color: string) => {
      const { r, g, b } = parseColor(color);
      return [r, g, b].map(Math.round);
    };
    const fills = (
      chart: HTMLKiChartElement,
      selector: string,
      property: 'backgroundColor' | 'fill',
    ) =>
      [...part(chart, 'plot').querySelectorAll(selector)].map((mark) =>
        rgb(getComputedStyle(mark)[property]),
      );
    await count(ranked, '.highlighted .ranked-fill').toBe(1);
    await count(funnel, '.bar').toBe(3);
    await expect
      .poll(() => donut.shadowRoot?.querySelector('[part="legend"]')?.textContent)
      .toContain('Other');
    const other = [...part(donut, 'plot').querySelectorAll('.slice')].at(-1);
    await expect.poll(() => spark.shadowRoot?.querySelector('path.line')).not.toBeNull();
    const line = spark.shadowRoot?.querySelector('path.line');
    if (!other || !line) throw new Error('Missing neutral marks');
    expect(rgb(getComputedStyle(other).fill)).toEqual(rgb(neutral));
    expect(rgb(getComputedStyle(line).stroke)).toEqual(rgb(neutral));
    expect(fills(ranked, '.ranked-fill', 'backgroundColor')).toEqual([
      rgb(primary),
      rgb(neutral),
      rgb(neutral),
    ]);
    expect(fills(funnel, '.bar', 'fill')).toEqual([rgb(neutral), rgb(primary), rgb(neutral)]);
    const mutedFill = part(ranked, 'plot').querySelector(
      '.ranked-row:not(.highlighted) .ranked-fill',
    );
    const shell = ranked.shadowRoot?.querySelector('[part="card"]');
    if (!mutedFill || !shell) throw new Error('Missing ranking surface');
    const computed = getComputedStyle(mutedFill);
    expect(
      paintRatio(
        computed.backgroundColor,
        getComputedStyle(shell).backgroundColor,
        Number(computed.opacity),
      ),
    ).toBeGreaterThanOrEqual(3);

    ranked.removeAttribute('highlight');
    funnel.removeAttribute('highlight');
    await expect
      .poll(() => fills(ranked, '.ranked-fill', 'backgroundColor'))
      .toEqual(Array(3).fill(rgb(primary)));
    await expect.poll(() => fills(funnel, '.bar', 'fill')).toEqual(Array(3).fill(rgb(primary)));
  },
);

it.each(['light', 'dark'] as const)(
  'S17 S21 uses the first series for unhighlighted Material 3 rankings in %s',
  async (scheme) => {
    fixture.setAttribute('data-ki-theme', 'material3');
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const neutralInk = 'rgb(82, 96, 116)';
    const seriesInk = 'rgb(162, 65, 32)';
    fixture.style.setProperty('--ki-chart-neutral', neutralInk);
    fixture.style.setProperty('--ki-chart-1', seriesInk);
    try {
      const chart = mount('bar-list');
      Object.assign(chart, { highlight: undefined });
      const fills = () =>
        [...part(chart, 'plot').querySelectorAll('.ranked-fill')].map(
          (mark) => getComputedStyle(mark).backgroundColor,
        );
      const series = [seriesInk, seriesInk, seriesInk];
      await count(chart, '.ranked-fill').toBe(3);
      expect(fills()).toEqual(series);
      chart.setAttribute('highlight', chartExamples['bar-list'].highlight);
      await expect.poll(fills).toEqual([seriesInk, neutralInk, neutralInk]);
      chart.removeAttribute('highlight');
      await expect.poll(fills).toEqual(series);
    } finally {
      fixture.style.removeProperty('--ki-chart-neutral');
      fixture.style.removeProperty('--ki-chart-1');
    }
  },
);

it('S34 paints compact ranked values over the filled bars and opens the data table', async () => {
  const chart = mount('bar-list', { compact: true });
  await count(chart, '.ranked-fill').toBe(3);
  const plot = part(chart, 'plot');
  const row = plot.querySelector('.ranked-row');
  const fill = row?.querySelector('.ranked-fill');
  const label = row?.querySelector('.ranked-label, a');
  if (!row || !fill || !label) throw new Error('Missing ranked content');
  expect(fill.getBoundingClientRect().height).toBeCloseTo(row.getBoundingClientRect().height);
  expect(fill.getBoundingClientRect().top).toBeCloseTo(row.getBoundingClientRect().top);
  expect(Number(getComputedStyle(fill).opacity)).toBeGreaterThan(0);
  expect(Number(getComputedStyle(fill).opacity)).toBeLessThan(0.5);
  const button = page.elementLocator(chart).getByRole('button', { name: 'View data' });
  await expect.element(button).toBeVisible();
  const icon = button.element().querySelector('ki-icon');
  expect(icon?.name).toBe('table');
  await expect
    .poll(() => icon?.shadowRoot?.querySelector('svg')?.children.length)
    .toBeGreaterThan(0);
  expect(button.element().getBoundingClientRect().right).toBeCloseTo(
    plot.getBoundingClientRect().right,
  );
  await openTable(chart);
});

it.each(['bar', 'line', 'area'] as const)(
  'S35 compacts the %s plot and keeps accessible readings',
  async (type) => {
    const chart = mount(type, { compact: true });
    await expect.element(page.getByRole('heading', { name: 'Agent runs' })).toBeVisible();
    await expect.element(page.getByText('Thursday had the most runs.')).toBeVisible();
    await expect
      .poll(() => part(chart, 'plot').querySelector('svg')?.getBoundingClientRect().height)
      .toBe(150);
    const button = page.elementLocator(chart).getByRole('button', { name: 'View data' });
    await expect.element(button).toBeVisible();
    expect(button.element().getBoundingClientRect().right).toBeCloseTo(
      part(chart, 'plot').getBoundingClientRect().right,
    );
    await openTable(chart);
  },
);

/** The drawn texts that cross an edge of the plot's frame or need it scrolled. */
async function cutTexts(chart: HTMLKiChartElement): Promise<string[]> {
  await expect
    .poll(() => chart.shadowRoot?.querySelectorAll('svg text').length ?? 0)
    .toBeGreaterThan(0);
  // The drawing follows the measured width on a later frame.
  await new Promise((resolve) => setTimeout(resolve, 100));
  const scroller = chart.shadowRoot?.querySelector('.scroller');
  if (!scroller) throw new Error('The chart has no plot');
  const frame = scroller.getBoundingClientRect();
  return [...scroller.querySelectorAll('svg text')]
    .filter((text) => {
      const box = text.getBoundingClientRect();
      return box.left < frame.left - 0.5 || box.right > frame.right + 0.5;
    })
    .map((text) => {
      const box = text.getBoundingClientRect();
      return `${text.textContent} ${String(box.left - frame.left)}..${String(box.right - frame.left)} of ${String(frame.width)} x=${String(text.getAttribute('x'))} ${String(text.getAttribute('text-anchor'))}`;
    });
}

const days = ['2026-01-10', '2026-03-12', '2026-05-14', '2026-07-16', '2026-09-18', '2026-11-20'];

it.each(
  (['line', 'area'] as const).flatMap((type) =>
    (['en', 'es'] as const).flatMap((lang) =>
      [280, 360, 800].flatMap((width) =>
        (['ltr', 'rtl'] as const).map((dir) => [type, lang, width, dir] as const),
      ),
    ),
  ),
)(
  'S36: a %s chart in %s at %ipx %s paints its date labels whole',
  async (type, lang, width, dir) => {
    fixture.style.inlineSize = `${String(width)}px`;
    const chart = mount(type, {
      lang,
      dir,
      data: { rows: days.map((day, index) => ({ day, runs: 40 + index * 9 })) },
      x: { field: 'day', type: 'temporal' },
      y: { field: 'runs', type: 'quantitative' },
    });

    expect(await cutTexts(chart)).toEqual([]);
    fixture.style.inlineSize = '';
  },
);

it.each(
  (['funnel', 'sankey'] as const).flatMap((type) =>
    (['en', 'es'] as const).flatMap((lang) =>
      [280, 340].flatMap((width) =>
        (['ltr', 'rtl'] as const).map((dir) => [type, lang, width, dir] as const),
      ),
    ),
  ),
)('S37: a %s in %s fits a %ipx card read %s', async (type, lang, width, dir) => {
  fixture.style.inlineSize = `${String(width)}px`;
  const chart = mount(
    type,
    type === 'funnel'
      ? {
          lang,
          dir,
          data: {
            rows: [
              { stage: 'Visits', value: 12480 },
              { stage: 'Activated', value: 4992 },
              { stage: 'Retained', value: 3120 },
            ],
          },
        }
      : { lang, dir },
  );

  expect(await cutTexts(chart)).toEqual([]);
  expect(chart.shadowRoot?.querySelector('.scroller.overflowing')).toBeNull();
  fixture.style.inlineSize = '';
});

it.each([
  ['en', '997 · >99%', '2 · <1%', '1 · <1%'],
  ['es', '997 · >99 %', '2 · <1 %', '1 · <1 %'],
])('S38: a %s donut shows no part as all or as nothing', async (lang, ...values) => {
  const chart = mount('donut', {
    lang,
    data: {
      rows: [
        { team: 'A', runs: 997 },
        { team: 'B', runs: 2 },
        { team: 'C', runs: 1 },
      ],
    },
    x: { field: 'team', type: 'ordinal' },
    y: { field: 'runs', type: 'quantitative' },
  });

  await expect
    .poll(() =>
      [...(chart.shadowRoot?.querySelectorAll('[part="legend"] li') ?? [])].map((item) =>
        item.textContent.replace(/\u00a0/gu, ' '),
      ),
    )
    .toEqual(values.map((value): unknown => expect.stringContaining(value)));
});
