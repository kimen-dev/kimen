import { expect, it } from 'vitest';
import { restoreTarget } from './ki-checkpoint.behavior';

it('preserves the checkpoint ID only when restoration has a nonblank target', () => {
  expect(restoreTarget(true, ' c42 ')).toBe(' c42 ');
  expect(restoreTarget(true, ' ')).toBe('');
  expect(restoreTarget(false, 'c42')).toBe('');
});
