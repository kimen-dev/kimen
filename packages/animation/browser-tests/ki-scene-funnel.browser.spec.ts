// eslint-disable-next-line @nx/enforce-module-boundaries -- Shared workspace-only browser evidence.
import { requireForcedColorsQuery } from '../../elements/browser-tests/suite-applicability';
// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';

import { defineCustomElement } from '../dist/components/ki-scene-funnel.js';
import { definition } from '../src/scenes/funnel.js';
import { changed } from './fixture.js';
import input from './fixtures/references/funnel/four-stages/spec.json';
import {
  checkBounds,
  checkInvalid,
  checkKeyboard,
  checkPart,
  checkPlayback,
  checkReduced,
  mountScene,
  stage,
  stylesheet,
  tokenCss,
} from './mechanisms-browser.js';
import { playbackTestTimeout } from './playback.js';

const fixture = { descriptor: definition.descriptor, input, define: defineCustomElement };
const long = 'A detailed label with several words that need fitting';
const arabic = 'شرح مفصل لمجموعات المشاركين في المراحل المتتالية';

beforeAll(defineCustomElement);
beforeEach(() => {
  stylesheet(tokenCss);
});
afterEach(() => {
  document.body.replaceChildren();
});

it('S25 plays the authored captions in order', () => checkPlayback(fixture), playbackTestTimeout);
it.each([2, 6])('S26 contains the text and draws the parts with %i items', async (count) => {
  const data = {
    ...input.data,
    stages: Array.from({ length: count }, (_, index) => ({
      label: long,
      value: (count - index) * 100,
    })),
    drops: Array.from({ length: count - 1 }, () => long),
  };
  await checkBounds(
    fixture,
    data,
    Array.from({ length: count }, (_, index) => `b${String(index)}`),
  );
});
it.each([2, 6])(
  'S26 keeps all %i long RTL stage labels and their drops at double font scale',
  async (count) => {
    const data = {
      stages: Array.from({ length: count }, (_, index) => ({
        label: arabic,
        value: count - index,
      })),
      drops: Array.from({ length: count - 1 }, () => arabic),
    };
    const labels = [
      ...data.stages.map((_, i) => `t${String(i)}`),
      ...data.drops.map((_, i) => `l${String(i)}`),
    ];
    await checkBounds(fixture, data, labels, true);
  },
);
it('S26 identifies the largest loss in the drawing and image description', async () => {
  const scene = await mountScene('funnel', input);
  const image = page.getByRole('img', { name: definition.descriptor.name });
  const cue = () => {
    const bracket = stage(scene).querySelector('path[part="loss"]');
    if (!bracket) throw new Error('Missing loss bracket');
    return bracket;
  };
  const opening = cue();
  expect(opening.getAttribute('d')).toMatch(/^M624 70\s*H632\s*V140\s*H624$/u);
  expect(getComputedStyle(opening).strokeDashoffset).toBe('1px');
  // S26 describes the current frame. Font changes rebuild the stage and detach its old parts.
  scene.style.setProperty('--ki-scene-font-scale', '1.1');
  await scene.seek(9.2);
  await changed(() => !opening.isConnected);
  expect(cue().getAttribute('d')).toBe(opening.getAttribute('d'));
  expect(getComputedStyle(cue()).strokeDashoffset).toBe('0px');
  await expect.element(image).toHaveAccessibleDescription('Visits → Sign-ups (−76%)');
  await scene.goToStep(0);
  expect(getComputedStyle(cue()).strokeDashoffset).toBe('1px');
  await expect.element(image).not.toHaveAccessibleDescription();
});
it('S26 draws the loss bracket in forced colours', async (context) => {
  await commands.emulateForcedColors('active');
  try {
    await requireForcedColorsQuery(context);
    const scene = await mountScene('funnel', input);
    await scene.seek(9.2);
    const svg = stage(scene);
    const bracket = svg.querySelector('path[part="loss"]');
    expect(bracket).not.toBeNull();
    const paint = getComputedStyle(bracket ?? svg);
    expect(paint.stroke).not.toBe('none');
    expect(paint.stroke).not.toBe(getComputedStyle(svg).backgroundColor);
    expect(paint.strokeDashoffset).toBe('0px');
  } finally {
    await commands.emulateForcedColors(null);
  }
});
it('S27 reports all errors and clears the previous stage', () =>
  checkInvalid(fixture, {
    stages: [
      { label: '', value: -1 },
      { label: 'Two', value: 3 },
    ],
    drops: ['One', 'Two'],
  }));
it('S28 shows the same step ends in reduced motion', () => checkReduced(fixture));
it('S29 advances by keyboard and keeps visible focus', () => checkKeyboard(fixture));
it('S30 repaints one part through its token', () =>
  checkPart(fixture, 'b0', 'b1', 3.599, '', 'mark'));
