import { fieldValue } from '../contracts/scene-definition.js';

/** The result of checking or registering a custom scene. */
export interface CustomSceneResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

/** Check custom scene metadata without invoking the drawing function. */
export function checkCustomScene(definition: unknown): CustomSceneResult {
  const id = fieldValue(definition, 'id');
  const duration = fieldValue(definition, 'duration');
  const steps = fieldValue(definition, 'steps');
  const errors: string[] = [];
  if (typeof id !== 'string' || !/^[a-z0-9-]+\/[a-z0-9-]+$/u.test(id))
    errors.push('id must be namespaced, such as "acme/checkout".');
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0)
    errors.push('duration must be a positive finite number of seconds.');
  if (typeof fieldValue(definition, 'build') !== 'function')
    errors.push('build must be a function.');
  if (!Array.isArray(steps) || steps.length === 0) {
    errors.push('steps must contain at least one [time, say] cue.');
  } else {
    let previous = -1;
    for (let index = 0; index < steps.length; index += 1) {
      const cue = fieldValue(steps, String(index));
      const time = fieldValue(cue, '0');
      const say = fieldValue(cue, '1');
      const path = `steps[${String(index)}]`;
      if (
        !Array.isArray(cue) ||
        cue.length !== 2 ||
        typeof time !== 'number' ||
        !Number.isFinite(time) ||
        time < 0 ||
        time <= previous ||
        (index === 0 && time !== 0) ||
        (typeof duration === 'number' && time >= duration)
      ) {
        errors.push(`${path} must start in order within the duration, with the first cue at zero.`);
      }
      if (typeof say !== 'string' || !say.trim() || Array.from(say).length > 280)
        errors.push(`${path} needs a nonblank narration line of up to 280 characters.`);
      if (typeof time === 'number') previous = time;
    }
  }
  return { ok: errors.length === 0, errors };
}
