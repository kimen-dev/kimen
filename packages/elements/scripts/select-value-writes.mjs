import { findResetOption } from '../src/components/ki-select/ki-select.reset-option.mjs';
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
const FORM_CALLBACK =
  /if \(!instance\) \{\n {12}\(_a2 = hostRef == null \? void 0 : hostRef\.\$onReadyPromise\$\)/gu;
const INSTANCE_READY = /replayPendingSetterValues\(hostRef, cmpMeta\);/gu;
export function recognizeSelectEmptyWrites(source) {
  const [valueInstance, otherValueInstance] = source.matchAll(VALUE_INSTANCE);
  if (
    !valueInstance ||
    otherValueInstance ||
    [EQUALITY, CONNECT_REPLAY, REGISTER_HOST, ATTRIBUTE_REPLAY, FORM_CALLBACK, INSTANCE_READY].some(
      (pattern) => source.match(pattern)?.length !== 1,
    )
  ) {
    throw new Error('select-value-writes: Stencil changed its property write path');
  }
  return source
    .replace(EQUALITY, (branch) =>
      [
        `if (${valueInstance[1]}.lazyLoad && !instance && cmpMeta.$tagName$ === "ki-select" && propName === "customError" && oldVal !== newVal) {`,
        'const revision = Symbol.for("kimen.select.custom-error-revision.v1");',
        'elm[revision] = (elm[revision] ?? 0) + 1; }',
        'if (propName === "value") {',
        `if (${valueInstance[1]}.lazyLoad && !instance) {`,
        'if (cmpMeta.$tagName$ === "ki-select") {',
        'const sequence = Symbol.for("kimen.select.value-sequence.v1");',
        'const order = hostRef.$selectValueReplayOrder$ ?? (elm[sequence] = (elm[sequence] ?? 0) + 1);',
        'hostRef.$selectValueRequest$ = { value: newVal, order };',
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
        `if (${build}.lazyLoad && cmpMeta.$tagName$ === "ki-select") {`,
        'const pendingValidity = () => {',
        'const internals = hostElement["s-ei"] ??= hostElement.attachInternals();',
        'const reset = hostRef.$selectResetRequest$;',
        'const write = hostRef.$selectValueRequest$;',
        'const useReset = reset && (!write || reset.order >= write.order);',
        'const value = useReset ? reset.value : write ? write.value : hostElement.getAttribute("value");',
        `const option = useReset ? reset.option : (${findResetOption})(hostElement.children, value); `.replaceAll(
          '\n',
          ' ',
        ),
        'const donor = hostElement.ownerDocument.createElement("select");',
        'donor.required = Boolean(hostElement.required && !(value && option));',
        'const withdrawn = reset && reset.errorRevision === (hostElement[Symbol.for("kimen.select.custom-error-revision.v1")] ?? 0);',
        'const message = (!withdrawn && hostElement.customError?.trim()) || hostRef.$selectCustomValidity$ || "";',
        'const valueMissing = donor.validity.valueMissing;',
        'internals.setValidity(hostElement.disabled ? {} : { valueMissing, customError: !!message }, message || (valueMissing ? hostElement.errorText?.trim() || donor.validationMessage : ""));',
        'return internals; };',
        'for (const key of ["validity", "validationMessage"]) Object.defineProperty(hostElement, key, { get: () => (hostRef.$lazyInstance$ ?? pendingValidity())[key] });',
        'hostElement.setCustomValidity = (message) => {',
        'if (hostRef.$lazyInstance$) hostRef.$lazyInstance$.setCustomValidity(message);',
        'else { hostRef.$selectCustomValidity$ = message; pendingValidity(); }',
        '};',
        'if (Object.hasOwn(hostElement, "value")) {',
        'const value = hostElement.value;',
        'delete hostElement.value;',
        'if (value !== void 0) {',
        'hostRef.$selectDefaultAttribute$ = hostElement.getAttribute("value");',
        'hostRef.$selectValueReplayOrder$ = hostElement[Symbol.for("kimen.select.value-sequence.v1")];',
        'hostElement.value = value;',
        'hostRef.$selectValueReplayOrder$ = void 0;',
        '} } }',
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
    .replace(FORM_CALLBACK, (callback) =>
      callback.replace(
        'if (!instance) {',
        [
          'if (!instance) {',
          `if (${valueInstance[1]}.lazyLoad && cmpMeta.$tagName$ === "ki-select" && cbName === "formResetCallback" && hostRef) {`,
          'const sequence = Symbol.for("kimen.select.value-sequence.v1");',
          'const order = this[sequence] = (this[sequence] ?? 0) + 1;',
          'const value = this.getAttribute("value");',
          `const option = (${findResetOption})(this.children, value ?? "");`.replaceAll('\n', ' '),
          'hostRef.$selectResetRequest$ = { value, order, errorRevision: this[Symbol.for("kimen.select.custom-error-revision.v1")] ?? 0, option };',
          'return; }',
        ].join(' '),
      ),
    )
    .replace(INSTANCE_READY, (ready) =>
      [
        ready,
        // Internals are attached now and the component has yet to render.
        'if (cmpMeta.$tagName$ === "ki-select") {',
        'const reset = hostRef.$selectResetRequest$;',
        'const write = hostRef.$selectValueRequest$;',
        'const message = hostRef.$selectCustomValidity$;',
        'const instance = hostRef.$lazyInstance$;',
        // Restore the snapshot before replaying a later value or release. A
        // release cancels pending requests, while a resolved reset survives it.
        'if (reset) instance?.requestReset(reset.value, reset.order, reset.errorRevision, reset.option, true);',
        'if (write && (!reset || write.order > reset.order)) instance?.captureSelectValueRequest(write.value, void 0, write.order);',
        'if (message !== void 0) instance?.setCustomValidity(message);',
        'hostRef.$selectResetRequest$ = hostRef.$selectValueRequest$ = hostRef.$selectCustomValidity$ = void 0;',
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
