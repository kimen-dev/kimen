import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import sansUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture asset.
import serifUrl from '../../tokens/fonts/NewsreaderOnmars.woff2?url';

import { defineCustomElement } from '../dist/components/ki-scene-big-number.js';
import example from '../tests/fixtures/quantities/big-number.json';
import { caption, changed } from './fixture.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

it('refits a paused figure when its inherited display font changes without the scene sheet', async () => {
  defineCustomElement();
  const serif = await new FontFace('SceneTestSerif', `url(${serifUrl})`, {
    weight: '100 900',
  }).load();
  const sans = await new FontFace('SceneTestSans', `url(${sansUrl})`, { weight: '100 900' }).load();
  // Firefox registers the face but returns undefined from add().
  document.fonts.add(serif);
  document.fonts.add(sans);
  const host = document.createElement('div');
  host.style.setProperty('--ki-typography-family-display', serif.family);
  document.body.append(host);
  // Both bundled faces have these glyphs. The grouped digit run is wider
  // than the figure lane in both faces, with different advance widths.
  const input = { ...example, data: { ...example.data, value: 999_999_999_999_999 } };
  const time = 4;
  try {
    expect(document.fonts.has(serif)).toBe(true);
    expect(document.fonts.has(sans)).toBe(true);
    expect(getComputedStyle(host).getPropertyValue('--ki-scene-font-display')).toBe('');
    const scene = await mountQuantities('ki-scene-big-number', input, host);
    await scene.seek(time);
    const figure = (element: HTMLElement) => {
      // The card's figure is one number, emitted as a text part directly.
      const text = stageSvg(element).querySelector<SVGTextElement>('text[part="n"]');
      if (!text) throw new Error('Missing figure');
      const { fontSize, fontFamily } = getComputedStyle(text);
      return {
        fontSize,
        fontFamily: fontFamily.replace(/['"]/gu, ''),
        width: text.getBBox().width,
      };
    };
    const original = figure(scene);
    expect(original.fontFamily).toBe(serif.family);
    host.style.setProperty('--ki-typography-family-display', sans.family);
    const fresh = await mountQuantities('ki-scene-big-number', input, host);
    await fresh.seek(time);
    const expected = figure(fresh);
    expect(expected.fontFamily).toBe(sans.family);
    expect(expected.fontSize).not.toBe(original.fontSize);
    await changed(() => figure(scene).fontSize === expected.fontSize);
    expect(figure(scene).fontFamily).toBe(expected.fontFamily);
    expect(figure(scene).width).toBeCloseTo(expected.width);
    expect(caption(scene)).toBe(input.say[1]);
    expect(
      (
        page
          .elementLocator(scene)
          .getByRole('slider', { name: 'Timeline', exact: true })
          .element() as HTMLInputElement
      ).valueAsNumber,
    ).toBe(time);
  } finally {
    host.remove();
    document.fonts.delete(serif);
    document.fonts.delete(sans);
  }
});
