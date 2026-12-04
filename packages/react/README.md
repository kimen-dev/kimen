# @kimen/react

Generated React bindings for the Kimen `ki-*` web components (spec 034):
every published component as an idiomatic, fully typed React component —
props typed from the component contract (enum unions preserved), `ki-*`
custom events as typed callback props, `ref` reaching the underlying
element, and per-component registration at module import (importing a
component's module registers exactly that element; modules you never
import tree-shake away).

```sh
pnpm add @kimen/react @kimen/tokens
# or: npm install @kimen/react @kimen/tokens
```

`@kimen/react` depends on `@kimen/elements` at its own version; install
`@kimen/tokens` at that same version. Load the token core once and one token sheet for every `ki-*` tag you
render, named like the element (`@kimen/tokens/css/ki-button` for
`KiButton`), or the full `@kimen/tokens/css` in place of both when the app
uses most of the catalog.

```tsx
import { KiButton, KiInput } from '@kimen/react';
import '@kimen/tokens/css/core';
import '@kimen/tokens/css/ki-button';
import '@kimen/tokens/css/ki-input';
import '@kimen/tokens/css/base';

export function Form() {
  const [name, setName] = useState('');
  return (
    <>
      <KiInput
        label="Name"
        value={name}
        onInput={(event) => setName((event.target as HTMLKiInputElement).value)}
      />
      <KiButton variant="primary" onClick={save}>Save</KiButton>
    </>
  );
}
```

- **Form events** vary by control. `KiInput` uses the browser's composed
  `input` for live edits and re-dispatches composed `change` on commit.
  For a synthetic `input` on the inner field, set `bubbles: true` and
  `composed: true`. See [form events by control](https://github.com/kimen-dev/kimen/blob/main/packages/react/docs/form-events.md).
- **Custom events** (`ki-dismiss`, `ki-close`, `ki-change`) surface as
  typed props: `onKiDismiss`, `onKiClose`, `onKiChange`.
- **Peers**: `react` and `react-dom` `^18 || ^19`. Consumer TypeScript
  needs `moduleResolution: "bundler"` (or `nodenext`) per the Stencil React
  output target.
- Generated from the same source of truth as every other Kimen artifact
  and drift-gated in CI — never hand-edited (constitution Art. I). Direct
  per-component imports (`@kimen/react` re-exports them) keep bundles
  minimal.

## Initial HTML and hydration

The wrappers render the custom element host with React's server renderer.
The host includes `className` as `class`, ordinary HTML attributes such as
`id`, `data-*`, and `aria-*`, inline styles, and any authored children.
For example, an anchor supplied in Card's `header` slot can be followed as
soon as the HTML arrives.

These are the component presentation props available in the initial HTML
when explicitly supplied.

| Wrapper | Props and HTML attributes |
| --- | --- |
| `KiAvatar` | `size` |
| `KiCard` | `variant` |
| `KiEmptyState` | `size`, `surface` |

Wrapper generation resolves these attribute names from reflected fields in
the Custom Elements Manifest. The list is deliberately limited to the
presentation values above. After hydration, the wrappers update component
properties and their reflected attributes, and class changes preserve
classes added by the component or the application.

Other component props take effect after registration and the first client
commit. Examples include Avatar's `src` and `initials`, Card's `href` and
`interactive`, and EmptyState's `heading`, `iconName`, and `announce`.
Object props and custom event callbacks also use the client path. The
registered element creates its Shadow DOM in the browser. The wrappers
remain client components in React Server Components.

Theming stays at the token layer: see the
[`@kimen/tokens` README](https://github.com/kimen-dev/kimen/blob/main/packages/tokens/README.md).
