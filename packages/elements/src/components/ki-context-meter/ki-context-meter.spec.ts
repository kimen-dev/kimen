import { expect, it } from 'vitest';
import { normalizeContext, normalizeSegments } from './ki-context-meter.data';

it('handles invalid and over-capacity counts without overflowing the meter', () => {
  expect(normalizeContext(20, 0)).toEqual({ value: 0, capacity: 0, share: 0 });
  expect(normalizeContext(200, 100)).toEqual({ value: 100, capacity: 100, share: 1 });
  expect(normalizeContext(-4, 100)).toEqual({ value: 0, capacity: 100, share: 0 });
});

it('ignores malformed slices and caps the displayed total at the used count', () => {
  expect(
    normalizeSegments([{ label: 'Files', value: 30 }, null, { label: 'Chat', value: 90 }], 100),
  ).toEqual([
    { label: 'Files', value: 30 },
    { label: 'Chat', value: 70 },
  ]);
});
