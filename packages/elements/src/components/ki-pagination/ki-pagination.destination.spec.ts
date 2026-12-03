import { expect, it } from 'vitest';
import { pageDestination } from './ki-pagination.model';

it('fills every page token and leaves absent or static destinations undefined', () => {
  expect(pageDestination('/results/{page}#page-{page}', 6)).toBe('/results/6#page-6');
  expect(pageDestination('?page=6', 8)).toBeUndefined();
  expect(pageDestination(undefined, 8)).toBeUndefined();
});
