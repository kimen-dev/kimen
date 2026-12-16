import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:024-ki-indicator
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
//
// The current-dot treatment is construction over theme tokens: the onmars
// pill is a transparent-center box whose border carries the paint (ring
// width = (block-size − hole) / 2), so "presents the current appearance" is
// measurable as the token-resolved geometry and paint of the dot-current
// part, and a theme that zeroes the hole collapses the same construction
// into a solid color-emphasized dot (material3).
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-indicator.js';
import manifestJson from '../generated/custom-elements.json?raw';
import { expectAccessible } from './axe';
import { alphaOf } from './contracts';
import { repaintedUnderForcedDark } from './color-scheme';

type KiIndicatorElement = HTMLElement & { count?: number; current?: number; label?: string };

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (reducedMotion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

const STYLE_ID = 'ki-indicator-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-indicator-browser-material3-token-style';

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
  document.head.appendChild(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.appendChild(style);
}

function landmark(): HTMLElement {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }
  return main;
}

function cleanup(): void {
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  document.documentElement.removeAttribute('dir');
  landmark().replaceChildren();
}

async function waitUntil(condition: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  expect(condition(), what).toBe(true);
}

/** Stencil renders async: wait until the row container exists. */
async function mount(
  container: HTMLElement,
  attributes: Record<string, string> = {},
): Promise<KiIndicatorElement> {
  ensureTokens();
  const el = document.createElement('ki-indicator') as KiIndicatorElement;
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  container.appendChild(el);
  await customElements.whenDefined('ki-indicator');
  await waitUntil(
    () => Boolean(el.shadowRoot?.querySelector('[part="indicator"]')),
    'ki-indicator did not render its row',
  );
  return el;
}

function dotsOf(el: KiIndicatorElement): HTMLElement[] {
  return Array.from(el.shadowRoot?.querySelectorAll<HTMLElement>('[part~="dot"]') ?? []);
}

function rowOf(el: KiIndicatorElement): HTMLElement {
  const row = el.shadowRoot?.querySelector<HTMLElement>('[part="indicator"]');
  expect(row).toBeTruthy();
  if (!row) {
    throw new Error('ki-indicator did not render its row');
  }
  return row;
}

function dotAt(el: KiIndicatorElement, index: number): HTMLElement {
  const dot = dotsOf(el)[index];
  expect(dot).toBeTruthy();
  if (!dot) {
    throw new Error(`ki-indicator has no dot at index ${String(index)}`);
  }
  return dot;
}

function currentIndexOf(el: KiIndicatorElement): number {
  const dots = dotsOf(el);
  const current = dots.filter((dot) => dot.getAttribute('part')?.includes('dot-current'));
  expect(current, 'exactly one dot presents the current appearance').toHaveLength(1);
  const only = current[0];
  if (!only) {
    throw new Error('ki-indicator has no current dot');
  }
  return dots.indexOf(only);
}

interface BoundedAttribute {
  name: string;
  maximum?: number;
}

/**
 * The bound the catalog enforces, read from the generated manifest (the
 * contract's `@maximum`): the component must cap at the same number, and
 * this is what fails if the two ever drift apart.
 */
function catalogMaximum(attribute: 'count' | 'current'): number {
  const manifest = JSON.parse(manifestJson) as {
    modules: { declarations: { tagName?: string; attributes?: BoundedAttribute[] }[] }[];
  };
  const maximum = manifest.modules
    .flatMap((module) => module.declarations)
    .find((declaration) => declaration.tagName === 'ki-indicator')
    ?.attributes?.find(({ name }) => name === attribute)?.maximum;
  if (maximum === undefined) {
    throw new Error(`the manifest declares no maximum for ki-indicator ${attribute}`);
  }
  return maximum;
}

/** The MarsUI standard easing curve, as the browser serializes it. */
const MARSUI_STANDARD_EASING = 'cubic-bezier(0.25, 0.1, 0.25, 1)';

/** What a viewer sees of the indicator: geometry and paint of its marks. */
function indicatorAppearance(el: KiIndicatorElement) {
  const resting = dotAt(el, 0);
  const current = dotAt(el, 1);
  const currentStyle = getComputedStyle(current);
  const currentRect = current.getBoundingClientRect();
  return {
    gap: currentRect.left - resting.getBoundingClientRect().right,
    currentWidth: currentRect.width,
    currentHeight: currentRect.height,
    ringWidth: Number.parseFloat(currentStyle.borderTopWidth),
    currentPaint: currentStyle.borderTopColor,
    restingPaint: getComputedStyle(resting).backgroundColor,
  };
}

describe('ki-indicator', () => {
  it('S1 renders one dot per position in a single row with only the second current, all from tokens', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    const dots = dotsOf(el);

    expect(dots).toHaveLength(5);
    expect(currentIndexOf(el)).toBe(1);

    // A single row: every dot vertically centered on the same line.
    const firstRect = dotAt(el, 0).getBoundingClientRect();
    const rowCenter = firstRect.top + firstRect.height / 2;
    for (const dot of dots) {
      const rect = dot.getBoundingClientRect();
      expect(Math.abs(rect.top + rect.height / 2 - rowCenter)).toBeLessThan(1);
    }

    // The onmars geometry (FR-007): 8px resting circles, a 32x16 current
    // pill and 6px between marks; the resting dots are visibly painted.
    expect(firstRect.width).toBe(8);
    expect(firstRect.height).toBe(8);
    const appearance = indicatorAppearance(el);
    expect(alphaOf(appearance.restingPaint)).toBeGreaterThan(0);
    expect(appearance.currentWidth).toBe(32);
    expect(appearance.currentHeight).toBe(16);
    expect(appearance.gap).toBe(6);

    // The MarsUI ring construction: transparent center, the paint on the
    // border, ring width = (block-size − hole) / 2 = (16 − 6) / 2, drawn in
    // the resting ink: in onmars the shape, not the colour, marks the
    // current position.
    expect(appearance.ringWidth).toBe(5);
    expect(appearance.currentPaint).toBe(appearance.restingPaint);
    expect(getComputedStyle(dotAt(el, 1)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('S2 moves the highlight and the exposed position text when the current position changes', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    expect(currentIndexOf(el)).toBe(1);
    expect(el.getAttribute('aria-label')).toBe('Slide position, 2 / 5');

    el.setAttribute('current', '3');

    await waitUntil(() => currentIndexOf(el) === 2, 'the highlight did not follow the change');
    expect(dotsOf(el)).toHaveLength(5);
    expect(el.getAttribute('aria-label')).toBe('Slide position, 3 / 5');
  });

  it('S3 clamps an out-of-range current position to the last dot', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '9' });
    expect(dotsOf(el)).toHaveLength(5);
    expect(currentIndexOf(el)).toBe(4);
    expect(el.getAttribute('aria-label')).toBe('Slide position, 5 / 5');
  });

  it.each(['next', '2nd', '2.5'])(
    'S4 falls an invalid current of %s back to the first dot',
    async (current) => {
      cleanup();
      const el = await mount(landmark(), { label: 'Slide position', count: '5', current });
      expect(dotsOf(el)).toHaveLength(5);
      expect(currentIndexOf(el)).toBe(0);
      expect(el.getAttribute('aria-label')).toBe('Slide position, 1 / 5');
    },
  );

  it.each(['5slides', '5.5'])(
    'drops the dots and accessible position for an invalid count of %s',
    async (count) => {
      cleanup();
      const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
      expect(dotsOf(el)).toHaveLength(5);

      el.setAttribute('count', count);

      await expect.poll(() => dotsOf(el)).toHaveLength(0);
      expect(el.hasAttribute('aria-label')).toBe(false);
    },
  );

  // The catalog rejects more positions than its bound, but markup and
  // scripts reach the element directly: one dot renders per position, so an
  // unbounded count is unbounded work (count="20000" built 20,001 nodes).
  it('renders no more positions than the catalog bound, whatever count asks for', async () => {
    cleanup();
    const bound = catalogMaximum('count');
    expect(catalogMaximum('current')).toBe(bound);
    const el = await mount(landmark(), {
      label: 'Slide position',
      count: '20000',
      current: '20000',
    });

    expect(dotsOf(el)).toHaveLength(bound);
    expect(currentIndexOf(el)).toBe(bound - 1);
    expect(el.getAttribute('aria-label')).toBe(
      `Slide position, ${String(bound)} / ${String(bound)}`,
    );

    // One past the bound is capped; the bound itself is untouched.
    el.count = bound + 1;
    el.current = 1;
    await waitUntil(() => currentIndexOf(el) === 0, 'the highlight did not follow the change');
    expect(dotsOf(el)).toHaveLength(bound);
    el.count = bound - 1;
    await waitUntil(() => dotsOf(el).length === bound - 1, 'a count under the bound was altered');
  });

  it('S5 renders the default appearance under an unrecognized variant attribute', async () => {
    cleanup();
    const control = await mount(landmark(), { label: 'Slide position', count: '3', current: '1' });
    const controlWidths = dotsOf(control).map((dot) => dot.getBoundingClientRect().width);

    const el = await mount(landmark(), {
      label: 'Slide position',
      count: '3',
      current: '1',
      variant: 'worm',
      size: 'lg',
    });

    // Unknown vocabulary from another design system matches no code path
    // and no selector: same anatomy, same token-resolved appearance.
    expect(dotsOf(el)).toHaveLength(3);
    expect(currentIndexOf(el)).toBe(0);
    expect(dotsOf(el).map((dot) => dot.getBoundingClientRect().width)).toEqual(controlWidths);
  });

  it('S6 reduced motion moves the highlight without transitional motion', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    // Reduced motion is switched on with the component in the document, as a
    // person turns it on: WebKit re-evaluates a component's media queries
    // only in the shadow roots present at the change, so an instance mounted
    // after it can keep the motion of one mounted before.
    await browserCommands.emulateReducedMotion('reduce');
    try {
      el.setAttribute('current', '3');
      await waitUntil(() => currentIndexOf(el) === 2, 'the highlight did not follow the change');

      // The computed transitions of every dot are inert (SC-004): durations
      // resolve to zero under prefers-reduced-motion by construction.
      for (const dot of dotsOf(el)) {
        const durations = getComputedStyle(dot)
          .transitionDuration.split(',')
          .map((duration) => Number.parseFloat(duration));
        for (const duration of durations) {
          expect(duration).toBe(0);
        }
      }
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  });

  it('S6 drives the highlight transfer with the MarsUI standard easing token', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('no-preference');
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });

    // The transfer transition rides duration AND easing tokens (the MarsUI
    // standard curve), never the UA default `ease`.
    const expectedTiming = MARSUI_STANDARD_EASING;
    for (const dot of dotsOf(el)) {
      const computed = getComputedStyle(dot);
      const timings = computed.transitionTimingFunction
        .split('),')
        .map((timing) => (timing.trim().endsWith(')') ? timing.trim() : `${timing.trim()})`));
      for (const timing of timings) {
        expect(timing).toBe(expectedTiming);
      }
      const properties = computed.transitionProperty.split(',').map((p) => p.trim());
      expect(properties).toContain('inline-size');
      expect(properties).toContain('background-color');
    }

    // The row's gated entrance is opacity-only (never layout) and settles
    // fully visible once the one-shot fade finishes. Poll the end state
    // itself: `el.getAnimations({subtree: true})` cannot see the transition
    // because in this Chromium it does not cross the shadow boundary, and the
    // fade may not even have STARTED yet on the frame after mount.
    expect(getComputedStyle(rowOf(el)).transitionProperty).toBe('opacity');
    const settleDeadline = Date.now() + 2000;
    while (getComputedStyle(rowOf(el)).opacity !== '1' && Date.now() < settleDeadline) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    expect(getComputedStyle(rowOf(el)).opacity).toBe('1');
    await browserCommands.emulateReducedMotion(null);
  });

  it('S7 adds no keyboard stop between two buttons', async () => {
    cleanup();
    const save = document.createElement('button');
    save.textContent = 'Previous';
    landmark().appendChild(save);
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    const next = document.createElement('button');
    next.textContent = 'Next';
    landmark().appendChild(next);

    save.focus();
    expect(document.activeElement).toBe(save);
    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(next);
    expect(el.contains(document.activeElement)).toBe(false);
    expect(el.shadowRoot?.activeElement ?? null).toBeNull();
  });

  it('S8 exposes one graphic named from label and position whose dots contribute nothing', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    el.id = 's8-indicator';

    // The REAL computed accessibility tree (Playwright ariaSnapshot): one
    // image named "<label>, <current> / <count>" and nothing below it.
    const snapshot = await browserCommands.ariaSnapshot('#s8-indicator');
    expect(snapshot.trim()).toBe('- img "Slide position, 2 / 5"');

    for (const dot of dotsOf(el)) {
      expect(dot.getAttribute('role')).toBeNull();
      expect(dot.getAttribute('aria-label')).toBeNull();
      expect(dot.getAttribute('aria-current')).toBeNull();
      expect(dot.getAttribute('tabindex')).toBeNull();
      expect(dot.textContent).toBe('');
    }

    await expectAccessible(document.body);
  });

  it('S8 an indicator without positions exposes no graphic at all', async () => {
    cleanup();
    const main = landmark();
    main.id = 's8-empty-landmark';
    const el = await mount(main, { label: 'Slide position' });

    // Zero dots convey nothing: the empty row is decorative, never an unnamed
    // or misleadingly named image in the computed accessibility tree.
    expect(dotsOf(el)).toHaveLength(0);
    expect(await browserCommands.ariaSnapshot('#s8-empty-landmark')).not.toContain('img');
    await expectAccessible(document.body);
  });

  it('S10 honors a forced dark scheme: the resting dots and the current one repaint', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });

    expect(await repaintedUnderForcedDark(el)).toEqual(
      expect.arrayContaining(['dot', 'dot-current']),
    );
  });

  it('S9 restyles size, shape, spacing and colors through material3 tokens alone', async () => {
    cleanup();
    ensureTokens();
    const onmars = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });
    const before = indicatorAppearance(onmars);
    const markup = onmars.outerHTML;
    onmars.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '2' });

    expect(el.outerHTML).toBe(markup);
    // Uniform 8dp circles at 8dp gaps: emphasis by color alone (the M2
    // pager-dot reading recorded in the theme token values).
    const after = indicatorAppearance(el);
    expect(after.currentWidth).toBe(8);
    expect(after.currentHeight).toBe(8);
    expect(before.currentWidth).toBe(32);
    expect(after.gap).toBe(8);
    expect(before.gap).toBe(6);
    // The zeroed hole collapses the ring into a solid current dot (the ring
    // is half the dot's block size), painted in the theme's current color:
    // colour alone tells it from the resting fill.
    expect(after.ringWidth).toBe(after.currentHeight / 2);
    expect(after.currentPaint).not.toBe(after.restingPaint);
    expect(after.currentPaint).not.toBe(before.currentPaint);
    expect(after.restingPaint).not.toBe(before.restingPaint);

    await expectAccessible(document.body);
  });

  it('S11 the first position leads the row from the right edge in a right-to-left document', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount(landmark(), { label: 'Slide position', count: '5', current: '1' });

    expect(currentIndexOf(el)).toBe(0);
    // Physical right edge: the first position's dot is the rightmost and
    // flush with the row's right edge (logical flow, zero direction code).
    const rowRect = rowOf(el).getBoundingClientRect();
    const first = dotAt(el, 0).getBoundingClientRect();
    const last = dotAt(el, 4).getBoundingClientRect();
    expect(Math.abs(first.right - rowRect.right)).toBeLessThan(1);
    expect(first.left).toBeGreaterThan(last.right);
    document.documentElement.removeAttribute('dir');
  });
});
