import { isStencilClientRuntime } from './stencil-client-runtime.mjs';

// Select's empty projection denotes either an empty-valued selection or no
// selection. Recognize an explicit equal write before Stencil discards it.
const EQUALITY = /const didValueChange = newVal !== oldVal && !areBothNaN;/gu;
const CONNECT_REPLAY =
  /const value = elm\[memberName\];\n( +)delete elm\[memberName\];\n( +)elm\[memberName\] = value;/gu;
export function recognizeSelectEmptyWrites(source) {
  if (source.match(EQUALITY)?.length !== 1 || source.match(CONNECT_REPLAY)?.length !== 1) {
    throw new Error('select-value-writes: Stencil changed its property write path');
  }
  return source
    .replace(
      EQUALITY,
      (branch) =>
        `if (propName === "value") instance?.captureSelectValueRequest?.(newVal, oldVal); ${branch}`,
    )
    .replace(
      CONNECT_REPLAY,
      (_, beforeDelete, beforeReplay) =>
        // Stencil also replays its own accessor, which already stores the
        // value. Keep replaying any plain data property written before upgrade.
        `const value = elm[memberName]; const selectAccessor = memberName === "value" && cmpMeta.$tagName$ === "ki-select" && Object.getOwnPropertyDescriptor(elm, memberName)?.get;
${beforeDelete}delete elm[memberName];
${beforeReplay}if (!selectAccessor) elm[memberName] = value;`,
    );
}

export const selectValueWrites = {
  name: 'kimen-select-value-writes',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) return null;
    return { code: recognizeSelectEmptyWrites(code), map: null };
  },
};
