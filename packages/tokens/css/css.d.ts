// Types the token and opt-in stylesheet exports for TypeScript 6, whose default
// noUncheckedSideEffectImports rejects an untyped `import '@kimen/tokens/css/core'`.
// A side-effect import binds nothing. A bundler query that returns the
// stylesheet text (`?raw`, `?inline`) reaches the same subpath, so the
// default export is that text.
declare const stylesheet: string;
export default stylesheet;
