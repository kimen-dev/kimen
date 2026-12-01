# Research: Kimen Animation foundation

**Baseline** `0936d454` · [Implementation plan](plan.md)

## 1. Package layout and build

**Decision.** Build a second Stencil 4 project with the engine and scene sources in the same published package. TypeScript emits the dependency-free engine entry. The Stencil direct entries use one compiled client runtime, and the loader imports those entries on demand.

**Why.** [The Elements Stencil config](../../packages/elements/stencil.config.ts) already emits docs-json and bundled-runtime custom elements. [The loader writer](../../packages/elements/scripts/write-loader.mjs) already maps a discovered tag to a dynamic import, but also overwrites the Elements root with its legacy facade. [The generator](../../tools/kimen-plugin/src/generators/component/generator.js), [inventory](../../scripts/lib/component-inventory.mjs), [sync-components](../../packages/elements/scripts/sync-components.mjs), [size helper](../../scripts/lib/bundle-size-budget.mjs), and [generated sync](../../scripts/gates/check-generated-sync.mjs) currently select the Elements root. Parameterize discovery and the reusable outputs. Keep the two package inventories explicit; there is no animation wrapper output. Scope the visual/browser fixture adapter to a package root and keep the same CSS, axe and browser evidence machinery.

**Alternatives considered.** Compiling tags in Elements and copying its chunks into Animation would couple package ownership, wrapper generation, lazy registration and public exports. An engine-only package would put the tags in the wrong package. Light DOM or a different compiler would change the agreed technical base. A second copy of every build tool would give the packages divergent contracts. A second eager Stencil bundle would create two component delivery graphs and make clock sharing across import paths harder.

## 2. Published package and evidence

**Decision.** Extend the fixed release list, legal file mapping, packaging probes and exact candidate consumer evidence. Keep one OIDC publisher and exercise the package import paths in a clean tarball installation.

**Why.** [Nx](../../nx.json) versions the explicit fixed group, while [release-plan](../../scripts/release/release-plan.mjs) is the authoritative publication order and validates workspace ranges. [Candidate build](../../scripts/release/build-candidate.mjs) checks the exact set, order and packed integrity; [consumer smoke](../../scripts/release/consumer-smoke.mjs) and [the browser consumer](../../scripts/consumer-contract.mjs) enumerate their package inputs independently. [The release browser job](../../.github/workflows/release.yml) validates its report explicitly. The current [packaging list](../../scripts/gates/check-packaging.mjs) checks publint and attw against named packages/subpaths, and [the packed manifest gate](../../scripts/gates/check-packed-manifest.mjs) assumes Elements. Success of the generic Nx build does not prove any of these contracts. Package exports, declaration resolution, property-first input, lazy registration and reparenting are on the phase 0 test plan. PR checks use the animation packing slice on relevant paths. Release adds all packages, all three browsers and the immutable-candidate consumer. [The release runbook](../../docs/releasing.md) documents the founder's bootstrap tag and per-name trusted publisher.

**Alternatives considered.** Relying on release day for first packed validation leaves an avoidable failure for package and type changes. A second workflow with independent package versions would bypass the fixed group and candidate verification. A workspace-linked consumer can accidentally pass an import that resolves only in a checkout.

## 3. Engine and theme resolution

**Decision.** Port the reference evaluator, including stable operation order, two passes, world/HUD and locale-aware counts. Inject text and path measurement. Use `--_scene-*` aliases. Resolve CSS paint live and rebuild when computed build inputs change.

**Why.** The Stage reference resets every registered element before visiting operations sorted by start time. Its late camera reads the evaluated travelling token. SVG path metrics and text length are browser-dependent, so deterministic Node tests supply them explicitly. [Stylelint](../../stylelint.config.mjs) permits `ki` and underscore namespaces. [check-tokens](../../scripts/gates/check-tokens.mjs) treats references prefixed `--ki-` as inventory tokens. The underscore aliases can implement public-first fallback cleanly and can be re-resolved at each part; evaluating them only on the host would freeze inherited computed values for per-part paint. Geometry-dependent tokens and text measurements need a fresh stage when they change. Static paint stays on CSS references, even during blends.

**Alternatives considered.** Incremental tweens or per-primitive timers would change results on seek and export. DOM access inside the frame evaluator would make unit tests use browser timing and text layout. Private `--ki-` properties would need inventory exceptions or accidental public tokens. Reading every paint colour numerically on each frame would lose live overrides and incur repeated style reads.

## 4. One definition module per scene

**Decision.** Keep a data-only descriptor and trusted builder together. A descriptor declares count-indexed timing, fields, semantic field-to-element mapping and part patterns. Generate a catalog entry from that descriptor and the documented Stencil facade after the animation build.

**Why.** The Process reference has x positions 28, 182, 336 and 490, a 124-unit box, a 30-unit gap and four hard-coded stages. The card schedules five beats. Centring that arrangement and reducing widths above four preserves the reference at four and keeps six inside the viewBox. A beat per transfer makes the caption count N+1. Retain the five original timings and derive the other profiles from the same narrative structure. Font-dependent fitting stays in layout, so a valid schema is equally valid in a DOM, a host process and an offline agent. Use full text on the element and in narration when the visible label needs fitting. See [field constraints and schedule](plan.md#scene-definition-and-process).

**Alternatives considered.** A fixed four-item count loses the adopted 2–6 range. A fixed five-caption schedule would compress or pad the narrative for other counts. Separate hand-maintained timing, schema and scene registries would drift. Browser-dependent validity based on text measurement would disagree with catalog validation in Node. Unbounded text overflow would make valid scenes illegible.

## 5. Player and lazy delivery

**Decision.** Generate a thin Stencil class per scene over a composed controller, shared view and scheduler. Keep trusted script ingestion on the direct HTML path and use a single scalar JSON prop for every catalog transport.

**Why.** [Elements' direct and lazy build](../../packages/elements/stencil.config.ts) and [loader template](../../packages/elements/scripts/loader-template.js.txt) provide the delivery model. Stencil public props, methods and events must be on the concrete class for compiler metadata. [Carousel](../../packages/elements/src/components/ki-carousel/ki-carousel.tsx) supplies configurable control naming and [Slider](../../packages/elements/src/components/ki-slider/ki-slider.tsx) supplies the range behavior and focus conventions. The Process card uses an image role, live narration, step buttons and timeline. A native range adds keyboard scrubbing and is derived from Slider's tokens. The reference's global clock caps delta at 50 ms; the shared scheduler applies that cap with one document clock and pauses eligibility outside actual view. Emit an initial cue for consumers that synchronize narration. Maintain the reference's play-one-step behavior for `goToStep`.

**Alternatives considered.** A single tag accepting every scene would remove per-scene entry points. Stencil inheritance or handwritten copies would risk dropped metadata and divergent APIs. One loop per scene wastes callbacks for paused and hidden players. Native element-only literal registration would bypass the repository's Stencil documentation pipeline.

## 6. Catalog and A2UI

**Decision.** Build opt-in scene entries from animation's pure descriptors and CEM. Copy the pure validation source into the catalog's generated area and use the same validation rules at the element and guard. Share an explicit animation-capable catalog with the A2UI host.

**Why.** [Catalog generation](../../packages/catalog/scripts/generate-catalog.mjs) already copies Chart, URL and file tree rules without importing DOM code. [Neutral validation](../../packages/catalog/src/validate.ts) prepares safe data and [the live surface](../../packages/catalog/src/live.ts) checks changes before applying them. The opted-in entry supplies its own descriptor and schema so the common guard imports validation logic without importing the full scene registry. [A2UI's Kimen extension](../../packages/adapter-a2ui/src/kimen-catalog.ts) checks receipt; [translation](../../packages/adapter-a2ui/src/translate.ts) resolves existing scalar props and neutralizes them. A literal JSON string keeps the same attribute lifecycle across all three entry points. The existing [MCP Apps surface build](../../packages/adapter-mcp-apps/scripts/surface-documents.mjs) uses the base catalog to enumerate tags and searches Elements' dist for their definitions. The opt-in catalog allows a host to register animation tags while preserving the capability advertised by the existing MCP Apps surface.

**Alternatives considered.** A runtime import from Catalog to the scene element graph would pull DOM code into a validation-only consumer. Animation importing Catalog while Catalog needs its CEM would cause a build cycle. Duplicating validation or requiring a new schema engine is unnecessary. Making scenes part of the default catalog today would advertise tags that some shipped hosts cannot load, or pull the animation runtime and many later tags into MCP Apps by default. Opening arbitrary A2UI props or passing HTML from an agent would defeat the guard.

## 7. Tokens and contrast

**Decision.** Use public scene component aliases over semantic roles. Use opaque neutral swatches derived from the rules' Oklab mixes, with theme and scheme values in the token source. Measure stage-specific paint pairs and opacity through the existing contrast runner.

**Why.** [Style Dictionary composition](../../packages/tokens/style-dictionary.config.mjs) discovers base and Material 3 component sources. [The stylesheet writer](../../packages/tokens/scripts/theme-stylesheet.mjs) supports only an exactly resolvable `srgb` mix toward transparent in token sources. [The contrast runner](../../packages/tokens/scripts/check-contrast.mjs) already has an explicit Chart marks sweep and mode composition. The usual pair matcher misses scene suffixes. A read-only probe using the existing built token CSS and that runner's colour functions found accent text on stage at 5.53:1 or better and on accent-soft at 5.15:1 or better across the four base combinations. The outline-control minimum on the stage was 3.58:1. The lightest calculated series swatch with on-ink against it was 4.75:1, in Material 3 light. The reference rail uses the decorative node outline; assigning it the connector token preserves the non-text floor with the same geometry. Check mid-transition paint separately from token endpoints, including emphasis changes and default-theme rail paint. Mode-specific text values and opacity are part of the production sweep.

**Alternatives considered.** Leaving default Oklab mixing in component CSS would leave the palette outside the current token-composition check. Reusing the Chart categorical colours would change the neutral look and the meanings of status and accent. Keeping the rail on the decorative outline would fail the connector rule. Custom brand themes can set the semantic neutral swatches alongside their brand ink and surface.

## 8. Reference SVGs

**Decision.** Run the original external JS and CSS in Chromium, capture from its `storyboard()` entry and commit normalized SVGs only. Compare the package with the same spec, step-end times, locale, font and fixture paint. A local brand override gives the legacy rail the same connector paint in the parity fixture. Theme tests cover its production role.

**Why.** The reference already samples each step at the next start minus 1 ms and the last at scene duration. Normalizing generated fragment IDs and representation allows meaningful SVG order, geometry, paint and captions to be checked independently of class names. This is complementary to [the visual workflow](../../.github/workflows/visual-baselines.yml), which deals with screenshot baselines per browser and cannot establish equality to an externally captured SVG.

**Alternatives considered.** Rewriting the reference or using package output as a golden loses the independent comparison. Comparing raw SVG markup fails on generated IDs, classes and formatting. Comparing only pixels obscures deviations in the actual frame data and ties the reference to rasterization quirks. Committing the external runtime or making CI fetch it violates the design-source boundary.

## 9. Parallel scene additions

**Decision.** Each scene owns a definition, manifest opt-in, generated facade, tests, fixtures, docs, gallery and budget entry. Use filesystem discovery for shared outputs. Regenerate at merge and remeasure combined chunk boundaries.

**Why.** [Component metadata](../../packages/elements/scripts/component-metadata.mjs) and [the marginal budget reader](../../scripts/lib/bundle-size-budget.mjs) already read local metadata. [Site component discovery](../../site/docs/component-docs.mjs) already assigns a slug from the source path. These patterns support isolated worktrees with only one owner editing shared mechanisms. Shared generated artifacts still conflict. The release-integrator owns regeneration when landings overlap, and each lot owns its local sources. The additive API declaration and size delta can change after another lot lands.

**Alternatives considered.** A hand-edited registry, index, docs nav and central budget per scene would guarantee frequent source conflicts. Letting each lot add primitives or theme tokens independently would create public APIs that later lots cannot use predictably.

## 10. Docs and discovery

**Decision.** Document installation and public use in the new package, derive manifest and reference from the compiler, and extend the existing Starlight and Storybook build paths with an animation source root. Include scene use/avoid guidance in the catalog.

**Why.** [Starlight's collection](../../site/docs/src/content.config.ts) loads docs from the component filesystem, [the site build](../../scripts/build-site.sh) assembles the current site artifact, and [Storybook](../../packages/elements/.storybook/main.ts) already finds component stories and Docs MDX. Generate package-scoped documentation for machine readers using [agent-surfaces](../../packages/elements/scripts/agent-surfaces.mjs). No separate docs app or wrapper release is needed for Phase 0.

**Alternatives considered.** A separate Storybook/app would repeat theme and deployment config. Inlining all future examples in a single README or docs route would create a shared edit per scene. Treating Storybook-only visuals as documentation would leave terminal and package consumers without a working install example.


## Review decisions

The founder accepted all 14 review findings. The implementation plan now pins descriptor expressiveness and parity, shared source-owned token build order, the selected-entry boolean defect, scoped validation and catalog resolution, the Stage writer and clock, text metrics and contrast on held frames, the paint comparator and capture procedure, and browser, release and generator inventories. The opted-in catalog, text bounds and fitting policy, and connector treatment of the rail are confirmed.
