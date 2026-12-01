// @spec:264-kimen-animation-foundation
import { expect, it, vi } from 'vitest';

import { PlayerClock, playbackTiming } from '../src/player/player-clock.js';
import { sceneLoop } from '../src/player/scene-loop.js';

it('S15 S17 requires a positive intersection threshold and wakes without a borrowed frame delta', () => {
  let observe: IntersectionObserverCallback | undefined;
  let threshold: IntersectionObserverInit['threshold'];
  const pending: FrameRequestCallback[] = [];
  const noop = () => undefined;
  const doc = {
    hidden: false,
    addEventListener: noop,
    removeEventListener: noop,
    defaultView: {
      IntersectionObserver: class {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          observe = callback;
          threshold = options?.threshold;
        }
        observe = noop;
        unobserve = noop;
      },
      requestAnimationFrame(callback: FrameRequestCallback) {
        return pending.push(callback);
      },
      cancelAnimationFrame: noop,
    },
  };
  const host = {} as HTMLElement;
  const other = {} as HTMLElement;
  const clock = new PlayerClock(
    {
      duration: 9,
      steps: [
        [0, 'Intro'],
        [4, 'Test'],
      ],
    },
    playbackTiming(1, 0),
  );
  const slept = vi.fn(() => {
    clock.sleep();
  });
  const loop = sceneLoop(doc as unknown as Document);
  loop.connect({
    host,
    sleep: slept,
    run(stamp, eligible) {
      if (eligible) clock.sample(stamp);
      return eligible;
    },
  });
  loop.connect({ host: other, sleep: noop, run: () => true });
  expect(typeof threshold).toBe('number');
  expect(threshold).toBeGreaterThan(0);
  clock.seek(4.5);
  clock.play();
  const intersection = (ratio: number) => {
    observe?.(
      [
        {
          target: host,
          isIntersecting: true,
          intersectionRatio: ratio,
        } as unknown as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );
  };
  intersection(1);
  pending.shift()?.(0);
  intersection(0);
  pending.shift()?.(3000);
  expect(slept).toHaveBeenCalledOnce();
  expect(clock.frame().time).toBe(4.5);
  intersection(1);
  pending.shift()?.(3016);
  expect(clock.frame().time).toBe(4.5);
  pending.shift()?.(3032);
  expect(clock.frame().time).toBeCloseTo(4.516);
});
