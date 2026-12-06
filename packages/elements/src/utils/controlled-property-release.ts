// Private bridge for controls that can defer a prop write, shared with the React wrapper.
const controlReleaseKey = Symbol.for('kimen.control-release.v1');
export const dialogOpenSequence = Symbol.for('kimen.dialog.open-sequence.v1');
export const selectValueSequence = Symbol.for('kimen.select.value-sequence.v1');

type Release = (sequence?: number, request?: number) => void;
type ReleaseEntry = Release | { value: unknown; sequence?: number; request?: number };

export type ControlReleaseHost = HTMLElement & {
  [controlReleaseKey]?: Map<string, ReleaseEntry>;
  [dialogOpenSequence]?: number;
  [selectValueSequence]?: number;
};

export function onControlRelease(
  host: ControlReleaseHost,
  property: string,
  cancel: Release,
  sequenceKey = selectValueSequence,
): boolean {
  const handlers = host[controlReleaseKey] ?? new Map<string, ReleaseEntry>();
  host[controlReleaseKey] = handlers;
  const early = handlers.get(property);
  handlers.set(property, cancel);
  // A wrapper can release before the element loads. A subsequent bare write
  // supersedes that release.
  const released =
    typeof early === 'object' &&
    (early.sequence === undefined
      ? Object.is(early.value, Reflect.get(host, property))
      : early.sequence === (Reflect.get(host, sequenceKey) ?? 0));
  if (released) cancel(early.sequence, early.request);
  return released;
}
