const interactive = Symbol();

/** Mark a Kimen component which provides its own interaction target. */
export function markInteractive(component: object): void {
  Object.defineProperty(component, interactive, { value: true });
}

export function isMarkedInteractive(component: object): boolean {
  return Object.hasOwn(component, interactive);
}
