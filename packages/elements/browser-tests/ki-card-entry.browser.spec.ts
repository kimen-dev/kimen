// @spec:009-ki-card
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import axe from 'axe-core';
import { assert, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineCard } from '../dist/components/ki-card.js';
import { parkPointer } from './axe';
import { contrast, over, parseColor } from './modes';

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
      assert.exists(panel);
      const paper = parseColor(getComputedStyle(scene).backgroundColor);
      const fill = over(parseColor(getComputedStyle(panel).backgroundColor), paper);
      const panelInk = getComputedStyle(panel).color;
      const paintedContrast = (ink: string, background: typeof fill) => {
        // The card host composites its entire painted group onto the page.
        const foreground = over(parseColor(ink), background);
        const alpha = Number(getComputedStyle(card).opacity);
        return contrast(
          over({ ...foreground, a: alpha }, paper),
          over({ ...background, a: alpha }, paper),
        );
      };
      const checkText = (ink: string, localFill = fill) => {
        expect(paintedContrast(ink, localFill)).toBeGreaterThanOrEqual(4.5);
      };
      const checkFocus = (target: Element, background: typeof fill) => {
        const ring = getComputedStyle(target);
        expect(ring.outlineStyle).toBe('solid');
        expect(parseFloat(ring.outlineWidth)).toBeGreaterThan(0);
        expect(paintedContrast(ring.outlineColor, background)).toBeGreaterThanOrEqual(3);
      };

      const [entry] = card.getAnimations();
      if (motion === 'reduce') {
        expect(entry).toBeUndefined();
      } else {
        assert.exists(entry);
        await entry.ready;
        entry.currentTime = 0;
        expect(getComputedStyle(card).translate).not.toBe('none');
      }
      checkText(panelInk);
      expect(getComputedStyle(card).opacity).toBe('1');

      (page.getByRole('button', { name: 'Before' }).element() as HTMLElement).focus();
      await userEvent.tab();
      await expect.element(link).toHaveFocus();
      await expect.poll(() => getComputedStyle(panel).outlineStyle).toBe('solid');
      checkText(getComputedStyle(link.element()).color);
      checkFocus(panel, paper);

      if (entry) entry.currentTime = Number(entry.effect?.getComputedTiming().activeDuration) / 2;
      checkText(panelInk);
      checkFocus(panel, paper);
      await userEvent.tab();
      await expect.element(footer).toHaveFocus();
      const buttonStyle = getComputedStyle(footer.element());
      checkText(buttonStyle.color, over(parseColor(buttonStyle.backgroundColor), fill));
      checkFocus(footer.element(), fill);

      const { violations } = await axe.run(card, { runOnly: ['color-contrast'] });
      expect(violations).toEqual([]);
      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    } finally {
      scene.remove();
      await browser.emulateReducedMotion(null);
    }
  },
);
