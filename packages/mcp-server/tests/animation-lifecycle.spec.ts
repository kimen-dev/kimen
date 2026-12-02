// @spec:276-animation-video-export
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { expect, it, vi } from 'vitest';

import { BrowserJobSlot, writeJob } from '../src/animation/lifecycle.js';

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((complete) => {
    resolve = complete;
  });
  return { promise, resolve };
}

it('S10: a resource failure closes the browser before making its slot available', async () => {
  const slot = new BrowserJobSlot();
  const controller = new AbortController();
  const closing = deferred();
  const started = deferred();
  const closed = deferred();
  const open = () =>
    Promise.resolve({
      async close() {
        closing.resolve();
        await closed.promise;
      },
    });
  const result = slot.run(open, controller.signal, async (_browser, signal) => {
    started.resolve();
    await new Promise<void>((resolve) => {
      signal.addEventListener('abort', () => {
        resolve();
      });
    });
    signal.throwIfAborted();
  });
  const rejected = expect(result).rejects.toThrow('memory budget');
  await started.promise;
  controller.abort(new Error('Custom scene exceeded its memory budget.'));
  await closing.promise;
  await expect(
    slot.run(open, new AbortController().signal, () => Promise.resolve(0)),
  ).rejects.toThrow('already running');
  closed.resolve();
  await rejected;
  await expect(
    slot.run(open, new AbortController().signal, () => Promise.resolve(42)),
  ).resolves.toBe(42);
});

it('S4: cancelling a storyboard removes its partial files before releasing the slot', async () => {
  const parent = await mkdtemp(join(tmpdir(), 'kimen-animation-cancel-'));
  const slot = new BrowserJobSlot();
  const close = vi.fn(() => Promise.resolve());
  const controller = new AbortController();
  try {
    await expect(
      slot.run(
        () => Promise.resolve({ close }),
        controller.signal,
        (_browser, signal, cleanup) =>
          writeJob(parent, signal, cleanup, async (directory) => {
            await writeFile(join(directory, 'first.png'), 'partial');
            controller.abort(new Error('Request cancelled'));
          }),
      ),
    ).rejects.toThrow('Request cancelled');
    expect(close).toHaveBeenCalledTimes(1);
    expect(await readdir(parent)).toEqual([]);
    await expect(
      slot.run(
        () => Promise.resolve({ close }),
        new AbortController().signal,
        () => Promise.resolve('new job'),
      ),
    ).resolves.toBe('new job');
  } finally {
    await rm(parent, { recursive: true, force: true });
  }
});

it('S10: resident memory over the calibrated browser limit aborts the job', async () => {
  const { watchMemory } = await import('../src/animation/memory.js');
  const controller = new AbortController();
  const sample = vi
    .fn<() => Promise<number>>()
    .mockResolvedValueOnce(300 * 1024)
    .mockResolvedValue(398 * 1024);
  const stop = await watchMemory(sample, (error) => {
    controller.abort(error);
  });
  try {
    await vi.waitFor(() => {
      const reason: unknown = controller.signal.reason;
      expect(reason).toBeInstanceOf(Error);
      expect((reason as Error).message).toContain('memory budget');
    });
    expect(sample).toHaveBeenCalledTimes(2);
  } finally {
    stop();
  }
});
