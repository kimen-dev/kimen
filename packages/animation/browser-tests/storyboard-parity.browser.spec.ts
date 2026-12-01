// @spec:275-animation-agent-tools
/* eslint-disable @nx/enforce-module-boundaries -- Workspace-only fixtures shared by the browser and MCP tests. */
import { expect, it } from 'vitest';

import { scenePaintRecords } from '../../../scripts/lib/scene-paint-records.mjs';
import base from '../../tokens/dist/css/tokens.css?raw';
import fontUrl from '../../tokens/fonts/InstrumentSansVariable.woff2?url';
import { defineCustomElement } from '../dist/components/ki-scene-process.js';
import { caption, mount } from './fixture.js';
import frameOne from './fixtures/node-storyboard/process-four-step-1.svg?raw';
import frameTwo from './fixtures/node-storyboard/process-four-step-2.svg?raw';
import frameThree from './fixtures/node-storyboard/process-four-step-3.svg?raw';
import frameFour from './fixtures/node-storyboard/process-four-step-4.svg?raw';
import frameFive from './fixtures/node-storyboard/process-four-step-5.svg?raw';
import profile from './fixtures/references/process/four-items/profile.json';
import spec from './fixtures/references/process/four-items/spec.json';

it('S5 S6 matches the browser Stage geometry and paint at every Process cue end', async () => {
  const font = new FontFace('Instrument Sans', `url(${fontUrl})`, { weight: '100 900' });
  const sheet = document.createElement('style');
  sheet.textContent = base;
  const region = document.createElement('section');
  region.setAttribute('data-ki-theme', 'onmars');
  region.setAttribute('data-ki-color-scheme', 'light');
  document.head.append(sheet);
  document.body.append(region);
  try {
    document.fonts.add(await font.load());
    defineCustomElement();
    const scene = await mount(spec, region);
    scene.locale = profile.locale;
    scene.motion = 'full';
    const frames = [frameOne, frameTwo, frameThree, frameFour, frameFive];
    expect(frames).toHaveLength(profile.times.length);
    for (const [index, time] of profile.times.entries()) {
      await scene.seek(time);
      const browser = scene.shadowRoot?.querySelector('svg');
      const doc = new DOMParser().parseFromString(frames[index] ?? '', 'image/svg+xml');
      const standalone = document.importNode(doc.documentElement, true);
      if (!browser || !(standalone instanceof SVGSVGElement)) throw new Error('Missing frame SVG');
      region.append(standalone);
      try {
        expect(caption(scene)).toBe(spec.say[index]);
        expect(standalone.getAttribute('aria-label')).toBe(spec.say[index]);
        expect(getComputedStyle(standalone.querySelector('rect') ?? standalone).fill).toBe(
          getComputedStyle(browser).backgroundColor,
        );
        // The Process card and storyboard use the same authored stage units.
        // Screen CTMs give the shadow Stage and each SVG's parts a common
        // coordinate space before removing the responsive viewport transform.
        expect(
          scenePaintRecords(standalone, 'part', 'screen'),
          `Frame ${String(index + 1)} at ${String(time)}s`,
        ).toEqual(scenePaintRecords(browser, 'part', 'screen'));
      } finally {
        standalone.remove();
      }
    }
  } finally {
    region.remove();
    sheet.remove();
    document.fonts.delete(font);
  }
});
