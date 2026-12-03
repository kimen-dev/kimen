/** An authored destination owns its current marker when one is present. */
export function currentDestination(current: boolean, authored?: boolean): boolean {
  return authored ?? current;
}
