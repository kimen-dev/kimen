import { expect, it } from 'vitest';
import { completedStepHref } from './ki-stepper.state';

it('only creates a generated destination for completed steps without an authored link', () => {
  expect(completedStepHref('done', ' #account ', false)).toBe('#account');
  expect(completedStepHref('current', '#account', false)).toBeUndefined();
  expect(completedStepHref('done', '#account', true)).toBeUndefined();
  expect(completedStepHref('done', undefined, false)).toBeUndefined();
});
