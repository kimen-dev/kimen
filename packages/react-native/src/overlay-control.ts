// Only the pilot buttons share the control host that consumes this binding.
const controls = new WeakSet();

export function markOverlayControl(component: object): void {
  controls.add(component);
}

export function isOverlayControl(component: unknown): boolean {
  return typeof component === 'function' && controls.has(component);
}
