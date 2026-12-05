export function trackBrowserCalls(document, calls, restores) {
  const view = document.defaultView;
  const track = (target, key, read = false) => {
    if (!target) return;
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    const original = target[key];
    const intercept = function (...args) {
      calls.add(key);
      if (read) return descriptor?.get?.call(this) ?? original;
      return typeof original === 'function' ? original.apply(this, args) : undefined;
    };
    Object.defineProperty(target, key, { configurable: true, [read ? 'get' : 'value']: intercept });
    restores.push(() => {
      if (descriptor) Object.defineProperty(target, key, descriptor);
      else Reflect.deleteProperty(target, key);
    });
  };
  track(view, 'matchMedia');
  track(view, 'getComputedStyle');
  const element = view?.HTMLElement?.prototype;
  for (const key of ['showModal', 'showPopover', 'getBoundingClientRect', 'getClientRects']) {
    track(element, key);
  }
  for (const key of [
    'offsetWidth',
    'offsetHeight',
    'clientWidth',
    'clientHeight',
    'scrollWidth',
    'scrollHeight',
  ]) {
    track(element, key, true);
  }
}
