# Spec 309 — Web SSR with Declarative Shadow DOM and progressive enhancement

**Status** — Phase 0 contract and probe. Later lots own delivery and component acceptance.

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
- Reject any render diagnostics for a release fixture even if HTML is returned.
  Treat framework hydration recovery, browser errors and loss of user state as
  failures. Keep observer, layout and browser-only validity work in enhancement
  and test Kimen boolean prop parity independently of native HTML booleans.
- Verify packed exports and paired client/server output in a real consumer.
  Verify authored slots, complex props and hydration order for each later
  framework entry. Guarded snapshots continue to use validated catalog data,
  bounded expanded markup and a render deadline.

## Shared pattern families

| Pattern | Scenarios | Contract |
| --- | --- | --- |
| Native disclosure | S5 | Use a labelled `<details>` / `<summary>`. Author initial open state. Keep exclusive peers in one tree and preserve an early toggle on upgrade. |
| Same-tree invoker | S6, S7 | Pair native buttons and targets in the same tree. Use `popovertarget` and native Popover for nonmodal surfaces, or `commandfor` / `command` on a native `<dialog>` for modal use. Verify accessible naming, Escape, dismissal and focus return. Provide an in-flow disclosure or a real destination when the primitive is unavailable. |
| Native form ownership | S9–S12 | A named light-DOM field owns defaults, browser constraint validity, reset and submission. It can project through a slot while keeping its original form owner. Adopt it in place and preserve live state. The host contributes no duplicate entry. In enhanced FACE mode the host owns form participation through ElementInternals. |

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S8, S13, S14 | Initial rendering, fallback and upgrade. |
| Keyboard path | S5, S6, S7 | Native ways to disclose or reach content. |
| Assistive-tech outcome | S4, S6 | Initial text, naming and overlay semantics. |
| Form participation | S9, S10, S11, S12 | Submit, validity, reset and late adoption. |
| Theming | S1, S13 | Initial token styling and appearance after upgrade. |

## Budgets and approval

[Baselines and proposed ceilings](baselines.json) record server ESM raw, gzip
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

Phase 0 owns probe evidence for S2, S14 and S15, and the badge browser pilot for
S1, S4 and S13. The remaining scenarios define acceptance for the delivery,
pattern and release phases. A phase 0 probe result is measurement evidence.
Release acceptance requires the full contract and the browser matrix above.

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

  # S3
  Scenario: A packed consumer can render through the server-only entry
    Given the packed Elements package and a Node ESM consumer
    When the consumer renders a page through the typed hydrate export
    Then the response contains initial styled component HTML
    And the consumer's browser bundle contains zero bytes of the server renderer

  # S4
  Scenario: Accessible semantics are available before upgrade
    Given a server-rendered status badge labelled "Ready"
    When the page is read with scripts disabled
    Then the accessibility tree includes "Ready"
    And the badge adds no keyboard stop

  # S5
  Scenario: Native disclosure provides the L1 keyboard path
    Given a closed disclosure named "Details" with scripts disabled
    When the user activates its summary with the keyboard
    Then "Details" is expanded and its content is readable
    And an open peer in the same exclusive group closes

  # S6
  Scenario: A same-tree invoker opens a native overlay
    Given a native overlay and its labelled invoker in the same tree
    When the user activates the invoker with scripts disabled
    Then the overlay opens with its name and intended modal or nonmodal behavior
    And the applicable native dismissal and return-focus paths are available

  # S7
  Scenario: A supported fallback keeps overlay content reachable
    Given an essential overlay whose native invoker is unavailable
    When the user follows its fallback action with scripts disabled
    Then the content is reachable through an inline disclosure or real destination

  # S8
  Scenario: L2 retains a useful native action and L3 retains readable state
    Given a limited interactive widget and a widget whose core action needs JavaScript
    When the page loads with scripts disabled
    Then the limited widget provides its documented usable native fallback
    And the other widget shows its readable state and explains the unavailable capability

  # S9
  Scenario: Native form ownership works before upgrade
    Given a valid native field named "topic" with value "Kimen" and scripts disabled
    When the user submits the form
    Then the request contains one topic entry with value "Kimen"

  # S10
  Scenario: The native field enforces validity before upgrade
    Given an empty required native field named "topic" and scripts disabled
    When the user attempts to submit the form
    Then the browser identifies the invalid field and blocks submission

  # S11
  Scenario: Reset restores the authored native defaults
    Given a native form whose text and checked values have changed since first paint
    When the user resets the form
    Then the native fields restore their authored text and checked defaults

  # S12
  Scenario: Late upgrade adopts a native field without losing the first edit
    Given the user has focused a text field, changed its value and selected text before registration
    When the matching client runtime upgrades the form
    Then the same field retains focus, selection and the dirty value
    And the live FormData retains the edited value and the changed checked state exactly once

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

  # S16
  Scenario: An SSR budget breach requires a decision
    Given a candidate release exceeds an approved SSR ceiling or repeat-fixture tripwire
    When release evidence is reviewed
    Then promotion is held for measured alternatives or a founder-approved budget change

  # S17
  Scenario: First paint and upgrade are verified across supported browsers
    Given the current and previous stable Chromium, Firefox and Safari releases
    When the release candidate is verified
    Then the initial and upgraded contracts pass on each supported browser
    And each declared fallback passes the equivalent acceptance checks

  # S18
  Scenario: Release evidence links the packed candidate to the public contract
    Given a release candidate advertising web SSR
    When its release evidence is checked
    Then the packed export, browser matrix, accessibility, visuals and budgets have passing evidence
    And required fixtures show no framework recovery, lost first interaction or duplicate action
```
