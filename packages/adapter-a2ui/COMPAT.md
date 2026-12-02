# @kimen/adapter-a2ui: protocol compatibility matrix

Constitution Art. VIII: each adapter declares the exact protocol version(s) it
supports, versioned with the adapter. A protocol's breaking release is
absorbed here and never forces a core change; an adapter that cannot absorb it
is retired.

This file is the human-readable projection of the machine-readable matrix in
`src/coverage.ts` (`A2UI_PROTOCOLS`, `SUPPORTED_A2UI_VERSIONS`,
`A2UI_RENDERER_CAPABILITIES`, and per version the catalog ids, coverage
matrix, evaluated functions and `A2UI_CLIENT_FUNCTION_ALLOWLIST`). The
`coverage.spec.ts` (spec 029, scenario S6) and `v1.spec.ts` (spec 039,
scenarios S16 and S17) suites fail if this file and the code drift, and if
any mapped catalog counterpart leaves the generated catalog (Art. I).

## Supported A2UI protocol versions

The adapter speaks two A2UI versions side by side (spec 039). **1.0** is the
preferred version (upstream status `current`); **0.9.1** stays supported
(upstream status `previous`). Both are pinned to exact commits of
[github.com/google/A2UI](https://github.com/google/A2UI) (also served as
`github.com/a2ui-project/a2ui`). v0.8 (deprecated upstream) is not supported.

| Adapter version | A2UI specification | Status    | Upstream commit                            | Accepted envelope `version` | Emitted `version` |
| --------------- | ------------------ | --------- | ------------------------------------------ | --------------------------- | ----------------- |
| 0.9.0           | 1.0                | preferred | `57f961f143da23f4212313e432a64b5843d978f9` | `1.0`                       | `1.0`             |
| 0.9.0           | 0.9.1              | previous  | `85120b91e2fe94cb20c8ddef0b545d3da2ae161f` | `v0.9.1`, `v0.9`            | `v0.9.1`          |

- **1.0** is implemented from `specification/v1_0/` (protocol and schemas)
  and `catalogs/basic/v1/` (basic catalog). Upstream has no git tag for the
  1.0 specification, and one breaking change (#4044, `@`-prefixed component
  envelope keys) landed after its stable stamp, hence the commit pin.
- **0.9.1** is implemented from `specification/v0_9_1/`. It is
  payload-compatible with v0.9 (`docs/evolution_guide.md` §3), so `v0.9` and
  `v0.9.1` envelopes form one family.

**Dispatch by version.** The adapter reads the envelope `version` first and
validates the message against the shapes of that version only
(`agent_to_renderer.json` for 1.0, `server_to_client.json` for 0.9.1, with
`additionalProperties: false` at every level). Any other value, `v1.0`
included (1.0 envelopes carry the bare `"1.0"`), or a message without
`version` (such as a v0.8 `beginRendering`) is rejected naming the supported
set: `1.0`, `v0.9.1`, `v0.9`.

**No mixing.** A message may only use its own version's vocabulary: a 0.9.1
message carrying `@path`, `@checks` or inline `components`, and a 1.0 message
carrying `{ "path" }`, bare `checks` or `accessibility`, or `theme`, are
rejected. The upstream transition rule that lets renderers accept legacy bare
keys on 1.0 components is not adopted. A surface is bound to the version
family of its `createSurface`: a later message for it in the other family is
rejected (`version-mismatch`), and client-to-server messages for it are
written in its version. Surface ids are one namespace across versions.

**Messages.** 0.9.1: `createSurface`, `updateComponents`, `updateDataModel`,
`deleteSurface` (server to client); `action`, and `error` with code
`VALIDATION_FAILED` (client to server). 1.0 adds, agent to renderer,
`callRendererFunction` (always refused, see the 1.0 client functions) and
`agentFunctionResponse` (rejected as `unexpected-message`: the adapter never
calls agent functions); renderer to agent, `rendererFunctionResponse` (only
as that refusal).

**Catalogs.** Both dialects accept the Kimen extension catalog through
`createSurface.catalogId`. In 1.0 a component may use `@catalogId` to
choose a catalog independently of the surface default. The 1.0 basic ID is:

- `https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json`

The two 0.9.1 basic IDs designate the same upstream catalog:

- `https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json`
- `https://a2ui.org/specification/v0_9_1/catalogs/basic/catalog.json`

A foreign catalog ID is rejected (`unsupported-catalog`). A 1.0 component
without either a default or an override is rejected (`unresolved-catalog`).
In 1.0, an ordinary value function selects its explicit `catalogId` or
inherits the surface catalog. The basic catalog implements the supported
formatting functions. `@index` is catalogless and valid inside a list
template. Legacy surfaces retain their basic formatting functions.

**Renderer capabilities.** Attach both entries from
`A2UI_RENDERER_CAPABILITIES` to the transport metadata. Under
`a2uiRendererCapabilities["1.0"]` and
`a2uiClientCapabilities["v0.9"]`, each `supportedCatalogIds` list contains
that dialect's basic IDs plus its Kimen catalog. Both use
`application/a2ui+json`. Over A2A the extension URIs are
`https://a2ui.org/a2a-extension/a2ui/v1.0` and
`https://a2ui.org/a2a-extension/a2ui/v0.9.1`.

## Kimen extension catalog

- **1.0** uses `KIMEN_A2UI_CATALOG_ID` and ships
  `@kimen/adapter-a2ui/catalog.json`. [1.0 schema](https://kimen.dev/a2ui/catalogs/kimen/v1.json)
- **0.9.1 and 0.9** use `KIMEN_A2UI_V091_CATALOG_ID` and ship
  `@kimen/adapter-a2ui/catalog-v0.9.1.json`. [0.9.1 schema](https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json)

Select the schema's URL as `createSurface.catalogId`. Each document uses
its URL for both `$id` and `catalogId`. The legacy `theme` is optional and
accepts an empty object. The host selects the Kimen theme through tokens.

The wire names use PascalCase, such as `KiInput` for `ki-input` and `P`
for `p`. Camel-case keys in `props`, `slots` and `events` map to neutral
names such as `helpText` to `help-text` and `kiApprove` to `ki-approve`.
`default` names the default slot. In 1.0, instance IDs and their references
use Unicode identifiers such as `shipping_terms`.
Bindings use `{ "@path": "/count" }` in 1.0 and `{ "path": "/count" }`
in 0.9.1. Send initial data for required bound props before rendering,
or include it in the 1.0 creation. A `slots` object keys children by slot
name. Each value is a list of component IDs or
`{ "text": … }` entries, or an A2UI child template
`{ "componentId": "row", "path": "/rows" }`. References such as `anchor`
and `commandfor` use the wire ID of an extension component in the same
surface and template scope.

Bind the default activation event with `action`, or bind specific declared
events with `events`. Values in both forms are A2UI event actions
(`{ "event": { "name": "save" } }`). An event's context resolves from the
model when it dispatches. A declared Kimen event includes the guarded
renderer’s scalar `value`, `checked`, and `selected` fields when present.
An authored context entry of the same name takes precedence. Kimen props
read from the model, so report edits by binding a declared change event.
The basic types' automatic write-back is described below.

Unknown extension types, props, slots and events reject the update.
Literal values, bindings and function and action syntax are validated even
for buffered components. Model values and cross-node constraints are
checked when the component can render. `@accessibility` in 1.0 and
`accessibility` in 0.9.1 accept `label`, `description`, `live` and
`hidden` and map them to guarded ARIA attributes. The
neutral guardrail also checks resolved types, closed enums, required props,
URL policy, content models and declared actions. Model updates patch props
and text-only slots on the existing elements when the tree shape and event
bindings are stable. This preserves DOM identity, focus, selection, and
component-local state of retained elements. A conflicting user-state write
is rejected by the live renderer. Give each editable template row a unique
string or numeric `id`. When a row's identity changes, or an unkeyed row
or collection is replaced, the live renderer rejects a replacement that
would discard an edit. A model change that alters the tree's shape
or text in a mixed slot can replace the root, subject to the live renderer's
user-state checks. A component update or a model update that first introduces
a new set of action bindings can rebuild the surface. The optional
host-provided `render` callback receives full specifications.

## Component-type coverage

This table is the **A2UI 0.9.1** matrix (spec 029); the 1.0 matrix is under
[A2UI 1.0](#a2ui-10) below.

`mapped` types render as the listed `ki-*` components. `unmapped` types degrade
per node to a fixed fallback that carries no agent-supplied content
(scenarios S4/S11). A type outside the basic catalog degrades the same way.
`forbidden` types reject the whole message on security grounds (scenario S7).
A property the basic catalog does not declare for the type rejects the
message (`unknown-property`, scenario S9).

| A2UI type     | Coverage  | Catalog counterpart           |
| ------------- | --------- | ----------------------------- |
| Text          | mapped    | ki-markdown                   |
| Row           | mapped    | ki-stack                      |
| Column        | mapped    | ki-stack                      |
| List          | mapped    | ki-list, ki-list-item         |
| Card          | mapped    | ki-card                       |
| Tabs          | mapped    | ki-tabs, ki-tab, ki-tab-panel |
| Divider       | mapped    | ki-divider                    |
| Button        | mapped    | ki-button                     |
| TextField     | mapped    | ki-input, ki-textarea         |
| CheckBox      | mapped    | ki-checkbox                   |
| ChoicePicker  | mapped    | ki-radio-group, ki-radio, ki-checkbox-group, ki-checkbox, ki-combobox, ki-option |
| Image         | mapped    | ki-image                      |
| Icon          | mapped    | ki-icon                       |
| Video         | unmapped  | —                             |
| AudioPlayer   | mapped    | ki-audio                      |
| Modal         | mapped    | ki-button, ki-dialog          |
| Slider        | mapped    | ki-slider                     |
| DateTimeInput | mapped    | ki-time-input                 |
| html          | forbidden | —                             |
| RawHtml       | forbidden | —                             |
| script        | forbidden | —                             |
| iframe        | forbidden | —                             |

Row maps to `ki-stack direction="row"` and Column uses the default column
stack. Both retain their children in order at every depth. An empty root
uses the `ki-card` fallback to satisfy the guarded renderer's single root
requirement.

Content `Text` in both dialects passes its resolved source as a text node
to `ki-markdown`. Markdown links use Kimen's URL policy, images are disabled,
and raw HTML inside the source appears as literal text. Text used in button
and modal trigger labels stays literal. The `html` and `RawHtml` component
types still reject the whole message.

## Client functions

A2UI 0.9.1. Dynamic values (`DynamicString`, `DynamicNumber` and the rest)
may be literals, `{ "path": … }` bindings or function calls. Bindings and the
data model (`updateDataModel` upsert and removal, `ChildList` templates with
relative paths) are resolved inside the adapter. The functions of the basic
catalog are handled as follows:

| Function       | Handling  |
| -------------- | --------- |
| formatString   | evaluated |
| formatNumber   | evaluated |
| formatCurrency | evaluated |
| pluralize      | evaluated |
| formatDate     | degrades  |
| required       | degrades  |
| regex          | degrades  |
| length         | degrades  |
| numeric        | degrades  |
| email          | degrades  |
| and            | degrades  |
| or             | degrades  |
| not            | degrades  |
| openUrl        | forbidden |

`evaluated` functions are pure and read only the surface's data model.
`formatString` interpolates `${/absolute}` and `${relative}` paths; an
expression with a nested function call degrades. A component whose value
needs a `degrades` function, or any function outside the basic catalog,
renders the declared fallback and is reported with reason
`unsupported-function` (scenario S18). `openUrl` reaches a browser capability:
in a value or in an `Action.functionCall` it rejects the whole message
(`forbidden-function`, scenario S17). The client-function allowlist for
`Action.functionCall` is empty by design; widening it is a security decision
recorded here and in spec 029. Component `checks` are accepted and not
evaluated.

## Lossy mappings

A2UI 0.9.1 (the 1.0 differences are under [A2UI 1.0](#a2ui-10)).

- `Text.variant` (h1 to h5, caption): the text renders without heading or
  caption semantics.
- Row and Column map `justify` values `start`, `center`, `end` and
  `spaceBetween` (as `between`). They map `align` values `start`, `center`,
  `end`, `stretch` and `baseline`. Other values keep the stack defaults.
- A2UI `weight` has no representation in the guarded catalog's child slots.
  Authors using HTML can opt a direct stack child into growth with `data-grow`.
- `List.direction` and `align`: not rendered; each child becomes a
  `ki-list-item`.
- `Image.url` becomes `ki-image` `src` and passes through the guarded URL
  policy. `accessibility.label` supplies the alternative text and
  `accessibility.hidden: true` marks the image as decorative. An informative
  image with a missing or blank label uses the per-node fallback and reports
  `missing-image-alt`. `cover` and `contain` pass through to `fit`. Other fit
  values and the `variant` size hint use the `ki-image` defaults.
- `AudioPlayer.url` becomes `ki-audio` `src` and passes through Kimen's
  guarded URL policy, which accepts HTTP(S) and relative URLs. An unresolved
  URL binding defers the player until the data arrives. The optional
  `description` supplies the title and group name. Playback controls stay
  local, and the basic catalog leaves transcript links and speed presets to
  direct `ki-audio` consumers. This mapping applies to both version families.
- `Button.variant`: `primary` becomes `variant="primary"`, `borderless`
  becomes `variant="ghost"`, `default` keeps the catalog default.
- `Modal`: a `Button` or `Text` trigger opens a `ki-dialog` using
  `show-modal`. The referenced content becomes the dialog body and a
  `Close` button in the footer dismisses it. The heading uses the trigger's
  resolved text or defaults to `Dialog`. An empty trigger label defaults to
  `Open dialog`. Other trigger types degrade (`unsupported-variant`).
  An explicitly declared Button action is still relayed.
- `TextField.variant`: `longText` becomes `ki-textarea`, `obscured` becomes
  `ki-input type="password"`, `number` and `shortText` become `ki-input`;
  `validationRegexp` is not evaluated.
- `DateTimeInput` renders `ki-time-input` when `enableTime` is `true` and
  `enableDate` is `false` or omitted. Its `label` and `value` can come from
  bindings. The field keeps the hour and minute from `HH:mm` or `HH:mm:ss`.
  An absent or empty value leaves the field empty. An invalid time
  rejects the update. Date-enabled inputs, inputs with neither flag enabled,
  and time-only inputs without a label use the `unsupported-variant` fallback.
  Date and date-time support depends on DatePicker entering the catalog.
- `Slider` maps the label, limits and current value to `ki-slider` and uses
  the component's default step.
- `ChoicePicker` with 16 or more options becomes `ki-combobox` with
  `ki-option` children in both supported versions. Single selection uses the
  first supplied value and multiple selection preserves the ordered values.
  Shorter mutually exclusive lists use `ki-radio-group`. Shorter multiple
  selection lists use `ki-checkbox-group` with checked states from the
  selected value list. Provide a label for each picker. An unlabeled
  multiple-selection picker uses the accessible fallback. The adapter
  ignores `displayStyle` and `filterable`.
- `Image` consumes the accessibility label and hidden flag. All types
  accept the remaining accessibility metadata. `createSurface.theme` is
  accepted and appearance stays token-driven (Art. VI).
- `Icon.name` accepts static names and bindings in both versions. The host
  imports each Lucide module that its surface uses. For example, `check`
  uses `@kimen/elements/icons/check` and `warning` uses
  `@kimen/elements/icons/triangle-alert`. Other strings pass through as Lucide
  names. A binding without a value contributes no glyph while the model loads. The
  guarded renderer rejects an unavailable name and preserves the previous
  surface. The `svgPath` form uses the fixed fallback with reason
  `unsupported-variant`. Icons from the adapter are decorative. [Name mappings](src/translate.ts)

## A2UI 1.0

The 1.0 basic catalog has the same 18 component types and the same 14
functions as 0.9.1, and the adapter maps them the same way: a 1.0 description
and its 0.9.1 equivalent render the same catalog components (spec 039 S2).
Every 1.0 component may carry the envelope keys `id`, `component`,
`@catalogId`, `@accessibility`, `@metadata` and `weight`; `Checkable` types
(Button, TextField, CheckBox, ChoicePicker, Slider, DateTimeInput) also take
`@checks`. Any other property rejects the message (`unknown-property`).

### A2UI 1.0 type coverage

| A2UI type     | Coverage  | Catalog counterpart           |
| ------------- | --------- | ----------------------------- |
| Text          | mapped    | ki-markdown                   |
| Row           | mapped    | ki-stack                      |
| Column        | mapped    | ki-stack                      |
| List          | mapped    | ki-list, ki-list-item         |
| Card          | mapped    | ki-card                       |
| Tabs          | mapped    | ki-tabs, ki-tab, ki-tab-panel |
| Divider       | mapped    | ki-divider                    |
| Button        | mapped    | ki-button                     |
| TextField     | mapped    | ki-input, ki-textarea         |
| CheckBox      | mapped    | ki-checkbox                   |
| ChoicePicker  | mapped    | ki-radio-group, ki-radio, ki-checkbox-group, ki-checkbox, ki-combobox, ki-option |
| Image         | mapped    | ki-image                      |
| Icon          | mapped    | ki-icon                       |
| Video         | unmapped  | —                             |
| AudioPlayer   | mapped    | ki-audio                      |
| Modal         | mapped    | ki-button, ki-dialog          |
| Slider        | mapped    | ki-slider                     |
| DateTimeInput | mapped    | ki-time-input                 |
| html          | forbidden | —                             |
| RawHtml       | forbidden | —                             |
| script        | forbidden | —                             |
| iframe        | forbidden | —                             |

The type `Surface` is reserved by 1.0 for the implicit surface container: a
component of that type rejects the message (`reserved-type`). Composition
constraints (`allowedParents`, `allowedChildren`) never apply: the 1.0 basic
catalog declares none, so `UNALLOWED_PARENT` and `UNALLOWED_CHILD` are never
reported.

### A2UI 1.0 client functions

Bindings are `{ "@path": … }` and function calls `{ "@call": …, "args": …,
"catalogId": … }` (no `returnType` on the wire). Where a `DynamicValue` is
expected (an action context), a plain object is a literal: its `@@x` keys
unescape to `@x`, and an unknown single-`@` key anywhere inside it rejects the
message (`reserved-key`), as it does in any 1.0 value.

| Function       | Handling  |
| -------------- | --------- |
| formatString   | evaluated |
| formatNumber   | evaluated |
| formatCurrency | evaluated |
| pluralize      | evaluated |
| @index         | evaluated |
| formatDate     | degrades  |
| required       | degrades  |
| regex          | degrades  |
| length         | degrades  |
| numeric        | degrades  |
| email          | degrades  |
| and            | degrades  |
| or             | degrades  |
| not            | degrades  |
| openUrl        | forbidden |

`@index` returns the 0-based index of the innermost list-template item plus
its optional `offset`; outside a template it rejects the message. A component
whose value needs a `degrades` function, or a function outside the basic
catalog, renders the declared fallback (`unsupported-function`). The adapter
never routes such a function to the agent with `callAgentFunction`, a
deliberate departure from the 1.0 "fallback to agent RPC" rule (spec 039
S15). `openUrl` (`requiresUserActivation: true` in 1.0) rejects the whole
message in a value, an action context or an `Action.functionCall`; the
`Action.functionCall` allowlist stays empty. Every `callRendererFunction` is
answered with a `rendererFunctionResponse` carrying the error code
`INVALID_FUNCTION_CALL` (through `onFunctionResponse`): no basic-catalog
function is agent-callable (`allowedCallers` defaults to `rendererOnly`).

### A2UI 1.0 lossy mappings

- `createSurface` may carry `components` and `dataModel`: they apply with the
  creation, atomically (a rejected creation creates nothing).
  `createSurface.metadata` is accepted and ignored; `theme` no longer exists
  and is rejected.
- `updateDataModel.value` is required; `null` removes the key at `path`
  (the whole model at `/`).
- `Action.event.userMessage` resolves into the `action` event's
  `userMessage`.
- `TextField.placeholder` becomes the `placeholder` of `ki-input` or
  `ki-textarea`; `TextField.variant` maps as in 0.9.1; `validationRegexp` no
  longer exists (`@checks` with `regex`).
- `Image` reads its label and hidden flag from `@accessibility`. The
  remaining `@accessibility` attributes and `@metadata` are accepted as
  metadata. The adapter accepts `@checks` without evaluating them.
- `Text.variant` (`caption`, `body`; 1.0 dropped the headings), `weight`,
  `Video.posterUrl`: not rendered.
- `Slider.steps` divides the span into the requested number of intervals.
  Both versions map the label, limits and value. A committed slider value
  is written back to its bound path as a number (two-way binding, below).
- `sendDataModel` metadata travels under `a2uiRendererDataModel` with
  `version: "1.0"`.
- The remaining 0.9.1 lossy mappings apply unchanged.

## Declared gaps

- **Two-way binding covers single values only** (spec 039 A1). When the
  person commits a value in a `TextField`, a `CheckBox`, a `Slider` or a
  single-selection `ChoicePicker` whose `value` is a data binding, the
  adapter writes it to that path of the data model (a string, a boolean, a
  number, a one-item list) before any action that follows resolves its
  context, and `sendDataModel` carries it. The write never re-renders the
  surface: other components showing the same path refresh on the next agent
  update. A multiple-selection `ChoicePicker` and `DateTimeInput` keep their
  edits local to the rendered control until their catalog components report
  one committed value. A control with a literal value writes nothing.
- **Basic-only rendering.** Each accepted update on a basic-only surface
  renders the whole surface again. See the Kimen extension section for
  in-place model updates.
- **Declared action set.** Pass `actions` to declare it up front. Otherwise
  the first successful render that binds an action freezes the set for the
  surface (scenario S8), and a later update binding a new action name is
  rejected.
- **Surface deletion.** `deleteSurface` drops the adapter's state; the host
  owns the teardown of the surface element.
- **Native primitives (spec 037).** The adapter uses Kimen components for
  text content, layout and images. Hosts can use native primitives when
  they author a surface directly through the neutral catalog.
- **1.0 accessibility attributes.** 1.0 asks renderers to plumb
  `@accessibility` (label, description, live, hidden). The adapter maps
  `Image` label and hidden into the element's image-specific API. Wider
  support awaits a neutral accessibility channel in the catalog.
- **No agent function calls.** The adapter neither answers
  `callRendererFunction` with a result nor issues `callAgentFunction`.

## Kimen data-table extension

Both supported envelopes accept the local `DataTable` component extension
in the Kimen adapter. It maps to `ki-data-table`. Supply `caption`,
`columns` and `rows`. Columns and rows can be literal arrays, bindings to
arrays, or JSON array text. Optional `pageSize` and `selectable` configure
the view. An `action` binds to row activation. The neutral validator checks
the column and record shapes before rendering. The extension adds no
catalog ID or client functions.

## Animation catalogs

Register the Animation elements and pass `animationCatalog` from
`@kimen/catalog/animation` as the adapter's `catalog` option. Use
`a2uiRendererCapabilities(animationCatalog)` to advertise the opt-in IDs.
Load `@kimen/tokens/css` on the host for the scene and playback controls.
For a compact install, load `@kimen/tokens/css/core` and
`@kimen/tokens/css/ki-scene`.

A2UI 1.0 selects a catalog per component. A2UI 0.9.1 selects one through the
surface's catalog ID.

Pass `KiSceneProcess.props.spec` as a literal JSON string. The animation
catalog files include the standalone content schema in that property's
`contentSchema`. The neutral guard rejects invalid scene data before a
surface update is applied.
