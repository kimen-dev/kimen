// Stencil emits separate direct and lazy builds. The side-effect modules and
// catalog guard resolve the same geometry in whichever build the host uses.
const registryKey = Symbol.for('kimen.icon-registry.v1');
// A second key, so builds that only know the v1 Map keep working. The listeners
// hear about glyphs that register after the component that wants them rendered.
const listenersKey = Symbol.for('kimen.icon-registry.listeners.v1');

const realm = /** @type {Record<symbol, any>} */ (/** @type {unknown} */ (globalThis));

export function getIcon(name) {
  return globalThis[registryKey]?.get(name);
}

export function registerIcon(name, markup) {
  let registry = globalThis[registryKey];
  if (registry === undefined) {
    registry = new Map();
    Object.defineProperty(globalThis, registryKey, { value: registry });
  }
  const changed = registry.get(name) !== markup;
  registry.set(name, markup);
  if (changed && realm[listenersKey] !== undefined) {
    for (const listener of [...realm[listenersKey]]) listener(name);
  }
}

/**
 * Calls `listener(name)` whenever a glyph registers. Returns the function that stops it.
 * @param {(name: string) => void} listener
 * @returns {() => void}
 */
export function subscribeIcons(listener) {
  if (realm[listenersKey] === undefined) {
    Object.defineProperty(globalThis, listenersKey, { value: new Set() });
  }
  const listeners = realm[listenersKey];
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
