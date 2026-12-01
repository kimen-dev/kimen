// @spec:275-animation-agent-tools
import { describe, expect, it, vi } from 'vitest';

import { checkCustomScene, defineScene } from '../src/index.js';
import { stepEnd } from '../src/player/player-clock.js';
import { standaloneSvg } from '../src/storyboard/svg-document.js';

const candidate = {
  id: 'acme/checkout',
  duration: 2,
  steps: [
    [0, 'Start.'],
    [1, 'Done.'],
  ] as const,
};

describe('custom scene metadata', () => {
  it('S9 checks a definition without invoking its builder', () => {
    const build = vi.fn();
    expect(checkCustomScene({ ...candidate, build })).toEqual({ ok: true, errors: [] });
    expect(build).not.toHaveBeenCalled();
    expect(defineScene({ ...candidate, build }).ok).toBe(false);
    expect(build).not.toHaveBeenCalled();
  });

  it('S11 refuses core names, invalid durations and cues outside or out of order', () => {
    const build = vi.fn();
    for (const id of ['process', 'acme/', 'acme/a/b', 'Acme/checkout']) {
      expect(checkCustomScene({ ...candidate, build, id }).errors.join()).toContain('namespaced');
    }
    for (const duration of [0, -1, Infinity, NaN]) {
      expect(checkCustomScene({ ...candidate, build, duration }).errors.join()).toContain(
        'duration',
      );
    }
    for (const steps of [
      [],
      [[0, '']],
      [[-1, 'A']],
      [
        [0, 'A'],
        [2, 'B'],
      ],
      [
        [0, 'A'],
        [0, 'B'],
      ],
    ]) {
      expect(checkCustomScene({ ...candidate, build, steps }).ok).toBe(false);
    }
    expect(build).not.toHaveBeenCalled();
  });
});

it('S12 samples each cue even when adjacent cues are less than a millisecond apart', () => {
  const schedule = {
    duration: 1.5,
    steps: [
      [0, 'First.'],
      [1.0001, 'Second.'],
      [1.0002, 'Third.'],
    ] as const,
  };
  expect(stepEnd(schedule, 0)).toBe(0.999);
  expect(stepEnd(schedule, 1)).toBe(1.0001);
  expect(stepEnd(schedule, 2)).toBe(1.5);
});

it('S12 rejects a deferred builder and frees its ID for a synchronous retry', async () => {
  const remove = vi.fn();
  const { element } = standaloneSvg('Trial scene.', {}, () => ({
    width: 0,
    lineHeight: 10,
    ascent: 8,
    descent: 2,
  }));
  const append = vi.fn();
  vi.stubGlobal('document', {
    querySelector: () => ({ append }),
    createElementNS: () => Object.assign(element, { remove }),
  });
  try {
    const deferred = Promise.resolve().then(() => {
      throw new Error('Rejected after the trial');
    });
    // Keep the rejection observable without an unhandled error on the broken implementation.
    const rejected = deferred.catch((error: unknown) => error);
    // eslint-disable-next-line @typescript-eslint/no-misused-promises -- Exercise a builder that violates the synchronous contract.
    expect(defineScene({ ...candidate, build: () => deferred })).toEqual({
      ok: false,
      errors: ['Build failed: Scene builders must be synchronous.'],
    });
    expect(append).toHaveBeenCalledOnce();
    expect(remove).toHaveBeenCalledOnce();
    expect(defineScene({ ...candidate, build: () => undefined }).ok).toBe(true);
    expect(await rejected).toEqual(new Error('Rejected after the trial'));
  } finally {
    vi.unstubAllGlobals();
  }
});
