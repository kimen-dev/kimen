# @kimen/react

Generated React bindings for the Kimen `ki-*` web components (spec 034):
every published component as an idiomatic, fully typed React component —
props typed from the component contract (enum unions preserved), `ki-*`
custom events as typed callback props, `ref` reaching the underlying
element, and per-component registration at module import. Each module
registers its element and the dependencies it renders internally. Unused
modules can be tree-shaken away.

```sh
pnpm add @kimen/react @kimen/tokens
# or: npm install @kimen/react @kimen/tokens
```

`@kimen/react` depends on `@kimen/elements` at its own version; install
`@kimen/tokens` at that same version. Load the token core once and one
sheet for every `ki-*` tag your app authors, including slotted elements.
Each sheet includes tokens for its internally rendered children. The full
`@kimen/tokens/css` can replace core and the per-tag sheets.

Start with the [React integration guide](https://kimen.dev/docs/guides/react/)
for working examples, the component contracts and a migration checklist.

- **Form events** vary by control. `KiInput` uses the browser's composed
  `input` for live edits and re-dispatches composed `change` on commit.
  For a synthetic `input` on the inner field, set `bubbles: true` and
  `composed: true`. See [form events by control](https://github.com/kimen-dev/kimen/blob/main/packages/react/docs/form-events.md).
- **Custom events** (`ki-dismiss`, `ki-close`, `ki-change`) surface as
  typed props: `onKiDismiss`, `onKiClose`, `onKiChange`.
- **Peers**: `react` and `react-dom` `^18 || ^19`. Consumer TypeScript
  needs `moduleResolution: "bundler"` (or `nodenext`) per the Stencil React
  output target.
- **Client-side only**: the wrappers register real custom elements;
  SSR/DSD support is a deferred bet of the repository (`'use client'` is
  emitted, so RSC trees work with these as client components).
- Generated from the same source of truth as every other Kimen artifact
  and drift-gated in CI — never hand-edited (constitution Art. I). Direct
  per-component imports (`@kimen/react` re-exports them) keep bundles
  minimal.

Theming stays at the token layer: see the
[`@kimen/tokens` README](https://github.com/kimen-dev/kimen/blob/main/packages/tokens/README.md).
