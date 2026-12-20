/**
 * The transform an element settles on while its current state holds.
 */
export function settledTransform(element: Element): string {
  return getComputedStyle(element).transform;
}
