export function shouldRequestTreeChildren(
  requested: boolean,
  expanded: boolean,
  lazy: boolean,
  disabled: boolean,
  childCount: number,
): boolean {
  return !requested && expanded && lazy && !disabled && childCount === 0;
}
