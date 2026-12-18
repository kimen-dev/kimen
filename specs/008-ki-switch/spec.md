# Feature Specification: ki-switch

**2026-11-27 founder decision (F4).** The gate-driven.dev integrator report led to one boolean attribute rule for both builds. An absent attribute uses the property default. A present attribute is true unless its value is exactly `"false"`. The same parsing applies to markup and later writes.

<!-- KIMEN OVERRIDE of spec-template. Resolved with priority 1 by resolve_template().
     Constitutional basis: .specify/memory/constitution.md Art. II (Specs Before Code).
     Kept in sync with constitutional amendments (no-drift rule). -->

**Feature Branch**: `feat/ki-switch` (spec `008-ki-switch`)

**Created**: 2026-07-08

**Status**: Draft

**Input**: User description: "Fase 2 form-control batch: a `<ki-switch>` web
component — an on/off control whose change takes effect immediately,
form-associated through the ElementInternals pattern established by
002-ki-button. The API abstracts the common patterns of the two reference
designs — MarsUI (onmars, default theme) and the Material 3 Design Kit
(material3, reference theme) — per the Fase 2 API charter. The catalog
distinguishes it from ki-checkbox: a switch applies its effect immediately;
a checkbox records a selection for later submission."

**Constitution check**: this spec is not approvable until the Gherkin section
below is complete. Behavior enters the system exactly once, here (Art. II).

## Design-source analysis (Figma)

The API below abstracts the patterns confirmed in the M3 inventory note for
this component, and the abstraction is additionally validated against the
onmars token vocabulary extracted in 001, so neither theme lacks expressive
power (future themes inherit the same guarantee). MarsUI does ship a switch
master: the `Toggle` component set (node 10023:1125) on the file's dedicated
`Toggle` page (node 10102:4096), with a `Type` axis (`switch_OFF`,
`switch_ON`, `switch_ON_focused`, `switch_OFF_disabled`,
`switch_ON_disabled`) crossed with a `Size` axis (`sm`, `md`, `lg`,
`mobile`), alongside the `Toggle_label` set (node 10101:3995, `Direction`
left/right × `Size` sm/md). Per the batch charter's honesty rule, cells not
grounded in a read source — two M3 cells below — carry an explicit pending
mark instead of invented content:

> **Correction, 2026-07-25 — the "full page sweep" of 2026-07-08 was a false
> negative.** That sweep enumerated the MarsUI file with the Figma
> `get_metadata` tool called without a nodeId, which returns only 10 of the
> file's 54 pages while presenting them as the complete page list; the
> `Toggle` page was never in what it returned. The file has since been
> re-enumerated with `use_figma` (`figma.root.children`), the only reliable
> enumerator, and the masters above were found. Every claim in this spec of
> the form "no switch frame in MarsUI (verified 2026-07-08)" is false, and
> the reasoning that depended on it is unsound; it is superseded by a design
> extraction against node 10023:1125, which has not yet been performed. Only
> the `md` anatomy has been read so far — base well 46×28 r10, track 40×22
> r8 (`#dddfe4` unchecked, `#845abe` checked), thumb 22×18 r6 in a white
> gradient carrying a (0, 2) blur 3 spread −1.5 shadow, 14 px of travel — so
> the sm/lg/mobile metrics, the focused and disabled variants and the
> `Toggle_label` composition remain unread. Decisions that were argued FROM
> the absence — above all the exclusion of a `size` axis, which the `Size`
> axis on node 10023:1125 directly contradicts — are marked as resting on a
> refuted premise and are left in place: re-deriving them is the founder's
> call, not a documentation fix.

| Pattern | MarsUI (onmars) | Material 3 (material3) | Abstraction in ki-switch |
|---|---|---|---|
| On/off state | `Toggle` set (node 10023:1125): the `Type` axis carries `switch_OFF` and `switch_ON`; at `md` the track is 40×22 r8, `#dddfe4` off and `#845abe` on, with the thumb travelling 14 px. The onmars token vocabulary covers the same states | Selected / unselected: a track with a handle that travels on selection | `checked` boolean attribute; both visual states resolve from component tokens |
| Thumb icons | No thumb-icon artifact in the read `md` anatomy of node 10023:1125 (plain 22×18 r6 white-gradient thumb with a (0, 2) blur 3 spread −1.5 shadow); the remaining sizes and variants are unread — pending the design extraction | Optional icons inside the handle for the on and off states | Theme tokens set the color and visibility of the check and dash ink (#345) |
| Size | **Refuted premise (2026-07-25)** — node 10023:1125 ships a `Size` axis (`sm`, `md`, `lg`, `mobile`) and `Toggle_label` (node 10101:3995) a `Size` axis (`sm`, `md`). MarsUI does scale the control; only the `md` metrics have been read | (pending verification against the M3 kit frames — not in the per-component M3 inventory note; Figma connector unavailable 2026-07-08; to confirm at gate 1) | No `size` attribute in v1 (charter: `size` only where the design sources scale the control) — **decision left in place but resting on a refuted premise**, since MarsUI now meets that charter condition; re-derivation is the founder's call. All metrics are per-theme component tokens |
| Interaction states | The `Type` axis on node 10023:1125 carries `switch_ON_focused`, `switch_OFF_disabled` and `switch_ON_disabled`; the per-variant inks are unread (design extraction pending). The button state matrix (default/hover/focus/disabled, 002) remains the closest extracted state precedent | enabled, hovered, focused, pressed, disabled | CSS states (hover, focus-visible, active, disabled), never props; all token-styled (002 precedent) |
| Label | `Toggle_label` set (node 10101:3995): `Direction` (`left`, `right`) × `Size` (`sm`, `md`) — MarsUI ships a labelled composition, and its `Direction` axis is a label-position axis the v1 abstraction does not carry; its geometry and typography are unread. The onmars text-emphasis token vocabulary (001) covers label styling | (pending verification against the M3 kit frames — not in the per-component M3 inventory note; Figma connector unavailable 2026-07-08; to confirm at gate 1) | Default slot carries the label and is the accessible-name source (charter slot convention) |
| Switch vs checkbox semantics | — (product guidance, not a frame pattern) | Switch = immediate effect; checkbox = selection for later submission | Catalog when-to-use / when-NOT-to-use metadata (Art. I), not API surface |
| Form participation | — (behavioral, not a frame pattern) | Form-associated control | ElementInternals per the 002 pattern: `name`/`value`, reset restores defaults, disabled fieldset/form honored |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Flip a setting with immediate effect (Priority: P1)

A person using an application built with Kimen turns a setting on or off —
with a pointer, a keyboard, or assistive technology — and the change takes
effect immediately, reported to the page as it happens. A disabled switch
keeps its state and is clearly unavailable.

**Why this priority**: the immediate binary toggle is the entire reason the
component exists; every other capability layers on top of it.

**Independent Test**: render one labeled switch, toggle it through each input
modality, observe the state flip and exactly one state-change report per
toggle; disable it and observe no change.

**Acceptance Scenarios**:

1. **Given** a switch labeled "Email notifications" that is off, **When** the
   user toggles it, **Then** the switch is on and the page observes exactly
   one state-change report.
2. **Given** a disabled switch, **When** the user attempts to toggle it,
   **Then** the state does not change and focus never lands on it.

---

### User Story 2 - Participate in a form (Priority: P2)

A person filling in a form flips a switch and submits: when the switch is on,
its name and value travel with the form data; when it is off, it contributes
nothing — exactly as the native checkbox counterpart would, without the
application wiring any extra code. Reset restores the initial state, and a
disabled fieldset takes the switch out of play.

**Why this priority**: ki-switch follows the ElementInternals pattern
established by ki-button and proves it on a stateful value-carrying control.

**Independent Test**: place the switch inside a native form; submit with the
switch on and off, reset after changing it, and wrap it in a disabled
fieldset — observe the submitted data, the restored state, and the skipped
control respectively.

**Acceptance Scenarios**:

1. **Given** a form containing a switch named "newsletter" that is on,
   **When** the user submits the form, **Then** the submitted data contains
   "newsletter" with value "on".
2. **Given** the same switch off, **When** the user submits the form,
   **Then** the submitted data does not contain "newsletter".

---

### User Story 3 - Re-theme without touching markup (Priority: P2)

A brand owner switches the document theme (onmars → material3, or a future
theme) and every switch — both states, all interaction states — restyles from
the token layer alone. No markup change, no component change. Right-to-left
documents mirror the control automatically.

**Why this priority**: one-step re-theming is Kimen's visible differentiator,
proven in CI since 001; every new component must honor it.

**Independent Test**: render on and off switches under onmars, declare the
material3 theme, assert every visual property resolves from theme tokens;
repeat for the forced dark scheme and for a right-to-left document.

**Acceptance Scenarios**:

1. **Given** the material3 stylesheet and theme declaration, **When** the
   page renders, **Then** switches take material3 appearance with unchanged
   markup.
2. **Given** a right-to-left document, **When** the page renders, **Then**
   the label and control mirror the writing direction.

---

### User Story 4 - An agent picks the right control (Priority: P3)

A GenUI agent reading only the generated contract chooses a switch for
settings that apply immediately and a checkbox for selections submitted
later, and produces valid usage on the first try. Malformed values do not
break rendering.

**Why this priority**: agent legibility is a deliverable (Art. I), but it
builds on the human-facing behavior above. The switch/checkbox distinction is
the classic agent confusion this catalog entry must prevent.

**Independent Test**: feed the generated contract to the documented
when-to-use rules; render a switch with a malformed `checked` value and
observe well-defined rendering.

**Acceptance Scenarios**:

1. **Given** a switch declared with `checked="maybe"`, **When** the page
   renders, **Then** the switch renders on and remains operable.

### Edge Cases

- `checked="false"` keeps the switch off. Other present values, including
  `checked="maybe"`, turn it on.
- A switch with no slotted label has no accessible name; the catalog
  documents the label as required content (invalid usage, flagged by audits).
- Disabled applied while the switch has focus: focus moves on, no toggle
  fires afterwards (002 pattern).
- A custom `value` attribute replaces the default submitted value "on"; an
  off switch never contributes any value, custom or not.
- RTL documents: label order and thumb travel follow the writing direction
  (logical properties only, Art. IV).
- `prefers-reduced-motion`: the thumb's travel animation is suppressed; the
  state change itself is instantaneous and unaffected.
- The pointer target meets the WCAG 2.2 minimum (24×24 px) in every theme;
  no theme may shrink the interactive area below it.
- A theme that omits a component token must still render: component tokens
  resolve through the semantic layer cascade (missing theme stylesheet falls
  back to onmars, per the 001 contract).

## Gherkin Scenarios *(mandatory, Art. II)*

```gherkin
Feature: Switch
  A switch flips a setting on or off with immediate effect, reports its state
  to forms and assistive technology, and lets any brand restyle it through
  tokens alone.

  # Family: core behavior
  # S1
  Scenario: Toggling the switch turns it on
    Given a switch labeled "Email notifications" that is off
    When the user toggles the switch
    Then the switch is on
    And the page observes exactly one input event
    And the page observes exactly one change event

  # S2
  Scenario: Toggling the switch again turns it off
    Given a switch labeled "Email notifications" that is on
    When the user toggles the switch
    Then the switch is off

  # S3
  Scenario: A disabled switch does not toggle
    Given a disabled switch labeled "Email notifications" that is off
    When the user attempts to toggle it
    Then the switch remains off
    And no state change is reported

  # S4
  Scenario: Malformed attribute values do not break the switch
    Given a switch declared with a checked attribute value of "maybe"
    When the page renders
    Then the switch renders on and remains operable

  # S17
  Scenario: Activating the slotted label toggles the switch
    Given a switch labeled "Email notifications" that is off
    When the user activates the slotted label
    Then the switch is on
    And the page observes exactly one change event

  # S25
  Scenario: A script click toggles the switch as it toggles a native checkbox
    Given a switch labeled "Newsletter" that is off
    When a script clicks the switch
    Then the switch is on
    And the page observes exactly one input event followed by exactly one change event

  # S27
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a switch
    When an attribute (checked and disabled) is <write> <moment>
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

  # Family: keyboard path
  # S5
  Scenario: The keyboard reaches the switch with visible focus
    Given a page whose first interactive element is a switch
    When the user presses Tab
    Then the switch is focused and its focus indication is visible

  # S6
  Scenario: Space toggles the focused switch
    Given the focused "Email notifications" switch is off
    When the user presses Space
    Then the switch is on

  # S20
  Scenario: The keyboard skips a disabled switch
    Given a page whose first interactive element is a disabled switch followed by a button
    When the user presses Tab
    Then focus lands on the button, skipping the switch

  # Family: assistive-tech outcome
  # S7
  Scenario: The switch exposes its name, role and state
    Given a switch labeled "Email notifications" that is off
    When the accessibility tree is queried
    Then it exposes a switch named "Email notifications" in the off state

  # S8
  Scenario: Assistive technology observes the state change
    Given a switch labeled "Email notifications" that is off
    When the user toggles the switch
    Then the accessibility tree exposes the switch in the on state

  # S9
  Scenario: The disabled state is exposed to assistive technology
    Given a disabled switch labeled "Email notifications"
    When the accessibility tree is queried
    Then the switch is exposed as unavailable

  # Family: form participation
  # S10
  Scenario: An on switch submits its value with the form
    Given a form containing a switch named "newsletter" that is on
    When the user submits the form
    Then the submitted form data contains "newsletter" with value "on"

  # S11
  Scenario: An off switch contributes nothing to the form
    Given a form containing a switch named "newsletter" that is off
    When the user submits the form
    Then the submitted form data does not contain "newsletter"

  # S12
  Scenario: Resetting the form restores the switch's initial state
    Given the "newsletter" switch was on when the form loaded and is now off
    When the user resets the form
    Then the switch is on

  # S13
  Scenario: A disabled fieldset disables the switch
    Given a switch named "newsletter" inside a disabled fieldset
    When the user attempts to toggle it
    Then the switch keeps its state

  # S18
  Scenario: A custom value replaces the default submitted value
    Given a form containing a switch named "newsletter" with value "weekly" that is on
    When the user submits the form
    Then the submitted form data contains "newsletter" with value "weekly"

  # S21
  Scenario: Resetting the form returns a user-toggled switch to off
    Given the "newsletter" switch was off when the form loaded and the user has turned it on
    When the user resets the form
    Then the switch is off

  # Family: theming
  # S14
  Scenario: A second theme restyles the switch through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the switch's appearance resolves from material3 token values

  # S15
  Scenario: The switch honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the switch's appearance resolves from the dark token values

  # S16
  Scenario: The switch follows the document's writing direction
    Given a right-to-left document with a switch labeled "Email notifications" that is on
    When the page renders
    Then the label and control mirror the writing direction
    And the on-state thumb rests at the track's inline end

  # S19
  Scenario: Reduced motion suppresses the thumb travel animation
    Given a user who prefers reduced motion and a switch that is off
    When the user toggles the switch
    Then the switch is on without a travel animation

  # S23
  Scenario Outline: A theme sets the glyph color for each switch state
    Given a switch that is <state>
    When the page applies the theme's <token> color
    Then the thumb shows its <glyph> in that color

    Examples:
      | state        | token                       | glyph |
      | on           | --ki-switch-glyph-checked   | check |
      | off          | --ki-switch-glyph-unchecked | dash  |
      | disabled on  | --ki-switch-glyph-disabled  | check |
      | disabled off | --ki-switch-glyph-disabled  | dash  |

  # S24
  Scenario Outline: A theme hides an individual state glyph with a transparent color
    Given a theme that colors the on, off and disabled switch glyphs
    When the theme sets <token> to transparent
    Then the <state> switch shows no glyph
    And the other states still show their glyphs

    Examples:
      | state    | token                       |
      | on       | --ki-switch-glyph-checked   |
      | off      | --ki-switch-glyph-unchecked |
      | disabled | --ki-switch-glyph-disabled  |

  # S26
  Scenario Outline: A theme restyles the thumb shadow without redefining a shared effect
    Given a switch that is <state> under a theme that leaves every effect token as shipped
    When the theme sets --ki-switch-thumb-shadow to <shadow>
    Then the thumb casts <shadow> in place of the default shadow

    Examples:
      | state | shadow                          |
      | off   | none                            |
      | on    | a 2px ring in the theme's color |

  # S28
  Scenario: A settings row fills its field and rows of supporting text appear beneath it
    Given a switch in a full-width settings field with a trailing value and help text
    When the application reports an error
    Then the switch row spans the field and the value sits at its inline end
    And the error appears below the row in place of the help text

  # S29
  Scenario: A trailing value leaves the switch name intact
    Given a switch labeled "Email notifications" with the trailing value "On"
    When assistive technology reads the switch
    Then the switch is named "Email notifications"
    And the value "On" remains available as separate text

  # S30
  Scenario Outline: A theme sizes a switch label independently of the surrounding text
    Given a <size> switch labeled "Email notifications"
    When the theme sets the label font size and line height for that size
    Then its label uses both theme values

    Examples:
      | size |
      | md   |
      | lg   |
      | xl   |

  # Family: core behavior
  # S31
  Scenario: A double-click on the label preserves the switch state
    Given an off switch with a visible label
    When the reader double-clicks its label
    Then the switch is off and no text is selected

  # S32
  Scenario: The label can be copied by dragging
    Given a switch with a visible label
    When the reader drags across its label
    Then the dragged text is selected

  # Family: theming
  # S33
  Scenario: A switch without visible label content fits its minimum inline target
    Given a switch named by an accessible label and with an empty default slot
    When the switch is displayed inline
    Then its inline size equals the theme’s default minimum inline target

  # S34
  Scenario: Label spacing follows changes to the switch label slot
    Given an inline switch with no visible label
    When visible label content is inserted and later removed
    Then the label and its spacing appear with the content and disappear when the slot becomes empty

  # S36
  Scenario: An off switch thumb stands out from its track in the dark scheme
    Given a switch that is off under the onmars theme on a page or dialog surface
    When the page forces the dark color scheme
    Then the thumb keeps at least 3:1 contrast against its track

  # Family: core behavior
  # S35
  Scenario: A switch row measures its control height with a larger page font
    Given a labeled switch on a page with an 18px font and 1.6 line height
    When the switch is laid out as a block or as a flex item
    Then the switch host measures exactly the height of its control row
```

### Scenario Family Coverage *(mandatory for UI components, Art. II)*

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S3, S4, S17, S25, S27, S28, S31, S32, S35 | |
| Keyboard path | S5, S6, S20 | |
| Assistive-tech outcome | S7, S8, S9, S29 | |
| Form participation | S10, S11, S12, S13, S18, S21 | |
| Theming | S14, S15, S16, S19, S23, S24, S26, S30, S33, S34, S36 | |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The switch MUST expose a reflected `checked` boolean attribute
  defaulting to off and follow the common boolean attribute rule (S27).
- **FR-002**: Toggling — pointer activation on the control or its slotted
  label, or keyboard activation — MUST flip the state immediately and
  dispatch composed `input` and `change` events, exactly one of each per
  toggle. Both are plain platform-named events carrying no `detail` payload
  (charter event pattern); observers read the new state from the element's
  own `checked` state. These events fire only on user interaction:
  programmatic changes to `checked` (property or attribute) update state
  and presentation without dispatching events (native parity). The native
  click already crosses the shadow boundary; it is never re-emitted.
- **FR-003**: The switch MUST be reachable in the tab order with visible
  focus indication in every theme, and Space MUST toggle the focused switch
  (APG switch pattern).
- **FR-004**: A disabled switch MUST NOT toggle, MUST NOT be reachable in
  the tab order, and MUST expose its unavailable state to assistive
  technology (002 disabled semantics). The disabled switch label retains the
  enabled checkbox label ink in both themes and schemes (spec 043 S16,
  founder decision 2026-12-18).
- **FR-005**: The switch MUST participate in native forms (form-associated
  via ElementInternals, 002 pattern): `name` and `value` attributes; when on
  it contributes `name`/`value` (default value "on", native checkbox parity;
  a custom `value` attribute replaces the default) to the submitted data;
  when off it contributes nothing; form reset restores the reset default —
  captured from the parsed `checked` state when the switch is associated
  with the form, and never updated afterwards by
  user toggles or programmatic `checked` mutations (both reflect to the
  attribute; the default is re-captured only when the switch is associated
  with a form again); a disabled ancestor fieldset or form disables it
  (`formDisabledCallback`).
- **FR-006**: The switch MUST be exposed to assistive technology with switch
  semantics: role switch, accessible name derived from the default-slot
  label, on/off state exposed and updated on every toggle.
- **FR-007**: The label MUST compose through the default slot and be the
  accessible-name source; activating the label toggles the switch.
- **FR-008**: Every visual property (track and thumb color, metrics, radius,
  gap, focus ring, state styling) MUST resolve from `--ki-switch-*`
  component tokens layered over the semantic token layer; zero hardcoded
  visual values. Both shipped themes (onmars, material3) resolve the full
  state matrix.
- **FR-009**: Interaction states (hover, focus-visible, active, disabled)
  MUST be styled exclusively through tokens and CSS states; states are never
  attributes/props.
- **FR-010**: The component MUST expose `track`, `thumb` and `label` parts
  for the customization ladder (tokens first, then parts, then slots).
- **FR-011**: Thumb motion MUST respect `prefers-reduced-motion`: the travel
  animation is suppressed while the state change remains instantaneous.
- **FR-012**: Layout MUST use logical properties only: label order and thumb
  travel follow the document's writing direction in RTL (Art. IV).
- **FR-013**: The pointer target MUST be at least 24×24 px in every theme
  (WCAG 2.2 minimum).
- **FR-014**: The public contract MUST carry agent-readable
  when-to-use/when-NOT-to-use guidance distinguishing the switch (immediate
  effect) from the checkbox (selection for later submission).

## Constitutional Surface *(mandatory)*

- **Public API delta** (Art. IX): new element `ki-switch` (attributes:
  `checked`, `disabled`, `name`, `value`; slot: default (label); parts:
  `track`, `thumb`, `label`; events: composed `input` and `change`;
  component tokens: `--ki-switch-*`). No sub-components. Additive MINOR.
  Catalog and llms.txt regenerate with the new entry.
- **Bundle budget** (Art. IV): single-digit KB gzipped marginal cost; no new
  runtime dependency ("none").
- **Accessibility** (Art. V): APG switch pattern (single-key toggle over the
  002 focus/disabled machinery). Not flagged for the manual APG walkthrough
  per the batch charter (walkthroughs scoped to dialog, tooltip, tabs,
  select's listbox); axe zero violations across state × theme × scheme.
- **Tokens** (Art. VI): new component token family `--ki-switch-*` in the
  component layer, resolving from the semantic layer — structure
  (track/thumb metrics, gap, radius), color per state
  (`{checked|unchecked}` × `{rest|hover|active|disabled}` for
  track/thumb/border) and
  focus ring (`--ki-switch-focus-ring-{color|width|offset}`). Both themes
  get component token files. No semantic-layer delta anticipated; any delta
  surfaced by the contrast gate at implementation will be declared for
  explicit founder sign-off at the merge gate (002 precedent).
- **Catalog/agent legibility** (Art. I): when-to-use — a binary setting
  whose change takes effect immediately (enable notifications, toggle dark
  mode). When NOT to use — a selection collected for later submission (use
  ki-checkbox), mutually exclusive choices (use ki-radio-group), triggering
  an action (use ki-button).
- **Guardrail/security boundary** (Art. VIII): none — no spec rendering,
  declared actions or adapter surface touched.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: a person can toggle the switch via pointer, label activation
  and Space, each attempt producing exactly one state change and one
  state-change report, in 100% of themes and schemes.
- **SC-002**: switching the document theme (onmars ↔ material3) restyles
  every switch state with zero markup or component changes — only the theme
  declaration differs.
- **SC-003**: zero accessibility violations across both states, all
  interaction states, both themes and both schemes in automated auditing.
- **SC-004**: the component's marginal cost stays in single-digit KB
  (gzipped) and within the declared budget gate.
- **SC-005**: keyboard-only operation covers 100% of the behavior available
  to pointer users.
- **SC-006**: form participation matches the native checkbox counterpart in
  100% of the specified cases: on submits `name`/`value`, off submits
  nothing, reset restores the initial state, a disabled fieldset excludes
  the control.

## Assumptions

- No `size` attribute in v1 — **decision left in place, premise refuted
  (2026-07-25)**: it rested on "neither design source is confirmed to scale
  the switch", which still holds for M3 (the size cell remains pending frame
  verification) but is false for MarsUI. The 2026-07-08 sweep that reported
  no switch frame was a false negative caused by the truncated page listing
  (see the Design-source analysis correction): node 10023:1125 ships a
  `Size` axis (`sm`, `md`, `lg`, `mobile`) and `Toggle_label` (node
  10101:3995) a `Size` axis (`sm`, `md`), so the charter condition — `size`
  only where the design sources actually scale the control — is met by
  MarsUI and the Art. VII exclusion no longer follows. The exclusion is NOT
  silently reversed here: re-deriving it against a design extraction of the
  real master is the founder's call. If it is reversed, `size` arrives as an
  additive MINOR.
- No `variant`/`tone` in v1: the switch has no emphasis scale and a single
  accent role in the reference design; the charter allows fewer axes than
  the 002 subset (Art. VII — no speculative props).
- No `required`/constraint validation in v1: a switch always holds a valid
  binary state and applies its effect immediately, so a required constraint
  has no meaning here; additive later only if a real scenario demands it.
- Default submitted value is "on" (native checkbox parity, Art. IV least
  surprise); a `value` attribute overrides it.
- Reset default vs. reflection: the native checkbox keeps `defaultChecked`
  in the `checked` attribute because it never reflects state back to it;
  the charter requires reflection so token-driven CSS can select the
  on/off state, so ki-switch deliberately deviates — the reset default is
  a snapshot of the `checked` attribute taken at form association,
  immutable afterwards (FR-005, S12, S21). Native-checkbox parity (US2,
  SC-006) is therefore scoped to the specified observable outcomes, not to
  `defaultChecked` attribute semantics.
- **#345 glyph visibility (agent's choice, pending founder confirmation)**.
  A transparent color is the no-paint value for each glyph color token. It
  lets a theme hide one state and show another with the same three tokens.
  Both themes default to a visible check when on, no glyph when enabled and
  off, and a muted check or dash when disabled.
- **#345 forced colors (agent's choice, pending founder confirmation)**.
  The user's forced palette keeps the existing glyph visibility and uses
  system colors for the marks it shows.
- **#345 glyph contrast (agent's choice, pending founder confirmation)**.
  The 3:1 check applies to visible glyphs on enabled controls in rest, hover,
  and pressed states across the two themes, two schemes and three token modes.
  Disabled controls use the sweep's inactive-control exemption. Their
  existing muted colors are retained to preserve the visual defaults.
- ki-switch exposes no enum attributes, so the mandatory unknown-value
  fallback scenario (002 S11 pattern) is adapted to boolean-attribute
  robustness (S4): `checked="maybe"` renders on and remains operable.
- The label is required content: the default slot is the accessible-name
  source and usage without it is documented as invalid in the catalog.
- MarsUI verification, corrected 2026-07-25: the `Toggle` component set
  (node 10023:1125) and `Toggle_label` (node 10101:3995) exist on the
  `Toggle` page (node 10102:4096). The 2026-07-08 "full page sweep" that
  recorded "no switch component exists" was a false negative caused by the
  truncated page listing (see the Design-source analysis correction), so
  that finding must not be relied on. The onmars token vocabulary already
  extracted in 001 (surfaces, tone ramps, metrics) remains sufficient to
  theme the abstraction above, but sufficiency is no longer the same claim
  as fidelity: only the `md` anatomy of node 10023:1125 has been read, and a
  design extraction against the master is outstanding.
- Gate 1 approval of this spec endorses an abstraction grounded in the
  per-component M3 inventory note plus the 001 token vocabulary. That
  approval was taken on a MarsUI column recorded as verified (2026-07-08 —
  "no switch component exists in the file"); the correction of 2026-07-25
  shows that reading to be a false negative, so the risk the founder assumed
  at gate 1 was understated: two M3 cells (size, labeling pattern) remain
  unverified AND the MarsUI master (node 10023:1125) is real but largely
  unread. If the M3 frames, or a design extraction against the MarsUI
  master, later contradict a scope decision taken here, the correction
  arrives as an additive change, never a breaking one.

## Amendment (2026-11-29)

An empty default slot contributes no label box or gap. The minimum target token sets the inline floor and defaults to the control footprint width. The control height and regional target minimum govern the block axis.
