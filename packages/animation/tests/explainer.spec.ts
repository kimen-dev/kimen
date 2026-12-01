// @spec:274-animation-explainer
import { describe, expect, it } from 'vitest';

import { validateExplainerSpec } from '../src/contracts/explainer-validation.js';
import { storyboardFrames } from '../src/engine/storyboard.js';
import { explainerTimeline } from '../src/player/explainer-timeline.js';
import { PlayerClock } from '../src/player/player-clock.js';
import { definition } from '../src/scenes/process.js';
import { keyPhrase } from './fixtures/descriptors.js';

const process = {
  type: 'process',
  data: { items: [{ label: 'Code' }, { label: 'Ship' }] },
  say: ['Code', 'Ship', 'Ready'],
};
const phrase = {
  type: 'key-phrase',
  data: { phrase: 'Ship code', keyword: 1 },
  say: ['Ship code', 'Code ships'],
};
const piece = {
  title: 'Release',
  frame: { aspect: '16:9', fps: 30 },
  scenes: [process, { ...phrase, transition: 'fade' }],
};
const descriptors = [definition.descriptor, keyPhrase];
const timeline = explainerTimeline(
  descriptors.map((descriptor, index) => ({
    descriptor,
    scene: index === 0 ? { ...process, transition: 'cut' } : { ...phrase, transition: 'fade' },
  })),
  1.4,
  0.45,
);
const [first, second] = timeline.scenes;
if (!first || !second) throw new Error('Missing fixture scenes');
const timing = { tempo: 1, hold: 0 };
const complete = (clock: PlayerClock) =>
  Array.from({ length: Math.ceil(timeline.schedule.duration * 20) + 1 }, (_, index) =>
    clock.sample(index * 50),
  );

describe('explainer', () => {
  it('accepts a serialized piece with two known scene types and defaults the cut', () => {
    const result = validateExplainerSpec(descriptors, JSON.stringify(piece));
    expect(result.ok && result.value.scenes.map(({ transition }) => transition)).toEqual([
      'cut',
      'fade',
    ]);
  });

  it('S7 reports independently invalid frame, transition and scene fields', () => {
    const result = validateExplainerSpec(descriptors, {
      ...piece,
      frame: { aspect: '1:1', fps: 29 },
      scenes: [
        { ...process, data: { items: [{ label: 'Code' }] }, transition: 'zoom' },
        { ...phrase, data: { ...phrase.data, keyword: 9 }, say: [''] },
      ],
    });
    expect(result.ok).toBe(false);
    expect(result.issues.map(({ path }) => path)).toEqual([
      'frame.aspect',
      'frame.fps',
      'scenes[0].transition',
      'scenes[0].data.items',
      'scenes[1].data.keyword',
      'scenes[1].say',
      'scenes[1].say[0]',
    ]);
    expect(result.errors).toContain('scenes[0].data.items needs 2 to 6 items (got 1)');
  });

  it('S7 aggregates common scene errors even when the scene type is unknown', () => {
    const result = validateExplainerSpec(descriptors, {
      ...piece,
      scenes: [
        { type: 'unknown', data: 7, say: [null], color: 'blue' },
        { ...process, data: { items: [{ label: 'Code' }] } },
      ],
    });
    expect(result).toEqual({
      ok: false,
      issues: [
        { code: 'scene-type', path: 'scenes[0].type', message: 'must name a supported scene type' },
        { code: 'unknown-field', path: 'scenes[0].color', message: 'is not a scene field' },
        { code: 'type', path: 'scenes[0].data', message: 'must be an object' },
        { code: 'caption', path: 'scenes[0].say[0]', message: 'must be a sentence' },
        {
          code: 'list-length',
          path: 'scenes[1].data.items',
          message: 'needs 2 to 6 items (got 1)',
        },
      ],
      errors: [
        'scenes[0].type must name a supported scene type',
        'scenes[0].color is not a scene field',
        'scenes[0].data must be an object',
        'scenes[0].say[0] must be a sentence',
        'scenes[1].data.items needs 2 to 6 items (got 1)',
      ],
    });
  });

  it('S1 keeps the final frame during each hold and completes at the end of the piece', () => {
    const clock = new PlayerClock(timeline.schedule, timing);
    clock.play();
    const updates = complete(clock);
    expect(timeline.sample(second.start - 0.001)).toMatchObject({
      scene: 0,
      time: first.duration,
    });
    expect(updates.filter(({ ended }) => ended)).toHaveLength(1);
    expect(updates.findIndex(({ ended }) => ended)).toBe(225);
    clock.finish(false);
    expect(clock.frame()).toMatchObject({ playing: false, time: timeline.schedule.duration });
  });

  it('S2 seeks across scenes and samples a fade at fixed times', () => {
    const clock = new PlayerClock(timeline.schedule, timing);
    clock.seek(second.start);
    expect(timeline.sample(clock.frame().time)).toMatchObject({ scene: 1, time: 0, progress: 0 });
    clock.seek(second.start + 0.225);
    expect(timeline.sample(clock.frame().time)).toMatchObject({ scene: 1, time: 0 });
    expect(timeline.sample(clock.frame().time).progress).toBeCloseTo(0.5);
    clock.seek(second.start + 0.45);
    expect(timeline.sample(clock.frame().time)).toMatchObject({ scene: 1, time: 0, progress: 1 });
    clock.seek(0);
    expect(timeline.sample(clock.frame().time)).toMatchObject({ scene: 0, time: 0, progress: 1 });
  });

  it('S12 plays one selected step across a scene boundary and stops before its next cue', () => {
    const clock = new PlayerClock(timeline.schedule, timing);
    expect(clock.goToStep(3)).toEqual([3]);
    complete(clock);
    expect(clock.frame()).toMatchObject({ index: 3, playing: false });
    expect(timeline.sample(clock.frame().time).time).toBeCloseTo(0.999);
  });

  it('S9 returns to the first cue when the completed piece loops', () => {
    const clock = new PlayerClock(timeline.schedule, timing);
    clock.play();
    complete(clock);
    expect(clock.finish(true)).toEqual([0]);
    expect(clock.frame()).toEqual({ index: 0, time: 0, playing: true });
  });

  it('S5 samples the end of every step with its supplied line', () => {
    expect(storyboardFrames(definition, process.data, process.say)).toEqual([
      { time: 2.199, say: 'Code' },
      { time: 4.199, say: 'Ship' },
      { time: 6, say: 'Ready' },
    ]);
  });
});

it('S12 keeps the selected final step visible when a cut has no hold', () => {
  const join = explainerTimeline(
    [
      { descriptor: definition.descriptor, scene: { ...process, transition: 'cut' } },
      { descriptor: keyPhrase, scene: { ...phrase, transition: 'cut' } },
    ],
    0,
    0,
  );
  const clock = new PlayerClock(join.schedule, timing);
  clock.goToStep(2);
  complete(clock);
  const { index, time, playing } = clock.frame();
  expect(playing).toBe(false);
  expect(index).toBe(2);
  expect(time).toBeCloseTo(5.999, 8);
  const stopped = join.sample(time);
  expect(stopped).toEqual({ scene: 0, time, progress: 1 });
  expect(clock.seek(time)).toEqual([]);
  expect(join.sample(clock.frame().time)).toEqual(stopped);
  expect(clock.seek(6)).toEqual([3]);
  expect(join.sample(clock.frame().time)).toEqual({ scene: 1, time: 0, progress: 1 });
});
