// Playwright installs this classic script before the example's parser runs.
(() => {
  const { window, location } = globalThis;
  if (window !== window.top) return;
  const nativeTimeout = window.setTimeout.bind(window);
  const nativeInterval = window.setInterval.bind(window);
  const nativeFrame = window.requestAnimationFrame.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeClearInterval = window.clearInterval.bind(window);
  const nativeCancelFrame = window.cancelAnimationFrame.bind(window);
  const timers = new Map();
  const frames = new Set();
  const startupLimit = 5000;
  let tracking = true;

  function fromExample() {
    if (!tracking) return false;
    // The first HTTP frame identifies who scheduled the work. Classify that
    // caller so imported helpers are covered without walking the import graph.
    const caller = new Error().stack?.match(/(https?:\/\/[^\s)]+):\d+:\d+/u)?.[1];
    if (!caller) return true;
    const { origin, pathname } = new URL(caller);
    return (
      origin === location.origin &&
      !pathname.startsWith('/dist/components/') &&
      !pathname.startsWith('/icons/') &&
      !window.kimenDocExampleInput?.animationRuntimePrefixes?.some((prefix) =>
        pathname.startsWith(prefix),
      ) &&
      pathname !== '/@vite/client'
    );
  }

  function scheduleTimer(schedule, kind, callback, delay, args) {
    if (!fromExample()) return schedule(callback, delay, ...args);
    let id;
    const work = { kind, delay: Number(delay) || 0 };
    if (typeof callback === 'function') {
      id = schedule(
        function (...parameters) {
          // For intervals the first tick completes the startup obligation.
          timers.delete(id);
          callback.apply(this, parameters);
        },
        delay,
        ...args,
      );
    } else {
      id = schedule(callback, delay, ...args);
      work.completion = nativeTimeout(() => timers.delete(id), delay);
    }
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
      if (!fromExample()) return nativeFrame(callback);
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
      async finish(setup) {
        let capped = false;
        let deadline;
        const cap = new Promise((resolve) => {
          deadline = nativeTimeout(() => {
            capped = true;
            resolve();
          }, startupLimit);
        });
        try {
          await Promise.race([setup, cap]);
          while (!capped && (timers.size || frames.size)) {
            await Promise.race([new Promise((resolve) => nativeTimeout(resolve, 20)), cap]);
          }
          if (!capped) return [];
          const issues = [...timers.values()].map(
            ({ kind, delay }) => `Detached startup work: ${kind} (${String(delay)} ms)`,
          );
          if (frames.size) issues.push('Detached startup work: requestAnimationFrame (next frame)');
          if (!issues.length)
            issues.push(`Detached startup work: setup exceeded ${startupLimit} ms`);
          return issues;
        } finally {
          tracking = false;
          nativeClearTimeout(deadline);
        }
      },
    },
  });
})();
