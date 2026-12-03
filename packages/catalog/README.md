# @kimen/catalog

The neutral runtime catalog of Kimen's GenUI layer (constitution Art. VIII):
the machine-readable schema of what agents may emit. It includes opted-in
`ki-*` elements with typed props, slots, events and when-to-use guidance,
plus the validation entry point that accepts or rejects agent-emitted UI
specs at the GenUI boundary. The catalog and the `<ki-*>` components are the
durable assets; protocol adapters (A2UI, MCP Apps) are deliberately
disposable and live in their own packages.

The catalog artifacts (`src/generated/`) derive component contracts
from the committed Custom Elements Manifest of `@kimen/elements` (Art. I).
A component's `component.json` must declare `"catalog": true` to expose its
contract to agents (Art. VIII). The `catalog-sync` gate fails any drift
between the committed artifacts and a fresh regeneration. The catalog
declares its own schema version (`catalogSchemaVersion`) and the elements
version it derives from. Validation and rendering read only its structure;
the guidance prose a model reads lives in a module of its own, so a page that
imports `validateUiSpec` and `renderUiSpec` downloads none of it.
`catalogData` is the whole catalog, prose included.

## Install

```sh
pnpm add @kimen/catalog
# or: npm install @kimen/catalog
```

Validation needs nothing else, in the browser or in Node. A page that
renders specs also registers the `ki-*` elements and loads the tokens:
install `@kimen/elements` and `@kimen/tokens` at the same version as the
catalog, because the catalog describes the components of its own
`@kimen/elements` release (`catalogData.elementsVersion`).

## When to use

Use `@kimen/catalog` whenever UI structure arrives as data from outside your
trust boundary — an agent, a protocol message, a stored spec. Call
`validateUiSpec` when you need a verdict on a spec; call `renderUiSpec` (or
`createStreamingRenderer` for progressive streams) when a spec should reach
the DOM. If your host speaks a concrete protocol, use the adapter and let it
drive this package:
[`@kimen/adapter-a2ui`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-a2ui/README.md)
for A2UI,
[`@kimen/adapter-mcp-apps`](https://github.com/kimen-dev/kimen/blob/main/packages/adapter-mcp-apps/README.md)
for MCP Apps. Hand-written application UI does not need the catalog — use
`@kimen/elements` directly.

The full spec shape, validation failure modes, budgets and streaming
semantics are covered in
[The UI-spec format guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/ui-spec.md).

## Usage

```ts
import { catalogData, validateUiSpec } from '@kimen/catalog';

// What may an agent emit? One entry per published element:
catalogData.components['ki-button'].props.variant;
// { type: 'enum', values: ['ghost', 'outline', 'primary', 'quaternary', 'secondary'], ... }

// Validate an agent-emitted UI spec before anything renders:
const report = validateUiSpec({
  version: 1,
  actions: ['confirm-order'],
  root: {
    component: 'ki-card',
    slots: {
      header: ['Confirm your order'],
      footer: [
        {
          component: 'ki-button',
          props: { variant: 'primary' },
          action: 'confirm-order',
          slots: { '': ['Confirm'] },
        },
      ],
    },
  },
});
report.ok; // true — or false with issues naming each offender and location
```

Use `values` when generating enum props. The optional `deprecatedValues`
field lists older values the runtime still accepts for existing specs.

A few element props accept any string in markup and fall back on an unknown
value: `ki-alert` and `ki-toast` `tone`, `ki-toaster` `placement`. Their
element types are open unions (`"danger" | … | (string & {})`). In the
built-in catalog they are closed enums like every other `tone`, `variant`
and `placement` (spec 164), so a spec with an undocumented value is rejected
as `invalid-prop-type` with the allowed values, and `repairPrompt` can ask
the model for one of them. Hand-written markup keeps the open values. A
consumer definition may still declare an open `string` with
`documentedValues` (see
[Registering your own components](#registering-your-own-components)).

A UI spec is data, never code. Validation rejects — naming the offender —
unknown components, unknown props, wrong-typed values, undeclared slots,
bindings to actions the spec's `actions` list never declares,
prototype-pollution keys (`__proto__`, `constructor`, `prototype`) anywhere
in the document, payloads beyond the declared size budget
(`VALIDATION_MAX_BYTES`, overridable per call with `maxBytes`) and nesting
beyond the depth budget (`VALIDATION_MAX_DEPTH`). Object input crosses an
iterative purity wall before any other check: validation never invokes
getters or `toJSON` on the input (accessor properties, functions and other
non-JSON values are rejected as not-data), shared object references and
cycles are rejected (a spec is a JSON tree), and every later check runs on
the plain-data snapshot, so mutating the original mid-validation changes
nothing.

### Closed trees

Pass `closedTree: true` to `validateUiSpec`, `prepareUiSpec`,
`preflightUiSpec` or `renderUiSpec` when the host only accepts literal
custom-element nodes and slot text. The same option applies to
`createStreamingRenderer` and `createLiveSurface`. Pass the narrowed
`catalog` to each boundary when the host only offers a subset.

Page patterns are rejected before expansion with `block-not-allowed`.
A native primitive yields `native-primitive-not-allowed`. Both diagnostics
identify the offending path and failed renders preserve the previous
content. Pass the same option to the emitter so its artifacts describe the
accepted vocabulary.

### Native primitives

Next to catalog components a spec may carry a closed set of native HTML
elements, listed in `NATIVE_PRIMITIVE_TAGS`:

- **Text**: `h1` through `h4`, `p`, and `strong`/`em` inside them. No
  attributes; the text takes the host page's typography (the renderer
  writes none). Reserve `h1` for a standalone generated page and use
  `h2` or lower inside the host’s outline.
- **Landmarks**: `main`, `nav`, and `section` can carry an accessible name.
  Expanded blocks use these landmarks and a closed set of layout recipes.
- **Image**: `img` with `src` (held to the URL policy below), `alt`
  (required: a description, or exactly `""` for a decorative image; white
  space alone is rejected) and optional `width`/`height` hints. The
  renderer pins `referrerpolicy="no-referrer"` and container-fit sizing.
- **Layout**: `div` with `direction` (`column` | `row`), `gap` (a spacing
  token step: `zero`, `xs`, `sm`, `md`, `lg`, `xl`, `3xl`, `7xl`, written
  as `var(--ki-space-<step>)`), `align`, `justify` and `wrap`. The layout
  is written through the CSSOM, never as a `style` attribute, so a page
  whose Content-Security-Policy forbids inline styles keeps working.
- **Tables** (spec 158): `table`, `caption`, `thead`, `tbody`, `tr`, `th`
  and `td`, for reading only. The one attribute is a `th`'s `scope`
  (`col` | `row`, optional). A `table` holds, in order, at most one
  `caption`, at most one `thead`, then any number of `tbody`; `thead` and
  `tbody` hold only `tr`, and `tr` only `th` and `td`, none of them text. A
  `caption` holds text, `strong` and `em`, and a cell holds what a `div`
  holds, except a table. A table part sits only in its own parent: never in
  a `div`, a cell, a component's slot or at a root. Put the table in a
  `ki-table` for Kimen styling, and leave `selectable` off: a spec cannot
  key a row or sort a column.

```json
{
  "version": 1,
  "root": {
    "component": "div",
    "props": { "gap": "lg" },
    "slots": {
      "": [
        { "component": "h2", "slots": { "": ["Resumen"] } },
        { "component": "p", "slots": { "": ["Ventas de ", { "component": "strong", "slots": { "": ["marzo"] } }] } },
        { "component": "img", "props": { "src": "/img/ventas.png", "alt": "Gráfico de ventas" } },
        { "component": "ki-button", "slots": { "": ["Ver detalle"] } }
      ]
    }
  }
}
```

Every other element (`script`, `iframe`, `a`, `span`, `SCRIPT`, …) is
`unknown-component`, and every other attribute (`style`, `class`, `on*`,
`srcset`, …) is `unknown-prop`. Headings, paragraphs and emphasis accept
only text, `strong` and `em`, a table keeps the content model above
(`invalid-child` otherwise), and no native element binds an action
(`action-not-allowed`). The primitives come with
the built-in catalog and with catalogs that `extend` it; a consumer
definition can never declare one, and the renderer renders a native tag
only when the catalog in use carries exactly Kimen's definition of it.

**Content-Security-Policy.** The renderer writes the `div` layout and the
`img` sizing through the CSSOM (`style.setProperty`, spec 037 decision D4),
and a CSP without `'unsafe-inline'` does not block CSSOM writes:
[`native-csp.browser.spec.ts`](https://github.com/kimen-dev/kimen/blob/main/packages/catalog/browser-tests/native-csp.browser.spec.ts)
renders both under `style-src-attr 'none'` and records no violation. The
browser still reflects those writes into the element's `style` attribute,
so serialized DOM (`outerHTML`, a DOM snapshot) shows
`style="display: flex; …"`. A static audit that flags every inline `style`
attribute flags these too. Exempt them in the audit; the CSP does not need
`'unsafe-inline'` for them.

### Declared prop limits

A catalog entry states more than a type. Each limit below is generated from
the component contract — never from description prose, never from a table
kept beside it — and is enforced by `validateUiSpec` and by every render
path (`renderUiSpec`, the streaming renderer, the live surface):

| Constraint field | Source in the component | Rejected as |
|---|---|---|
| `required: true` | a prop declared with `!` (`@Prop() label!: string`) | `missing-required-prop` when the node omits the prop, or sets a string to nothing but white space |
| `minimum`, `maximum` | `@minimum <n>` / `@maximum <n>` JSDoc tags on a number prop | `prop-out-of-range` when the number lies outside the inclusive bounds |
| `format: 'url'` | a `@format url` JSDoc tag on a string prop | `url-scheme` for any scheme but `http`/`https` (relative references pass); `url-origin` under `allowedUrlOrigins` |
| `format: 'text'` | a `@format text` JSDoc tag on a string prop | nothing: the value is never a URL, whatever the prop is called (`ki-confirmation`'s `action`, a tool identifier) |

Bounds exist where a component spends work in proportion to a value:
`ki-indicator` renders one dot per position, so its `count` is bounded to
0–20 and a spec cannot ask one node for a million elements.

A component that degrades gracefully without a prop (a decorative
`ki-avatar` or `ki-status` next to visible text) keeps it optional: the
validator cannot see adjacent content, so it enforces only what the
contract states unconditionally.

### Dialog commands

Give a `ki-dialog` a neutral node `id` and reference it from a
`ki-button` or `ki-icon-button` with both `commandfor` and `command`.
The command accepts `show-modal`, `close` or `request-close`.
The target must be a dialog in the same spec. A streamed command and
its target must share a chunk. Live surfaces resolve the pair against the
result of the whole batch, including existing roots.

The renderer allocates the DOM ID and writes the matching `commandfor`
attribute. The original ID stays in the neutral model and the declared
action payload. A local command can share its button with a declared
action. That click never dispatches a binding on an ancestor.

### URL props and allowed origins

A URL-typed prop is one the browser may load or navigate to the moment the
attribute is set, so its value is held to a policy that has ONE
implementation: `validateUiSpec` applies it, and the renderers inherit it by
validating through the same code.

- **Schemes, always**: `http`, `https` and relative references pass; every
  other scheme (`javascript:`, `data:`, `blob:`, …) is rejected as
  `url-scheme`, control-character smuggling such as `java\tscript:`
  included.
- **Origins, when you declare them**: any `https` host is accepted by
  default, so a spec can make the page request an image from a host of its
  choosing. Pass `allowedUrlOrigins` to close that:

```ts
const options = { allowedUrlOrigins: ['https://cdn.example.com'] };
validateUiSpec(spec, options);
renderUiSpec(spec, { surface, ...options }); // also the streaming renderer and the live surface
```

With the option present — even as an empty list — every URL prop value must
be an absolute `http(s)://` URL whose origin is on the list, else
`url-origin`. That mode is fail-closed: relative and scheme-relative
references (`/a.png`, `//host/a.png`) are rejected because the boundary
cannot know the document they resolve against and a same-origin request
carries the user's credentials; values with inner white space are rejected
(a multi-URL value names more than one origin); and each entry must be
written exactly as `URL.origin` prints an origin (`https://cdn.example.com`,
`https://localhost:8443`) — a host name alone, a trailing slash or a path
matches nothing, so a typo can only narrow what is accepted.

The renderers pass the same scope to `ki-markdown`. Its links and opt-in
images use the URL policy when rendering. A blocked destination leaves the
link label or image alternative text visible and inert.

A prop is URL-typed because its constraint says `format: 'url'`. As a
backstop, a string prop named like a fetchable native attribute (`src`,
`href`, `poster`, `srcset`, `action`, `formaction`, `data`, `cite`,
`background`, `ping`, `xlink:href`) stays URL-typed when its entry declares
no format; declare the format on your own components instead of relying on
the name. A declared `format: 'text'` or `format: 'idref'` is authoritative,
so `ki-confirmation` renders under any origin policy whatever its tool
identifier looks like (`github:create_issue`). `ki-qr`'s `value` is deliberately not URL-typed: the component
encodes it and never loads it, and a QR payload is legitimately any text.
What a code invites a person to scan is your content decision, like the text
of an alert.

### What validation does NOT protect against

Markup inertness is a render-path invariant owned by the guarded renderer
(below), and ordinary text props are opaque to validation beyond their
declared constraints. Catalog validation is a schema boundary, never content
sanitization — a host that renders outside the guarded renderer is outside
the guardrail.

The v1 spec format exposes no styling surface: no CSS values, no per-spec
token reassignment. Appearance stays at the consuming application's token
layer (Art. VI).

## Guarded renderer

`renderUiSpec` renders an untrusted spec into a host-owned surface,
fail-closed and atomic — full validation precedes the first attach, so a
rejected spec never touches the DOM:

```ts
import { renderUiSpec } from '@kimen/catalog';

const result = renderUiSpec(spec, {
  surface: document.querySelector('#genui'),
  onAction: (event) => console.log(event.action, event.data),
  budgets: { maxDepth: 32, maxNodes: 512, maxBytes: 262_144 },
  catalogSchemaVersion: '1.0.0',
});
if (!result.ok) console.warn(result.diagnostics); // machine-readable, inert
```

A re-render on the same surface replaces the previous tree (and its action
listeners) atomically once validation succeeds; a rejected re-render leaves
the previous content intact.

The renderer adds no schema of its own — catalog membership, prop types and
limits, the URL policy, declared actions and the purity wall all come from
the validation layer above (Art. I). Over that it enforces the safe-render
semantics: **no code path from spec data** (text is attached as inert text
nodes, never parsed as markup; the catalog exposes no event-handler props;
URL-typed props obey the URL policy above, `allowedUrlOrigins` included),
**declared budgets** (depth, node count, payload
size — a spec exactly at a budget renders, one beyond it is rejected before
any node attaches), **version skew** (a spec declaring an incompatible
`catalogSchemaVersion` — as a top-level field of the spec document, or via
the render option — is rejected naming both versions; compatible means plain
SemVer with the catalog's major and a minor not newer than its own, so a
`1.1.0` catalog accepts `1.0.0`; under major `0` only the same minor), and **declarative
actions only** (a bound control dispatches a declared action, as data, on
the single `onAction` channel; a binding by name fires on the event its
catalog entry derives — its `activationEvent`, else its one declared event,
`change` on the form controls, `ki-change` on `ki-tabs`, else `click` — and
`ki-chip`, `ki-dialog` and `ki-prompt-input` pick that event from their kind,
confirm label and status; a click activation stops bubbling and suppresses the
native default unless it carries a local dialog command, a declared-event
activation cancels nothing and reports the
control's live `checked`/`value`; the innermost bound node claims an
interaction, so exactly one action fires even for nested action-bound nodes
or a button inside a form; a binding by name on any other component declaring
several events is rejected; no other callback exists). Every action event
names its node's `id` when it has one.

A binding may instead name an action per event (spec 154, catalog schema
`1.8.0`): `"action": { "ki-approve": "tool.approved", "ki-deny":
"tool.denied" }` on a `ki-confirmation`. Each key must be an event the entry
declares (`undeclared-event`) and each value a declared action
(`undeclared-action`, at `<node>.action.<event>`); an empty object is
`malformed-spec`, and a native element binds in neither form
(`action-not-allowed`). Each listed event dispatches its own action whenever
the element reports it, with the data a binding by name carries and the
fields the node collects; the rules that pick one event for a binding by
name do not apply, so a `ki-dialog` bound per event reports both its
confirmation and every close. The click on the element is claimed and never
cancelled.

An action is a report, not consent (spec 161). It says that a bound
component fired its event, whatever caused it: a person's gesture, a timer
(`ki-toast`), a failed load (`ki-image`), autoplay (`ki-carousel`), a
property the spec or a live update set (`ki-popover`, `ki-tree-item`,
`ki-dialog`, `ki-drawer`) or a call by the host. An event description that
says "it can fire without a gesture" names such an event. The agent that
writes a spec also writes the words on its controls, so not even a real click
is the person's consent to what a host does with the action: confirm a
consequential effect outside the spec, in the host or the server.

A bound node may `collect` other fields by id (spec 153, catalog schema
`1.7.0`): `"collect": { "title": "f-title", "quantity": "f-qty" }` on a
button bound to `add`. At the gesture every named field is asked for
validity — `reportValidity()` when the element has it, otherwise its
`:invalid` state — and an invalid one stops the action and takes the focus,
the first in document order. Otherwise the action data carries, under each
key, the field's live `checked`, `selected` or `value` (the first its entry
declares, only when it has the declared type), next to the node's props.
Validation rejects `collect-without-action`, `collect-unknown-node`,
`collect-no-value` (the named node declares no such prop),
`collect-key-conflict` (a key shadows one of the node's own props) and
`collect-budget` (more than `COLLECT_MAX_ENTRIES`, 32). A stream resolves a
`collect` within the pushed node, and a live batch that leaves one naming no
node is rejected whole.

`createStreamingRenderer` renders a streamed spec progressively: a node
attaches only after it fully validates; an invalid node halts the stream
fail-closed while previously validated content remains; the budgets bind the
accumulated stream so a stream that never closes still trips its payload
budget; once halted — by an invalid node, a tripped budget, version skew
or `close()` — every further push is rejected; and each attached node
dispatches its actions at its own path, `stream[<n>]` in attach order
(descendants follow the `renderUiSpec` path grammar below it).

Every rejection is a `RenderDiagnostic` — node path, violated rule and
offending value — pure data, safe to display because a host renders it as
text.

To use `ki-icon` in a guarded surface, import each glyph by name in the host
entry point, for example `import '@kimen/elements/icons/circle-check'`. The
renderer looks up the `name` in the current realm and reports
`unavailable-icon` on that prop when the glyph is missing. The same check
runs for streams and live batches, and for any component's `icon-name`. An
icon is passive, so a binding on the icon itself produces `action-not-allowed`.

Components also import the glyphs they draw for their own controls, so a
glyph being registered does not mean a spec should use it. Declare the names
a spec may use with `selectSpecIcons(['circle-check'])`: from then on the
renderer accepts only declared, imported names in `ki-icon`'s `name` and in
`icon-name`, in every render, stream and live surface of the realm. The stock
MCP Apps document and `kimen-mcp` both declare their stock selection, so they
accept and reject the same names. Without a declaration, any imported glyph
is accepted.

When deriving a prompt, schema or tool, pass that same list as `icons`.
A strict tool can declare the keys its button action collects, for example
`collect: { save: ['customerName'] }`. The renderer reads the live value
from the referenced node and passes it to the host in the action report.
[See the cart surface recipe](https://kimen.dev/docs/guides/emitting-specs/#configure-the-cart-surface).

`preflightUiSpec(input, options?)` returns the renderer's verdict without a
DOM: it runs exactly the preparation `renderUiSpec` runs before its first
attach (purity wall, version gate, payload budget, catalog validation, then
the depth, node-count, tag, activation, icon availability and prop-name
guards) and renders nothing. Use the same glyph imports in preflight and
rendering when they run in separate realms. `validateUiSpec` checks the spec
structure and types without checking which glyphs the host has imported.

```ts
import { preflightUiSpec } from '@kimen/catalog';

const verdict = preflightUiSpec(spec, { allowedUrlOrigins: [] });
if (!verdict.ok) console.warn(verdict.diagnostics); // same diagnostics renderUiSpec would return
```

## Named data in page patterns

Use `listBlocks()` and `getBlock(id)` for the slot contracts and runnable examples.
Dashboard, Report, Agent Workspace and List Detail can reference host datasets.
Pass a synchronous `resolveSource` to `prepareUiSpec`, `renderUiSpec` or
`createLiveSurface`. A bridge created with `createSurfaceBridge` accepts the
same option. Populate the map in your application and return `undefined` for
a name it does not expose.

```ts
const data = new Map([
  ['runs.by_day', [{ day: 'Mon', runs: 12 }, { day: 'Tue', runs: 9 }]],
]);

const result = prepareUiSpec(spec, { resolveSource: (name) => data.get(name) });
```

In this example the chart names `runs.by_day` and sets `x: "day"` and
`y: "runs"`. For a Dashboard metric the source returns one row with a numeric
`value`. For a table or record list the rows include `id` and the agreed
columns. Expansion validates and bounds the rows before painting. Standalone
MCP Apps use inline rows. A trusted host can also prepare a named spec locally
and send the expanded result.

## Live surface

`createLiveSurface` keeps a long-lived surface current through atomic
batches of `insert`, `set`, `text`, `remove`, `replace` and `reset` operations
addressed by the optional node `id` (spec 035). Each batch is validated
against the state it would produce — purity wall, per-batch budgets,
optional `ifRevision`, then the same catalog, guard and budget checks as a
spec — before any DOM write. A rejected batch is the return value of
`apply` (never a throw), changes nothing and leaves earlier batches applied;
the surface keeps accepting batches. The five limits (64 ops and 65,536
bytes per batch; 512 nodes, 32 levels and 262,144 bytes of state) are host
options at creation, lower or higher than the defaults. Applied batches
touch only what they name, so focus, caret, typed text and scroll survive;
a batch may name a `focus` node that receives focus when the batch leaves
it nowhere, and it never takes focus from where the person is. No `set`,
`replace` or `remove` overwrites or discards a `checked`, `open`,
`selected` or `value` the user changed (in the node or, for
`replace`/`remove`, anywhere in its subtree) unless the op says
`force: true` and the host allowed it (`allowUserStateOverride`), even
after a `set` that agreed with the user or a forced `set` of another prop
of the same control; a dialog the person closed is
reopened with `open: false` and then `open: true` in two batches. A
`reset` returns a control to its spec value, or empties it, without `force`
or permission, but only once what it holds left in an action; input no
action carried is kept and the batch is rejected as `unsent-user-input`. No
rejection repeats the user's value. A batch applied while another is being
applied (from `onAction`) is rejected as `reentrant-batch`. Action events
carry the node `id`, its current `path`, the `revision` and live `data`;
`snapshot()` returns the content as deep-frozen plain data. The batch and
op shapes are exported as `LiveBatch` and `LiveOp` types. See the
[UI-spec guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/ui-spec.md#live-surface).

## Registering your own components

Copy the entry and its `props` before narrowing a catalog. Pass the same
catalog to validation, rendering and the emitter. Use `@kimen/emitter/prompt`
to retain reviewed guidance. For a registered entry, add `propGuidance`
with the sentence's `field`, exact `text`, and `props` dependencies.
Use `props: []` for independent prose and `closedSafe: true` to approve it
for closed trees.

`createCatalog` opens the same guardrail to your components (spec 032): you
describe them behind a data-only JSON facade — the exact entry shape the
generated catalog uses — and receive an immutable catalog that
`validateUiSpec`, `renderUiSpec` and `createStreamingRenderer` accept
through their `catalog` option. The catalog carries contracts, never
implementations: your bundle keeps `customElements.define` ownership.

```ts
import { catalogData, createCatalog, renderUiSpec } from '@kimen/catalog';

const created = createCatalog(
  {
    components: {
      'acme-kpi-card': {
        tag: 'acme-kpi-card',
        description: 'A KPI card for Acme dashboards.',
        whenToUse: 'Show one operational metric with its trend.',
        whenNotToUse: 'Tabular breakdowns of many metrics.',
        props: {
          tone: {
            type: 'enum',
            values: ['ok', 'warn', 'critical'],
            description: 'Semantic severity of the metric.',
          },
        },
        slots: { '': 'The metric label.' },
        events: {},
      },
    },
  },
  { extend: catalogData }, // omit to build a standalone catalog
);
if (created.ok) {
  renderUiSpec(spec, { surface, catalog: created.catalog });
}
```

The definition is untrusted input and crosses the same purity wall as UI
specs: unknown keys, prototype-pollution keys, non-data values, accessor
properties, cycles and over-budget payloads are rejected naming the offender
(a `RegistrationIssue`: code, path, value). On top of the wall, registration
enforces its own rules — tags must be conservative custom-element names
(lowercase ASCII, hyphen required, SVG/MathML reserved names excluded),
collisions with the extended catalog are hard errors (built-ins are never
overridden or shadowed), usage guidance (`description`, `whenToUse`,
`whenNotToUse`) is mandatory because it is what an agent selects components
by, and enum constraints need non-empty values. A `string` constraint may list
`documentedValues`: they document the expected values of an open string, and
validation accepts any string there. `@kimen/emitter` presents such a prop as
a plain string, so declare an `enum` when a model must pick one of the values.
Prop names become attribute names, so they must be conservative attribute
names (lowercase ASCII, then letters, digits, `-` or `_`), and two classes are
forbidden in any letter case (`forbidden-key`): the `on*` event-handler
namespace, which would install executable inline code, and the reserved names
`style`, `class`, `slot` and `id`, which spec data never writes onto a
component (CSS injection and a `style-src-attr 'none'` CSP breach, coupling to
the host page's stylesheets, the renderer's own slot assignment, and
collisions with the host page's ids; 032 FR-015/S19). `createCatalog` never
throws on hostile input: it returns `{ ok: false, issues }`, and no partial
catalog escapes.

`Catalog` is a structural type, so nothing stops a host from handing the
renderers a catalog value it built by hand. Both renderers therefore re-apply
the same tag grammar to every node before creating any element: a hand-built
entry for `script`, `iframe` or a reserved name is rejected fail-closed with
an `invalid-tag` diagnostic and the surface stays untouched (032 FR-013/S17).
They re-check every prop name the same way, on complete, streamed and live
renders alike: an `on*` or reserved name (`style`, `class`, `slot`, `id`)
is a `forbidden-prop-name` diagnostic and nothing attaches (032 S20).
Always build catalogs with `createCatalog`; the re-check is defence in
depth, not a substitute for registration.

The returned catalog is deeply frozen — later mutation attempts throw in
strict mode and can never alter validation or render outcomes. Every
guardrail invariant applies to registered components identically: unknown
components and props are rejected relative to the catalog in use, declared
limits (`required`, `minimum`/`maximum`, `format: 'url'`) are enforced, URL
props obey the URL policy, budgets and the version-skew gate fail
closed on the complete and streaming paths alike, and the spec format still
exposes no styling surface — your identity lives in your components and
your token layer. Accessibility of registered components remains their
author's contract: the catalog transports your guidance; it cannot audit
your semantics.

If an emitter host removes props, enum values or plots, create the marked
catalog with `restrictCatalog(catalog, components)` from either Emitter
subpath. Use the returned catalog at the Catalog boundary as well. Extending
it with `createCatalog` preserves its restriction marker. Copies made by
structured clone or JSON can be used to derive artifacts. For local Animation
validation and rendering, use the original catalog with its scene validators.

When no `catalog` option is supplied everything behaves exactly as before:
the built-in generated catalog is the boundary and unknown tags — including
your `acme-*` ones — are rejected.

See
[The UI-spec format guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/ui-spec.md)
for the complete spec format, and the
[roadmap](https://github.com/kimen-dev/kimen/blob/main/docs/roadmap.md) for
project context.

<!-- kimen:capabilities:catalog-readme-status:start -->
- **available** — Consumer catalog registration: your own components behind a JSON facade, validated and rendered through the same fail-closed guardrail
- **available** — Emitter kit: model-agnostic prompt, catalog-specialized JSON Schema and tool definition so any LLM emits valid specs, with a single-round repair loop
- **available** — Generated framework wrappers: @kimen/react, @kimen/vue and @kimen/angular with typed props, native events and each framework form idiom, drift-gated
- **available** — Schema-constrained guarded renderer: untrusted UI specs render only through the neutral catalog, fail-closed
- **available** — Live surface: a long-lived surface stays current through atomic, id-addressed batches validated by the same guardrail, so focus, typed text and scroll survive
- **available** — Kimen MCP server: over stdio, agents list and describe the catalog, validate UI specs with correctable issues and render them as MCP Apps surfaces through the guarded renderer
- **hardening** — Changed-core mutation quality gate in hardening
- **available** — A2UI protocol adapter: declarative A2UI messages render through the guarded renderer
- **available** — MCP Apps adapter: Kimen surfaces reach MCP Apps hosts as self-contained ui:// resources rendered through the guarded renderer
- **available** — Neutral runtime component catalog with schema-validated UI specs at the GenUI boundary
- **available** — Machine-readable Web Components foundation with token-driven theming
<!-- kimen:capabilities:catalog-readme-status:end -->
