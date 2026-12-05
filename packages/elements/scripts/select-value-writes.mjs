import { isStencilClientRuntime } from './stencil-client-runtime.mjs';

// Select's empty projection denotes either an empty-valued selection or no
// selection. Recognize an explicit equal write before Stencil discards it.
const EQUALITY = /const didValueChange = newVal !== oldVal && !areBothNaN;/gu;
const VALUE_INSTANCE =
  /const instance = (BUILD\d+)\.lazyLoad \? hostRef\.\$lazyInstance\$ : elm;\n {2}newVal = parsePropertyValue\(/gu;
const CONNECT_REPLAY =
  /const value = elm\[memberName\];\n( +)delete elm\[memberName\];\n( +)elm\[memberName\] = value;/gu;
const REGISTER_HOST =
  /if \((BUILD\d+)\.lazyLoad\) \{\n {4}hostRef\.\$fetchedCbList\$ = \[\];\n {2}\}\n {2}const ref = hostRef;\n {2}hostElement\.__stencil__getHostRef = \(\) => ref;/gu;
const ATTRIBUTE_REPLAY = /if \(this\.hasOwnProperty\(propName\) && (BUILD\d+)\.lazyLoad\) \{/gu;
const INSTANCE_READY = /replayPendingSetterValues\(hostRef, cmpMeta\);/gu;
export function recognizeSelectEmptyWrites(source) {
  const [valueInstance, otherValueInstance] = source.matchAll(VALUE_INSTANCE);
  if (
    !valueInstance ||
    otherValueInstance ||
    [EQUALITY, CONNECT_REPLAY, REGISTER_HOST, ATTRIBUTE_REPLAY, INSTANCE_READY].some(
      (pattern) => source.match(pattern)?.length !== 1,
    )
  ) {
    throw new Error('select-value-writes: Stencil changed its property write path');
  }
  return source
    .replace(EQUALITY, (branch) =>
      [
        'if (propName === "value") {',
        `if (${valueInstance[1]}.lazyLoad && !instance) {`,
        'if (cmpMeta.$tagName$ === "ki-select") {',
        'const sequence = Symbol.for("kimen.select.value-sequence.v1");',
        'elm[sequence] = (elm[sequence] ?? 0) + 1;',
        'hostRef.$selectValueRequest$ = newVal;',
        '}',
        '} else instance?.captureSelectValueRequest?.(newVal, oldVal);',
        '}',
        branch,
      ].join(' '),
    )
    .replace(REGISTER_HOST, (registration, build) =>
      [
        registration,
        // Move the pre-definition property through the setter before the lazy
        // host receives its initial attribute callback.
        `if (${build}.lazyLoad && cmpMeta.$tagName$ === "ki-select" && Object.hasOwn(hostElement, "value")) {`,
        'const value = hostElement.value;',
        'if (value !== void 0) hostRef.$selectDefaultAttribute$ = hostElement.getAttribute("value");',
        'delete hostElement.value;',
        'hostElement.value = value;',
        '}',
      ].join(' '),
    )
    .replace(ATTRIBUTE_REPLAY, (replay, build) =>
      [
        'if (propName === "value" && cmpMeta.$tagName$ === "ki-select" && oldValue === newValue) return;',
        // Keep lazy attribute writes and property writes in their original order.
        // The initial attribute reaction still leaves the authored default in DOM.
        `if (${build}.lazyLoad && propName === "value" && cmpMeta.$tagName$ === "ki-select" && !hostRef.$lazyInstance$) {`,
        'const initial = hostRef.$selectDefaultAttribute$;',
        'hostRef.$selectDefaultAttribute$ = void 0;',
        'if (initial == null || oldValue !== null || newValue !== initial) this[propName] = newValue;',
        'return;',
        '}',
        replay,
      ].join(' '),
    )
    .replace(INSTANCE_READY, (ready) =>
      [
        ready,
        // Internals are attached now and the component has yet to render.
        'if (cmpMeta.$tagName$ === "ki-select" && hostRef.$selectValueRequest$ !== void 0) {',
        'hostRef.$lazyInstance$?.captureSelectValueRequest?.(hostRef.$selectValueRequest$, void 0, true);',
        'hostRef.$selectValueRequest$ = void 0;',
        '}',
      ].join(' '),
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
