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

## Restricted catalogs

For prop, enum or plot restrictions, pass the filtered component map to
`restrictCatalog(catalog, components)` from either emitter subpath. Use the
returned frozen catalog with the emitter and the Catalog validator or renderer.
Keep its public `restricted: true` field when rebuilding it from public fields.
Spread, structured clone and JSON copies preserve it. The root checks this
field and returns a `restricted-catalog` diagnostic naming the subpath.

To narrow props, enums or plots, use `restrictCatalog()` with `/prompt` or
`/compact`. The root does not inspect hand-narrowed catalogs for restrictions.
Host code owns the catalog it passes in. Mutations after derivation and proxies
that change between reads are outside this contract. Standalone registrations
and their public-field copies remain ordinary catalogs at the root. The root
skips the descriptor walk for immutable catalogs it constructs and checks
foreign objects for accessors on each call.

- `@kimen/emitter/prompt` exports `catalogPrompt`.
- `@kimen/emitter/compact` exports `uiSpecJsonSchema` and `uiSpecTool` for full
  artifacts in either target. It also exports `uiSpecCompactJsonSchema` for a
  draft 2020-12 announcement and `uiSpecComponentJsonSchema` for per-node
  contract lookup.

Restricted prompts keep reviewed sentences whose bound props remain. Derive
the prompt from the catalog returned by `restrictCatalog` so it can also omit
prose tied to narrowed enum values and their old defaults.
An empty binding affirms that a sentence needs no props. Register consumer
entries with `createCatalog` before narrowing, and approve exact sentences
through `propGuidance`, for example
`{ field: 'whenToUse', text: 'Put plain text in the default slot.', props: [], closedSafe: true }`.
Use `plots: ['histogram']` for plot-specific advice. At least one listed plot
must accept the bound fields. The prompt describes each eligible plot's
required and optional fields, profile types and limits. Pass
`guidance: 'available-props'` for collection and action rules based on the
offered props. Dialog confirmation requires a non-blank `confirm-label`.
Citation and dialog invoker guidance requires the matching endpoints.

The compact announcement includes its available page patterns, including in
slots. Patterns with narrowed stock dependencies are withheld. Validate the
document against the announcement, then recurse through the slots and validate
each literal node as `{ version: 1, root: node, actions }` with its fetched
contract. Use the original document's actions. Page patterns use the
announcement's recursive contracts.

Use `closedTree: true` on both subpaths and the Catalog boundary for literal
custom elements and slot text. Closed prompt prose also requires
`closedSafe: true`. The root directs requests for closed authoring artifacts
to the matching subpath.

```ts
import { catalogData, renderUiSpec } from '@kimen/catalog';
import { restrictCatalog, uiSpecComponentJsonSchema, uiSpecTool } from '@kimen/emitter/compact';
import { catalogPrompt } from '@kimen/emitter/prompt';

const catalog = restrictCatalog(catalogData, filteredComponents);
const options = { closedTree: true, guidance: 'available-props' } as const;
const prompt = catalogPrompt(catalog, options);
const tool = uiSpecTool(catalog, options);
const describe = (tag: string) => uiSpecComponentJsonSchema(catalog, tag, options);
const render = (spec: unknown) => renderUiSpec(spec, { catalog, closedTree: true, surface });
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

## Publish your catalog as Markdown

`formatCatalogMarkdown(catalog)` returns deterministic Markdown for the
catalog you pass in. Use the effective catalog of your web, MCP Apps or
native surface to describe its tags, usage, props, slots and events in your
project's agent documentation.
