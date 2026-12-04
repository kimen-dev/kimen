import { isStencilClientRuntime } from './stencil-client-runtime.mjs';

// Select's empty projection denotes either an empty-valued selection or no
// selection. Recognize an explicit equal write before Stencil discards it.
const EQUALITY = /const didValueChange = newVal !== oldVal && !areBothNaN;/gu;
export function recognizeSelectEmptyWrites(source) {
  if (source.match(EQUALITY)?.length !== 1) {
    throw new Error('select-value-writes: Stencil changed its property write path');
  }
  // Only Select implements this internal hook. Keep request handling out of
  // Stencil's shared client and leave its normal watcher comparison intact.
  return source.replace(
    EQUALITY,
    (branch) =>
      `if (propName === "value") instance?.captureSelectValueRequest?.(newVal, oldVal); ${branch}`,
  );
}

export const selectValueWrites = {
  name: 'kimen-select-value-writes',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) return null;
    return { code: recognizeSelectEmptyWrites(code), map: null };
  },
};
