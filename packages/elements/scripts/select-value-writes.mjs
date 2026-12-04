import { isStencilClientRuntime } from './stencil-client-runtime.mjs';

// Select's empty projection denotes either an empty-valued selection or no
// selection. Recognize an explicit equal write before Stencil discards it.
const EQUALITY = /const didValueChange = newVal !== oldVal && !areBothNaN;/gu;
const WATCH_READY = /flags & (\d+) \/\* isWatchReady \*\/ \|\| watcherFlags & \d+/u;
const CONSTRUCTING = /flags & (\d+) \/\* isConstructingInstance \*\//u;

export function recognizeSelectEmptyWrites(source) {
  const ready = source.match(WATCH_READY)?.[1];
  const constructing = source.match(CONSTRUCTING)?.[1];
  if (!ready || !constructing || source.match(EQUALITY)?.length !== 1) {
    throw new Error('select-value-writes: Stencil changed its property write path');
  }
  return source.replace(EQUALITY, () =>
    [
      'const selectEmptyWrite = newVal === "" && oldVal === "" && propName === "value" && cmpMeta.$tagName$ === "ki-select";',
      `if (selectEmptyWrite && !(flags & ${ready}) && !(flags & ${constructing})) elm.setAttribute("data-ki-select-empty-value", "");`,
      `const didValueChange = (newVal !== oldVal && !areBothNaN) || (selectEmptyWrite && (flags & ${ready}));`,
    ].join(' '),
  );
}

export const selectValueWrites = {
  name: 'kimen-select-value-writes',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) return null;
    return { code: recognizeSelectEmptyWrites(code), map: null };
  },
};
