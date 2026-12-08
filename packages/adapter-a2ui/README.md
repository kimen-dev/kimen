# @kimen/adapter-a2ui

The first Kimen protocol adapter (constitution Art. VIII, specs 029 and 039). It
translates declarative [A2UI](https://a2ui.org/) messages into Kimen's neutral
runtime catalog and renders every surface through the guarded renderer alone.
The catalog and the `ki-*` elements are the durable assets; this adapter is
**disposable by design** — the exact supported A2UI version(s) live in
[`COMPAT.md`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-a2ui/COMPAT.md),
protocol churn is absorbed here, and an unabsorbable break retires the
package without touching core.

## Why it is safe

The adapter owns no rendering path of its own. It builds a neutral
[`UiSpec`](https://github.com/kimen-dev/kimen/blob/main/packages/catalog/README.md)
and hands it to `renderUiSpec` from `@kimen/catalog`; the guardrail's four
invariants (only catalog components render, only declared actions dispatch,
unknown props are rejected, no code path executes from message data) are
enforced there, once (Art. I). Two complementary checks prove the adapter
never opens a side channel: the static `scope:adapter` module boundary (no
other rendering library is importable) and a runtime guarantee that every
render call the adapter makes arrives at the guarded renderer — verified by
substituting an instrumented double (S12).

## When to use

Use this adapter when your host receives declarative A2UI messages and should
render them as Kimen components: it owns the A2UI-to-catalog translation, the
data model, the `action` round-trip and per-node degradation, so you never touch the
protocol shape yourself. If you control the spec format, skip the adapter and
use [`@kimen/catalog`](https://github.com/kimen-dev/kimen/blob/main/packages/catalog/README.md)
directly; if your host speaks MCP Apps, use
[`@kimen/adapter-mcp-apps`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-mcp-apps/README.md).
Transport is caller-owned either way — this package consumes
already-delivered messages.

The end-to-end walkthrough — transport wiring, the `action` round-trip,
degradation handling and the COMPAT policy — is
[Build an A2UI host with Kimen](https://github.com/kimen-dev/kimen/blob/main/docs/guides/a2ui-host.md).

## Install

```sh
pnpm add @kimen/adapter-a2ui @kimen/elements @kimen/tokens
# or: npm install @kimen/adapter-a2ui @kimen/elements @kimen/tokens
```

The adapter depends on `@kimen/catalog` at its own version. The host page
registers the `ki-*` elements and loads the tokens: install
`@kimen/elements` and `@kimen/tokens` at that same version.

## Usage

```ts
import { createA2uiAdapter } from '@kimen/adapter-a2ui';

const adapter = createA2uiAdapter({
  surface: document.querySelector('#genui'),        // or (surfaceId) => element
  onAction: (event, metadata) => channelToAgent.send(event, metadata), // A2UI `action`
  onError: (error) => channelToAgent.send(error),   // A2UI `error` (VALIDATION_FAILED)
  onFunctionResponse: (r) => channelToAgent.send(r), // A2UI 1.0: every callRendererFunction refused
  onDegradation: (report) => log(report),           // fallback gaps, as data
});

// A2UI v0.9.1 messages, as delivered by your transport:
adapter.apply({
  version: 'v0.9.1',
  createSurface: {
    surfaceId: 'checkout',
    catalogId: 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json',
  },
});
const result = adapter.apply({
  version: 'v0.9.1',
  updateComponents: {
    surfaceId: 'checkout',
    components: [
      { id: 'root', component: 'Card', child: 'confirm' },
      {
        id: 'confirm',
        component: 'Button',
        child: 'confirm-label',
        action: { event: { name: 'confirm-order', context: { total: { path: '/order/total' } } } },
      },
      { id: 'confirm-label', component: 'Text', text: 'Confirm order' },
    ],
  },
});
result.ok; // true — or false with inert diagnostics naming each offender
```

The adapter implements A2UI **1.0** (preferred; envelope `version` `1.0`) and
A2UI **v0.9.1** (envelope `version` `v0.9.1` or `v0.9`), each with its
basic catalog and the Kimen extension (`createSurface`, `updateComponents`, `updateDataModel`,
`deleteSurface`). The envelope `version` selects the validator, so a message
can only use its own version's vocabulary (`{ "@path" }` in 1.0, `{ path }` in
0.9.1), and a surface accepts only the version that created it. A 1.0
`createSurface` may carry the components and data model, applied atomically;
every 1.0 `callRendererFunction` is refused with `INVALID_FUNCTION_CALL`. The
surface's data model lives inside the adapter: bindings, `updateDataModel`
upserts and removals, `ChildList` templates with relative paths and the pure
formatting functions resolve here, so the catalog never learns about data
models. A bound event, a person's activation or one that fires on its own,
returns as an A2UI `action` event in the surface's version (`name`,
`surfaceId`, `sourceComponentId`, `timestamp`, resolved `context`, and the
1.0 `userMessage`), with the data-model metadata (`a2uiClientDataModel` or
`a2uiRendererDataModel`) when the surface asked for `sendDataModel`. An
action is a report, never the person's consent (spec 161): confirm a
consequential effect outside the spec. `A2UI_RENDERER_CAPABILITIES` lists
what to advertise per version, 1.0 first.

For the full set of Kimen catalog components, select
`KIMEN_A2UI_CATALOG_ID` in 1.0 or `KIMEN_A2UI_V091_CATALOG_ID` in 0.9.1
as `createSurface.catalogId`. A 1.0 component can select it with `@catalogId`. Use the schema for your protocol dialect:
[1.0](https://kimen.dev/a2ui/catalogs/kimen/v1.json) or [0.9.1](https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json).
The schema and the [compatibility contract](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-a2ui/COMPAT.md#kimen-extension-catalog)
describe how to send props, slots and actions. Stable data-model updates on
these surfaces preserve existing elements and their focus.

The basic catalog maps content `Text` to `ki-markdown`, `Image` to `ki-image`,
`Icon` to `ki-icon`, `Slider` to `ki-slider`, and `Modal` to a `ki-button`
linked to a `ki-dialog`.
Text used as a control label stays literal.

An A2UI message is data, never code. Basic-catalog types without a catalog
counterpart (Video, DateTimeInput, …) degrade per node to a fixed fallback
that never carries agent content; a type the matrix declares `forbidden` (e.g.
raw `html`), a property the catalog does not declare, or a client function
that reaches a browser capability (`openUrl`) rejects the whole message; a
message with an unsupported `version` is rejected naming the supported set.
The surface's declared action set is fixed (pass `actions`, or it freezes at
the first render that binds one) so no later update can bind an undeclared
action.
[`COMPAT.md`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-a2ui/COMPAT.md)
lists the basic mappings, their two-way binding coverage and the extension
rendering contract.

Transport is caller-owned: the adapter consumes already-delivered A2UI
messages and emits client messages to the supplied callbacks. `deleteSurface`
drops adapter state; the host owns teardown of its surface element.

See
[Build an A2UI host with Kimen](https://github.com/kimen-dev/kimen/blob/main/docs/guides/a2ui-host.md)
for the full guide, and the
[roadmap](https://github.com/kimen-dev/kimen/blob/main/docs/roadmap.md) for
project context.
