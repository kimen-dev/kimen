/** A deterministic update of one registered element in authored seconds. */
export interface Operation<State> {
  target: string;
  start: number;
  duration: number;
  late?: boolean;
  ease?: (progress: number) => number;
  apply: (state: State, progress: number, frame: Readonly<Record<string, Readonly<State>>>) => void;
}

/** Start from the immutable base on every sample, then apply dependencies last. */
export function evaluateFrame<State>(
  bases: Readonly<Record<string, State>>,
  operations: readonly Operation<State>[],
  seconds: number,
): Record<string, State> {
  if (!Number.isFinite(seconds)) throw new RangeError('Frame time must be finite');
  const frame: Record<string, State> = Object.assign(
    Object.create(null) as Record<string, State>,
    structuredClone(bases),
  );
  const order = [...operations].sort(
    (left, right) =>
      Number(left.late ?? false) - Number(right.late ?? false) || left.start - right.start,
  );
  for (const operation of order) {
    const state = frame[operation.target];
    if (operation.start > seconds || state === undefined) continue;
    const raw =
      operation.duration === 0 ? 1 : Math.min(1, (seconds - operation.start) / operation.duration);
    operation.apply(state, operation.ease?.(raw) ?? raw, frame);
  }
  return frame;
}
