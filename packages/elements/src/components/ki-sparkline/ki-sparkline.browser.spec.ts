// @spec:181-ki-sparkline
import tokens from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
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
  expect(trend.shadowRoot?.querySelector('circle')).not.toBeNull();
  expect(trend.shadowRoot?.querySelector('path.area')).not.toBeNull();
  expect(fixture.querySelector('ki-stat')?.shadowRoot?.textContent).toContain('7');
});

it('S2 redraws after the host replaces the value array', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const line = () => trend.shadowRoot?.querySelector('.line')?.getAttribute('d');
  const before = line();
  trend.values = [7, 5, 6, 2];
  await expect.poll(line).not.toBe(before);
});

it('S3 exposes a named image without adding an interactive element and passes axe', async () => {
  const trend = mount();
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  expect(trend.tabIndex).toBe(-1);
  expect(trend.shadowRoot?.querySelector('[tabindex]')).toBeNull();
  await expectAccessible(fixture);
});

it('S4 omits the image with fewer than two observations', async () => {
  const trend = mount('8,,NaN');
  await expect.poll(() => Boolean(trend.shadowRoot)).toBe(true);
  await expect.element(page.getByRole('img', { name: label })).not.toBeInTheDocument();
});

it('S5 resizes a fluid sparkline to fit the stat', async () => {
  const trend = mount();
  fixture.style.inlineSize = '300px';
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const before = trend.getBoundingClientRect().width;
  fixture.style.inlineSize = '200px';
  await expect
    .poll(() => trend.shadowRoot?.querySelector('svg')?.viewBox.baseVal.width ?? before)
    .toBeLessThan(before);
});

it('S6 takes the dark step of the neutral series ink', async () => {
  const trend = mount();
  trend.tone = 'neutral';
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const line = trend.shadowRoot?.querySelector('.line');
  if (!line) throw new Error('Trend did not render');
  try {
    fixture.setAttribute('data-ki-color-scheme', 'light');
    const before = getComputedStyle(line).stroke;
    fixture.setAttribute('data-ki-color-scheme', 'dark');
    await expect.poll(() => getComputedStyle(line).stroke).not.toBe(before);
  } finally {
    fixture.removeAttribute('data-ki-color-scheme');
  }
});
