import { expect, it } from 'vitest';
import { changedRating, ratingArtwork, ratingLabel } from './ki-rating.selection.js';

it('commits only a changed, available value', () => {
  expect(changedRating(3, 3.5, false)).toBe(3.5);
  expect(changedRating(3, 3, false)).toBeUndefined();
  expect(changedRating(3, 3.5, true)).toBeUndefined();
});

it('selects half-step artwork and formats repeated placeholders', () => {
  expect([1, 2, 3].map((position) => ratingArtwork(position, 1.5))).toEqual([
    'filled',
    'half',
    'empty',
  ]);
  expect(ratingLabel('{value}/{max} ({value})', 1.5, 3)).toBe('1.5/3 (1.5)');
});
