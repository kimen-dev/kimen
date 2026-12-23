import { expectTextWeight } from '../../../browser-tests/design-rules';
// @spec:211-ki-context-meter
import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { contrast, parseColor, settleAnimations } from '../../../browser-tests/modes';
import { paintedRing, RING_INKS } from '../../../browser-tests/painted-ring';
import { defineCustomElement } from '../../../dist/components/ki-context-meter.js';
import { defineCustomElement as defineProgress } from '../../../dist/components/ki-progress.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineProgress();
  styles.textContent = tokensCss + material3Css;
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
  const meter = document.createElement('ki-context-meter');
  meter.lang = 'en';
  meter.used = 128000;
  meter.max = 200000;
  meter.segments = [{ label: 'Files', value: 52100 }];
  fixture.append(meter);
  return meter;
}

it.each([
  ['default', 32, '12px'],
  ['compact', 24, '9px'],
  ['touch', 44, '12px'],
] as const)('sizes the breakdown trigger in %s density', async (density, height, padding) => {
  const meter = mount();
  meter.dataset.kiDensity = density;
  const trigger = page.getByRole('button', { name: /Context used/ });
  await expect.element(trigger).toBeVisible();
  expect(trigger.element().getBoundingClientRect().height).toBe(height);
  expect(getComputedStyle(trigger.element()).paddingInlineStart).toBe(padding);
});

it('S1: shows the breakdown and free capacity', async () => {
  const meter = mount();
  await page.getByRole('button', { name: /Context used/ }).click();
  await expect.element(page.getByRole('dialog', { name: 'Context window' })).toBeVisible();
  // Read the label and amount together from the slotted breakdown.
  const rows = () =>
    Array.from(meter.shadowRoot?.querySelectorAll('[part="breakdown"] li') ?? [], (row) =>
      Array.from(row.querySelectorAll('span:not(.swatch)'), (text) => text.textContent),
    );
  await expect.poll(rows, { timeout: 3000 }).toEqual(
    expect.arrayContaining([
      ['Files', '52.1K'],
      ['Free', '72K'],
    ]),
  );
});

it('S2: opens by Enter and returns focus after Escape', async () => {
  mount();
  const trigger = page.getByRole('button', { name: /Context used/ });
  await expect.element(trigger).toBeVisible();
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('dialog')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.poll(() => trigger.query()?.matches(':focus')).toBe(true);
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('S3: exposes the named meter and exact counts', async () => {
  mount();
  const meter = page.getByRole('meter', { name: 'Context used' });
  await expect.element(meter).toHaveAttribute('aria-valuenow', '128000');
  await expect.element(meter).toHaveAttribute('aria-valuemax', '200000');
  await expectAccessible(fixture);
});

it('S4: shows a warning when the threshold is crossed', async () => {
  const meter = mount();
  await expect.element(page.getByRole('button', { name: /64%/ })).toBeVisible();
  meter.used = 182000;
  await expect.element(page.getByText('Almost full')).toBeVisible();
  const trigger = page.getByRole('button', { name: 'Context used: 91% Almost full' });
  await expect
    .element(trigger, { timeout: 3000 })
    .toHaveAttribute('aria-describedby', 'context-summary');
  expect(meter.shadowRoot?.getElementById('context-summary')?.textContent).toBe(
    '91% of 200K tokens',
  );
  await expectAccessible(fixture);
});

it('S5: paints the custom trigger foreground', async () => {
  const meter = mount();
  meter.style.setProperty('--ki-context-meter-trigger-fg', 'rgb(15, 35, 55)');
  await expect
    .element(page.getByRole('button', { name: /Context used/ }))
    .toHaveStyle({ color: 'rgb(15, 35, 55)' });
});

for (const theme of ['onmars', 'material3']) {
  for (const scheme of ['light', 'dark']) {
    it.each(['standard', 'more', 'reduce', 'more + reduce'])(
      `distinguishes all context series in ${theme} ${scheme} (%s)`,
      async (mode) => {
        const meter = mount();
        meter.dataset.kiTheme = theme;
        meter.dataset.kiColorScheme = scheme;
        if (mode.includes('more')) meter.dataset.kiContrast = 'more';
        if (mode.includes('reduce')) meter.dataset.kiTransparency = 'reduce';
        meter.segments = [
          { label: 'Files', value: 52100 },
          { label: 'Tools', value: 75900 },
          { label: 'Conversation', value: 36000 },
        ];
        meter.used = 164000;
        await page.getByRole('button', { name: /Context used/ }).click();
        await expect.element(page.getByRole('dialog')).toBeVisible();
        const bar = meter.shadowRoot?.querySelector('[part="bar"]');
        if (!bar) throw new Error('Missing context bar');
        expect(parseFloat(getComputedStyle(bar).columnGap)).toBeGreaterThan(0);
        const separator = parseColor(getComputedStyle(bar).backgroundColor);
        const segments = [...bar.children];
        expect(segments).toHaveLength(3);
        const legend = [...(meter.shadowRoot?.querySelectorAll('li') ?? [])];
        const colors = segments.map((segment) => getComputedStyle(segment).backgroundColor);
        for (const [i, color] of colors.entries()) {
          const swatch = legend[i]?.firstElementChild;
          if (!swatch) throw new Error('Missing segment legend swatch');
          expect(getComputedStyle(swatch).backgroundColor).toBe(color);
          expect(legend[i]?.textContent).toContain(meter.segments[i]?.label);
          const paint = parseColor(color);
          for (const other of colors.slice(i + 1))
            expect(contrast(paint, parseColor(other))).toBeGreaterThan(1.05);
          expect(contrast(paint, separator)).toBeGreaterThanOrEqual(3);
        }
      },
    );
  }
}

it('uses the medium weight for the percentage label', async () => {
  const host = mount();
  const trigger = () => host.shadowRoot?.querySelector('[part="trigger"]');
  await expect.poll(trigger).toBeTruthy();
  const button = trigger();
  if (!button) throw new Error('Missing context meter trigger');
  expectTextWeight(button, 'control');
});

it.each(['onmars', 'material3'])(
  'paints half a round ring when half of the context is used in %s',
  async (theme) => {
    fixture.setAttribute('data-ki-theme', theme);
    const meter = mount();
    meter.used = 50;
    meter.max = 100;
    await expect.poll(() => meter.shadowRoot?.querySelector('ki-progress.hydrated')).toBeTruthy();
    const ring = meter.shadowRoot?.querySelector<HTMLElement>('ki-progress');
    if (!ring) throw new Error('Missing ring');
    for (const [token, ink] of Object.entries(RING_INKS)) ring.style.setProperty(token, ink);
    await expect.poll(() => ring.shadowRoot?.querySelector('svg')).toBeTruthy();
    await settleAnimations();
    const svg = ring.shadowRoot?.querySelector('svg') as SVGElement;
    const painted = await paintedRing(svg, 4);
    expect(Math.abs(painted.arc - 50), String(painted.arc)).toBeLessThanOrEqual(4);
    expect(painted.spill, 'paint past the circle').toBeLessThanOrEqual(1);
    expect(painted.fill, 'paint inside the hole').toBeLessThanOrEqual(1);
    fixture.removeAttribute('data-ki-theme');
  },
);
