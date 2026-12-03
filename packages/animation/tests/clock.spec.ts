// @spec:264-kimen-animation-foundation
import { expect, it } from 'vitest';

import { PlayerClock, playbackTiming } from '../src/player/player-clock.js';

const schedule = {
  duration: 9.2,
  steps: [
    [0, 'Code'],
    [2.2, 'Build'],
    [3.9, 'Test'],
    [5.6, 'Release'],
    [7.4, 'Done'],
  ],
} as const;

it('S8 holds the authored final frame for the extra interval before completion', () => {
  const clock = new PlayerClock(schedule, playbackTiming(1, 1.4));
  clock.seek(9.15);
  clock.play();
  expect(clock.sample(0)).toEqual({ steps: [], ended: false });
  clock.sample(50);
  expect(clock.frame()).toMatchObject({ time: 9.2, playing: true, index: 4 });
  for (let time = 100; time < 1450; time += 50) expect(clock.sample(time).ended).toBe(false);
  expect(clock.sample(1450).ended).toBe(true);
  expect(clock.finish(false)).toEqual([]);
  expect(clock.frame()).toMatchObject({ time: 9.2, playing: false, index: 4 });
  expect(clock.sample(1500).ended).toBe(false);
});

it('emits completion before entering the first step of a loop', () => {
  const clock = new PlayerClock(schedule, playbackTiming(1, 0));
  clock.seek(9.15);
  clock.play();
  clock.sample(0);
  expect(clock.sample(50)).toEqual({ steps: [], ended: true });
  expect(clock.frame()).toMatchObject({ time: 9.2, index: 4 });
  expect(clock.finish(true)).toEqual([0]);
  expect(clock.frame()).toMatchObject({ time: 0, index: 0, playing: true });
});

it('S10 stops on the selected Test step end without entering Release', () => {
  const clock = new PlayerClock(schedule, playbackTiming(1, 0));
  expect(clock.goToStep(2)).toEqual([2]);
  for (let stamp = 0; stamp <= 1700; stamp += 50)
    expect(clock.sample(stamp)).toEqual({ steps: [], ended: false });
  expect(clock.frame()).toMatchObject({ time: 5.599, index: 2, playing: false });
});

it('S15 S17 a returning player wakes without borrowing the running player’s delta', () => {
  const one = new PlayerClock(schedule, playbackTiming(1, 1.4));
  const two = new PlayerClock(schedule, playbackTiming(1, 1.4));
  one.play();
  two.seek(4.5);
  two.play();
  one.sample(0);
  two.sample(0);
  two.sleep();
  one.sample(1000);
  one.sample(1050);
  expect(two.frame().time).toBe(4.5);
  two.sample(1050);
  expect(two.frame().time).toBe(4.5);
  two.sample(1100);
  expect(two.frame().time).toBeCloseTo(4.55);
  expect(one.frame().time).toBeCloseTo(0.1);
});

it('bounds playback settings and retains zero hold', () => {
  expect(playbackTiming(0, -1)).toEqual({ tempo: 1, hold: 1.4 });
  expect(playbackTiming(4, 0)).toEqual({ tempo: 4, hold: 0 });
  expect(playbackTiming(4.01, 11)).toEqual({ tempo: 1, hold: 1.4 });
});

it('stays on the final frame if the completion listener disables looping or pauses', () => {
  for (const pause of [false, true]) {
    const clock = new PlayerClock(schedule, playbackTiming(1, 0));
    clock.seek(9.15);
    clock.play();
    clock.sample(0);
    expect(clock.sample(50)).toEqual({ steps: [], ended: true });
    if (pause) clock.pause();
    expect(clock.finish(pause)).toEqual([]);
    expect(clock.frame()).toEqual({ time: 9.2, index: 4, playing: false });
    expect(clock.sample(100).ended).toBe(false);
  }
});

it('announces the first step again when a one-step scene loops', () => {
  const clock = new PlayerClock({ duration: 1, steps: [[0, 'Hold']] }, playbackTiming(1, 0));
  clock.seek(0.95);
  clock.play();
  clock.sample(0);
  expect(clock.sample(50).ended).toBe(true);
  expect(clock.finish(true)).toEqual([0]);
  expect(clock.frame()).toEqual({ time: 0, index: 0, playing: true });
});

it('stops at a supplied step end before the following hold or cue', () => {
  const clock = new PlayerClock(
    {
      duration: 2,
      steps: [
        [0, 'First'],
        [1.5, 'Second'],
      ],
      stepEnds: [1, 1.8],
    },
    { tempo: 1, hold: 0 },
  );
  clock.goToStep(0);
  for (let stamp = 0; stamp <= 1500; stamp += 50) clock.sample(stamp);
  expect(clock.frame()).toEqual({ index: 0, time: 1, playing: false });
});

it('S24 offers the poster until playback or explicit positioning begins', () => {
  const clock = new PlayerClock(schedule, playbackTiming(1, 0));
  expect(clock.poster).toBe(true);
  clock.play();
  expect(clock.frame().time).toBe(0);
  clock.pause();
  expect(clock.poster).toBe(false);

  const positioned = new PlayerClock(schedule, playbackTiming(1, 0));
  positioned.seek(0);
  expect(positioned.poster).toBe(false);
});
