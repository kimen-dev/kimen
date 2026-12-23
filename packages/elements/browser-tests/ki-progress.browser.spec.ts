import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

// @spec:015-ki-progress
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import { defineCustomElement } from '../dist/components/ki-progress.js';
import { expectAccessible } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { paintedRing, RING_INKS } from './painted-ring';
import { resolvedColorToken } from './resolved-token';
import { SCHEMES, settleAnimations, THEMES, themeDocument } from './modes';

type KiProgressElement = HTMLElement & {
  indeterminate: boolean;
  label: string;
  max: number;
  shape: string;
  value: number;
};

const STYLE_ID = 'ki-progress-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-progress-browser-material3-token-style';
const browserCommands = commands as unknown as {
  emulateReducedMotion: (reducedMotion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

beforeAll(() => {
  defineCustomElement();
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.append(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.append(style);
}

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

async function cleanupMedia(): Promise<void> {
  await browserCommands.emulateReducedMotion(null);
}

async function waitForRender(el: KiProgressElement): Promise<void> {
  await customElements.whenDefined('ki-progress');
  const deadline = Date.now() + 1000;
  while (!el.shadowRoot?.hasChildNodes() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function mount(
  attributes: Partial<
    Record<'indeterminate' | 'label' | 'max' | 'shape' | 'value', string | boolean>
  >,
): Promise<KiProgressElement> {
  ensureTokens();
  const main = document.querySelector('main') ?? document.createElement('main');
  if (!main.isConnected) {
    document.body.append(main);
  }
  const el = document.createElement('ki-progress') as KiProgressElement;
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'boolean') {
      el.toggleAttribute(name, value);
    } else {
      el.setAttribute(name, value);
    }
  }
  main.append(el);
  await waitForRender(el);
  return el;
}

function requireShadow(el: KiProgressElement): ShadowRoot {
  const shadow = el.shadowRoot;
  expect(shadow).toBeInstanceOf(ShadowRoot);
  if (!shadow) {
    throw new Error('ki-progress did not attach a shadow root');
  }
  return shadow;
}

function requireElement(root: ParentNode, selector: string): Element {
  const el = root.querySelector(selector);
  expect(el).toBeInstanceOf(Element);
  if (!el) {
    throw new Error(`Missing ${selector}`);
  }
  return el;
}

function progressbar(el: KiProgressElement): HTMLDivElement {
  return requireElement(requireShadow(el), '.base[role="progressbar"]') as HTMLDivElement;
}

function track(el: KiProgressElement): HTMLElement | SVGElement {
  return requireElement(requireShadow(el), '[part="track"]') as HTMLElement | SVGElement;
}

function indicator(el: KiProgressElement): HTMLElement | SVGElement {
  return requireElement(requireShadow(el), '[part="indicator"]') as HTMLElement | SVGElement;
}

function requireMain(): HTMLElement {
  const main = document.querySelector('main');
  expect(main).toBeInstanceOf(HTMLElement);
  if (!main) {
    throw new Error('Missing main test container');
  }
  return main;
}

/**
 * The linear fill is a full-width element positioned by transform (the
 * MarsUI compositor-only glide): the visible fill is the intersection of
 * the indicator's transformed rect with the clipping track.
 */
function linearFillRatio(el: KiProgressElement): number {
  const trackRect = track(el).getBoundingClientRect();
  const indicatorRect = indicator(el).getBoundingClientRect();
  const visibleStart = Math.max(trackRect.left, indicatorRect.left);
  const visibleEnd = Math.min(trackRect.right, indicatorRect.right);
  return Math.max(0, visibleEnd - visibleStart) / trackRect.width;
}

/** Wait until the fill ratio settles at the expected fraction (the
 * determinate glide transitions transform under no-preference motion). */
async function waitForFillRatio(el: KiProgressElement, expected: number): Promise<void> {
  const deadline = Date.now() + 2000;
  while (Math.abs(linearFillRatio(el) - expected) > 0.01 && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

function partColor(el: Element): string {
  const styles = getComputedStyle(el);
  return styles.stroke === 'none' ? styles.backgroundColor : styles.stroke;
}

function runningInfiniteAnimations(el: Element): Animation[] {
  return el.getAnimations().filter((animation) => {
    const timing = animation.effect?.getComputedTiming();
    return animation.playState === 'running' && timing?.iterations === Number.POSITIVE_INFINITY;
  });
}

describe('ki-progress in a real browser', () => {
  it('S1 fills a linear progress to 40 percent of the track', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });

    expect(linearFillRatio(el)).toBeCloseTo(0.4, 1);
  });

  it('S2 presents circular progress as 40 of the normalized circumference', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({
      label: 'Uploading report.pdf',
      shape: 'circular',
      value: '40',
      max: '100',
    });

    for (const [token, ink] of Object.entries(RING_INKS)) el.style.setProperty(token, ink);
    await settleAnimations();
    const ring = await paintedRing(
      requireElement(requireShadow(el), 'svg') as unknown as SVGElement,
      4,
    );
    expect(Math.abs(ring.arc - 40), String(ring.arc)).toBeLessThanOrEqual(2);
  });

  it('S4 clamps values above max to a full linear indicator', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: '250', max: '100' });

    expect(linearFillRatio(el)).toBeCloseTo(1, 1);
    expect(progressbar(el).getAttribute('aria-valuenow')).toBe('100');
  });

  it('S13 updates fill and exposed value when value changes at runtime', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });

    el.value = 80;
    await waitForRender(el);
    // The value-change glide eases transform over the medium duration.
    await waitForFillRatio(el, 0.8);

    expect(linearFillRatio(el)).toBeCloseTo(0.8, 1);
    expect(progressbar(el).getAttribute('aria-valuenow')).toBe('80');
  });

  it('S14 renders documented malformed rows safely in a real browser', async () => {
    cleanup();
    await cleanupMedia();
    const cases = [
      { value: '-10', max: '100', expected: '0', ratio: 0 },
      { value: 'abc', max: '100', expected: '0', ratio: 0 },
      { value: '40', max: '0', expected: '40', ratio: 0.4, normalizedMax: '100' },
      { value: '40', max: '-5', expected: '40', ratio: 0.4, normalizedMax: '100' },
      { value: '40', max: 'abc', expected: '40', ratio: 0.4, normalizedMax: '100' },
      { value: '12files', max: '30files', expected: '0', ratio: 0, normalizedMax: '100' },
      { value: '12.5', max: '30.5', expected: '0', ratio: 0, normalizedMax: '100' },
    ];

    for (const row of cases) {
      const el = await mount({ label: 'Uploading report.pdf', value: row.value, max: row.max });
      expect(progressbar(el).getAttribute('aria-valuenow')).toBe(row.expected);
      expect(progressbar(el).getAttribute('aria-valuemax')).toBe(row.normalizedMax ?? row.max);
      expect(linearFillRatio(el)).toBeCloseTo(row.ratio, 1);
    }
  });

  it('S13 falls back for malformed attribute updates and retains numeric property writes', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: '12', max: '30' });

    el.setAttribute('value', '12files');
    el.setAttribute('max', '30files');
    await expect.poll(() => progressbar(el).getAttribute('aria-valuenow')).toBe('0');
    expect(progressbar(el).getAttribute('aria-valuemax')).toBe('100');
    await waitForFillRatio(el, 0);

    el.value = 12.5;
    el.max = 25.5;
    await expect.poll(() => progressbar(el).getAttribute('aria-valuenow')).toBe('12.5');
    expect(progressbar(el).getAttribute('aria-valuemax')).toBe('25.5');
    await waitForFillRatio(el, 12.5 / 25.5);
    expect(el.getAttribute('value')).toBe('12.5');
    expect(el.getAttribute('max')).toBe('25.5');
  });

  it('S1 paints the completed part in a colour the track does not share', async () => {
    cleanup();
    await cleanupMedia();
    const linear = await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });
    const circular = await mount({
      label: 'Uploading logo.png',
      shape: 'circular',
      value: '40',
      max: '100',
    });

    for (const el of [linear, circular]) {
      expect(partColor(indicator(el))).not.toMatch(/, 0\)$/u);
      expect(partColor(indicator(el))).not.toBe(partColor(track(el)));
    }
  });

  it('S1 has zero axe violations for labeled determinate progress mounted in main', async () => {
    cleanup();
    await cleanupMedia();
    await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });

    await expectAccessible(requireMain());
  });

  it('S3 shows running infinite indeterminate activity in both shapes without a completed fraction', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('no-preference');

    for (const shape of ['linear', 'circular'] as const) {
      const el = await mount({ label: 'Loading messages', indeterminate: true, shape });
      expect(progressbar(el).hasAttribute('aria-valuenow')).toBe(false);
      expect(runningInfiniteAnimations(indicator(el))).not.toHaveLength(0);
    }
  });

  it('S15 lets indeterminate win over a declared value', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('no-preference');
    const el = await mount({
      label: 'Loading messages',
      indeterminate: true,
      value: '40',
      max: '100',
    });

    expect(progressbar(el).hasAttribute('aria-valuenow')).toBe(false);
    expect(progressbar(el).style.getPropertyValue('--_ki-progress-fraction')).toBe('');
  });

  it('S8 exposes a labeled determinate progressbar with current value and range', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });
    const base = progressbar(el);

    await expect
      .element(page.getByRole('progressbar', { name: 'Uploading report.pdf' }))
      .toBeInTheDocument();
    expect(base.getAttribute('aria-label')).toBe('Uploading report.pdf');
    expect(base.getAttribute('aria-valuemin')).toBe('0');
    expect(base.getAttribute('aria-valuemax')).toBe('100');
    expect(base.getAttribute('aria-valuenow')).toBe('40');
  });

  it('S9 exposes a labeled indeterminate progressbar without current value', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Loading messages', indeterminate: true });
    const base = progressbar(el);

    await expect
      .element(page.getByRole('progressbar', { name: 'Loading messages' }))
      .toBeInTheDocument();
    expect(base.getAttribute('aria-label')).toBe('Loading messages');
    expect(base.getAttribute('aria-valuemin')).toBe('0');
    expect(base.getAttribute('aria-valuemax')).toBe('100');
    expect(base.hasAttribute('aria-valuenow')).toBe(false);
  });

  it('S7 adds no tab stop between adjacent buttons', async () => {
    cleanup();
    await cleanupMedia();
    const main = document.createElement('main');
    document.body.append(main);
    const before = document.createElement('button');
    before.tabIndex = 0;
    before.textContent = 'Before';
    const after = document.createElement('button');
    after.tabIndex = 0;
    after.textContent = 'After';
    main.append(before);
    await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });
    main.append(after);

    before.focus();
    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(after);
  });

  it('S8 renders no empty aria-label when label is omitted', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ value: '40', max: '100' });

    expect(progressbar(el).hasAttribute('aria-label')).toBe(false);
  });

  it('S8 S9 have zero axe violations across the labeled shape mode matrix', async () => {
    cleanup();
    await cleanupMedia();
    for (const shape of ['linear', 'circular'] as const) {
      await mount({ label: `${shape} determinate`, shape, value: '40', max: '100' });
      await mount({ label: `${shape} indeterminate`, shape, indeterminate: true });
    }

    await expectAccessible(requireMain());
  });

  it('S11 honors a forced dark scheme: the track repaints in both shapes', async () => {
    cleanup();
    const linear = await mount({ label: 'Uploading report.pdf', value: '40' });
    const circular = await mount({ label: 'Uploading logo.png', shape: 'circular', value: '40' });

    expect(await repaintedUnderForcedDark(linear)).toContain('track');
    expect(await repaintedUnderForcedDark(circular)).toContain('track');
  });

  it('S10 restyles the shape mode matrix from material3 progress tokens without markup changes', async () => {
    cleanup();
    await cleanupMedia();
    ensureTokens();
    ensureMaterial3Tokens();
    for (const shape of ['linear', 'circular'] as const) {
      for (const indeterminate of [false, true]) {
        themeDocument('onmars', 'light');
        const el = await mount({
          label: `${shape} ${indeterminate ? 'indeterminate' : 'determinate'}`,
          shape,
          indeterminate,
          value: '40',
          max: '100',
        });
        const markup = el.outerHTML;
        const ring = shape === 'circular' ? requireElement(requireShadow(el), 'svg') : null;
        const onmarsSize = ring && getComputedStyle(ring).inlineSize;
        for (const theme of THEMES) {
          for (const scheme of SCHEMES) {
            themeDocument(theme, scheme);
            await settleAnimations();
            expect(partColor(track(el)), `${theme} ${scheme} track`).toBe(
              resolvedColorToken('--ki-progress-track-color', scheme),
            );
            expect(partColor(indicator(el)), `${theme} ${scheme} indicator`).toBe(
              resolvedColorToken('--ki-progress-indicator-color', scheme),
            );
            expect(partColor(indicator(el))).not.toBe(partColor(track(el)));
            expect(el.outerHTML).toBe(markup);
            expect(progressbar(el).outerHTML).toContain('role="progressbar"');
          }
        }
        if (ring) expect(getComputedStyle(ring).inlineSize).not.toBe(onmarsSize);
        el.remove();
      }
    }
  });

  it('S12 grows the linear fill from the right edge under RTL', async () => {
    cleanup();
    await cleanupMedia();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount({ label: 'Uploading report.pdf', value: '40', max: '100' });

    const visibleFill = () => {
      const rail = track(el).getBoundingClientRect();
      const fill = indicator(el).getBoundingClientRect();
      return [
        (Math.max(rail.left, fill.left) - rail.left) / rail.width,
        (Math.min(rail.right, fill.right) - rail.left) / rail.width,
      ];
    };
    await expect.poll(visibleFill).toEqual([expect.closeTo(0.6, 2), expect.closeTo(1, 2)]);
    expect(getComputedStyle(track(el)).overflowX).toBe('hidden');
    expect(partColor(indicator(el))).not.toBe(partColor(track(el)));

    document.documentElement.setAttribute('dir', 'ltr');

    await expect.poll(visibleFill).toEqual([expect.closeTo(0, 2), expect.closeTo(0.4, 2)]);
  });

  it('S5 renders an unrecognized shape with default linear metrics', async () => {
    cleanup();
    await cleanupMedia();
    const baseline = await mount({ label: 'Default shape', value: '40', max: '100' });
    const baselineTrackSize = getComputedStyle(track(baseline)).blockSize;
    baseline.remove();

    const el = await mount({ label: 'Unknown shape', shape: 'banana', value: '40', max: '100' });

    expect(requireShadow(el).querySelector('svg')).toBeNull();
    expect(getComputedStyle(track(el)).blockSize).toBe(baselineTrackSize);
    expect(linearFillRatio(el)).toBeCloseTo(0.4, 1);
  });

  it('S14 renders a non-numeric value empty at the default 0', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({ label: 'Uploading report.pdf', value: 'abc', max: '100' });

    expect(progressbar(el).getAttribute('aria-valuenow')).toBe('0');
    expect(linearFillRatio(el)).toBeCloseTo(0, 1);
  });

  it('S2 keeps the stroke width token at its own measure whatever the ring size', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({
      label: 'Uploading report.pdf',
      shape: 'circular',
      value: '40',
      max: '100',
    });
    const svg = requireElement(requireShadow(el), 'svg');
    expect(getComputedStyle(indicator(el)).strokeWidth).toBe('4px');
    expect(getComputedStyle(svg).inlineSize).toBe('40px');

    el.style.setProperty('--ki-progress-circular-size', '48px');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(getComputedStyle(svg).inlineSize).toBe('48px');
    expect(getComputedStyle(indicator(el)).strokeWidth).toBe('4px');
    // The outer edge of the stroke meets the box at every size.
    expect(getComputedStyle(indicator(el)).getPropertyValue('r')).toContain('22');
  });

  it.each([16, 18, 40, 48, 64])(
    'S2 paints the share of the ring its value says at %ipx',
    async (size) => {
      cleanup();
      await cleanupMedia();
      const stroke = 4;
      // A round cap on a dot of no length is the least a value can paint.
      const dot = (stroke / (Math.PI * (size - stroke))) * 100;
      for (const value of [0, 10, 50, 75, 100]) {
        const el = await mount({
          label: 'Uploading report.pdf',
          shape: 'circular',
          value: String(value),
          max: '100',
        });
        el.style.setProperty('--ki-progress-circular-size', `${String(size)}px`);
        for (const [token, ink] of Object.entries(RING_INKS)) el.style.setProperty(token, ink);
        await settleAnimations();
        const ring = await paintedRing(
          requireElement(requireShadow(el), 'svg') as unknown as SVGElement,
          stroke,
        );
        const expected = value === 0 ? 0 : Math.max(value, dot);
        expect(
          Math.abs(ring.arc - expected),
          `value ${String(value)}: ${String(ring.arc)}`,
        ).toBeLessThanOrEqual(4);
        expect(ring.spill, 'paint past the circle').toBeLessThanOrEqual(1);
        expect(ring.fill, 'paint inside the hole').toBeLessThanOrEqual(1);
        el.remove();
      }
    },
  );

  it.each([16, 64])('S5 draws the still indeterminate quarter arc at %ipx', async (size) => {
    cleanup();
    await cleanupMedia();
    // The still arc: the one reduced motion draws.
    const still = document.createElement('style');
    still.textContent = 'ki-progress::part(indicator) { animation: none !important; }';
    document.head.append(still);
    const el = await mount({ label: 'Loading messages', shape: 'circular', indeterminate: '' });
    el.style.setProperty('--ki-progress-circular-size', `${String(size)}px`);
    for (const [token, ink] of Object.entries(RING_INKS)) el.style.setProperty(token, ink);
    // The dash follows a resized ring over the value glide.
    await settleAnimations();
    const ring = await paintedRing(
      requireElement(requireShadow(el), 'svg') as unknown as SVGElement,
      4,
    );
    const caps = (4 / (Math.PI * (size - 4))) * 100;
    expect(Math.abs(ring.arc - 25 - caps), String(ring.arc)).toBeLessThanOrEqual(4);
    still.remove();
  });

  it('S2 rounds the arc caps to match the linear pill language', async () => {
    cleanup();
    await cleanupMedia();
    const el = await mount({
      label: 'Uploading report.pdf',
      shape: 'circular',
      value: '40',
      max: '100',
    });

    expect(getComputedStyle(indicator(el)).strokeLinecap).toBe('round');
    expect(getComputedStyle(indicator(el)).opacity).toBe('1');
  });

  it('S14 hides the round-cap dot artifact at fraction 0 in circular shape', async () => {
    cleanup();
    await cleanupMedia();
    const zero = await mount({
      label: 'Uploading report.pdf',
      shape: 'circular',
      value: '0',
      max: '100',
    });

    // Round caps would paint a dot at dash length 0: the render zeroes the
    // arc opacity exactly at fraction 0.
    expect(getComputedStyle(indicator(zero)).opacity).toBe('0');
    expect(progressbar(zero).getAttribute('aria-valuenow')).toBe('0');
  });
});
