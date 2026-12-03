import { expect, it } from 'vitest';
import { avatarVisibleCount } from './ki-avatar-group.roster';

it('caps a roster only at positive whole numbers', () => {
  expect(avatarVisibleCount(8, 3)).toBe(3);
  expect(avatarVisibleCount(2, 3)).toBe(2);
  for (const invalid of [undefined, 0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(avatarVisibleCount(8, invalid)).toBe(8);
  }
});
