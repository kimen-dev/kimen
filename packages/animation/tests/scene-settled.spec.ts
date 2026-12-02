import { expect, it, vi } from 'vitest';

import { waitForScenePaint } from '../src/player/scene-settled.js';

const loaded = { ready: Promise.resolve(), status: 'loaded' } as const;

it('waits for font loading before checking the rendered frame', async () => {
  let finishLoading!: () => void;
  const fonts: { ready: Promise<void>; status: FontFaceSet['status'] } = {
    ready: new Promise((resolve) => {
      finishLoading = resolve;
    }),
    status: 'loading',
  };
  const nextFrame = vi.fn(() => Promise.resolve());
  const paint = waitForScenePaint(
    () => ({ generation: 1, ready: true, playing: false }),
    fonts,
    nextFrame,
  );
  await Promise.resolve();
  expect(nextFrame).not.toHaveBeenCalled();

  fonts.status = 'loaded';
  finishLoading();
  await paint;
  expect(nextFrame).toHaveBeenCalledTimes(2);
});

it('checks a full layout turn again after a newer refit replaces the observed generation', async () => {
  let generation = 1;
  let frames = 0;
  await waitForScenePaint(
    () => ({ generation, ready: frames !== 1, playing: false }),
    loaded,
    () => {
      frames += 1;
      if (frames === 2) generation += 1;
      return Promise.resolve();
    },
  );
  expect(frames).toBe(4);
});

it('does not release capture while a rebuild is still pending', async () => {
  let frames = 0;
  await waitForScenePaint(
    () => ({ generation: 1, ready: frames >= 3, playing: false }),
    loaded,
    () => {
      frames += 1;
      return Promise.resolve();
    },
  );
  expect(frames).toBe(4);
});

it('rejects a paint signal from a disconnected player', async () => {
  let connected = true;
  await expect(
    waitForScenePaint(
      () => (connected ? { generation: 1, ready: true, playing: false } : undefined),
      loaded,
      () => {
        connected = false;
        return Promise.resolve();
      },
    ),
  ).rejects.toThrow(/disconnected/u);
});

it('rejects a running clock before capture', async () => {
  const nextFrame = vi.fn(() => Promise.resolve());
  await expect(
    waitForScenePaint(() => ({ generation: 1, ready: true, playing: true }), loaded, nextFrame),
  ).rejects.toThrow(/playing during gallery capture/u);
  expect(nextFrame).not.toHaveBeenCalled();
});
