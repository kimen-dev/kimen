// @spec:244-ki-meter
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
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
  styles.textContent = tokensCss;
  document.head.append(styles);
  fixture.lang = 'en-US';
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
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
  expect(meter.shadowRoot?.querySelectorAll('[part="band"]')).toHaveLength(3);
  const track = part(meter, 'track').getBoundingClientRect();
  const target = part(meter, 'target').getBoundingClientRect();
  expect((target.left + target.width / 2 - track.left) / track.width).toBeCloseTo(450 / 800, 2);
});

it('S3 puts the reading inside a half ring and places the target on its arc', async () => {
  const meter = mount({ label: 'Score', variant: 'gauge', unit: '', value: 88, target: 85 });
  await expect.element(page.getByText('88', { exact: true })).toBeVisible();
  expect(part(meter, 'indicator').getAttribute('stroke-dasharray')).toMatch(/^88 100$/u);
  const target = part(meter, 'target').getBoundingClientRect();
  expect(target.width).toBeGreaterThan(0);
  expect(part(meter, 'value').getBoundingClientRect().bottom).toBeLessThanOrEqual(
    part(meter, 'track').getBoundingClientRect().bottom + target.height,
  );
});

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
