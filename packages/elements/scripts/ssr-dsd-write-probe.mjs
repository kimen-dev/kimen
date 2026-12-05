/* global Element, ShadowRoot */
// Runs in the page before fixture scripts. Record writes even in engines
// that do not emit Chromium's warning for a dropped declarative root.
export function trackDeclarativeShadowWrites() {
  const writes = [];
  globalThis.__kimenDeclarativeShadowWrites = writes;
  function record(api, html) {
    if (/<template(?=\s|>)[^>]*\s+shadowrootmode\s*=/iu.test(String(html))) {
      writes.push(`${api}\n${new Error().stack ?? ''}`);
    }
  }
  for (const prototype of [Element.prototype, ShadowRoot.prototype]) {
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'innerHTML');
    const set = descriptor?.set;
    if (!set) continue;
    Object.defineProperty(prototype, 'innerHTML', {
      ...descriptor,
      set(html) {
        record('innerHTML', html);
        set.call(this, html);
      },
    });
  }
  const insertAdjacentHTML = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (position, html) {
    record('insertAdjacentHTML', html);
    return insertAdjacentHTML.call(this, position, html);
  };
}

export function declarativeShadowWrites() {
  return globalThis.__kimenDeclarativeShadowWrites ?? [];
}
