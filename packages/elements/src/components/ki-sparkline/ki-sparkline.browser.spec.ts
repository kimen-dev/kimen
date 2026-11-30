// @spec:181-ki-sparkline
import tokens from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as defineSparkline } from '../../../dist/components/ki-sparkline.js';
import { defineCustomElement as defineStat } from '../../../dist/components/ki-stat.js';

const fixture = document.createElement('main');
const style = document.createElement('style');
const label = 'Runs, last seven days';

function mount(values = '1,4,3,7') {
  fixture.innerHTML = `<ki-stat label="Runs" value="7"><ki-sparkline slot="chart" label="${label}" values="${values}" area></ki-sparkline></ki-stat>`;
  const trend = fixture.querySelector('ki-sparkline');
  if (!trend) throw new Error('No sparkline fixture');
  return trend;
}

beforeAll(() => {
  defineStat();
  defineSparkline();
  style.textContent = tokens;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  fixture.removeAttribute('style');
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

it('S1 displays an endpoint and optional area beside the stat', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const line = trend.shadowRoot?.querySelector<SVGPathElement>('path.line');
  expect(line?.getAttribute('d')).toMatch(/^M[\d.,]+(?:L[\d.,]+){3}$/);
  const end = line?.getPointAtLength(line.getTotalLength());
  const dot = trend.shadowRoot?.querySelector('circle');
  expect(end?.x).toBeCloseTo(dot?.cx.baseVal.value ?? -1, 1);
  expect(end?.y).toBeCloseTo(dot?.cy.baseVal.value ?? -1, 1);
  expect(trend.shadowRoot?.querySelector('path.area')).not.toBeNull();
  expect(fixture.querySelector('ki-stat')?.shadowRoot?.textContent).toContain('7');
});

it('S2 redraws after the host replaces the value array', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const line = () => trend.shadowRoot?.querySelector<SVGPathElement>('path.line');
  const before = line()?.getAttribute('d');
  expect(before).toMatch(/^M.+L/);
  trend.values = [7, 5, 6, 2];
  await expect.poll(() => line()?.getAttribute('d')).toMatch(/^M[\d.,]+(?:L[\d.,]+){3}$/);
  await expect.poll(() => line()?.getAttribute('d')).not.toBe(before);
  const path = line();
  expect(path?.getPointAtLength(0).y ?? Infinity).toBeLessThan(
    path?.getPointAtLength(path.getTotalLength()).y ?? 0,
  );
});

it('S3 exposes a named image without adding an interactive element and passes axe', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  expect(trend.tabIndex).toBe(-1);
  expect(trend.shadowRoot?.querySelector('[tabindex]')).toBeNull();
  await expectAccessible(fixture);
});

it('S4 omits the image with fewer than two observations', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  trend.values = '8,,NaN';
  await expect.element(page.getByRole('img', { name: label })).not.toBeInTheDocument();
});

it('S5 resizes a fluid sparkline to fit the stat', async () => {
  const trend = mount();
  const width = () => trend.getBoundingClientRect().width;
  const viewBoxWidth = () => trend.shadowRoot?.querySelector('svg')?.viewBox.baseVal.width;
  fixture.style.inlineSize = '300px';
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  await expect.poll(viewBoxWidth).toBeCloseTo(width(), 1);
  const before = width();
  fixture.style.inlineSize = '200px';
  expect(width()).toBeLessThan(before);
  await expect.poll(viewBoxWidth).toBeCloseTo(width(), 1);
  const svg = trend.shadowRoot?.querySelector('svg');
  const slot = fixture.querySelector('ki-stat')?.shadowRoot?.querySelector('slot[name="chart"]');
  const container = slot?.parentElement;
  if (!container || !svg) throw new Error('The trend is outside the chart slot');
  const box = container.getBoundingClientRect();
  const image = svg.getBoundingClientRect();
  const style = getComputedStyle(container);
  const left =
    box.left + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.paddingLeft);
  const right =
    box.right - Number.parseFloat(style.borderRightWidth) - Number.parseFloat(style.paddingRight);
  expect(image.width).toBeGreaterThan(0);
  expect(image.left).toBeCloseTo(left, 1);
  expect(image.right).toBeCloseTo(right, 1);
  expect(svg.viewBox.baseVal.width).toBeCloseTo(image.width, 1);
});

it('S6 takes the dark step of the neutral series ink', async () => {
  const trend = mount();
  trend.tone = 'neutral';
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const line = trend.shadowRoot?.querySelector('.line');
  if (!line) throw new Error('Trend did not render');
  const media = commands as unknown as {
    emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
  };
  const neutral = document.createElement('span');
  neutral.style.color = 'var(--ki-chart-neutral)';
  fixture.append(neutral);
  await media.emulateReducedMotion('reduce');
  try {
    fixture.setAttribute('data-ki-color-scheme', 'light');
    const before = getComputedStyle(neutral).color;
    expect(getComputedStyle(line).stroke).toBe(before);
    fixture.setAttribute('data-ki-color-scheme', 'dark');
    const after = getComputedStyle(neutral).color;
    expect(after).not.toBe(before);
    await expect.poll(() => getComputedStyle(line).stroke).toBe(after);
  } finally {
    fixture.removeAttribute('data-ki-color-scheme');
    await media.emulateReducedMotion(null);
  }
});
