import { expect, it } from 'vitest';

import timeline from '../browser-tests/fixtures/references/timeline/five-events/captured/step-00.json';
import waterfall from '../browser-tests/fixtures/references/waterfall/six-bars/captured/step-00.json';
import {
  drawFraction,
  type Paint,
  pathCommands,
  type PaintRecord,
  visible,
} from '../browser-tests/reference-paint.js';

it('compares path geometry across SVG serialization formats and detects a changed curve', () => {
  const authored = pathCommands('M 330 192 C 372 206 414 228 452 262');
  expect(pathCommands('M330,192 C3.72e2 206.0 414 228 452 262')).toEqual(authored);
  expect(pathCommands('M330,192C372 206 414 256 452 262')).not.toEqual(authored);
  expect(pathCommands('M330,192c372 206 414 228 452 262')).not.toEqual(authored);
});

it('detects an undrawn route and rejects a missing normalized draw setup', () => {
  const route: PaintRecord = {
    part: 'rt',
    kind: 'path',
    geometry: { d: 'M330 192C372 206 414 228 452 262', pathLength: '1' },
    effects: [],
    transform: [],
    paint: { 'stroke-dasharray': '1px, 1px', 'stroke-dashoffset': '0px' },
  };
  expect(drawFraction(route)).toBe(1);
  expect(drawFraction({ ...route, paint: { ...route.paint, 'stroke-dashoffset': '1px' } })).toBe(0);
  expect(
    drawFraction({ ...route, paint: { ...route.paint, 'stroke-dasharray': 'none' } }),
  ).toBeNaN();
});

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
