import { expect, it } from 'vitest';
import { completedSteps, isStep, runningSteps } from './ki-plan.behavior';

it('keeps only valid named steps and counts completed steps', () => {
  const values: unknown[] = [
    { text: 'Read', state: 'done' },
    { text: '', state: 'done' },
    { text: 'Chart', state: 'running' },
    { text: 'Skipped', state: 'skipped', detail: false },
    { text: 'Pending', state: 'todo' },
  ];
  const steps = values.filter(isStep);
  expect(steps.map(({ text }) => text)).toEqual(['Read', 'Chart', 'Pending']);
  expect(completedSteps(steps)).toBe(1);
  expect(runningSteps(steps, 'Running {step} {number}/{total}')).toBe('Running Chart 2/3');
});
