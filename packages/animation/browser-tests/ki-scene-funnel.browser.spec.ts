// @spec:269-scenes-mechanisms-a
import { afterEach, beforeAll, beforeEach, it } from 'vitest';

import { defineCustomElement } from '../dist/components/ki-scene-funnel.js';
import { definition } from '../src/scenes/funnel.js';
import input from './fixtures/references/funnel/four-stages/spec.json';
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

const fixture = { descriptor: definition.descriptor, input, define: defineCustomElement };
const long = 'A detailed label with several words that need fitting';

beforeAll(defineCustomElement);
beforeEach(() => {
  stylesheet(tokenCss);
});
afterEach(() => {
  document.body.replaceChildren();
});

it('S25 plays the authored captions in order', () => checkPlayback(fixture));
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
