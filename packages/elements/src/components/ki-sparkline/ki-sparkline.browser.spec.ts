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

function mountBars(values: string, attributes = 'height="40"') {
  fixture.innerHTML = `<ki-stat label="Runs" value="7"><ki-sparkline slot="chart" type="bar" label="${label}" values="${values}" ${attributes}></ki-sparkline></ki-stat>`;
  const trend = fixture.querySelector('ki-sparkline');
  if (!trend) throw new Error('No sparkline fixture');
  return trend;
}

function bars(trend: HTMLKiSparklineElement) {
  return [...(trend.shadowRoot?.querySelectorAll('.bar') ?? [])].map((bar) =>
    bar.getBoundingClientRect(),
  );
}

function graphic(trend: HTMLKiSparklineElement) {
  const image = trend.shadowRoot?.querySelector('[part="image"]');
  if (!image) throw new Error('Trend did not render');
  return image;
}

it('S7 draws one proportional bar per value in reading order and no line', async () => {
  const trend = mountBars('1,4,3,7');
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  expect(trend.shadowRoot?.querySelector('svg')).toBeNull();
  const rects = bars(trend);
  expect(rects).toHaveLength(4);
  const area = graphic(trend).getBoundingClientRect();
  for (const [index, fraction] of [1 / 7, 4 / 7, 3 / 7, 1].entries()) {
    expect((rects[index]?.height ?? -1) / area.height).toBeCloseTo(fraction, 2);
  }
  for (const [index, rect] of rects.entries()) {
    expect(rect.bottom).toBeCloseTo(area.bottom, 1);
    expect(rect.width).toBeCloseTo(rects[0]?.width ?? -1, 1);
    if (index > 0) expect(rect.left).toBeGreaterThan(rects[index - 1]?.right ?? Infinity);
  }
});

it('S7 reverses the bars with the reading direction', async () => {
  const trend = mountBars('1,4,3,7');
  fixture.setAttribute('dir', 'rtl');
  try {
    await expect.element(page.getByRole('img', { name: label })).toBeVisible();
    const rects = bars(trend);
    expect(rects).toHaveLength(4);
    for (const [index, rect] of rects.entries()) {
      if (index > 0) expect(rect.right).toBeLessThan(rects[index - 1]?.left ?? -Infinity);
    }
  } finally {
    fixture.removeAttribute('dir');
  }
});

it('S8 places negative bars below the baseline shared with the positive bars', async () => {
  const trend = mountBars('3,-3,6,-6');
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const [small, dip, tall, deep] = bars(trend);
  const area = graphic(trend).getBoundingClientRect();
  const baseline = area.top + area.height / 2;
  expect(small?.bottom).toBeCloseTo(baseline, 1);
  expect(tall?.bottom).toBeCloseTo(baseline, 1);
  expect(dip?.top).toBeCloseTo(baseline, 1);
  expect(deep?.top).toBeCloseTo(baseline, 1);
  expect(tall?.top).toBeCloseTo(area.top, 1);
  expect(deep?.bottom).toBeCloseTo(area.bottom, 1);
  expect(small?.height).toBeCloseTo((tall?.height ?? 0) / 2, 1);
  expect(dip?.height).toBeCloseTo(small?.height ?? -1, 1);
});

it('S9 names a bar trend and describes it like the line trend without a tab stop', async () => {
  const description = 'Runs rose every day this week';
  const described: Record<string, string | null | undefined>[] = [];
  for (const type of ['line', 'bar']) {
    fixture.innerHTML = `<ki-stat label="Runs" value="7"><ki-sparkline slot="chart" type="${type}" label="${label}" description="${description}" values="1,4,3,7"></ki-sparkline></ki-stat>`;
    const trend = fixture.querySelector('ki-sparkline');
    await expect.element(page.getByRole('img', { name: label })).toBeVisible();
    if (!trend) throw new Error('No sparkline fixture');
    const image = graphic(trend);
    const reference = image.getAttribute('aria-describedby') ?? '';
    described.push({
      role: image.getAttribute('role'),
      name: image.getAttribute('aria-label'),
      description: (image.getRootNode() as ShadowRoot).getElementById(reference)?.textContent,
    });
    expect(trend.tabIndex).toBe(-1);
    expect(trend.shadowRoot?.querySelector('[tabindex]')).toBeNull();
    await expectAccessible(fixture);
  }
  expect(described[1]).toEqual(described[0]);
  expect(described[1]).toEqual({ role: 'img', name: label, description });
});

it('S10 repaints the bars under the radius and gap tokens', async () => {
  const trend = mountBars('1,4,3,7');
  await expect.element(page.getByRole('img', { name: label })).toBeVisible();
  const bar = trend.shadowRoot?.querySelector('.bar');
  if (!bar) throw new Error('Trend did not render');
  const gap = () => (bars(trend)[1]?.left ?? 0) - (bars(trend)[0]?.right ?? 0);
  const before = { gap: gap(), radius: getComputedStyle(bar).borderTopLeftRadius };
  expect(before.gap).toBeGreaterThan(0);
  trend.style.setProperty('--ki-sparkline-bar-radius', '1px');
  trend.style.setProperty('--ki-sparkline-bar-gap', '10px');
  await expect.poll(() => getComputedStyle(bar).borderTopLeftRadius).toBe('1px');
  expect(before.radius).not.toBe('1px');
  expect(gap()).toBeCloseTo(10, 1);
  expect(gap()).toBeGreaterThan(before.gap);
});
