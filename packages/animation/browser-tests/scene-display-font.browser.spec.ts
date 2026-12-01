import { expect, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-big-number.js';
import example from '../tests/fixtures/quantities/big-number.json';
import { caption, changed } from './fixture.js';
import { mountQuantities, stageSvg } from './quantities-fixture.js';

it('refits a paused figure when its inherited display font changes without the scene sheet', async () => {
  defineCustomElement();
  const host = document.createElement('div');
  host.style.setProperty('--ki-typography-family-display', 'serif');
  document.body.append(host);
  const input = { ...example, data: { ...example.data, value: Number.MAX_SAFE_INTEGER } };
  const time = 4;
  try {
    const scene = await mountQuantities('ki-scene-big-number', input, host);
    await scene.seek(time);
    const figure = (element: HTMLElement) => {
      const text = stageSvg(element).querySelector<SVGTextElement>('[part="n"] text');
      if (!text) throw new Error('Missing figure');
      return { font: getComputedStyle(text).fontSize, width: text.getBBox().width };
    };
    const original = figure(scene);
    host.style.setProperty('--ki-typography-family-display', 'monospace');
    const fresh = await mountQuantities('ki-scene-big-number', input, host);
    await fresh.seek(time);
    const expected = figure(fresh);
    expect(expected.font).not.toBe(original.font);
    await changed(() => figure(scene).font === expected.font);
    expect(figure(scene).width).toBeCloseTo(expected.width);
    expect(caption(scene)).toBe(input.say[1]);
    expect(scene.shadowRoot?.querySelector('input')?.valueAsNumber).toBe(time);
  } finally {
    host.remove();
  }
});
