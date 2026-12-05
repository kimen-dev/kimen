# Render Kimen on Node

Import `renderToString` and `tokenStylesheets` from `@kimen/elements/hydrate` in the
Node server. The renderer returns HTML and the tags it rendered, including
components inside shadow roots. It rejects any hydrate diagnostic. The
`AggregateError.errors` array contains the original diagnostics.

```ts
import { renderToString, tokenStylesheets } from '@kimen/elements/hydrate';

const response = await renderToString(
  '<!doctype html><html lang="en" data-ki-theme="onmars"><head><title>Status</title></head><body><ki-badge tone="success">Ready</ki-badge></body></html>',
  { serializeShadowRoot: 'declarative-shadow-dom', removeUnusedStyles: false },
);
const sheets = tokenStylesheets(response.components.map(({ tag }) => tag));
```

Resolve the stylesheet specifiers to URLs served by the site and put one
`<link rel="stylesheet">` per URL in the response head before sending the HTML.
The resolver includes the core sheet first and expands dependencies using
the Elements build. The full token stylesheet is also supported. Preserve
the declarative templates, slotted content, comments and hydration attributes
when processing the response.

Register components in the browser using the Elements build that rendered the
HTML. Use the per-tag entry points or `defineCustomElements()` from
`@kimen/elements/loader`. For native form ownership, place the named native
fields in light DOM so they retain their original form owner.

A fragment includes structural component CSS for scoped components, including
when a mixed `serializeShadowRoot` configuration delivers the other components
as declarative shadow roots. Load the token stylesheets separately.

## Next App Router

Import server wrappers from `@kimen/react/next` in a Node Server Component. Their
props cover attribute-backed component options and static native slots. Use
the client entry for properties such as the form schema and for event handlers.

```tsx
import { KiBadge } from '@kimen/react/next';

export default function Page() {
  return <KiBadge tone="success">Ready</KiBadge>;
}
```

Server slots accept text, fragments and static intrinsic elements. The wrapper
owns declarative shadow roots. On a client navigation, Stencil builds a fresh
shadow root from the authored slots. React keeps the original slot nodes for
the lifetime of the mounted wrapper, including when a Server Component
refreshes. Use a new React key when replacing the
slot tree intentionally. The existing
`@kimen/react` client entry supplies interactive React children, property-only values and
callback props. Include the same token sheets in the initial response. The server
wrappers deliver declarative shadow roots and use React's commit to start
Stencil registration of the rendered hosts and their nested components.

When a server wrapper depends on surrounding HTML, pass its context through
`ssrContext`. Use `fieldset: 'disabled'` below a disabled fieldset and
`fieldset: 'first-legend'` inside its exempt first legend. Use `anchorId`
for the ID of an existing sibling anchor on an initially open menu or
popover, and `form: { id }` for a surrounding form with that ID. The
surrounding fieldset, form and anchor are authored as ordinary React markup.
For a citation rendered apart from its source list, supply the matching
source’s `id`, `title` and `href` in `ssrContext.source`. Author the source
in the surrounding list so it can resolve in the browser.

The first delivery covers the spec 309 fixtures. Component-specific script-free
interactions and fallbacks are tracked in the subsequent pattern contracts.

The frozen workspace install provisions the same pinned Next fixture as CI.
With the dependencies already in the pnpm store, install them and run the
Chromium browser gate from the workspace root.

```sh
pnpm install --offline --frozen-lockfile
bash scripts/gates/gates-browser.sh chromium
```
