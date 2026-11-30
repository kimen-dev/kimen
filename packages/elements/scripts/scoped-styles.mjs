import { isStencilClientRuntime } from './stencil-client-runtime.mjs';

const STYLE_REGISTRATION =
  /registerStyle\(scopeId2, style, !!\((cmpMeta\.\$flags\$|flags) & 1 \/\* shadowDomEncapsulation \*\/\)\);/gu;

/** Scoped form CSS must work in the digest-only MCP Apps document. */
export function patchScopedStyles(source) {
  if (Array.from(source.matchAll(STYLE_REGISTRATION)).length !== 2) {
    throw new Error('Expected two Stencil style registration sites for scoped styles.');
  }
  return source.replace(
    STYLE_REGISTRATION,
    (_call, flags) =>
      // Keep slot fallback CSS when using a constructable sheet instead of a style element.
      `registerStyle(scopeId2, style + (supportsConstructableStylesheets && ${flags} & 2 && ${flags} & 4 ? SLOT_FB_CSS : ""), !!(${flags} & 3));`,
  );
}

export const scopedStyles = {
  name: 'kimen-scoped-styles',
  transform(code, id) {
    if (!isStencilClientRuntime(id)) return null;
    return { code: patchScopedStyles(code), map: null };
  },
};
