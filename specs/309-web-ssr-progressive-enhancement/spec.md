# Spec 309 — Web SSR with Declarative Shadow DOM and progressive enhancement

**Status** — Phase 1 infrastructure. Later lots own component adoption.

## Scope and rollout

Every supported web component must have meaningful first HTML, intended styles
and accessible semantics. Each component contract declares the level reached by
its relevant variants. Data-only leaves meet the contract in their parent
composition. JavaScript enhances behavior where native HTML and CSS cannot
provide it with the approved visual and accessibility behavior.

| Level | Script-free contract |
| --- | --- |
| L0 — Static | The complete meaningful content, style and semantics are available on arrival. |
| L1 — Native | Native HTML provides the primary interaction, including its keyboard path. |
| L2 — Degraded | A usable and accessible native path remains. State which enhanced interactions differ. |
| L3 — JavaScript required | Provide a useful readable state, content or transcript and an accessible capability message for the core action. |

Phase 0 establishes reproducible measurements and one L0 browser pilot. The next
infrastructure phase owns the server export, first-response CSS, initialization
and output gates. Pattern phases adopt the three shared contracts below, then
prove the applicable variants. Framework and GenUI delivery follow the same
evidence standard. The existing native navigation contract in spec 172 already
provides a script-free link pattern.

## Derived from

The web component contracts remain the behavior source. This cross-cutting
contract extends [172](../172-anchor-button-classes/spec.md) for native navigation,
[166](../166-tokens-core-and-component-sheets/spec.md) for first-response CSS,
[034](../034-framework-wrappers/spec.md) for opt-in framework integration, and
[028](../028-guarded-renderer/spec.md) for validated server snapshots. Use
[291](../291-html-doc-examples/spec.md) for published example discovery.

## Output and upgrade requirements

- Publish a typed, Node ESM server-only `@kimen/elements/hydrate` export with
  `renderToString`. Keep the server bundle out of browser graphs. Pair server
  HTML with a hydration-ready client runtime from the same package build.
  Verify both direct registration and the lazy loader, including nested DSD.
- Deliver parser-readable DSD with component styles where shadow encapsulation
  applies. Provide scoped delivery as a measured alternative or fallback when
  equivalent behavior is proved. Preserve authored slots, text, relationships,
  classes and Stencil's hydration annotations through response transforms.
  Render whole documents where possible. Test uniqueness when assembling
  fragments. Keep authored IDs stable and supply locale, time zone and the
  initial clock explicitly where rendering depends on them.
- Load core plus the deduplicated tag-sheet closure in the head, including
  children introduced by a component. The full token sheet is also supported.
  Set initial theme, scheme and density in HTML where known. Preserve fallback
  geometry and styles before custom-element definition. Honor reduced motion
  and use CSS for equivalent motion with a complete still state.
- Accessible names, roles, state, reading order and applicable focus and
  keyboard paths are present before registration. With scripts held, perform
  the native action first. After upgrade, check the exact node, focus,
  selection, dirty value, changed checked state and live FormData. Initialize
  controlled state from the live edit and reserve overwrites for an explicit
  subsequent write. Reject unexpected duplicate actions.
- Render every documented HTML example for catalog tags and published Elements
  with boolean states and enumerated values derived from the component metadata.
  Render two instances together as a document and a fragment in DSD, scoped and
  mixed shadow modes, with annotations, without annotations and with static
  components. Require scoped and mixed output to match the composed DSD tree
  in hierarchy, order, text and declarative visibility, hidden and inert
  states. Check unique IDs and HTML and ARIA ID references in their own tree,
  authored validation and native form validity, initial field values, visible
  open surfaces, effective disabled states and generated attribute and CSS
  values against their authored source.
  Run this matrix against the published renderer in Node and through the
  compiled Next route with package transpilation enabled. Use in-process
  transport for the compiled route and run browser enhancement separately.
  Defer network requests, layout and top-layer work until browser enhancement.
  Reject any render diagnostics even if HTML is returned.
  Treat framework hydration recovery, browser errors and loss of user state as
  failures. Keep observer, layout and browser-only validity work in enhancement
  and test Kimen boolean prop parity independently of native HTML booleans.
- Verify packed exports and paired client/server output in a real consumer.
  Verify authored slots, complex props and hydration order for each later
  framework entry. Guarded snapshots continue to use validated catalog data,
  bounded expanded markup and a render deadline.

## Shared pattern families

| Pattern | Owning lots | Contract |
| --- | --- | --- |
| Native disclosure | P2, P7 | Use labelled `<details>` / `<summary>`. Author initial open state. With scripts disabled, a keyboard activation expands `Details`, reveals its content and closes an open peer in the same exclusive group. Preserve an early toggle on upgrade. |
| Same-tree invoker | P3, P8 | Pair the labelled native button and target in the same tree. Use `popovertarget` and native Popover for nonmodal surfaces, or `commandfor` / `command` on a native `<dialog>` for modal use. Verify keyboard activation, name, modal or nonmodal behavior, Escape, dismissal and focus return. Provide an in-flow disclosure or a real destination when the primitive is unavailable. |
| Native form ownership | P4, P5 | A named light-DOM field owns defaults, browser constraint validity, reset and submission. It can project through a slot while keeping its original form owner. Before upgrade, a valid `topic=Kimen` submits once, an empty required field blocks submission and is identified by the browser, and reset restores authored text and checked defaults. After upgrade, the same field retains focus, selection and the dirty value, and live FormData retains the edited value and changed checked state exactly once. The enhanced FACE path uses ElementInternals. |

## Phase map

NJ0 has six executable scenarios. Later lots add their scenarios and tests
together. Reserved IDs preserve the original acceptance references.

| Phase | Acceptance |
| --- | --- |
| NJ0 | S2, S14 and S15 cover the probe. S1, S4 and S13 cover the badge pilot. |
| NJ1 | A Node ESM consumer using the typed export from the packed Elements package gets initial styled HTML. Its browser bundle carries zero server-renderer bytes (S3). Establish the production render and upgrade path, browser evidence and budgets before promotion (S16–S19). |
| P1 | Static content preserves meaningful text, style and semantics on first paint. |
| P2–P5 | Adopt the disclosure, invoker and form contracts above (S5–S7, S9–S12). Preserve the specified state through upgrade. |
| P6–P8 | Prove applicable native actions, including keyboard navigation, and named fallbacks with the same acceptance checks. An L2 widget provides its documented usable native fallback. An L3 widget exposes readable state and explains its unavailable capability (S8). |
| P9–P10 | Validate opt-in framework and GenUI delivery. Release evidence covers the packed candidate, current and previous stable Chromium, Firefox and Safari, accessibility, visuals and budgets. Required fixtures show no framework recovery, lost first interaction or duplicate action. Promotion holds on a budget breach until measured alternatives or a founder-approved change resolve it (S16–S18). |

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1–S3, S13, S14, S16, S18, S19 | Initial rendering, serialization, upgrade, budgets and diagnostics. |
| Keyboard path | S4, S13 | The badge adds no keyboard stop. A native link still works before upgrade. |
| Assistive-tech outcome | S4 | Initial text is accessible with scripts disabled. |
| Form participation | S17 | The shared fixture uses native field ownership. Component adoption belongs to the pattern lots. |
| Theming | S1, S13, S16 | Initial token styling, sheet closure and appearance after upgrade. |

## Budgets and approval

[The NJ0 probe](baselines.json) and [the production baseline](release-baseline.json) record server ESM raw, gzip
and Brotli bytes, client bytes with and without the hydrate target, and HTML
over the same plain hosts. Measure an integrated reference route, a heavy
composite and a repeated control. Record single-instance and route deltas.
Before promotion, measure cold and warm server render time and page parse time
alongside bytes. Candidate ceilings require founder approval. The repeat
fixture tripwire triggers measured comparison of shared CSS, scoped output and
native HTML. A common client delta above the ceiling requires a founder decision.

## Browser matrix and fallbacks

Run Chromium smoke in PRs and pinned Playwright Chromium, WebKit and Firefox at
release. Record separate smoke evidence for the current and previous stable
Chromium, Firefox and Safari releases. Exercise the exact feature and fallback
used by the component, including keyboard, focus, RTL and reduced motion.

| Capability | Fallback to verify |
| --- | --- |
| Declarative Shadow DOM | Meaningful native light DOM or verified scoped HTML in older or restricted hosts. |
| Popover | In-flow disclosure or an ordinary destination for the essential content. |
| Dialog commands | Use `popovertarget` for suitable nonmodal content. Use a page or inline flow where the modal command is unavailable. |
| `@starting-style` and discrete transitions | The base style exposes the final visible state. |
| CSS anchor positioning | Readable in-flow or viewport placement before JS. Existing measured placement can enhance it. |
| `interpolate-size` | Native expansion is immediate. Opt in to interpolation where supported. |
| Scroll-driven motion | Visible, still content for unsupported engines and reduced motion. |

## Release evidence

Serve identical SSR fixtures over HTTP with scripts disabled, scripts held
until after a native action, and ordinary hydration. Compare screenshots and
computed styles at matching theme, viewport and motion settings. Check the
accessibility tree and keyboard behavior. If an engine needs a script-enabled
context for axe, permit only the audit script on the identical response and
confirm component scripts and sentinel remain inert. Check overlays and real
screen readers manually. Link the packed consumer, serialization and
diagnostic checks, baseline deltas, engine versions and results to the S-IDs.

Phase 0 probe results provide measurement evidence. Release acceptance
requires the applicable criteria in the phase map and the browser matrix above.

## Constitutional Surface

- **Article IV** extends standards-first delivery with SSR, DSD and optional
  native form ownership. Article V applies at first paint.
- **Public API and budgets**. Phase 0 has no published API delta. The later
  opt-in server export and any new public native mode require API declarations
  and classification in their owning lots.
- **Article VIII**. Server rendering of guarded GenUI snapshots belongs to a
  later phase under spec 028. Its guardrails and adoption need independent proof.

## Gherkin Scenarios

```gherkin
Feature: Web SSR with Declarative Shadow DOM and progressive enhancement
  The initial response exposes meaningful content, styles and semantics.
  Browser enhancement preserves the user's first interaction.

  # S1
  Scenario: L0 content is styled and readable with scripts disabled
    Given a server-rendered status badge labelled "Ready"
    When the page loads with scripts disabled
    Then "Ready" is visible and styled in the badge
    And the page's script sentinel stays unchanged

  # S2
  Scenario: The server renderer delivers both shadow representations
    Given a server fixture containing a status badge
    When the renderer serializes it in either supported mode
    Then the output includes the badge, component CSS and its slotted text
    And it uses the requested shadow representation

  # S4
  Scenario: Accessible semantics are available before upgrade
    Given a server-rendered status badge labelled "Ready"
    When the page is read with scripts disabled
    Then the accessibility tree includes "Ready"
    And the badge adds no keyboard stop

  # S13
  Scenario: Delayed and ordinary upgrade preserve static first paint
    Given a styled server-rendered badge on a page with a native link
    When the page hydrates normally or after the user follows the link
    Then the same rendered badge keeps its content and appearance
    And the delayed run retains the link destination

  # S14
  Scenario: Hydrate diagnostics prevent a successful server response
    Given the server renderer returns HTML together with a diagnostic
    When the server checks the render result
    Then the render is rejected with the diagnostic available to the caller

  # S15
  Scenario: The probe measures like-for-like output
    Given isolated production builds with and without the hydrate target
    When the probe measures the server, client and one- and twenty-instance HTML
    Then it reports raw, gzip and Brotli bytes and their comparable deltas
    And it records render diagnostics alongside measurements

  # S3
  Scenario: A packed Node ESM consumer renders styled HTML
    Given the published Elements package and an ordinary browser entry
    When the server renders a status badge through the typed hydrate export
    Then the response contains the styled badge and its text
    And the browser entry includes zero server-renderer bytes

  # S16
  Scenario: The mixed settings route has a clean and budgeted first response
    Given the production settings route and its clean HTML baseline
    When the server renders the route
    Then all ten components render without diagnostics
    And the response loads the core and rendered tag-sheet closure
    And the component and route HTML stay within five percent of their baselines

  # S17
  Scenario: Late registration preserves edits in the original native fields
    Given a focused edited text field with a selection and a changed checkbox
    When the component runtime upgrades the page
    Then the original fields retain focus, selection, text and checked state
    And form data contains the live values exactly once

  # S18
  Scenario: The App Router response survives both upgrades
    Given an opt-in React server component with an authored slot
    When the browser enhances the server response
    Then React hydrates without recovery and Stencil upgrades the original host and shadow content

  # S19
  Scenario: Boolean attributes have the same meaning on server and browser
    Given controls with absent, empty and false boolean attributes, including a default-on control
    When the page renders and upgrades
    Then the controls keep the same enabled and default states
```
