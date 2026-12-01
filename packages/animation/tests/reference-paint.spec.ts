import { expect, it } from 'vitest';

import timeline from '../browser-tests/fixtures/references/timeline/five-events/captured/step-00.json';
import waterfall from '../browser-tests/fixtures/references/waterfall/six-bars/captured/step-00.json';
import { type Paint, visible } from '../browser-tests/reference-paint.js';

it.each([
  { frame: waterfall, id: 'b1' },
  { frame: timeline, id: 'era' },
])('excludes the collapsed rectangle $id from the authored first frame', ({ frame, id }) => {
  const part = (frame as readonly Paint[]).find(({ part }) => part === id);
  if (!part) throw new Error(`Missing reference part ${id}`);
  expect(visible(part)).toBe(false);
  expect(visible({ ...part, transform: [1, 0, 0, 1, 0, 0] })).toBe(true);
  expect(
    visible({
      ...part,
      transform: [1, 0, 0, 1, 0, 0],
      geometry: { ...part.geometry, height: '0' },
    }),
  ).toBe(false);
});
