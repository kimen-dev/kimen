# Ship an MCP App with Kimen

[MCP Apps](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)
(SEP-1865, stable revision `2026-01-26`) lets an MCP tool ship an
interactive UI: the tool predeclares a `ui://` resource, the host resolves
and audits it, embeds it, and delivers tool results to it over JSON-RPC 2.0
on `postMessage`. `@kimen/adapter-mcp-apps` packages a Kimen
surface as exactly that resource — one self-contained HTML document whose only
render path is the guarded renderer over the neutral
[UI spec](./ui-spec.md). The catalog and the `ki-*` elements are the durable
assets; the adapter is **disposable by design**: the exact supported protocol
revision lives in [`COMPAT.md`](../../packages/adapter-mcp-apps/COMPAT.md),
and a breaking protocol release is absorbed there or retires the package,
never touching core.

This guide covers both halves: the MCP server that declares and serves the
surface, and the surface document that renders results and returns actions.
If you only want an agent to compose and show Kimen UI in a conversation, you
need no server of your own: run [`@kimen/mcp-server`](../../packages/mcp-server/README.md),
which serves the catalog, validation and this same surface over stdio.

## The flow

```
tool call ──▶ host resolves the tool's declared ui:// resource
                │  audits the self-contained document, caches it
                ▼
        embedded surface document ──▶ ui/initialize (request) ──▶ host
                                  ◀── McpUiInitializeResult (version, hostContext)
                                  ──▶ ui/notifications/initialized
                                          │
host delivers the tool result ──▶ ui/notifications/tool-result ──▶ guarded renderer ──▶ live surface ──▶ ki-* tree
                                          │
user activates a declared action ◀────────┘
        └──▶ tools/call kimen_surface_action ──▶ host audit path ──▶ server
                                  ◀── acknowledgment { kimenAction: { action, relay } }
        └──▶ ui/message (only when relay is true) ──▶ host ──▶ model
```

Every message crosses MCP's JSON-RPC base protocol; the host mediates both
directions.

## Server side: declare, serve, return

Four functions cover the whole server obligation:

```ts
import {
  createKimenSurfaceResource,
  declareActionTool,
  declareToolSurface,
  surfaceToolResult,
} from '@kimen/adapter-mcp-apps';
```

**Declare the surface on the tool.** `declareToolSurface(name)` returns the
`_meta` fragment that points the host at the resource:

```ts
const tool = {
  name: 'check_inventory',
  description: 'Current stock levels',
  _meta: declareToolSurface('inventory'), // { ui: { resourceUri: 'ui://kimen/inventory' } }
};
```

**Serve the predeclared resource.** However your MCP framework registers
resources, answer a read of that URI with `createKimenSurfaceResource`:

```ts
const resource = createKimenSurfaceResource('inventory');
resource.uri;      // 'ui://kimen/inventory'
resource.mimeType; // 'text/html;profile=mcp-app'
resource.text;     // the self-contained HTML document
resource._meta;    // { ui: { csp: { connectDomains: [], resourceDomains: [] } } }
```

The call is deterministic — the same packaged document every time — so a
host's audit of a cached resource stays valid.

**Register the action tool.** Declared actions reach your server as a
standard `tools/call` to one app-only tool, `kimen_surface_action`, with
arguments `{ action, data, revision, id? }`: `revision` is the page revision
the person acted on and `id` the bound node's stable id, when the spec gave
it one. Both are optional in the tool's schema, so a server may ignore them.
A surface sends at most 10 action calls at once, then one every 500 ms (the
guarded renderer's action-rate budget): beyond that, each bound control's
latest action waits its turn, and its `revision` still names the page it
fired on, which may be older than the page you have sent since.
`declareActionTool(name)` returns its
definition with `_meta.ui.visibility: ["app"]`, so the host keeps it out of
the agent's tool list and accepts calls to it only from the app:

```ts
const actionTool = declareActionTool('inventory');
// { name: 'kimen_surface_action', inputSchema: {...}, _meta: { ui: { resourceUri, visibility: ['app'] } } }
```

Validate `action` in its handler: the surface never sends an undeclared
action, but your server is the authority. The handler may return another
`surfaceToolResult`; the surface renders it through the same guarded path.

**Change the surface without erasing what the person typed.** A result with
only a spec repaints the whole surface: focus, scroll and unsent text are
lost. To keep them, answer with the full spec and an update computed on the
`revision` the action call carried:

```ts
const answer = surfaceToolResult(fullSpec, 'Added "Call Ana".', {
  baseRevision: revision, // from the action call's arguments
  batch: { ops: [{ op: 'insert', parent: 'tasks', node: { component: 'ki-list-item', id: 'task-7', slots: { '': ['Call Ana'] } } }] },
});
```

The batch is a live batch of `@kimen/catalog` (operations addressed by node
`id`, spec 035), so every node it names needs an `id` in the spec. The
surface applies it only when the page is still at `baseRevision`, the full
spec declares exactly the surface's actions and the live surface accepts the
batch; the other elements keep their identity, focus, typed values and
scroll. A refused property change on the current revision leaves the surface
and any draft in place. When the full spec paints as recovery, `onRefusal`
receives `update-not-applied` naming why. The full spec must
always describe the whole surface, and the batch must turn the surface the
person saw into it. On a live surface a removable `ki-chip` stays until a
result removes it.

**An action is a report, not consent.** An action call says that a bound
component fired the event it is bound to, whatever caused it. Most come from
a person's click, but some events fire on their own: a toast's time runs
out, an image fails to load, a carousel rotates, a spec renders a popover
open or a lazy tree item expanded, the host closes a dialog. Bind a decision
only to an event a person causes. When a model wrote the spec, it also wrote
the words on every control and chose its bindings, so even a real click on
"Approve" is not the person's consent to what your server does with it (spec
161). Confirm a consequential effect outside the spec: through the host's
own confirmation, or with your server's own rules.

**Tell the model what the surface reported.** An app-only tool's result
never reaches the model, so a click is invisible to it unless you ask for a
relay. Answer the action with `acknowledgeSurfaceAction`:

```ts
import { acknowledgeSurfaceAction } from '@kimen/adapter-mcp-apps';

// The model needs to know: relay it.
return acknowledgeSurfaceAction('confirm-order', { relay: true });
// A UI-only action your tool fully handles (a refresh): no relay.
return acknowledgeSurfaceAction('refresh-inventory');
```

With `relay: true`, and only when the host's `ui/initialize` result
advertises `hostCapabilities.message.text`, the surface sends the host one
`ui/message` with role `user`:

```text
kimen-surface-action {"action":"confirm-order","data":{"sku":"A-12"}}
```

The action data can include catalog-declared scalars or short arrays of scalars.
The surface builds that line from the action and data it dispatched, never
from your answer: line breaks and direction controls are written as `\u`
escapes, a relay above 8192 bytes is not sent (never cut), and a relay the
host refuses is reported, never retried. Say how to read the line in the
description of the tool that renders the surface, including that it reports
what the surface dispatched, not the person's words: the line carries the
`user` role because `ui/message` has no other. `SURFACE_ACTION_RELAY_PREFIX`
is the exact prefix.

**Return tool results through the surface.** `surfaceToolResult` wraps a
neutral UI spec together with a text fallback:

```ts
const result = surfaceToolResult(
  {
    version: 1,
    actions: ['refresh-inventory'],
    root: {
      component: 'ki-card',
      slots: {
        header: ['Inventory'],
        '': [
          {
            component: 'ki-list',
            slots: {
              '': [
                {
                  component: 'ki-list-item',
                  slots: {
                    '': ['SKU-104 — Field jacket'],
                    end: [
                      {
                        component: 'ki-badge',
                        props: { tone: 'success' },
                        slots: { '': ['12 in stock'] },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
        footer: [
          {
            component: 'ki-button',
            props: { variant: 'secondary' },
            action: 'refresh-inventory',
            slots: { '': ['Refresh'] },
          },
        ],
      },
    },
  },
  'SKU-104 (Field jacket): 12 in stock.',
);
```

The returned `CallToolResult` carries the spec under
`structuredContent.kimenSurface.spec` (and an optional update under
`structuredContent.kimenSurface.update`) — structured data for the UI, not for
the model — and the fallback as ordinary `content` text. A host **without** interactive surfaces
still gets a usable answer from the text; the fallback is data, never an
alternate render path. Compose the spec from the generated catalog —
components, props and slots are queryable at runtime via `catalogData` from
`@kimen/catalog`, and `validateUiSpec` gives you the same verdict the surface
will reach before you ship a spec shape (see
[the UI-spec guide](./ui-spec.md)).

## The surface document

`createKimenSurfaceResource` serves a document generated at build time and
shipped with the package (exported as `SURFACE_DOCUMENT`) with these
properties:

- **Self-contained and complete.** One inline `<script>` carries the
  definition of every catalog component, the guarded renderer and the catalog
  validator; one inline `<style>` carries the default token stylesheet and
  the page contract. Nothing is fetched, and nothing has to be added: a host
  that only speaks the protocol displays real, styled, operable `ki-*`
  components.
- **No external origin, by policy and by content.** The document's CSP is
  `default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src
  data:; base-uri 'none'; form-action 'none'` — the two digests are its own
  script and stylesheet, so no other inline script, inline style or evaluated
  code is admitted — and its declared SEP-1865 content policy
  (`_meta.ui.csp`) has empty allowlists. This is defense in depth: the
  document stays safe by construction even if the host does not enforce the
  policy.
- **Follows the host's theme.** A `theme` of `light` or `dark` in the host
  context — in the handshake result or a later
  `ui/notifications/host-context-changed` — selects the token color scheme;
  without one the document follows the viewer's preference.
- **Origin-checked channel.** The document accepts only messages whose
  `source` is the embedding frame — a well-formed tool result (or a forged
  handshake answer) posted by a sibling frame or an embedded third party is
  ignored. Replies are addressed to the origin the host spoke from, once it
  has one.
- **Opens the handshake.** On load it sends the `ui/initialize` request and
  renders no spec until the host's result negotiates a supported version;
  then it sends `ui/notifications/initialized` and reports its size with
  `ui/notifications/size-changed`.
- **Shows that it is waiting.** Until the first spec paints, it shows a
  text-free skeleton and marks itself busy for assistive technology; after
  10 seconds without a result the skeleton stops moving. A host that
  re-creates the View without sending its result again shows this
  placeholder rather than an empty page (spec 163).

Three declared v1 boundaries matter to integrators: only the host's
light/dark theme is applied (host style variables and fonts are not mapped
onto `--ki-*` tokens, so the document always renders the default Kimen
theme); no webfont is embedded; and the document declares no network, so an
avatar image or a video source does not load. The document's size and budget
are in [`COMPAT.md`](../../packages/adapter-mcp-apps/COMPAT.md).

## Smaller documents: profiles

The full document carries all the catalog components, and each card's frame
parses all of them. When a tool only ever shows one kind of card, serve it a
profile instead: a predeclared document that carries one subset of the
catalog (spec 165). Two are published:

| Profile | Import | Components a spec may name |
|---|---|---|
| «form» | `@kimen/adapter-mcp-apps/profiles/form` | `ki-card`, `ki-input`, `ki-select` with `ki-option`, `ki-checkbox`, `ki-textarea`, `ki-button`, `ki-stack`, `ki-skeleton` |
| «data» | `@kimen/adapter-mcp-apps/profiles/data` | `ki-table`, `ki-badge`, `ki-stack`, `ki-skeleton` |

Both also accept the native primitives (headings, paragraphs, layout and the
native table). A composite brings its parts: «form» names `ki-select`, and
`ki-option` comes with it.

`defineKimenSurface` wires one surface in a single call, so the resource, the
tool metadata, the action tool and the catalog always name the same document:

```ts
import { defineKimenSurface } from '@kimen/adapter-mcp-apps';
import { FORM_PROFILE } from '@kimen/adapter-mcp-apps/profiles/form';
import { catalogPrompt } from '@kimen/emitter';

const signup = defineKimenSurface({ profile: FORM_PROFILE });
signup.resource;   // ui://kimen/form, the «form» document
signup.toolMeta;   // the `_meta` of each tool that renders through it
signup.actionTool; // kimen_surface_action, naming ui://kimen/form
signup.catalog;    // the catalog to offer the agent for those tools
signup.icons;      // the glyph names the document offers (circle-check)
signup.validate(spec); // the document's verdict, before you return a result
const prompt = catalogPrompt(signup.catalog, { icons: signup.icons, verbosity: 'compact' });
if (!prompt.ok) throw new Error(JSON.stringify(prompt.issues));
```

Without a profile, `defineKimenSurface()` serves the full document under
`ui://kimen/surface`, exactly as `createKimenSurfaceResource()` does. A
`name` option serves a profile under a URI of your own.

Inside a profile document the built-in catalog is the profile's subset, and
the full catalog is not in the document at all. A spec that names any other
component is refused before anything paints, even a component the document
carries only because one of its own draws it (`ki-table` draws `ki-icon`, so
the «data» document defines `ki-icon` but refuses a spec that names it). Each
document has its own content-policy digests, regenerates byte for byte and
looks the same as the full document. The full document is unchanged.

## Consumer surfaces

Use the [consumer catalog guide](../../site/docs/src/content/docs/guides/your-components.mdx#serve-your-catalog-in-mcp-apps)
to build a versioned offline artifact. Calling `defineKimenSurface({ artifact })`
binds the resource and server verdict to the View's catalog, icons and policy.

## Inside the surface: the bridge

The bundled document wires itself. Reach for `createSurfaceBridge` when you
build a **custom** surface document — for example one that renders another
theme or your own registered catalog — and need the same guarantees.
Use `catalog`, `closedTree` and `allowedUrlOrigins` to set the policy for
both complete specs and live batches.

```ts
import { createSurfaceBridge } from '@kimen/adapter-mcp-apps';

const bridge = createSurfaceBridge({
  surface: document.querySelector('#kimen-surface'),
  send: (message) => window.parent.postMessage(message, hostOrigin),
  onRefusal: (refusal) => console.warn(refusal), // { reason, detail, value? }
  onColorScheme: (scheme) => {
    // 'light' | 'dark', from the host's theme — never any other value
    document.documentElement.setAttribute('data-ki-color-scheme', scheme);
  },
});

window.addEventListener('message', (event) => {
  if (event.source !== window.parent) return; // only the embedding host may drive
  bridge.receive(event.data);
});

bridge.start(); // sends ui/initialize
```

`receive` handles one inbound message:

- The host's answer to `ui/initialize` completes the handshake when it
  negotiates a supported `protocolVersion` (`bridge.state` becomes
  `'ready'`); any other version, or an error answer, refuses the connection
  naming the supported set, and nothing renders afterwards.
- Before `'ready'`, host notifications are refused (`not-initialized`) and
  never become state.
- A `ui/notifications/tool-result` renders
  `params.structuredContent.kimenSurface.spec` through the guarded renderer
  and its live surface, or applies its `update` when the page is at its
  `baseRevision` (see "Change the surface without erasing what the person
  typed" above). A refused spec — unknown component, undeclared prop,
  executable URL scheme, tripped budget, version skew — produces
  machine-readable refusals and leaves the previously rendered state intact,
  whatever its update carries.
- `ui/resource-teardown` and `ping` are answered with `{}`; any other host
  request gets JSON-RPC error `-32601`.
- A message **without** the JSON-RPC 2.0 envelope (a raw string, a null, a
  batch, anything malformed) is not protocol traffic: it is ignored with no
  state change, `{ handled: false }`.

`dispatch` sends one action to the host — and only a **declared** one. The
accepted spec's `actions` list becomes the outbound allowlist, so a surface
whose spec declares only `refresh-inventory` can never emit
`transfer-funds`:

```ts
bridge.dispatch('refresh-inventory');            // { sent: true } → tools/call to the host
bridge.dispatch('transfer-funds');               // { sent: false, refusal: { reason: 'undeclared-action', ... } }
```

When a rendered, action-bound control fires its bound event (a person's
activation, or an event that fires on its own), it dispatches through the
same path automatically; the host receives
`{ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'kimen_surface_action', arguments: { action, data, revision, id? } } }`
and mediates its own audit/consent step before anything reaches the server.
When the server's answer asks for a relay, the bridge then sends one
`ui/message`; every relay it withholds is reported to `onRefusal` as
`relay-mismatch`, `relay-unsupported`, `relay-too-large` or, when the host
refuses it, `relay-failed`.
The tool name is a constant of the adapter: a spec can choose which declared
action fires, never which tool is called.

## Host negotiation

The adapter pins the exact MCP Apps revision(s) it supports —
`MCP_APPS_PROTOCOL_VERSIONS`, human-readable in
[`COMPAT.md`](../../packages/adapter-mcp-apps/COMPAT.md). A host announcing
anything else is refused at the `ui/initialize` handshake, never guessed at.
The same check is available directly:

```ts
import { negotiateProtocolVersion } from '@kimen/adapter-mcp-apps';

const outcome = negotiateProtocolVersion(hostAnnouncedVersion);
if (!outcome.ok) {
  // outcome.refusal names the announced version and the supported set;
  // no surface renders under an undeclared version.
}
```

The protocol constants are exported for hosts and tests that speak the wire
format directly: `JSONRPC_VERSION` (`'2.0'`), the `METHOD_*` names
(`METHOD_INITIALIZE` = `'ui/initialize'`, `METHOD_TOOL_RESULT` =
`'ui/notifications/tool-result'`, `METHOD_TOOLS_CALL` = `'tools/call'`,
`METHOD_MESSAGE` = `'ui/message'`, ...),
`KIMEN_ACTION_TOOL` (`'kimen_surface_action'`), `KIMEN_SURFACE_KEY`
(`'kimenSurface'`), `KIMEN_ACTION_KEY` (`'kimenAction'`),
`SURFACE_ACTION_RELAY_PREFIX` (`'kimen-surface-action '`), `RELAY_MAX_BYTES`
(`8192`), `UI_SCHEME` (`'ui://'`), `SURFACE_MIME_TYPE`
(`'text/html;profile=mcp-app'`), plus `surfaceResourceUri(name)`,
`isSupportedProtocolVersion(version)` and `parseJsonRpcMessage(message)`.

## Why this is safe

The surface owns no render path besides the guarded renderer, so the four
guardrail invariants are enforced once, at one boundary: only catalog
components render, only declared actions dispatch, unknown props are
rejected, and no code path executes from message data. Markup smuggled into
result text stays inert text; an `iframe` node or an `onclick` prop refuses
the render fail-closed with the offender named; a hostile message without the
envelope never becomes state. Transport and iframe sandboxing remain the
host's obligation — the document is safe by construction regardless.

## Related

- [`@kimen/adapter-mcp-apps` README](../../packages/adapter-mcp-apps/README.md)
  — package reference and safety model.
- [`COMPAT.md`](../../packages/adapter-mcp-apps/COMPAT.md) — supported
  protocol revisions, document contents, declared v1 boundaries.
- [The UI-spec format](./ui-spec.md) — the document every tool result
  carries.
- [Build an A2UI host with Kimen](./a2ui-host.md) — the same guardrail behind
  a different protocol.
