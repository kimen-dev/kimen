import { expect, it } from 'vitest';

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
    if (Object.keys(captured).length === 0) {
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
