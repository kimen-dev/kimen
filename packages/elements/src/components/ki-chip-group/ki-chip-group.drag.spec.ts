import { expect, it } from 'vitest';
import { gapPosition } from './ki-chip-group.drag';

const pill = (left: number, top: number) => ({ left, right: left + 50, top, bottom: top + 30 });

it('inserts before the next chip in an inline gap', () => {
  expect(gapPosition([pill(0, 0), pill(60, 0), pill(120, 0)], 55, 15, false)).toEqual({
    index: 1,
    after: false,
  });
});

it('uses the end of the closest row even when there is another row', () => {
  expect(gapPosition([pill(0, 0), pill(60, 0), pill(0, 38)], 120, 33, false)).toEqual({
    index: 1,
    after: true,
  });
});

it('uses the left edge as the trailing end in RTL', () => {
  expect(gapPosition([pill(110, 0), pill(50, 0)], 40, 15, true)).toEqual({
    index: 1,
    after: true,
  });
});
