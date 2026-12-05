// The example document loads this classic script before its own markup.
(() => {
  const { window, location, performance } = globalThis;
  if (window !== window.top) return;
  const instrumentUrl = window.document?.currentScript?.src;
  const nativeTimeout = window.setTimeout.bind(window);
  const nativeInterval = window.setInterval.bind(window);
  const nativeFrame = window.requestAnimationFrame.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeClearInterval = window.clearInterval.bind(window);
  const nativeCancelFrame = window.cancelAnimationFrame.bind(window);
  const timers = new Map();
  const frames = new Set();
  const callbackIssues = [];
  const occurrences = new Map();
  const startupLimit = 5000;
  let tracking = true;
  let ready;

  function timerSource() {
    if (!tracking) return undefined;
    // The first HTTP frame identifies who scheduled the work. Classify that
    // caller so imported helpers are covered without walking the import graph.
    const stack = new Error().stack ?? '';
    const caller = [...stack.matchAll(/(https?:\/\/[^\s)]+):\d+:\d+/gu)].find(
      ([, url]) => url !== instrumentUrl,
    )?.[1];
    if (!caller) return 'example';
    const { origin, pathname } = new URL(caller);
    if (
      origin !== location.origin ||
      pathname.startsWith('/icons/') ||
      pathname === '/@vite/client'
    )
      return undefined;
    return pathname.startsWith('/dist/components/') ||
      window.kimenDocExampleInput?.animationRuntimePrefixes?.some((prefix) =>
        pathname.startsWith(prefix),
      )
      ? 'component'
      : 'example';
  }

  function scheduleTimer(schedule, kind, callback, delay, args) {
    const source = timerSource();
    const timerDelay = Number(delay);
    const milliseconds = Number.isFinite(timerDelay) ? timerDelay : 0;
    // Playwright puts zero-delay recurrences back at the same instant.
    // Give only those intervals a positive delay so the clock can advance.
    const scheduledDelay = kind === 'setInterval' && milliseconds <= 0 ? 1 : milliseconds;
    const invoke = (parameters) => {
      try {
        Reflect.apply(callback, window, parameters);
      } catch (error) {
        if (!tracking || !source) throw error;
        const issue = `Page error: ${error instanceof Error ? error.message : String(error)}`;
        const count = (occurrences.get(issue) ?? 0) + 1;
        occurrences.set(issue, count);
        callbackIssues.push(count === 1 ? issue : `${issue} (occurrence ${String(count)})`);
      }
    };
    if (!source || (source === 'component' && milliseconds > startupLimit))
      return schedule(
        typeof callback === 'function' ? (...parameters) => invoke(parameters) : callback,
        scheduledDelay,
        ...args,
      );
    const work = { kind, delay: milliseconds, source, ticked: false };
    const tick = () => {
      work.ticked = true;
      if (kind === 'setTimeout') timers.delete(id);
    };
    const id = schedule(
      typeof callback === 'function'
        ? (...parameters) => {
            tick();
            invoke(parameters);
          }
        : callback,
      scheduledDelay,
      ...args,
    );
    if (typeof callback !== 'function') work.completion = nativeTimeout(tick, scheduledDelay);
    timers.set(id, work);
    return id;
  }

  function clearTimer(clear, handle) {
    const id = Number(handle);
    nativeClearTimeout(timers.get(id)?.completion);
    timers.delete(id);
    clear(handle);
  }

  Object.assign(window, {
    setTimeout: (callback, delay = 0, ...args) =>
      scheduleTimer(nativeTimeout, 'setTimeout', callback, delay, args),
    setInterval: (callback, delay = 0, ...args) =>
      scheduleTimer(nativeInterval, 'setInterval', callback, delay, args),
    clearTimeout: (handle) => clearTimer(nativeClearTimeout, handle),
    clearInterval: (handle) => clearTimer(nativeClearInterval, handle),
    requestAnimationFrame: (callback) => {
      if (timerSource() !== 'example') return nativeFrame(callback);
      const id = nativeFrame((time) => {
        frames.delete(id);
        callback(time);
      });
      frames.add(id);
      return id;
    },
    cancelAnimationFrame: (handle) => {
      frames.delete(Number(handle));
      nativeCancelFrame(handle);
    },
    kimenDocExampleStartup: {
      get ready() {
        return ready;
      },
      async finish(setup) {
        const end = performance.now() + startupLimit;
        const pending = () => timers.size > 0 || frames.size > 0;
        let notifyReady;
        ready = new Promise((resolve) => {
          notifyReady = resolve;
        });
        let expired = false;
        let timeout;
        const cap = new Promise((resolve) => {
          timeout = nativeTimeout(() => {
            expired = true;
            resolve(false);
          }, startupLimit);
        });
        try {
          const prepared = await Promise.race([setup.then(() => true), cap]);
          notifyReady(prepared && pending() ? Math.max(0, Math.ceil(end - performance.now())) : 0);
          while (!expired && pending()) {
            await Promise.race([new Promise((resolve) => nativeTimeout(resolve, 20)), cap]);
          }
          if (!expired) return callbackIssues;
          const issues = [...timers.values()]
            .filter(({ source, ticked }) => source === 'example' && !ticked)
            .map(({ kind, delay }) => `Detached startup work: ${kind} (${String(delay)} ms)`);
          if (frames.size) issues.push('Detached startup work: requestAnimationFrame (next frame)');
          if (!prepared && !issues.length)
            issues.push(`Detached startup work: setup exceeded ${startupLimit} ms`);
          return [...callbackIssues, ...issues];
        } finally {
          notifyReady(0);
          tracking = false;
          nativeClearTimeout(timeout);
        }
      },
    },
  });
})();
