import { requireForcedColorsQuery } from '../../../browser-tests/suite-applicability';
// @spec:244-ki-meter
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { contrast, over, parseColor, surfaceOf } from '../../../browser-tests/modes';
import { defineCustomElement } from '../../../dist/components/ki-meter.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

function mount(props: Partial<HTMLKiMeterElement> = {}) {
  const meter = document.createElement('ki-meter');
  Object.assign(meter, { label: 'Storage', value: 72, unit: 'GB', ...props });
  fixture.append(meter);
  return meter;
}

function part(meter: HTMLKiMeterElement, name: string) {
  const element = meter.shadowRoot?.querySelector(`[part="${name}"]`);
  if (!element) throw new Error(`Meter has no ${name} part`);
  return element;
}

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  fixture.lang = 'en-US';
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  fixture.removeAttribute('data-ki-color-scheme');
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S1 prints the level and fills the corresponding fraction', async () => {
  const meter = mount();
  await expect.element(page.getByText('72 GB')).toBeVisible();
  const track = part(meter, 'track').getBoundingClientRect();
  const fill = part(meter, 'indicator').getBoundingClientRect();
  expect(fill.width / track.width).toBeCloseTo(0.72, 2);
});

it('S2 draws the bullet bands and a separate target', async () => {
  const meter = mount({
    label: 'Response time',
    unit: 'ms',
    variant: 'bullet',
    value: 380,
    max: 800,
    target: 450,
    bands: '450,600',
  });
  await expect.element(page.getByText('Target: 450 ms')).toBeVisible();
  const bands = [...(meter.shadowRoot?.querySelectorAll('[part="band"]') ?? [])];
  const track = part(meter, 'track').getBoundingClientRect();
  const colors = bands.map((band) => parseColor(getComputedStyle(band).backgroundColor));
  expect(colors).toHaveLength(3);
  expect(colors.every(({ a }) => a > 0)).toBe(true);
  expect(new Set(colors.map((color) => JSON.stringify(color))).size).toBe(3);
  expect(
    bands.map((band) => Math.round((band.getBoundingClientRect().width / track.width) * 800)),
  ).toEqual([450, 150, 200]);
  const target = part(meter, 'target').getBoundingClientRect();
  expect((target.left + target.width / 2 - track.left) / track.width).toBeCloseTo(450 / 800, 2);
});

it('S3 puts the reading inside a half ring and places the target on its arc', async () => {
  const meter = mount({ label: 'Score', variant: 'gauge', unit: '', value: 88, target: 85 });
  await expect.element(page.getByText('88', { exact: true })).toBeVisible();
  expect(part(meter, 'indicator').getAttribute('stroke-dasharray')).toMatch(/^88 100$/u);
  const target = part(meter, 'target');
  const midpoint = (name: 'x' | 'y') =>
    (Number(target.getAttribute(name + '1')) + Number(target.getAttribute(name + '2'))) / 2;
  const x = midpoint('x') - 68;
  const y = 68 - midpoint('y');
  expect(Math.hypot(x, y)).toBeCloseTo(54);
  expect(Math.atan2(y, -x) / Math.PI).toBeCloseTo(0.85);
  expect(part(meter, 'value').getBoundingClientRect().bottom).toBeLessThanOrEqual(
    part(meter, 'track').getBoundingClientRect().bottom + target.getBoundingClientRect().height,
  );
});

it.each(
  ['onmars', 'material3'].flatMap((theme) =>
    ['light', 'dark'].flatMap((scheme) =>
      [120, 160, 320].map((width) => ({ theme, scheme, width })),
    ),
  ),
)(
  'S3 keeps a four-digit gauge reading clear of the entire ring in $theme $scheme at $width px',
  async ({ theme, scheme, width }) => {
    fixture.setAttribute('data-ki-theme', theme);
    fixture.setAttribute('data-ki-color-scheme', scheme);
    const meter = mount({
      label: 'Response time',
      variant: 'gauge',
      value: 1280,
      max: 2000,
      target: 1400,
      unit: 'ms',
    });
    meter.style.inlineSize = `${String(width)}px`;
    await expect.element(page.getByText('1,280 ms', { exact: true })).toBeVisible();
    await document.fonts.ready;
    const reading = part(meter, 'value');
    const rect = reading.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(reading);
    expect(range.getClientRects()).toHaveLength(1);
    expect(range.getBoundingClientRect().width).toBeLessThanOrEqual(rect.width);
    // The reading lies on whatever surface holds the meter: it paints none.
    expect(parseColor(getComputedStyle(reading).backgroundColor).a).toBe(0);

    const edge = meter.shadowRoot?.querySelector<SVGPathElement>('.track-edge');
    const transform = edge?.getScreenCTM()?.inverse();
    if (!edge || !transform) throw new Error('Missing gauge ring');
    const start = edge.getPointAtLength(0);
    const end = edge.getPointAtLength(edge.getTotalLength());
    const center = (start.x + end.x) / 2;
    const radius =
      (end.x - start.x) / 2 - Number.parseFloat(getComputedStyle(edge).strokeWidth) / 2;
    const distances = [rect.left, rect.right].flatMap((x) =>
      [rect.top, rect.bottom].map((y) => {
        const corner = new DOMPoint(x, y).matrixTransform(transform);
        return Math.hypot(corner.x - center, corner.y - start.y);
      }),
    );
    expect(Math.max(...distances)).toBeLessThan(radius);
  },
);

it('S4 exposes the level, bounds, unit and active status with an icon', async () => {
  const meter = mount({
    label: 'API quota',
    value: 89,
    unit: '%',
    thresholds: [{ at: 90, tone: 'warning', status: 'Near the monthly limit' }],
  });
  const role = page.getByRole('meter', { name: 'API quota' });
  await expect.element(role).toHaveAttribute('aria-valuenow', '89');
  meter.value = 90;
  await expect.element(role).toHaveAttribute('aria-valuenow', '90');
  await expect.element(role).toHaveAttribute('aria-valuemin', '0');
  await expect.element(role).toHaveAttribute('aria-valuemax', '100');
  await expect.element(role).toHaveAttribute('aria-valuetext', '90%, Near the monthly limit');
  await expect.element(page.getByText('Near the monthly limit')).toBeVisible();
  await expect
    .poll(() =>
      Boolean(part(meter, 'status').querySelector('ki-icon')?.shadowRoot?.querySelector('svg')),
    )
    .toBe(true);
  await expectAccessible(fixture);
});

it('S5 repaints the track under a token override', async () => {
  const meter = mount();
  await expect.element(page.getByRole('meter', { name: 'Storage' })).toBeVisible();
  const track = part(meter, 'track');
  const before = getComputedStyle(track).backgroundColor;
  meter.style.setProperty('--ki-meter-track-color', 'rebeccapurple');
  await expect.poll(() => getComputedStyle(track).backgroundColor).not.toBe(before);
});

it('S6 stays outside the keyboard tab order', async () => {
  const before = document.createElement('a');
  const after = document.createElement('a');
  before.href = '#before';
  after.href = '#after';
  // Explicit tabindex keeps both sentinels in the tab order on WebKit.
  before.tabIndex = 0;
  after.tabIndex = 0;
  before.textContent = 'Previous';
  after.textContent = 'Next';
  fixture.append(before);
  mount();
  fixture.append(after);
  before.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(after);
});

it('S8 keeps the round ends and hairline outline of the bar without overrides', async () => {
  const meter = mount();
  await expect.element(page.getByRole('meter', { name: 'Storage' })).toBeVisible();
  const reference = document.createElement('span');
  reference.style.cssText =
    'border-radius:var(--ki-progress-linear-radius);outline:var(--ki-data-graphic-hairline) solid currentcolor';
  fixture.append(reference);
  const expected = getComputedStyle(reference);
  const track = getComputedStyle(part(meter, 'track'));
  const fill = getComputedStyle(part(meter, 'indicator'));
  expect(expected.borderTopLeftRadius).not.toBe('0px');
  expect(track.borderTopLeftRadius).toBe(expected.borderTopLeftRadius);
  expect(track.borderBottomRightRadius).toBe(expected.borderBottomRightRadius);
  expect(fill.borderTopLeftRadius).toBe(expected.borderTopLeftRadius);
  expect(fill.borderBottomRightRadius).toBe(expected.borderBottomRightRadius);
  expect(track.outlineWidth).toBe(expected.outlineWidth);
  expect(track.outlineWidth).not.toBe('0px');
});

it('S9 draws a flat bar through the track and fill tokens', async () => {
  const meter = mount();
  await expect.element(page.getByRole('meter', { name: 'Storage' })).toBeVisible();
  meter.style.setProperty('--ki-meter-track-radius', '2px');
  meter.style.setProperty('--ki-meter-indicator-radius', '2px');
  meter.style.setProperty('--ki-meter-track-edge-width', '0px');
  meter.style.setProperty('--ki-meter-track-size', '6px');
  const track = part(meter, 'track');
  const fill = part(meter, 'indicator');
  await expect.poll(() => getComputedStyle(track).borderTopLeftRadius).toBe('2px');
  expect(getComputedStyle(track).borderBottomRightRadius).toBe('2px');
  expect(getComputedStyle(fill).borderTopLeftRadius).toBe('2px');
  expect(getComputedStyle(fill).borderBottomRightRadius).toBe('2px');
  expect(getComputedStyle(track).outlineWidth).toBe('0px');
  expect(track.getBoundingClientRect().height).toBeCloseTo(6, 1);
  expect(fill.getBoundingClientRect().height).toBeCloseTo(6, 1);
});

it('preserves a small measurement in print and in the meter reading', async () => {
  mount({ value: 0.0004, unit: 's' });
  await expect.element(page.getByText('0.0004 s')).toBeVisible();
  await expect.element(page.getByRole('meter')).toHaveAttribute('aria-valuetext', '0.0004 s');
});

it.each([
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
])(
  'keeps the track and reference visible on filled and empty paint in %s %s',
  async (theme, scheme) => {
    fixture.setAttribute('data-ki-theme', theme);
    fixture.setAttribute('data-ki-color-scheme', scheme);
    fixture.style.backgroundColor = 'var(--ki-surface-base)';
    const empty = mount({ value: 0 });
    const bullet = mount({
      label: 'Bullet',
      variant: 'bullet',
      value: 70,
      target: 60,
      bands: '25,75',
    });
    const gauge = mount({ label: 'Gauge', variant: 'gauge', value: 70, target: 60 });
    await expect.element(page.getByRole('meter', { name: 'Gauge' })).toBeVisible();
    const pagePaint = surfaceOf(fixture);
    const ratio = (color: string, adjacent = pagePaint) =>
      contrast(over(parseColor(color), adjacent), adjacent);
    expect(ratio(getComputedStyle(part(empty, 'track')).outlineColor)).toBeGreaterThanOrEqual(3);
    const gaugeEdge = gauge.shadowRoot?.querySelector('.track-edge');
    const gaugeHalo = gauge.shadowRoot?.querySelector('.target-halo');
    if (!gaugeEdge || !gaugeHalo) throw new Error('Missing gauge boundary or target halo');
    expect(ratio(getComputedStyle(gaugeEdge).stroke)).toBeGreaterThanOrEqual(3);

    const bulletTarget = getComputedStyle(part(bullet, 'target'));
    const gaugeInk = getComputedStyle(part(gauge, 'target')).stroke;
    const gaugeHaloInk = getComputedStyle(gaugeHalo).stroke;
    expect(
      ratio(bulletTarget.backgroundColor, parseColor(bulletTarget.outlineColor)),
    ).toBeGreaterThanOrEqual(3);
    expect(ratio(gaugeInk, parseColor(gaugeHaloInk))).toBeGreaterThanOrEqual(3);
    const [bulletFill, bulletEmpty, gaugeFill, gaugeEmpty] = [
      getComputedStyle(part(bullet, 'indicator')).backgroundColor,
      getComputedStyle(part(bullet, 'band')).backgroundColor,
      getComputedStyle(part(gauge, 'indicator')).stroke,
      getComputedStyle(part(gauge, 'track')).stroke,
    ].map((color) => over(parseColor(color), pagePaint));
    expect(
      Math.max(
        ratio(bulletTarget.backgroundColor, bulletFill),
        ratio(bulletTarget.outlineColor, bulletFill),
      ),
    ).toBeGreaterThanOrEqual(3);
    expect(
      Math.max(
        ratio(bulletTarget.backgroundColor, bulletEmpty),
        ratio(bulletTarget.outlineColor, bulletEmpty),
      ),
    ).toBeGreaterThanOrEqual(3);
    expect(
      Math.max(ratio(gaugeInk, gaugeFill), ratio(gaugeHaloInk, gaugeFill)),
    ).toBeGreaterThanOrEqual(3);
    expect(
      Math.max(ratio(gaugeInk, gaugeEmpty), ratio(gaugeHaloInk, gaugeEmpty)),
    ).toBeGreaterThanOrEqual(3);
  },
);

it('paints the bullet reference with system colors distinct from the filled bar', async (context) => {
  const meter = mount({ variant: 'bullet', target: 40 });
  await expect.element(page.getByRole('meter')).toBeVisible();
  const media = commands as unknown as {
    emulateForcedColors(mode: 'active' | null): Promise<void>;
  };
  try {
    await media.emulateForcedColors('active');
    await requireForcedColorsQuery(context);
    const indicator = getComputedStyle(part(meter, 'indicator'));
    const target = getComputedStyle(part(meter, 'target'));
    const witness = document.createElement('span');
    witness.style.cssText = 'background: CanvasText; forced-color-adjust: none';
    fixture.append(witness);
    expect(target.backgroundColor).toBe(getComputedStyle(witness).backgroundColor);
    expect(target.backgroundColor).not.toBe(indicator.backgroundColor);
  } finally {
    await media.emulateForcedColors(null);
  }
});

it.each(['light', 'dark'])(
  'S3 keeps the gauge reading readable to an audit without a box of its own, %s',
  async (scheme) => {
    fixture.setAttribute('data-ki-color-scheme', scheme);
    fixture.style.background = 'var(--ki-surface-base)';
    mount({ label: 'Score', variant: 'gauge', unit: '', value: 88, target: 85 });
    await expect.element(page.getByRole('meter', { name: 'Score' })).toBeVisible();
    await expectAccessible(fixture);
    fixture.removeAttribute('data-ki-color-scheme');
    fixture.style.background = '';
  },
);

it.each([120, 320])('S1 paints the whole arc below the drawing box at %ipx', async (width) => {
  const meter = mount({ label: 'Score', variant: 'gauge', unit: '', value: 100 });
  meter.style.inlineSize = `${String(width)}px`;
  await expect.element(page.getByText('100', { exact: true })).toBeVisible();
  const dial = meter.shadowRoot?.querySelector<HTMLElement>('.dial');
  const edge = meter.shadowRoot?.querySelector<SVGPathElement>('.track-edge');
  if (!dial || !edge) throw new Error('Missing gauge ring');
  const box = dial.getBoundingClientRect();
  // The path's own geometry: Firefox pads the client rect of a stroked path.
  const shape = edge.getBBox();
  const matrix = edge.getScreenCTM();
  if (!matrix) throw new Error('Unrendered gauge ring');
  const stroke = Number.parseFloat(getComputedStyle(edge).strokeWidth);
  expect(box.height).toBeCloseTo((box.width * 78) / 136, 0);
  expect((shape.width * Math.abs(matrix.a)) / box.width).toBeGreaterThan(0.78);
  expect(matrix.f + (shape.y + shape.height + stroke / 2) * matrix.d).toBeLessThanOrEqual(
    box.bottom,
  );
});
