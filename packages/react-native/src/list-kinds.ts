// Markers a select reads off its children, so it never imports the group or
// divider components it recognizes. Symbol.for keeps them equal across copies.
export const optionGroupKind = Symbol.for('kimen.native.option-group');
export const dividerKind = Symbol.for('kimen.native.divider');

/** Tags a component so a select can recognize its elements. */
export function markKind(component: object, kind: symbol): void {
  Object.defineProperty(component, kind, { value: true });
}

/** Whether an element type carries the marker. */
export function hasKind(type: unknown, kind: symbol): boolean {
  return typeof type === 'function' && Object.hasOwn(type, kind);
}
