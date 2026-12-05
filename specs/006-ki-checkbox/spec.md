# Feature Specification: ki-checkbox

**2026-11-27 founder decision (F4).** The gate-driven.dev integrator report led to one boolean attribute rule for both builds. An absent attribute uses the property default. A present attribute is true unless its value is exactly `"false"`. The same parsing applies to markup and later writes.

<!-- KIMEN OVERRIDE of spec-template. Resolved with priority 1 by resolve_template().
     Constitutional basis: .specify/memory/constitution.md Art. II (Specs Before Code).
     Kept in sync with constitutional amendments (no-drift rule). -->

**Feature Branch**: `feat/ki-checkbox` (spec `006-ki-checkbox`)

**Created**: 2026-07-08

**Status**: Draft

**Input**: User description: "Fase 2 form control: a `<ki-checkbox>` web
component for selecting independent options. Binary value plus an
`indeterminate` presentation state (the Material 3 tri-state visual;
indeterminate is presentation-only, the value stays binary). Label composes
as the default slot. Form-associated via ElementInternals following the
002-ki-button pattern, themed by MarsUI (onmars, default) and the Material 3
Design Kit (material3, reference) through tokens alone. Scope and shared
conventions fixed by the Fase 2 API charter for the 003–016 batch."

**Constitution check**: this spec is not approvable until the Gherkin section
below is complete. Behavior enters the system exactly once, here (Art. II).

## Design-source analysis (Figma)

The API below was derived from the Material 3 Design Kit alone, on the
premise that the MarsUI file shipped no checkbox artifact. That premise is
false. MarsUI ships checkbox masters on a dedicated page, and the MarsUI
column below now cites them:

- page **Checkboxes** (node `10101:4054`)
  - `Checkbox` (node `10030:982`) — axis `States` = unchecked | hover |
    checked | checked_focused | disabled | indeterminate |
    indeterminate_disabled, × axis `Size` = sm | md | lg
  - `Checkbox_label` (node `10095:3846`) — axis `Direction` = left | right,
    × axis `Size` = sm | md

**Correction (2026-07-25)**: the "full page sweep verified 2026-07-08"
recorded throughout this spec was a FALSE NEGATIVE. It was performed with
the Figma `get_metadata` tool called without a `nodeId`, which returns only
10 of the MarsUI file's 54 pages while presenting that slice as the complete
page list; the Checkboxes page was never in it. The masters above were
enumerated with `use_figma` (`figma.root.children`), the only reliable
enumerator. Every reasoning step in this spec that rests on the absence is
therefore unsound and is superseded by a design extraction against those
masters, which is still outstanding. The three decisions this spec recorded
as "resolved by the verification" — the `size` axis, the error visual and
the label anatomy — are not resolved; they are open. Affected cells and
assumptions are flagged **[premise refuted — re-derive]** below. The
decisions themselves are left exactly as shipped: whether each survives
re-derivation is a founder call, not a documentation edit.

| Pattern | MarsUI (onmars) | Material 3 (material3) | Abstraction in ki-checkbox |
|---|---|---|---|
| Selection states | `Checkbox` set (node 10030:982, Checkboxes page 10101:4054, enumerated 2026-07-25): axis `States` ships unchecked, checked, indeterminate and indeterminate_disabled — the same tri-state selection vocabulary as M3 | Unselected / selected / indeterminate: tri-state visual, the value stays binary | `checked` boolean + `indeterminate` boolean presentation flag; the submitted value follows `checked` alone |
| Interaction states | `Checkbox` (node 10030:982): axis `States` ships hover, checked_focused and disabled alongside the selection values — MarsUI carries its own checkbox state matrix, so the borrowed 002 button precedent is no longer the closest source | enabled, hovered, focused, pressed, disabled | CSS states (hover, focus-visible, active, disabled), never props; all token-styled (002 precedent) |
| Error / validity | `Checkbox` (node 10030:982): the enumerated `States` axis carries no error/invalid value, so this is the one row the master does not fill; tone ramps still exist only at the token layer (001). The absence must be re-confirmed against the master during extraction, not inherited from the refuted sweep | Error configuration of the checkbox | Constraint validation via `required`; the invalid presentation is a CSS state resolved from tokens, never a prop |
| Label & anatomy | **[premise refuted — re-derive]** `Checkbox_label` set (node 10095:3846, same page): axes `Direction` = left \| right and `Size` = sm \| md — MarsUI ships a labelled composition with an explicit label-side axis, not the bare control this row assumed | Control paired with a label; the label names the control | Default slot is the label and the accessible-name source; activating the label toggles the control. **[premise refuted — re-derive]**: this row was recorded as "resolved by the verification"; the master's `Direction` axis is unaccounted for. Decision left as shipped pending founder re-derivation |
| Size & shape | **[premise refuted — re-derive]** `Checkbox` (node 10030:982) ships an explicit `Size` axis = sm \| md \| lg, and `Checkbox_label` (node 10095:3846) ships `Size` = sm \| md; the onmars xs–xl metric vocabulary (001) is no longer the only checkbox-relevant metric source | Single fixed control size inside a larger touch target; fixed radius | No `size` attribute in v1; control size, radius and gap are per-theme component tokens (a size axis would be an additive MINOR later). **[premise refuted — re-derive]**: the no-size-axis decision was justified by MarsUI having no checkbox frame; the master ships three sizes, so the justification is void. Decision left as shipped pending founder re-derivation |
| Grouping ("select all") | No grouping artifact on the Checkboxes page (10101:4054), which ships `Checkbox` (10030:982) and `Checkbox_label` (10095:3846) only — an absence now established from the enumerated page, not from the refuted sweep | Parent/child selection illustrated with the indeterminate state | Application-level composition; no checkbox-group element in v1 (Art. VII) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose an option (Priority: P1)

A person selecting preferences toggles a checkbox — with a pointer, a
keyboard, or assistive technology — and its state flips exactly once per
attempt. A disabled checkbox is skipped and clearly unavailable.

**Why this priority**: toggle parity with the native checkbox is the entire
reason the component exists; everything else layers on top of it.

**Independent Test**: render one checkbox with a label, toggle it through
each input modality, observe exactly one state flip per attempt; disable it
and observe none.

**Acceptance Scenarios**:

1. **Given** an unchecked checkbox labeled "Email notifications", **When**
   the user selects it, **Then** the checkbox is checked and a change event
   reports the new state.
2. **Given** a disabled checkbox, **When** the user attempts to select it,
   **Then** its state does not change and focus never lands on it.

---

### User Story 2 - Participate in a form (Priority: P2)

A person filling in a form ticks checkboxes and submits: checked boxes
contribute their name/value, unchecked ones contribute nothing — exactly as
a native checkbox would, without the application wiring any extra code.

**Why this priority**: ki-checkbox extends the ElementInternals pattern
established by 002 to Kimen's first selection control; the
absent-when-unchecked submit semantics are load-bearing for every backend
that consumes the form.

**Independent Test**: place the checkbox inside a native form; submit with
it checked and unchecked, reset the form, require it, and disable its
ancestor fieldset — observing native-parity form data each time.

**Acceptance Scenarios**:

1. **Given** a form containing a checked checkbox named "newsletter",
   **When** the user submits the form, **Then** the submitted data contains
   "newsletter" with value "on".
2. **Given** the same form with the checkbox unchecked, **When** the user
   submits the form, **Then** the submitted data has no "newsletter" entry.
3. **Given** a form with a required unchecked checkbox, **When** the user
   submits the form, **Then** the form does not submit.

---

### User Story 3 - Represent a partial selection (Priority: P2)

A person managing a list with a "Select all" parent checkbox sees the parent
as partially selected (mixed) while only some children are checked.
Activating the parent clears the mixed presentation and inverts the
underlying checked state (native parity), and the form never receives a
"mixed" value.

**Why this priority**: the indeterminate presentation is the capability that
justifies a checkbox component beyond a bare toggle, and its
presentation-only contract (value stays binary) must be explicit before
implementation.

**Independent Test**: display a checkbox as indeterminate; observe the mixed
presentation and the "mixed" assistive-technology state; toggle it and
observe a binary result; submit and observe a binary value.

**Acceptance Scenarios**:

1. **Given** a "Select all" checkbox displayed as partially selected,
   **When** the accessibility tree is queried, **Then** the checkbox is
   exposed in the mixed state.
2. **Given** an unchecked "Select all" checkbox displayed as partially
   selected, **When** the user selects it, **Then** it is checked and no
   longer partially selected.
3. **Given** a checked "Select all" checkbox displayed as partially
   selected, **When** the user selects it, **Then** it is unchecked and no
   longer partially selected.

---

### User Story 4 - Re-theme without touching markup (Priority: P2)

A brand owner switches the document theme (onmars → material3, or a future
theme) and every checkbox — every selection, interaction and validity state
— restyles from the token layer alone. No markup change, no component
change.

**Why this priority**: one-step re-theming is Kimen's visible differentiator,
proven in CI since 001; every component must honor it.

**Independent Test**: render the selection × interaction state matrix under
onmars, declare the material3 theme, assert every checkbox resolves its
appearance from theme tokens; repeat for the forced dark scheme.

**Acceptance Scenarios**:

1. **Given** the material3 stylesheet and theme declaration, **When** the
   page renders, **Then** checkboxes take material3 appearance with
   unchanged markup.
2. **Given** the onmars theme with a forced dark scheme, **When** the page
   renders, **Then** checkboxes use the dark token values.

---

### User Story 5 - An agent generates valid checkbox markup (Priority: P3)

A GenUI agent reading only the generated contract (docs, catalog metadata)
picks the checkbox for independent options — not the switch (immediate
effect) or the radio group (mutually exclusive choice) — and malformed
attribute values never break rendering.

**Why this priority**: agent legibility is a deliverable (Art. I), but it
builds on the human-facing behavior above.

**Independent Test**: feed the generated contract to the documented
when-to-use rules; render a checkbox with non-canonical boolean markup and
observe predictable rendering.

**Acceptance Scenarios**:

1. **Given** a checkbox declared with `checked="false"`, **When** the page
   renders, **Then** the checkbox renders unchecked.

### Edge Cases

- `checked` and `indeterminate` both set: the mixed presentation wins
  visually and assistive technology exposes "mixed"; the submitted value
  follows `checked` alone, and a user toggle resolves the control to
  unchecked — toggling inverts `checked` (native parity).
- Toggling always clears the indeterminate presentation and removes the
  reflected `indeterminate` attribute while inverting `checked` — a user
  action never leaves the control mixed, and the serialized markup always
  agrees with the visual state.
- No slotted label: the checkbox has no accessible name and fails the axe
  gate; the catalog documents the label as mandatory (unlabeled checkboxes
  are when-NOT-to-use).
- Disabled applied while the checkbox has focus: focus moves on; no change
  event fires afterwards.
- `value` attribute absent: a checked checkbox submits "on" (native parity).
- The exact value `checked="false"` starts unchecked. Values such as
  `checked="true"` or `checked="yes"` start checked.
- RTL documents: control/label order and gap follow the writing direction
  (logical properties only, Art. IV).
- A theme that omits a component token must still render: component tokens
  resolve through the semantic layer cascade (missing theme stylesheet falls
  back to onmars, per the 001 contract).
- Form reset after a toggle cleared a mixed presentation: reset restores
  only the checked baseline; it never re-applies the indeterminate
  presentation (native parity — reset does not touch indeterminate).
- Reduced motion: the mark state-change animation is suppressed when the
  user prefers reduced motion — state changes apply instantly (FR-014,
  S21).
- Rapid repeated toggling: exactly one change event per state flip, no lost
  or duplicated events.

## Gherkin Scenarios *(mandatory, Art. II)*

```gherkin
Feature: Checkbox
  A checkbox lets a person select independent options for a form — including
  a mixed partial-selection presentation — with full input-modality parity,
  and lets any brand restyle it through tokens alone.

  # Family: core behavior
  # S1
  Scenario: Selecting the checkbox checks it
    Given an unchecked checkbox labeled "Email notifications"
    When the user selects the checkbox
    Then the checkbox is checked
    And a change event reports the checked state
    And an input event precedes the change event

  # S2
  Scenario: A disabled checkbox does not change
    Given a disabled unchecked checkbox labeled "Email notifications"
    When the user attempts to select it
    Then the checkbox remains unchecked
    And no change event is observed

  # S3
  Scenario: Selecting an unchecked partially selected checkbox resolves it to checked
    Given an unchecked "Select all" checkbox displayed as partially selected
    When the user selects the checkbox
    Then the checkbox is checked and no longer partially selected

  # S19
  Scenario: Selecting a checked partially selected checkbox resolves it to unchecked
    Given a checked "Select all" checkbox displayed as partially selected
    When the user selects the checkbox
    Then the checkbox is unchecked and no longer partially selected

  # S20
  Scenario: Activating the label toggles the checkbox
    Given an unchecked checkbox labeled "Email notifications"
    When the user activates the label
    Then the checkbox is checked

  # S23
  Scenario: A script click checks the checkbox as it checks a native checkbox
    Given an unchecked checkbox labeled "Email notifications"
    When a script clicks the checkbox
    Then the checkbox is checked
    And the page observes exactly one input event followed by exactly one change event

  # S24
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a checkbox
    When an attribute (checked, indeterminate, disabled, and required) is <write> <moment>
    Then the corresponding property reads <state>

    Examples:
      | write                    | moment                 | state        |
      | absent                   | in the initial markup  | its default  |
      | set to exactly "false"   | in the initial markup  | false        |
      | set to an empty value    | in the initial markup  | true         |
      | set to "true"            | in the initial markup  | true         |
      | set to exactly "false"   | after the first render | false        |
      | set to an empty value    | after the first render | true         |
      | set to "true"            | after the first render | true         |

  # S27
  Scenario: An empty checkbox label leaves no extra inline space
    Given a checkbox named by an accessible label with no visible label or hint
    When default-slot content is inserted and later removed
    Then label spacing is present only while the content is present
    And a visible label hint on its own retains the label spacing

  # Family: keyboard path
  # S5
  Scenario: The keyboard reaches the checkbox with visible focus
    Given a page whose first interactive element is a checkbox
    When the user presses Tab
    Then the checkbox is focused and its focus indication is visible

  # S6
  Scenario: Space toggles the focused checkbox
    Given a focused unchecked checkbox labeled "Email notifications"
    When the user presses Space
    Then the checkbox is checked

  # Family: assistive-tech outcome
  # S7
  Scenario: The checkbox exposes its name, role and state
    Given a checked checkbox labeled "Email notifications"
    When the accessibility tree is queried
    Then it exposes a checkbox named "Email notifications" in the checked state

  # S8
  Scenario: A partial selection is exposed as mixed
    Given a "Select all" checkbox displayed as partially selected
    When the accessibility tree is queried
    Then the checkbox is exposed in the mixed state

  # S9
  Scenario: The disabled state is exposed to assistive technology
    Given a disabled checkbox labeled "Email notifications"
    When the accessibility tree is queried
    Then the checkbox is exposed as unavailable

  # Family: form participation
  # S10
  Scenario: A checked checkbox submits its value with the form
    Given a form containing a checked checkbox named "newsletter"
    When the user submits the form
    Then the submitted form data contains "newsletter" with value "on"

  # S11
  Scenario: An unchecked checkbox contributes nothing to the form
    Given a form containing an unchecked checkbox named "newsletter"
    When the user submits the form
    Then the submitted form data does not contain "newsletter"

  # S12
  Scenario: The partial-selection presentation never changes the submitted value
    Given a form whose checked checkbox named "select-all" is displayed as partially selected
    When the user submits the form
    Then the submitted form data contains "select-all" with value "on"

  # S13
  Scenario: Resetting the form restores the checkbox's initial state
    Given a form whose "newsletter" checkbox was checked when the page loaded and is now unchecked
    When the user resets the form
    Then the checkbox is checked

  # S14
  Scenario: A required unchecked checkbox blocks submission
    Given a form with a required unchecked checkbox labeled "Accept the terms"
    When the user submits the form
    Then the form does not submit
    And the checkbox is reported invalid

  # S15
  Scenario: A disabled fieldset disables the checkbox
    Given an unchecked checkbox named "newsletter" inside a disabled fieldset
    When the user attempts to select it
    Then the checkbox remains unchecked

  # Family: theming
  # S16
  Scenario: A second theme restyles the checkbox through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the checkbox's appearance resolves from material3 token values

  # S17
  Scenario: The checkbox honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the checkbox's appearance resolves from the dark token values

  # S18
  Scenario: Control and label follow the document's writing direction
    Given a right-to-left document containing a checkbox labeled "Notifications"
    When the page renders
    Then the control leads and the label trails in right-to-left order

  # S21
  Scenario: State changes apply without animation under reduced motion
    Given an unchecked checkbox and a user preference for reduced motion
    When the user selects the checkbox
    Then the checkbox is checked with no state-change animation

  # Family: core behavior
  # S25
  Scenario: A double-click on the label leaves it unselected as text
    Given an unchecked checkbox with a visible label
    When the reader double-clicks its label
    Then the checkbox is unchecked and no text is selected

  # S26
  Scenario: The label can be copied by dragging
    Given a checkbox with a visible label
    When the reader drags across its label
    Then the dragged text is selected

  # Family: core behavior
  # S28
  Scenario: A checkbox row measures its control height with a larger page font
    Given a labeled checkbox on a page with an 18px font and 1.6 line height
    When the checkbox is laid out as a block or as a flex item
    Then the checkbox host measures exactly the height of its labeled control

  # S29
  Scenario: A controlled mixed checkbox waits for the accepted choice
    Given an unchecked controlled checkbox presented as mixed
    When the person retries checking it after the first request was rejected
    Then mixed presentation and omitted form data persist until the application writes the checkbox state
    And both attempts report a proposal without emitting input or change

  # S30
  Scenario: Reset restores the controlled checkbox's initial checked state
    Given a controlled checkbox initially unchecked and later checked by the application
    When the form is reset
    Then the checkbox becomes unchecked and contributes no form data
    And no activation or change is emitted
```

### Scenario Family Coverage *(mandatory for UI components, Art. II)*

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S3, S19, S20, S23, S24, S25, S26, S27, S28, S29 | |
| Keyboard path | S5, S6, S29 | |
| Assistive-tech outcome | S7, S8, S9, S29 | |
| Form participation | S10, S11, S12, S13, S14, S15, S29–S30 | |
| Theming | S16, S17, S18, S21 | |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The checkbox MUST expose a `checked` boolean attribute
  (default unchecked) representing its binary selection state; user
  activation (pointer on control or label, Space on the focused control)
  toggles it with native-checkbox parity and dispatches composed `input`
  and `change` events, `input` preceding `change` (native ordering).
- **FR-002**: The checkbox MUST expose an `indeterminate` boolean attribute
  rendering the mixed (partially selected) presentation and exposing the
  "mixed" state to assistive technology. It is presentation-only — the
  submitted value follows `checked` alone. `indeterminate` is a reflected
  boolean whose property and attribute stay in sync; any user toggle clears
  the mixed presentation, removes the reflected attribute and inverts
  `checked` (native parity): an unchecked mixed control becomes checked, a
  checked mixed control becomes unchecked.
- **FR-003**: The label MUST compose through the default slot and be the
  accessible-name source; activating the slotted label toggles the control.
- **FR-004**: A disabled checkbox MUST NOT change state, MUST NOT be
  reachable in the tab order, and MUST expose its unavailable state to
  assistive technology (native semantics).
- **FR-005**: The checkbox MUST participate in native forms
  (form-associated): `name` and `value` attributes (value defaulting to
  "on"); when checked it contributes its name/value pair to the submitted
  data; when unchecked it contributes nothing; a disabled ancestor fieldset
  or form disables it.
- **FR-006**: Form reset MUST restore the checkbox's checked state to its
  reset baseline: the checked state the control had when it became
  form-associated (because `checked` reflects live state, the attribute
  cannot serve as a native `defaultChecked`; later changes — user or
  programmatic — move live state, never the baseline). Reset MUST NOT touch
  the indeterminate presentation (native parity): a mixed presentation
  cleared by a user toggle is not re-applied, and one still declared is not
  removed.
- **FR-007**: The checkbox MUST support constraint validation via
  `required`: a required unchecked checkbox is invalid and blocks form
  submission. Validation-message display is out of v1 scope (post-v1
  additive, aligned with 003-ki-input); validity itself participates
  natively.
- **FR-008**: Every visual property (color, control size, radius, gap,
  border, typography, state styling) MUST resolve from `--ki-checkbox-*`
  component tokens layered over the semantic token layer; zero hardcoded
  visual values. Control size, radius and gap are tokens — no `size`
  attribute exists in v1.
- **FR-009**: Interaction and validity states (hover, focus-visible,
  active, disabled, invalid) MUST be styled exclusively through tokens and
  CSS states; states are never attributes/props.
- **FR-010**: An absent boolean attribute MUST use its property default. A
  present attribute MUST read true unless the value is exactly `"false"`,
  in markup and after hydration (S24).
- **FR-011**: Focus MUST be clearly visible in every theme; the pointer
  target MUST be at least 24×24 px in every theme.
- **FR-012**: The component MUST expose `control` and `label` parts for the
  customization ladder (tokens first, then parts, then slots).
- **FR-013**: Control and label order and spacing MUST follow the
  document's writing direction (logical properties only, Art. IV).
- **FR-014**: When the user prefers reduced motion, state changes MUST
  apply without animation: the mark state-change animation v1 ships (per
  the Material 3 reference) is suppressed and the new state renders
  instantly.
- **FR-015**: The public contract MUST carry agent-readable
  when-to-use/when-NOT-to-use guidance distinguishing the checkbox from the
  switch (immediate effect) and the radio group (mutually exclusive
  choice).

## Constitutional Surface *(mandatory)*

- **Public API delta** (Art. IX): new element `ki-checkbox` (attributes:
  `checked`, `indeterminate`, `disabled`, `required`, `name`, `value`;
  events: `input`, `change` — composed, platform semantics, no `ki-*`
  events in v1; slot: default (label); parts: `control`, `label`; component
  tokens: `--ki-checkbox-*`). No sub-components. Additive MINOR. Catalog
  and llms.txt regenerate with the new entry.
- **Bundle budget** (Art. IV): single-digit KB gzipped marginal cost; no
  new runtime dependency ("none").
- **Accessibility** (Art. V): APG checkbox pattern including its
  mixed-state variant. Not a new interaction pattern in this batch (the
  charter's manual-walkthrough list covers dialog, tooltip, tabs and
  select's listbox) → no manual APG walkthrough required; axe zero
  violations across selection × interaction × validity states in both
  themes and both schemes; mixed-state exposure verified by S8.
- **Tokens** (Art. VI): new component token family `--ki-checkbox-*` in the
  component layer, resolving from the semantic layer: structure
  (`control-size`, `gap`, `radius`, `border-width`), color per
  selection-state × interaction-state
  (`{unchecked|checked|indeterminate}-{rest|hover|active|disabled}-{bg|fg|border}`),
  an invalid treatment, and `focus-ring-{color|width|offset}`. Both shipped
  themes (onmars, material3) get component token files. No semantic-layer
  deltas anticipated; if the contrast gate reveals any, they will be
  declared for founder sign-off as in 002.
- **Catalog/agent legibility** (Art. I): when-to-use — selecting one or
  more independent options that a form submits later; a "select all" parent
  reflects partial selection through the indeterminate presentation. When
  NOT to use — a single mutually exclusive choice (ki-radio-group), an
  immediate on/off effect (ki-switch), triggering an action (ki-button),
  and unlabeled/icon-only usage (no accessible name).
- `value` defaults to "on" for native-checkbox parity (Art. IV, least
  surprise).
- `indeterminate` is a declarative attribute (unlike the native input,
  where it is a property only) so agent-generated markup can express
  partial selection without scripting; it remains presentation-only per the
  charter. It is a reflected boolean per the charter's style-driving-props
  rule: property and attribute stay in sync in both directions, so
  token-driven CSS selects on the attribute and a user toggle that clears
  the presentation also removes the attribute from the DOM.
- When `checked` and `indeterminate` are both set, the mixed presentation
  wins visually and assistive technology exposes "mixed"; the submitted
  value follows `checked` alone, and a user toggle inverts `checked` while
  clearing the mixed presentation (native parity: S3 resolves to checked,
  S19 to unchecked).
- Because `checked` reflects live state (charter rule), the attribute
  cannot play the native `defaultChecked` role; the reset baseline is the
  checked state captured when the control becomes form-associated, and
  reset never touches the indeterminate presentation (native parity —
  native reset does not touch indeterminate either).
- v1 ships a mark state-change animation following the Material 3
  reference; under `prefers-reduced-motion` every state change applies
  instantly (FR-014, S21). The animation itself is an implementation
  detail; the reduced-motion contract is the spec-level behavior.
- A visible label is required for the accessible name; unlabeled usage is
  documented as when-NOT-to-use (no icon-only checkbox exists or is
  planned).
- No checkbox-group element in v1: "select all" parent/child wiring is
  application logic (Art. VII — simplest design that satisfies the
  scenarios).
- Enter does not toggle the checkbox (native parity); Space is the keyboard
  activation.
- Disabled follows native semantics (not focusable), as decided in 002; the
  focusable-when-disabled pattern remains a possible future enhancement.
- MarsUI verification, re-run 2026-07-25 with `use_figma`
  (`figma.root.children`): the checkbox masters exist — page Checkboxes
  (node 10101:4054) carrying `Checkbox` (node 10030:982, `States` ×
  `Size` sm | md | lg) and `Checkbox_label` (node 10095:3846, `Direction`
  × `Size` sm | md). This supersedes the 2026-07-08 "full page sweep",
  which was a false negative: `get_metadata` called without a `nodeId`
  returned 10 of the file's 54 pages as though that were the whole file, so
  the recorded absence was never verified at all. The onmars theme still
  styles ki-checkbox from the 001 token vocabulary in v1, but that is now an
  unextracted default rather than a verified necessity; a design extraction
  against the masters above is outstanding, and its outcome — including any
  size or label-direction axis — is a founder decision.

## Amendment (2026-11-29)

An empty default label contributes no gap. A visible label hint still occupies the label region.
