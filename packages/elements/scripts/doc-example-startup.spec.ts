// @spec:291-html-doc-examples
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { afterEach, expect, it, vi } from 'vitest';

const init = readFileSync(new URL('./doc-example-startup.js', import.meta.url), 'utf8');
const url = new URL('http://localhost/__kimen_doc_example__.html');
const animationRuntime = '/@fs/kimen/packages/animation/dist/components/';

function install() {
  vi.useFakeTimers();
  const fired = vi.fn<(kind: string) => void>();
  const intervalDelay = vi.fn<(delay: number) => void>();
  const context = createContext({ Event, EventTarget, URL, location: url, performance, fired });
  const handler = (callback: string | ((...args: unknown[]) => void)) =>
    typeof callback === 'string' ? () => runInContext(callback, context) as unknown : callback;
  const window = {
    top: context,
    setTimeout: (
      callback: string | ((...args: unknown[]) => void),
      delay: number,
      ...args: unknown[]
    ): number => Number(setTimeout(handler(callback), delay, ...args)),
    setInterval: (callback: string | (() => void), delay: number): number => {
      intervalDelay(delay);
      return Number(setInterval(handler(callback), delay));
    },
    clearTimeout,
    clearInterval,
    requestAnimationFrame: (callback: () => void): number => Number(setTimeout(callback, 16)),
    cancelAnimationFrame: clearTimeout,
    kimenDocExampleInput: { animationRuntimePrefixes: [animationRuntime] },
    kimenDocExampleStartup: undefined as
      | { finish: (setup: Promise<void>) => Promise<string[]> }
      | undefined,
  };
  Object.assign(context, window);
  runInContext(
    `
    Object.defineProperty(globalThis, 'window', { value: globalThis });
    Object.defineProperty(globalThis, 'location', { configurable: false });
    globalThis.top = globalThis;
  `,
    context,
  );
  runInContext(init, context, { filename: 'doc-example-startup.js' });
  const { kimenDocExampleStartup } = context as typeof window;
  if (!kimenDocExampleStartup) throw new Error('Missing timer instrumentation');
  return {
    fired,
    intervalDelay,
    run: (source: string, filename = url.href) => runInContext(source, context, { filename }),
    finish: kimenDocExampleStartup.finish,
  };
}

afterEach(() => vi.useRealTimers());

it.each(['0', '', '-1', 'Infinity', 'NaN', 'Number.EPSILON'])(
  'S4: advances the clock between interval ticks with delay %j',
  (delay) => {
    const startup = install();
    startup.run(`setInterval(() => {}, ${delay})`);
    expect(startup.intervalDelay.mock.calls[0]?.[0]).toBe(1);
  },
);

it('S4: keeps a positive interval ahead of a later timeout', async () => {
  const startup = install();
  startup.run(`
    const interval = setInterval(() => {
      clearInterval(interval);
      fired('interval');
    }, 1);
    setTimeout(() => fired('timeout'), 3);
  `);
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(30);
  expect(startup.fired.mock.calls).toEqual([['interval'], ['timeout']]);
  expect(await result).toEqual([]);
});

it('S4: invokes strict timer callbacks on the window and collects every thrown error', async () => {
  const startup = install();
  startup.run(`
    setTimeout(function (value) {
      'use strict';
      fired(this === window ? value : 'wrong receiver');
    }, 10, 'window receiver');
    let tick = 0;
    const interval = setInterval(() => {
      if (++tick === 2) clearInterval(interval);
      throw new Error('interval failed');
    }, 20);
  `);
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(60);
  expect(startup.fired).toHaveBeenCalledExactlyOnceWith('window receiver');
  expect(await result).toEqual([
    'Page error: interval failed',
    'Page error: interval failed (occurrence 2)',
  ]);
});

it('S4: invokes a timer callback with its own apply property', async () => {
  const startup = install();
  startup.run(`
    function callback() { fired('callback ran'); }
    callback.apply = undefined;
    setTimeout(callback, 10);
  `);
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(30);
  expect(startup.fired).toHaveBeenCalledExactlyOnceWith('callback ran');
  expect(await result).toEqual([]);
});

it.each([
  `requestAnimationFrame(() => { throw new Error('first'); });
   requestAnimationFrame(() => { throw new Error('second'); });`,
  `setTimeout("throw new Error('first');", 5);
   const timer = setInterval("clearInterval(timer); throw new Error('second');", 10);`,
])('S4: collects each startup fault from frames and string timers', async (script) => {
  const startup = install();
  startup.run(script);
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(60);
  expect(await result).toEqual(['Page error: first', 'Page error: second']);
});

it('S4: drains example timers and ignores component-origin timers', async () => {
  const startup = install();
  startup.run(
    `
    const interval = setInterval(() => {
      clearInterval(interval);
      requestAnimationFrame(() => fired('frame'));
    }, 20);
  `,
    new URL('/setup.js', url).href,
  );
  startup.run(
    'setTimeout(() => fired("detached component"), 6000)',
    new URL('/dist/components/component.js', url).href,
  );
  startup.run(
    'setTimeout(() => fired("detached animation component"), 6000)',
    new URL(`${animationRuntime}ki-scene-component.js`, url).href,
  );
  startup.run(
    'setTimeout(() => fired("detached glyph"), 6000)',
    new URL('/icons/bell.js', url).href,
  );
  startup.run('setTimeout(() => fired("Vite client"), 6000)', new URL('/@vite/client', url).href);
  startup.run('setTimeout(() => fired("timeout"), 2000)');
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(2000);
  expect(await result).toEqual([]);
  expect(startup.fired.mock.calls).toEqual([['frame'], ['timeout']]);
});

it('S4: reports each pending example timer at the cap and honours cancellation', async () => {
  const startup = install();
  startup.run(`
    clearTimeout(setTimeout(() => fired('cancelled'), 6000));
    setInterval(() => fired('interval'), 6500);
    setTimeout(() => fired('timeout'), 7000);
  `);
  const setup = new Promise<void>((resolve) => {
    setTimeout(resolve, 7500);
  });
  const result = startup.finish(setup);
  await vi.advanceTimersByTimeAsync(5000);
  expect(await result).toEqual([
    'Detached startup work: setInterval (6500 ms)',
    'Detached startup work: setTimeout (7000 ms)',
  ]);
  expect(startup.fired).not.toHaveBeenCalled();
});

it('S4: waits for a timer whose scheduling frame is a same-origin setup helper', async () => {
  const startup = install();
  startup.run('setTimeout(() => fired("helper"), 2000)', new URL('/helpers/delayed.js', url).href);
  let finished = false;
  const result = startup.finish(Promise.resolve()).then((issues) => {
    finished = true;
    return issues;
  });
  await vi.advanceTimersByTimeAsync(1999);
  expect(finished).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(await result).toEqual([]);
  expect(startup.fired).toHaveBeenCalledExactlyOnceWith('helper');
});

it('S4: reports a pending timer when its scheduling frame has no URL', async () => {
  const startup = install();
  startup.run('setTimeout(() => fired("unattributed"), 6000)', 'unattributed.js');
  const result = startup.finish(Promise.resolve());
  await vi.advanceTimersByTimeAsync(5000);
  expect(await result).toEqual(['Detached startup work: setTimeout (6000 ms)']);
});

it.each(['/examples/icons/delayed.js', '/examples/dist/components/delayed.js'])(
  'S4: tracks a same-origin helper at %s outside the runtime roots',
  async (path) => {
    const startup = install();
    startup.run('setTimeout(() => fired("example helper"), 6000)', new URL(path, url).href);
    const result = startup.finish(Promise.resolve());
    await vi.advanceTimersByTimeAsync(5000);
    expect(await result).toEqual(['Detached startup work: setTimeout (6000 ms)']);
  },
);

it('S4: keeps startup open for work scheduled by a component timer listener', async () => {
  const startup = install();
  startup.run(`
    const tour = new EventTarget();
    tour.addEventListener('ki-tour-end', () => {
      fired('tour ended');
      setTimeout(() => { throw new Error('tour listener failed'); }, 50);
    });
  `);
  startup.run(
    "setTimeout(() => tour.dispatchEvent(new Event('ki-tour-end')), 1000)",
    new URL('/dist/components/ki-tour.js', url).href,
  );

  const completed = vi.fn<(issues: string[]) => void>();
  const result = startup.finish(Promise.resolve()).then(completed);
  await vi.advanceTimersByTimeAsync(1049);
  expect(startup.fired).toHaveBeenCalledExactlyOnceWith('tour ended');
  expect(completed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(21);
  expect(completed).toHaveBeenCalledExactlyOnceWith(['Page error: tour listener failed']);
  await result;
});

it('S4: observes a later tick and bounds an interval that keeps repeating', async () => {
  const startup = install();
  startup.run(`
    let ticks = 0;
    setInterval(() => {
      fired('tick');
      if (++ticks === 2) throw new Error('second tick failed');
    }, 1000);
  `);
  const completed = vi.fn<(issues: string[]) => void>();
  const result = startup.finish(Promise.resolve()).then(completed);
  await vi.advanceTimersByTimeAsync(1999);
  expect(completed).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(3001);
  expect(startup.fired).toHaveBeenCalledTimes(5);
  expect(completed).toHaveBeenCalledExactlyOnceWith(['Page error: second tick failed']);
  await result;
});
