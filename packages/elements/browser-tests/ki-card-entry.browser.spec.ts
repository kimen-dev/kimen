// @spec:009-ki-card
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import axe from 'axe-core';
import { assert, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineCard } from '../dist/components/ki-card.js';
import { parkPointer } from './axe';
import { contrast, deepElements, over, parseColor } from './modes';
import type { Rgba } from './modes';

const browser = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

beforeAll(() => {
  defineButton();
  defineCard();
  const style = document.createElement('style');
  style.textContent = tokensCss + material3Css;
  document.head.append(style);
});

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
    await browser.emulateReducedMotion(motion);
    const scene = document.createElement('main');
    scene.dataset.kiTheme = theme;
    scene.dataset.kiColorScheme = scheme;
    scene.style.backgroundColor = 'var(--ki-surface-base)';
    scene.style.padding = 'var(--ki-space-xl)';
    scene.innerHTML = `
    <button tabindex="0">Before</button>
    <ki-card variant="outlined" style="animation-play-state: paused">
      <a slot="header" href="#report" tabindex="0">Quarterly report</a>
      <p>Data from the previous quarter.</p>
      <ki-button slot="footer" type="button" variant="primary">Bookmark</ki-button>
    </ki-card>
    <button tabindex="0">After</button>
  `;

    try {
      expect(matchMedia(`(prefers-reduced-motion: ${motion})`).matches).toBe(true);
      document.body.append(scene);
      const card = scene.querySelector('ki-card');
      assert.exists(card);
      const link = page.getByRole('link', { name: 'Quarterly report' });
      const footer = page.getByRole('button', { name: 'Bookmark' });
      const surface = () => card.shadowRoot?.querySelector('[part="card"]');
      await expect.poll(surface).toBeTruthy();
      await expect.element(footer).toBeVisible();
      await parkPointer();

      const panel = surface();
      const footerHost = card.querySelector('ki-button');
      const button = footerHost?.shadowRoot?.querySelector('[part="button"]');
      const before = scene.querySelector('button');
      const after = page.getByRole('button', { name: 'After' });
      assert.exists(panel);
      assert.exists(footerHost);
      assert.exists(button);
      assert.exists(before);

      const [entry] = card.getAnimations();
      if (motion === 'reduce') {
        expect(deepElements(card).flatMap((element) => element.getAnimations())).toEqual([]);
      } else {
        assert.exists(entry);
        await entry.ready;
      }
      const duration = Number(entry?.effect?.getComputedTiming().activeDuration ?? 0);
      if (entry) expect(duration).toBeGreaterThan(0);

      for (const fraction of entry ? [0, 0.5] : [0]) {
        if (entry) {
          entry.currentTime = duration * fraction;
          expect(getComputedStyle(card).translate).not.toBe('none');
        }

        before.focus();
        await userEvent.tab();
        await expect.element(link).toHaveFocus();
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
        await expect.element(after).toHaveFocus();
      }

      const { violations } = await axe.run(card, { runOnly: ['color-contrast'] });
      expect(violations).toEqual([]);
    } finally {
      scene.remove();
      await browser.emulateReducedMotion(null);
    }
  },
);
