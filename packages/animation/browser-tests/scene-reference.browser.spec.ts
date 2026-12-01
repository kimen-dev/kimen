import { expect, it } from 'vitest';
import { commands } from 'vitest/browser';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { mount } from './fixture.js';
import profile from './fixtures/references/process/four-items/profile.json';
import input from './fixtures/references/process/four-items/spec.json';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import base from '../../tokens/dist/css/tokens.css?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser fixture assets.
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';

const captured = import.meta.glob<unknown>(
  './fixtures/references/process/four-items/captured/step-*.json',
  {
    import: 'default',
    eager: true,
  },
);

it.skipIf(!navigator.userAgent.includes('Chrome/'))(
  'matches the captured authored Process step ends',
  async (context) => {
    if (Object.keys(captured).length === 0 && !(await commands.referenceGateArmed())) {
      context.skip('Reference capture pending on a browser-capable checkout');
      return;
    }
    expect(Object.keys(captured)).toHaveLength(profile.times.length);
    const style = document.createElement('style');
    style.textContent =
      base +
      `
      ki-scene-process { --ki-scene-font-body: "Instrument Sans"; }
      ki-scene-process::part(rail) { --ki-scene-connector: var(--ki-outline-control); }
    `;
    document.head.append(style);
    const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
    document.fonts.add(await font.load());
    defineCustomElement();
    const scene = await mount(input);
    scene.locale = profile.locale;
    scene.motion = 'full';
    try {
      for (const [index, time] of profile.times.entries()) {
        await scene.seek(time);
        const svg = scene.shadowRoot?.querySelector('svg');
        if (!svg) throw new Error('Missing rendered stage');
        const key = `./fixtures/references/process/four-items/captured/step-${String(index).padStart(2, '0')}.json`;
        expect(scenePaintRecords(svg)).toEqual(captured[key]);
      }
    } finally {
      style.remove();
      scene.remove();
      document.fonts.delete(font);
    }
  },
);

it('records a CSS box shift and ignores an inert SVG wrapper', async () => {
  defineCustomElement();
  const scene = await mount(input);
  try {
    await scene.seek(2.199);
    const svg = scene.shadowRoot?.querySelector('svg');
    const box = svg?.querySelector<SVGRectElement>('[part="b0"] rect');
    if (!svg || !box?.parentNode) throw new Error('Missing reference box');
    const paint = scenePaintRecords(svg);
    const wrapper = document.createElementNS(svg.namespaceURI, 'g');
    box.parentNode.insertBefore(wrapper, box);
    wrapper.append(box);
    expect(scenePaintRecords(svg)).toEqual(paint);
    const x = box.getAttribute('x');
    const before = box.getBBox().x;
    box.style.setProperty('x', `${String(before + 1)}px`);
    expect(box.getAttribute('x')).toBe(x);
    expect(box.getBBox().x).toBeCloseTo(before + 1);
    expect(scenePaintRecords(svg)).not.toEqual(paint);
  } finally {
    scene.remove();
  }
});
