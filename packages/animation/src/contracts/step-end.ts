import type { Schedule } from './scene-definition.js';

export function stepEnd(schedule: Schedule, index: number): number {
  const following = schedule.steps[index + 1];
  return following ? (Math.round(following[0] * 1000) - 1) / 1000 : schedule.duration;
}
