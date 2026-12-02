// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-flow.js';
import { definition } from '../src/scenes/flow.js';
import input from './fixtures/references/flow/two-yes-steps/spec.json';
import {
  checkBounds,
  checkInvalid,
  checkKeyboard,
  checkPart,
  checkPlayback,
  checkReduced,
  stylesheet,
  tokenCss,
} from './mechanisms-browser.js';
import { playbackTestTimeout } from './playback.js';

const fixture = { descriptor: definition.descriptor, input, define: defineCustomElement };
const long = 'A detailed label with several words that need fitting';

beforeAll(defineCustomElement);
beforeEach(() => {
  stylesheet(tokenCss);
});
afterEach(() => {
  document.body.replaceChildren();
});

it('S1 plays the authored captions in order', () => checkPlayback(fixture), playbackTestTimeout);
it.each([2, 6])('S2 contains the text and draws the parts with %i items', async (count) => {
  const data = { ...input.data, yes: Array.from({ length: count }, () => long) };
  await checkBounds(fixture, data, [
    'r',
    'f',
    'c',
    ...Array.from({ length: count - 2 }, (_, index) => `y${String(index)}`),
  ]);
});
it('S3 reports all errors and clears the previous stage', () =>
  checkInvalid(fixture, { ...input.data, yes: [4], noLabel: '' }));
it('S4 shows the same step ends in reduced motion', () => checkReduced(fixture));
it('S5 advances by keyboard and keeps visible focus', () => checkKeyboard(fixture));
it('S6 repaints one part through its token', () =>
  checkPart(fixture, 'o', 'r', 2.199, ' rect', 'node'));
