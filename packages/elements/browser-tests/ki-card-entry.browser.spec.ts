// @spec:009-ki-card
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import axe from 'axe-core';
import { afterAll, assert, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineCard } from '../dist/components/ki-card.js';
import { parkPointer } from './axe';
import { mediaPreferencePollOptions } from './media-preference';
import { contrast, deepElements, over, parseColor } from './modes';
import type { Rgba } from './modes';
import { expectFocused } from './release-focus';

const browser = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

let probe: HTMLElement;
let tokenStyle: HTMLStyleElement;

beforeAll(async () => {
  defineButton();
  defineCard();
  tokenStyle = document.createElement('style');
  tokenStyle.textContent = tokensCss + material3Css;
  document.head.append(tokenStyle);

  // WebKit updates media queries in shadow roots already mounted when
  // Playwright changes the preference. Keep both component sheets mounted
  // while switching, then mount a fresh card to test its actual entry.
  probe = document.createElement('div');
  probe.inert = true;
  probe.style.cssText = 'position:fixed;inline-size:0;block-size:0;overflow:clip;visibility:hidden';
  probe.innerHTML = '<ki-card><ki-button>Motion witness</ki-button></ki-card>';
  document.body.append(probe);
  // expect.poll only runs inside a test; wait for the witness render here.
  await vi.waitUntil(
    () => probe.querySelector('ki-button')?.shadowRoot?.querySelector('[part="button"]'),
    { timeout: 5_000 },
  );
});

afterAll(() => {
  probe.remove();
  tokenStyle.remove();
});

async function setEntryMotion(motion: 'reduce' | 'no-preference') {
  await browser.emulateReducedMotion(motion);
  const card = probe.querySelector('ki-card');
  const button = probe.querySelector('ki-button')?.shadowRoot?.querySelector('[part="button"]');
  assert.exists(card);
  assert.exists(button);
  const allowsMotion = motion === 'no-preference';
  await expect
    .poll(
      () => ({
        media: matchMedia(`(prefers-reduced-motion: ${motion})`).matches,
        card: getComputedStyle(card).animationName.includes('ki-card-enter'),
        button: Number.parseFloat(getComputedStyle(button).transitionDuration) > 0,
      }),
      mediaPreferencePollOptions,
    )
    .toEqual({ media: true, card: allowsMotion, button: allowsMotion });
}

function pauseEntryStyles(card: HTMLElement) {
  // Adopt this before connection so a short animation on a rendered shadow
  // descendant cannot finish before Playwright has found the controls.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    :host, *, *::before, *::after {
      animation-play-state: paused !important;
    }
    ::slotted(*) {
      animation-play-state: paused !important;
    }
  `);
  for (const element of deepElements(card)) {
    const root = element.shadowRoot;
    if (root) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  }
}

function describeAnimation(animation: Animation) {
  const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
  const element =
    target instanceof Element
      ? [target.localName, target.getAttribute('part')].filter(Boolean).join(' ')
      : undefined;
  return {
    name: animation instanceof CSSAnimation ? animation.animationName : animation.constructor.name,
    element,
  };
}

// Build the paint stack from the focused control up through its shadow
// and slot ancestors. Opacity composites each group as one layer.
function layerOver(foreground: Rgba, background: Rgba): Rgba {
  const under = background.a * (1 - foreground.a);
  const a = foreground.a + under;
  if (a === 0) return { r: 0, g: 0, b: 0, a };
  return {
    r: (foreground.r * foreground.a + background.r * under) / a,
    g: (foreground.g * foreground.a + background.g * under) / a,
    b: (foreground.b * foreground.a + background.b * under) / a,
    a,
  };
}

function paintedContrast(target: Element, color: string, scene: HTMLElement, outline = false) {
  let foreground = parseColor(color);
  let background: Rgba = { r: 0, g: 0, b: 0, a: 0 };
  let node: Element | null = target;
  while (node !== scene) {
    assert.exists(node);
    const style = getComputedStyle(node);
    // An outline paints outside its element's background.
    if (!outline || node !== target) {
      const fill = parseColor(style.backgroundColor);
      foreground = layerOver(foreground, fill);
      background = layerOver(background, fill);
    }
    const opacity = Number(style.opacity);
    foreground.a *= opacity;
    background.a *= opacity;
    const root = node.getRootNode();
    node =
      node.assignedSlot ?? node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  const canvas = parseColor(getComputedStyle(scene).backgroundColor);
  return contrast(over(foreground, canvas), over(background, canvas));
}

function checkFocus(target: Element, scene: HTMLElement) {
  const style = getComputedStyle(target);
  expect(style.outlineStyle).toBe('solid');
  expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThan(0);
  expect(paintedContrast(target, style.outlineColor, scene, true)).toBeGreaterThanOrEqual(3);
}

const cases = (['onmars', 'material3'] as const).flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    (['no-preference', 'reduce'] as const).map((motion) => ({ theme, scheme, motion })),
  ),
);

it.each(cases)(
  'S17 preserves entry contrast and focus in $theme $scheme ($motion)',
  async ({ theme, scheme, motion }) => {
    const scene = document.createElement('main');
    scene.dataset.kiTheme = theme;
    scene.dataset.kiColorScheme = scheme;
    scene.style.backgroundColor = 'var(--ki-surface-base)';
    scene.style.padding = 'var(--ki-space-xl)';
    try {
      await setEntryMotion(motion);
      await parkPointer();
      scene.innerHTML = `
        <button tabindex="0">Before</button>
        <ki-card variant="outlined">
          <a slot="header" href="#report" tabindex="0">Quarterly report</a>
          <p>Data from the previous quarter.</p>
          <ki-button slot="footer" type="button" variant="primary">Bookmark</ki-button>
        </ki-card>
        <button tabindex="0">After</button>
      `;
      const card = scene.querySelector('ki-card');
      assert.exists(card);
      const footerHost = card.querySelector('ki-button');
      assert.exists(footerHost);
      if (motion === 'no-preference') {
        assert.exists(card.shadowRoot);
        assert.exists(footerHost.shadowRoot);
        pauseEntryStyles(card);
      }
      document.body.append(scene);
      const link = page.getByRole('link', { name: 'Quarterly report' });
      const surface = () => card.shadowRoot?.querySelector('[part="card"]');
      await expect.poll(surface).toBeTruthy();
      await expect.poll(() => footerHost.shadowRoot?.querySelector('[part="button"]')).toBeTruthy();

      const panel = surface();
      const button =
        footerHost.shadowRoot?.querySelector<HTMLButtonElement>('button[part="button"]');
      const before = scene.querySelector('button');
      const after = page.getByRole('button', { name: 'After' });
      assert.exists(panel);
      assert.exists(button);
      assert.exists(before);

      const animations = deepElements(card).flatMap((element) => element.getAnimations());
      if (motion === 'reduce') {
        expect(animations.map(describeAnimation), 'animations in the rendered card').toEqual([]);
      } else {
        expect(card.getAnimations().map(describeAnimation)).toContainEqual({
          name: 'ki-card-enter',
          element: 'ki-card',
        });
        for (const animation of animations) animation.pause();
        await Promise.all(animations.map((animation) => animation.ready));
      }

      // Stencil creates the controls before it reveals their populated slots.
      // In reduced motion there is no animation readiness wait before Tab.
      await expect.element(link).toBeVisible();
      await expect.element(button).toBeVisible();
      // Give the test iframe focus before anchoring the keyboard sequence.
      await userEvent.click(before);

      for (const fraction of motion === 'no-preference' ? [0, 0.5] : [0]) {
        for (const animation of animations) {
          const timing = animation.effect?.getComputedTiming();
          assert.exists(timing);
          const duration = Number(timing.activeDuration);
          expect(duration).toBeGreaterThan(0);
          expect(Number.isFinite(duration)).toBe(true);
          animation.currentTime = (timing.delay ?? 0) + duration * fraction;
        }
        if (motion === 'no-preference') expect(getComputedStyle(card).translate).not.toBe('none');

        before.focus();
        expect(document.hasFocus(), 'the test document has keyboard focus').toBe(true);
        expect(document.activeElement, 'Tab starts at the Before button').toBe(before);
        await userEvent.tab();
        await expectFocused(link);
        await expect.poll(() => getComputedStyle(panel).outlineStyle).toBe('solid');
        expect(
          paintedContrast(link.element(), getComputedStyle(link.element()).color, scene),
        ).toBeGreaterThanOrEqual(4.5);
        checkFocus(panel, scene);

        await userEvent.tab();
        await expect
          .poll(() => [document.activeElement, footerHost.shadowRoot?.activeElement])
          .toEqual([footerHost, button]);
        expect(
          paintedContrast(button, getComputedStyle(button).color, scene),
        ).toBeGreaterThanOrEqual(4.5);
        checkFocus(button, scene);
        await userEvent.tab();
        await expectFocused(after);
      }

      const { violations } = await axe.run(card, { runOnly: ['color-contrast'] });
      expect(violations).toEqual([]);
    } finally {
      scene.remove();
      await browser.emulateReducedMotion(null);
    }
  },
);
