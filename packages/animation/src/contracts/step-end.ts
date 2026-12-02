import type { Schedule } from './scene-definition.js';

export function stepEnd(schedule: Schedule, index: number): number {
  const following = schedule.steps[index + 1];
  if (!following) return schedule.duration;
  const start = schedule.steps[index]?.[0] ?? 0;
  return Math.max(start, (Math.round(following[0] * 1000) - 1) / 1000);
}
