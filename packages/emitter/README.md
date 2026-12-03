# @kimen/emitter

The emitter kit of Kimen's GenUI layer (spec 033): model-agnostic guidance
artifacts and emission ingest helpers, derived deterministically from a
catalog value — the built-in generated catalog or one you registered with
`createCatalog` (spec 032). One catalog in; a system prompt, a
catalog-specialized JSON Schema, a provider-neutral tool definition, and
the two helpers that close the reliability loop out.

**Security model, up front**: everything this package produces is
ADVISORY. A derived schema or prompt improves a model's first-try
validity; it authorizes nothing. Budgets, the URL scheme allowlist, the
purity wall and catalog membership are enforced ONLY by `validateUiSpec`
and the guarded renderer in `@kimen/catalog` — always run emissions
through them, whatever your provider's "guaranteed" mode promises.

## Authoring A2UI messages

If your host advertises the Kimen A2UI extension, use the generated A2UI
catalog schema to guide the model's component messages. Select
`https://kimen.dev/a2ui/catalogs/kimen/v1.json` in `createSurface.catalogId`,
or in a 1.0 component's `@catalogId`. Use the schema for your dialect
([1.0](https://kimen.dev/a2ui/catalogs/kimen/v1.json) or
[0.9.1](https://kimen.dev/a2ui/catalogs/kimen/v1-v0.9.1.json)) and validate messages by
applying them through `@kimen/adapter-a2ui`. The emitter's own artifacts
describe the neutral UI spec.

## Install

```sh
pnpm add @kimen/emitter @kimen/catalog
# or: npm install @kimen/emitter @kimen/catalog
```

`@kimen/emitter` depends on `@kimen/catalog` at its own version. Install the
catalog as a direct dependency too, at that same version: your code imports
`catalogData`, `createCatalog` and `validateUiSpec` from it.

## Deriving guidance for your model

```ts
import { catalogData, createCatalog } from '@kimen/catalog';
import { catalogPrompt, uiSpecJsonSchema, uiSpecTool } from '@kimen/emitter';

const registered = createCatalog(myDefinition, { extend: catalogData });
if (!registered.ok) throw new Error(registered.issues[0].message);
const catalog = registered.catalog;

catalogPrompt(catalog);                                  // → { ok, artifact: string }
uiSpecJsonSchema(catalog, { target: 'openai-strict' });  // → { ok, artifact: JSON Schema }
uiSpecTool(catalog, { target: 'openai-strict' });        // → { ok, artifact: { name, description, inputSchema } }
```

- **Prompt** (`catalogPrompt`): works with ANY model — format rules, every
  component's when-to-use / when-NOT-to-use guidance verbatim, props with
  enums inline, required and URL props marked and numeric ranges stated, and one
  example spec that validates against the same catalog. Judgment lives
  here; shape lives in the schema.
- **Schema** (`uiSpecJsonSchema`): the neutral UI-spec format specialized
  to your catalog (one branch per component, closed objects, closed
  enums, the optional stable node `id` in the boundary's grammar, and the
  limits the catalog declares: a `required` prop is
  required, non-blank and never nullable; numeric bounds become
  `minimum`/`maximum`). The URL policy is not in the schema: no target
  expresses it faithfully, so the prompt states it and the boundary
  enforces it. Targets: `draft-2020-12` (default) and `openai-strict`
  (closed all-required objects, recursion kept via `$ref`, only the
  keywords OpenAI's strict mode documents, its published size limits
  enforced with named offenders).
- **Tool** (`uiSpecTool`): `{ name: 'emit_ui', description, inputSchema }`
  — maps mechanically onto any provider's tool/function surface.

Pass `{ components, icons }` to the prompt, schema or tool and use the same
list with `selectSpecIcons(icons)` after importing the host's glyphs. Add
`verbosity: 'compact'` to the prompt for shorter guidance. Omission preserves
the standard text. [See the cart surface recipe](https://kimen.dev/docs/guides/emitting-specs/#configure-the-cart-surface).

When a host removes props or chart plots, use `catalogPrompt` from
`@kimen/emitter/prompt` to retain reviewed guidance. A restricted entry keeps
a sentence only when it has an explicit prop binding and every bound prop is
available. An empty binding is an explicit declaration that the sentence
needs no props. With `closedTree: true`, the sentence must also have
`closedSafe: true`. The unfiltered, open prompt retains its original prose.

Register consumer entries with `createCatalog` before narrowing them so the
prompt can detect removed props. To opt in a consumer sentence, add a
`propGuidance` entry such as
`{ field: 'whenToUse', text: 'Put plain text in the default slot.', props: [], closedSafe: true }`.
Use the complete sentence as it appears in the field. Omit the approval
when the sentence depends on markup or props the host might forbid.
The root Emitter uses structural guidance for restricted entries without
loading the approval data. Both imports list a narrowed chart's eligible
types and distinguish required fields from optional fields for each plot.
Each field names its plot-specific JSON Schema profile, with its types and
limits.
Give plot-specific advice a `plots` list, such as `['histogram']`. At least
one listed plot must remain eligible and accept every bound field. Omit
plot declarations for general chart guidance that can be dropped when the
plot set changes. Pass
`{ guidance: 'available-props' }` to the prompt subpath to derive shared
collection and action instructions from the selected props. In restricted
prompts, a dialog's named action fires on confirmation only with a non-blank
`confirm-label`. The prompt subpath derives citation and dialog invoker
references when their endpoints are offered.

An MCP host can use `uiSpecCompactJsonSchema(catalog, options)` as its
tool's advertised input schema. It retains the component branches, named
slots and action shape. Prop values and detailed constraints are available
via `uiSpecComponentJsonSchema(catalog, tag, options)`. Import both from
`@kimen/emitter/compact`. Pass the same
catalog and options to both so the lookup covers the announced vocabulary.
The lookup returns a standalone UI-spec schema rooted at the requested
component, with compact branches for the other components in its children.
The announcement includes full constraints for its advertised page patterns,
even in slots. A page pattern is withheld when a dependency's stock prop
vocabulary is narrowed, so an untested alternative cannot write a removed
prop or enum value. Validate the complete document against the announcement, then
walk every literal component node in the original tree. Validate each node as
`{ version: 1, root: node, actions }` against its on-demand contract, using
the original document's actions. Recurse through its slot children and apply
each child's contract. Page patterns use the announcement's recursive
branches and need no lookup. Run the guarded Catalog boundary on the
completed document before rendering.

Both functions use draft 2020-12 and return the normal `Derivation` result.
For strict structured outputs, keep using `uiSpecJsonSchema` or
`uiSpecTool` with `target: 'openai-strict'`.

Use `closedTree: true` for a host that accepts only literal custom-element
nodes and slot text. Pass it to the prompt, schema or tool and to the
host's catalog validation and rendering calls. When a host narrows its
vocabulary, pass the same narrowed catalog to the runtime boundary.
The root prompt offers the allowed node structure without component prose in
closed mode. Import the prompt subpath to retain guidance that passes the
HTML-authoring check.

```ts
import { renderUiSpec } from '@kimen/catalog';
import { uiSpecCompactJsonSchema, uiSpecComponentJsonSchema } from '@kimen/emitter/compact';
import { catalogPrompt } from '@kimen/emitter/prompt';

// hostCatalog is the catalog the host has narrowed and registered in its UI.
const options = { closedTree: true, guidance: 'available-props' } as const;
const prompt = catalogPrompt(hostCatalog, options);
const inputSchema = uiSpecCompactJsonSchema(hostCatalog, options);
const describeComponent = (tag: string) => uiSpecComponentJsonSchema(hostCatalog, tag, options);
const render = (spec: unknown) =>
  renderUiSpec(spec, { catalog: hostCatalog, closedTree: true, surface });
```

Check the derivation's `ok` field before advertising its `artifact`.
Use the full runtime validation report with `repairPrompt` if an emission
fails validation.

The prompt and schema close icon props over `icons` when provided. Other
props get their closed set from the catalog's `enum` constraint. In the built-in catalog that includes
`ki-alert` and `ki-toast` `tone` and `ki-toaster` `placement`, whose elements
accept any string in markup (spec 164). A consumer prop declared as an open
`string` with `documentedValues` reaches the model as a plain string; declare
it an `enum` when the model must pick one of its values.

### Which target for which provider

| Provider mode | Target | Why |
|---|---|---|
| OpenAI Structured Outputs / strict function calling | `openai-strict` | Stays inside the documented subset: `pattern` instead of `minLength`, every size limit checked. A test measures the artifact against the published numbers. Pass `collect: { save: ['customerName', 'region'] }` to offer exact collection keys for a button's named `save` action. Each value names a field's node ID. An omitted declaration offers no strict map. A binding per event is offered with every declared event listed, each an action name or `null`. |
| Anthropic tools | `draft-2020-12` on a regular (non-strict) tool | Anthropic's strict mode rejects recursive schemas and caps a request at 24 optional and 16 union-typed parameters; no catalog-specialized schema of a real catalog fits, so the kit ships no strict target for it. |
| Anything else that takes a JSON Schema as guidance | `draft-2020-12` | The neutral default. |
| No schema support at all | prompt only | `catalogPrompt` works with any model. |

Provider limits were read in the official documentation on 2026-11-14
([OpenAI](https://developers.openai.com/api/docs/guides/structured-outputs),
[Anthropic](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)).
Whatever the mode, run every emission through `validateUiSpec`.

Every derivation accepts `{ components: [...] }` to subset large catalogs,
returns `{ ok: false, issues }` (never throws) on version skew, unknown
subset members or exceeded provider limits — never a silent truncation —
and stamps the catalog schema version on the artifact. Identical inputs
yield byte-identical artifacts.

## Closing the reliability loop

```ts
import { validateUiSpec, renderUiSpec } from '@kimen/catalog';
import { normalizeEmission, repairPrompt } from '@kimen/emitter';

let spec = normalizeEmission(JSON.parse(modelOutput));
let report = validateUiSpec(spec, { catalog });
if (!report.ok) {
  const repair = repairPrompt(report);      // ONE corrective message…
  spec = normalizeEmission(JSON.parse(await askModel(repair)));
  report = validateUiSpec(spec, { catalog });
  if (!report.ok) throw new Error('emission rejected'); // …then fail closed
}
renderUiSpec(spec, { surface, catalog });   // renders the ACCEPTED emission
```

`normalizeEmission` strips exactly the placeholders strict-mode
all-required schemas force a model to emit (null-valued props, null action
bindings and null events of a binding per event, null node ids, null collection maps and empty
props containers) and touches nothing else — a value the
model got WRONG stays wrong so validation reports it. `repairPrompt`
formats every issue (code, path, named offender) into a single corrective
message; the one-round-then-fail-closed policy is deliberate and fixed.

See
[the emitting-specs guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/emitting-specs.md)
for provider wiring patterns, and
[the UI-spec format guide](https://github.com/kimen-dev/kimen/blob/main/docs/guides/ui-spec.md)
for the format itself.

<!-- kimen:capabilities:emitter-readme-status:start -->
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
<!-- kimen:capabilities:emitter-readme-status:end -->
