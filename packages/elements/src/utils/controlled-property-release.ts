// Private bridge for client wrappers. Each control owns its pending state and
// registers the same release operation for a property that can defer a request.
const controlReleaseKey = Symbol.for('kimen.control-release.v1');
type Release = (() => void) | { value: unknown };

export function onControlRelease(
  host: HTMLElement & { [controlReleaseKey]?: Map<string, Release> },
  property: string,
  cancel: () => void,
): boolean {
  const handlers = host[controlReleaseKey] ?? new Map<string, Release>();
  host[controlReleaseKey] = handlers;
  const early = handlers.get(property);
  handlers.set(property, cancel);
  // A wrapper can release before the element loads. An intervening value
  // write supersedes that release, including a write from a bare element.
  const released =
    early !== undefined &&
    typeof early !== 'function' &&
    Object.is(early.value, Reflect.get(host, property));
  if (released) cancel();
  return released;
}
