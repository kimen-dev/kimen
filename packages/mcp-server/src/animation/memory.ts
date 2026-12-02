import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

import type { Browser } from 'playwright-core';

const run = promisify(execFile);
const maxGrowthKiB = 96 * 1024;
const maxJobKiB = 1024 * 1024;

export class CustomMemoryError extends Error {
  constructor() {
    super('Custom scene exceeded its browser memory budget. Reduce allocations in the module.');
  }
}

async function residentKiB(pids: readonly number[]) {
  if (process.platform === 'linux') {
    const values = await Promise.all(
      pids.map(async (pid) => {
        const row = await readFile(`/proc/${String(pid)}/status`, 'utf8').catch(
          (error: unknown) => {
            const code = error instanceof Error ? (error as NodeJS.ErrnoException).code : undefined;
            if (code === 'ENOENT' || code === 'ESRCH') return '';
            throw error;
          },
        );
        return Number(/^VmRSS:\s+(\d+)/mu.exec(row)?.[1] ?? 0);
      }),
    );
    return values.reduce((total, value) => total + value, 0);
  }
  if (process.platform === 'darwin') {
    const { stdout } = await run('/bin/ps', ['-o', 'rss=', '-p', pids.join(',')], { timeout: 500 });
    return stdout
      .trim()
      .split(/\s+/u)
      .reduce((total, value) => total + Number(value), 0);
  }
  throw new Error('Custom scene validation needs process memory accounting on macOS or Linux.');
}

export async function watchMemory(
  sample: () => Promise<number>,
  limit: (error: Error) => void,
): Promise<() => void> {
  const baseline = await sample();
  if (baseline <= 0 || !Number.isFinite(baseline))
    throw new Error(
      'Unable to measure the custom-scene browser memory. Enable process memory accounting.',
    );
  if (baseline > maxJobKiB) throw new CustomMemoryError();
  const ceiling = Math.min(maxJobKiB, baseline + maxGrowthKiB);
  const stopped = new AbortController();
  const isStopped = () => stopped.signal.aborted;
  let timer: ReturnType<typeof setTimeout>;
  const schedule = () => {
    timer = setTimeout(() => {
      void measure();
    }, 40);
    timer.unref();
  };
  async function measure() {
    if (isStopped()) return;
    try {
      const usage = await sample();
      if (isStopped()) return;
      if (usage <= 0 || !Number.isFinite(usage))
        throw new Error('Unable to measure the custom-scene browser memory.');
      if (usage > ceiling) throw new CustomMemoryError();
      schedule();
    } catch (error) {
      if (!isStopped())
        limit(
          error instanceof CustomMemoryError
            ? error
            : new Error(
                'Unable to monitor the custom-scene browser memory. Enable process memory accounting.',
                { cause: error },
              ),
        );
    }
  }
  schedule();
  return () => {
    stopped.abort();
    clearTimeout(timer);
  };
}

export async function watchCustomBrowser(
  browser: Browser,
  limit: (error: Error) => void,
): Promise<() => Promise<void>> {
  const session = await browser.newBrowserCDPSession();
  try {
    const stop = await watchMemory(async () => {
      const { processInfo } = await session.send('SystemInfo.getProcessInfo');
      const pids = [...new Set(processInfo.map(({ id }) => id))];
      if (!pids.length || pids.some((pid) => !Number.isSafeInteger(pid) || pid <= 0))
        throw new Error('Chromium did not report valid process IDs for memory accounting.');
      return residentKiB(pids);
    }, limit);
    return async () => {
      stop();
      await session.detach().catch(() => undefined);
    };
  } catch (error) {
    await session.detach().catch(() => undefined);
    if (error instanceof CustomMemoryError) throw error;
    throw new Error(
      'Unable to measure the custom-scene browser memory. Enable process memory accounting on macOS or Linux.',
      { cause: error },
    );
  }
}
