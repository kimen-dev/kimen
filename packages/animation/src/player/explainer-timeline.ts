import type { ExplainerScene } from '../contracts/explainer-validation.js';
import {
  type SceneDescriptor,
  sceneSchedule,
  type Schedule,
  type Step,
} from '../contracts/scene-definition.js';
import { stepEnd } from '../contracts/step-end.js';
import type { PlaybackSchedule } from './player-clock.js';

interface SceneInterval {
  readonly start: number;
  readonly contentStart: number;
  readonly duration: number;
  readonly firstStep: number;
  readonly schedule: Schedule;
}

interface TimelineSample {
  readonly scene: number;
  readonly time: number;
  readonly progress: number;
}

interface ExplainerTimeline {
  readonly schedule: PlaybackSchedule;
  readonly scenes: readonly SceneInterval[];
  sample(time: number, step?: number): TimelineSample;
}

const epsilon = 1e-8;
const seconds = (value: number) => Math.round(value * 1000) / 1000;

/** Assemble one authored timeline without creating scene clocks. */
export function explainerTimeline(
  entries: readonly { readonly descriptor: SceneDescriptor; readonly scene: ExplainerScene }[],
  hold: number,
  fade: number,
): ExplainerTimeline {
  const steps: Step[] = [];
  const stepEnds: number[] = [];
  let duration = 0;
  const scenes: readonly SceneInterval[] = entries.map(({ descriptor, scene }, index) => {
    const schedule = sceneSchedule(descriptor, scene.data);
    const start = duration;
    const transition = index > 0 && scene.transition === 'fade' ? fade : 0;
    const contentStart = seconds(start + transition);
    const firstStep = steps.length;
    schedule.steps.forEach(([time, example], step) => {
      steps.push([step === 0 ? start : seconds(contentStart + time), scene.say[step] ?? example]);
      stepEnds.push(seconds(contentStart + stepEnd(schedule, step)));
    });
    duration = seconds(contentStart + schedule.duration + hold);
    return { start, contentStart, duration: schedule.duration, firstStep, schedule };
  });

  const schedule: PlaybackSchedule = { duration, steps, stepEnds };
  return {
    schedule,
    scenes,
    sample(time: number, step?: number) {
      const next = scenes.findIndex(({ start, firstStep }) =>
        step === undefined ? start > time + epsilon : firstStep > step,
      );
      const scene = Math.max(0, (next === -1 ? scenes.length : next) - 1);
      const interval = scenes[scene];
      if (!interval) return { scene, time: 0, progress: 1 };
      const transition = interval.contentStart - interval.start;
      const progress =
        transition > 0 && time < interval.contentStart
          ? Math.max(0, (time - interval.start) / transition)
          : 1;
      const elapsed = time - interval.contentStart;
      return {
        scene,
        time: elapsed <= epsilon ? 0 : Math.min(interval.duration, elapsed),
        progress,
      };
    },
  };
}
