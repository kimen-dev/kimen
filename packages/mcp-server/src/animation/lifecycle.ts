import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

type RegisterCleanup = (cleanup: () => Promise<void>) => void;

export class BrowserJobSlot {
  #busy = false;

  async run<Browser extends { close(): Promise<void> }, Result>(
    open: () => Promise<Browser>,
    signal: AbortSignal,
    execute: (browser: Browser, signal: AbortSignal, cleanup: RegisterCleanup) => Promise<Result>,
  ): Promise<Result> {
    signal.throwIfAborted();
    if (this.#busy)
      throw new Error('An Animation browser job is already running. Retry after it completes.');
    this.#busy = true;
    let cleanup: (() => Promise<void>) | undefined;
    let success = false;
    try {
      const browser = await open();
      let closing: Promise<void> | undefined;
      const close = () => {
        closing ??= browser.close();
        return closing;
      };
      const abort = () => {
        void close().catch(() => undefined);
      };
      signal.addEventListener('abort', abort, { once: true });
      let result: Result;
      try {
        signal.throwIfAborted();
        result = await execute(browser, signal, (dispose) => {
          cleanup = dispose;
        });
      } finally {
        signal.removeEventListener('abort', abort);
        await close();
      }
      signal.throwIfAborted();
      success = true;
      return result;
    } catch (error) {
      signal.throwIfAborted();
      throw error;
    } finally {
      try {
        if (!success) await cleanup?.();
      } finally {
        this.#busy = false;
      }
    }
  }
}

export async function writeJob<Result>(
  requested: string | undefined,
  signal: AbortSignal,
  cleanup: RegisterCleanup,
  write: (directory: string) => Promise<Result>,
): Promise<Result> {
  signal.throwIfAborted();
  const parent = requested ? resolve(requested) : tmpdir();
  await mkdir(parent, { recursive: true });
  const dir = await mkdtemp(join(parent, 'kimen-animation-'));
  cleanup(() => rm(dir, { recursive: true, force: true }));
  signal.throwIfAborted();
  return await write(dir);
}
