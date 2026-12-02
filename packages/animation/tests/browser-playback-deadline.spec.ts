import { expect, it } from 'vitest';

import { playbackDeadline } from '../browser-tests/playback.js';
import { PlayerClock } from '../src/player/player-clock.js';

it('allows a full scale-ladder play-through when CI frames advance slower than the clock cap', () => {
  const duration = 9.8;
  const timing = { tempo: 0.25, hold: 0 };
  const clock = new PlayerClock({ duration, steps: [[0, 'Start']] }, timing);
  clock.play();
  clock.sample(0);
  let elapsed = 0;
  const deadline = playbackDeadline(duration, timing);

  // The clock credits at most 50 ms for each frame, even when CI delivers a frame every 150 ms.
  while (elapsed < deadline) {
    elapsed += 150;
    if (clock.sample(elapsed).ended) break;
  }
  expect(elapsed).toBe(7350);
  expect(deadline).toBeGreaterThan(elapsed);
});

it('accounts for the authored duration, the final hold, and the selected tempo', () => {
  const ordinary = playbackDeadline(10, { tempo: 1, hold: 0 });
  expect(playbackDeadline(15, { tempo: 1, hold: 0 })).toBeGreaterThan(ordinary);
  expect(playbackDeadline(10, { tempo: 1, hold: 2 })).toBeGreaterThan(ordinary);
  expect(playbackDeadline(10, { tempo: 0.25, hold: 0 })).toBeLessThan(ordinary);
});
