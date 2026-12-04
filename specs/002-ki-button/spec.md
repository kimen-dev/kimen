# Feature Specification: ki-button

<!-- KIMEN OVERRIDE of spec-template. Resolved with priority 1 by resolve_template().
     Constitutional basis: .specify/memory/constitution.md Art. II (Specs Before Code).
     Kept in sync with constitutional amendments (no-drift rule). -->

**Feature Branch**: `feat/ki-button` (spec `002-ki-button`)

**Created**: 2026-07-06

**Status**: Draft

**Input**: User description: "First real Kimen component: a `<ki-button>` web
component whose API abstracts the common patterns of two design systems
analyzed in Figma — MarsUI (onmars, default theme) and the Material 3 Design
Kit (material3, reference theme) — so any future theme maps through tokens
alone, without touching the component. Founder decisions recorded during
specify: emphasis scale is five semantic levels (primary, secondary, tertiary,
quaternary, ghost); the semantic-intent axis (tone: neutral, success, danger)
IS in scope for 002."

**Constitution check**: this spec is not approvable until the Gherkin section
below is complete. Behavior enters the system exactly once, here (Art. II).

## Design-source analysis (Figma)

The API below is the union of patterns found in both reference designs, so
that neither theme lacks expressive power (and future themes inherit the same
guarantee). The variant column records the original extraction. The #344
amendment below defines the current hierarchy:

| Pattern | MarsUI (onmars) | Material 3 (material3) | Abstraction in ki-button |
|---|---|---|---|
| Visual emphasis | 8 types (primary, primary_light, primary_flat, secondary, tertiary, quaternary, neutral, flat) | 5 colors (filled, tonal, elevated, outlined, text) | `variant`: 5 semantic levels; themes resolve appearance via component tokens. MarsUI sub-styles (light/flat) are token-layer decisions inside a level |
| Semantic intent | Separate full matrices: default, success, danger | Color roles incl. error | `tone`: neutral / success / danger, orthogonal to `variant`, token-resolved |
| Size | xs 24 / sm 32 / md 40 / lg 48 / xl 56 px | XSmall 32 / Small 40 / Medium 56 / Large 96 / XLarge 136 dp | `size`: xs–xl, 1:1 in both; heights are per-theme component tokens |
| Interaction states | default, hover, focus, disabled | enabled, hovered, focused, pressed, disabled | CSS states (hover, focus-visible, active, disabled), never props; all token-styled |
| Content anatomy | avatar/media + leading icon + primary label + secondary label + trailing icon | leading icon + label | default slot (label) + `start` / `end` slots. Secondary label and media compose inside slots; dedicated slots can arrive later as additive MINOR |
| Shape | Fixed radius per size | Round / Square variant axis | Radius is a component token per size; shape is a theme decision, NOT a prop |
| Toggle (selected) | — | Toggle button variants | Out of scope for 002 (future feature) |
| Icon-only | Separate `Icon_button` set | Separate "Icon buttons" component | Out of scope for 002 (future `ki-icon-button`) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Trigger an action (Priority: P1)

A person using an application built with Kimen activates a button — with a
pointer, a keyboard, or assistive technology — and the associated action runs
exactly once. A disabled button is skipped and clearly unavailable.

**Why this priority**: activation parity with the native button is the entire
reason the component exists; everything else layers on top of it.

**Independent Test**: render one button with a label, activate it through
each input modality, observe exactly one activation per attempt; disable it
and observe none.

**Acceptance Scenarios**:

1. **Given** a button labeled "Save", **When** the user clicks it, **Then**
   the page observes exactly one activation.
2. **Given** a disabled button, **When** the user attempts to activate it,
   **Then** no activation is observed and focus never lands on it.

---

### User Story 2 - Participate in a form (Priority: P2)

A person filling in a form uses the button to submit or reset it, exactly as
a native button would, without the application wiring any extra code.

**Why this priority**: ki-button is Kimen's first form-associated component
and establishes the ElementInternals pattern every later form control follows.

**Independent Test**: place the button inside a native form; a submit-type
button submits it (contributing its name/value), a button-type button does
not, a reset-type button restores field defaults.

**Acceptance Scenarios**:

1. **Given** a form with a filled text field and a submit button, **When**
   the user activates the button, **Then** the form submits with the field's
   data.
2. **Given** a form with a button of type "button", **When** the user
   activates it, **Then** the form does not submit.

---

### User Story 3 - Re-theme without touching markup (Priority: P2)

A brand owner switches the document theme (onmars → material3, or a future
theme) and every button — all variants, tones and sizes — restyles from the
token layer alone. No markup change, no component change.

**Why this priority**: one-step re-theming is Kimen's visible differentiator,
proven in CI since 001; ki-button is the first component that must honor it.

**Independent Test**: render the variant × tone × size matrix under onmars,
declare the material3 theme, assert every button resolves its appearance from
theme tokens; repeat for the forced dark scheme.

**Acceptance Scenarios**:

1. **Given** the material3 stylesheet and theme declaration, **When** the
   page renders, **Then** buttons take material3 appearance with unchanged
   markup.
2. **Given** the onmars theme with a forced dark scheme, **When** the page
   renders, **Then** buttons use the dark token values.

---

### User Story 4 - An agent picks the right button (Priority: P3)

A GenUI agent reading only the generated contract (docs, catalog metadata)
chooses a variant/tone/size by meaning — "primary means the single main
action" — and produces valid usage on the first try. Malformed values do not
break rendering.

**Why this priority**: agent legibility is a deliverable (Art. I), but it
builds on the human-facing behavior above.

**Independent Test**: feed the generated contract to the documented
when-to-use rules; render a button with unknown variant/tone/size values and
observe default rendering.

**Acceptance Scenarios**:

1. **Given** a button with an unrecognized variant value, **When** the page
   renders, **Then** the button renders as the default variant.

### Edge Cases

- Unknown `variant`, `tone` or `size` values fall back to the documented
  defaults (agent-generated markup is not trusted to be valid).
- A button with no slotted label still meets the minimum pointer-target size;
  icon-only usage is documented as when-NOT-to-use (future `ki-icon-button`).
- `xs` size (24px in onmars) sits exactly at the WCAG 2.2 minimum pointer
  target (24×24); no theme may go below it.
- Disabled state applied while the button has focus: focus moves on, no
  activation fires afterwards.
- RTL documents: `start`/`end` slots and paddings follow writing direction
  (logical properties only, Art. IV).
- A theme that omits a component token must still render: component tokens
  resolve through the semantic layer cascade (missing theme stylesheet falls
  back to onmars, per the 001 contract).

## Amendment A1: a 12px floor for the extra-small label *(decided 2026-11-19)*

Issue #321. The extra-small label resolved to `caption-1`, 10px in every
brand mode, as the Figma `Button` master (8003:300) draws it. WCAG sets no
minimum font size, but 10px text is hard to read for many people and is
below what most platforms treat as a floor for informative text.

- **Decision**: `--ki-button-xs-font-size` and `--ki-button-xs-line-height`
  resolve to `caption-2` (12px; label-medium in material3), which still fits
  the 24px extra-small button. This deliberately departs from the Figma
  master; the design source should follow.
- **Decision**: the initials of the `xxs` and `xs` avatars and the "+N"
  counter of the `xxs` and `xs` avatar groups keep `caption-1` (10px), as
  Figma draws them. They are not the accessible name (each avatar carries a
  `label`, the group its own count), and they are short codes inside 20px and
  24px circles rather than text to read.
- **FR-A1-001**: an extra-small button's label MUST render at 12px or more in
  every shipped theme (S15).

## Amendment: four button roles (#344)

Use `primary` for the filled main action, `secondary` for an outlined
surface action, `quaternary` for a neutral text action, and `ghost` for an
accent text action. The catalog also offers the outline variant added by #376.

The button still accepts `tertiary` in existing markup and code. It
shares the secondary role's tokens by default, with a development-only
warning recommending `secondary`. Material 3 retains its existing
tertiary appearance through theme-specific token values.

Agent's choice, pending founder confirmation: keep a dedicated tertiary
hover overlay token. It uses the secondary wash by default and is
transparent in Material 3.

Agent's choice, pending founder confirmation: keep `quaternary` in this
release. Whether to rename it to `text` remains open for the next major.

## Amendment: persistent toggle selection (#376)

The optional `toggle` mode reflects `selected` and exposes `aria-pressed`
on the native control. Activation emits `ki-change` with the new state.
The `outline` variant is available to both momentary and toggle buttons.
A toggle activation leaves its form untouched. See the [toggle contract](../094-toggle-icon-button/spec.md) for both states.

## Amendment: link mode and content alignment (integrator feedback 0.1.3)

A nonblank `href` renders the internal control as a native link with the
same `button` part, so variants, sizes, tokens and `::part(button)` style it
like the button. `target`, `rel` and `download` pass to it, and
`target="_blank"` without `rel` gets `rel="noreferrer noopener"`. Enter
follows it and Space does not. It never submits or resets a form; `type`,
`name`, `value`, `toggle` and dialog commands do nothing while `href` is
set. Disabled, it renders no `href`, takes `role="link"` and
`aria-disabled="true"` and, like the disabled native button, leaves the Tab
order. `--ki-button-justify-content` and `--ki-button-text-align`, `center`
in every theme, replace the literal centring of the content.

## Gherkin Scenarios *(mandatory, Art. II)*

```gherkin
Feature: Button
  A button lets a person trigger an action or operate a form with full
  input-modality parity, and lets any brand restyle it through tokens alone.

  # Family: core behavior
  # S1
  Scenario: Activating the button runs its action exactly once
    Given a button labeled "Save" on a page that counts activations
    When the user clicks the button
    Then the page observes exactly one activation

  # S2
  Scenario: A disabled button does not act
    Given a disabled button labeled "Save"
    When the user attempts to activate it
    Then no activation is observed

  # S11
  Scenario: Unknown appearance values fall back to defaults
    Given a button declared with an unrecognized variant value
    When the page renders
    Then the button renders with the default variant appearance

  # Family: keyboard path
  # S3
  Scenario: The keyboard reaches the button with visible focus
    Given a page whose first interactive element is a button
    When the user presses Tab
    Then the button is focused and its focus indication is visible

  # S4
  Scenario: The keyboard activates the focused button
    Given a focused button labeled "Save"
    When the user activates it from the keyboard
    Then the page observes exactly one activation

  # Family: assistive-tech outcome
  # S5
  Scenario: The button is exposed as a named button
    Given a button labeled "Save"
    When the accessibility tree is queried
    Then it exposes a button whose accessible name is "Save"

  # S6
  Scenario: The disabled state is exposed to assistive technology
    Given a disabled button labeled "Save"
    When the accessibility tree is queried
    Then the button is exposed as unavailable

  # S14
  Scenario: An accessible description on the host reaches the focusable button
    Given a button whose host carries an accessible description, such as one
      supplied by a wrapping tooltip
    When the accessibility tree is queried
    Then the description is present on the internal button that receives focus,
      and it tracks later changes to and removal of the host description

  # Family: form participation

  # S40
  Scenario: A disclosure button exposes the visible state and controls its panel
    Given a focused disclosure button controlling a separate collapsed details panel
    When the person activates the disclosure with Enter or Space
    Then the details panel toggles visibility and the focused button exposes its expanded state
    And the relationship follows the panel if the application replaces or removes it
    And the application can remove the expanded state when the action stops being a disclosure

  # S7
  Scenario: A submit button submits its form with the form data
    Given a form holding a named text field with a value and a submit button
    When the user activates the button
    Then the form submits carrying the field's name and value

  # S8
  Scenario: A button of type button never submits its form
    Given a form containing a button of type "button"
    When the user activates the button
    Then the form does not submit

  # S12
  Scenario: A reset button restores the form's defaults
    Given a form whose text field has been edited away from its default
    When the user activates a button of type "reset"
    Then the field returns to its default value

  # Family: theming
  # S9
  Scenario: A second theme restyles the button through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the button's appearance resolves from material3 token values

  # S10
  Scenario: The button honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the button's appearance resolves from the dark token values

  # S13
  Scenario: Button content follows the document's writing direction
    Given a right-to-left document with icons in the start and end slots
    When the page renders
    Then the start content leads and the end content trails the label

  # S15
  Scenario Outline: An extra-small button's label is at least 12 pixels
    Given a <theme> page with an extra-small button labeled "Undo"
    When the page renders
    Then the label measures at least 12 CSS pixels

    Examples:
      | theme     |
      | onmars    |
      | material3 |

  # Family: theming (appended)
  # S16
  Scenario: Tertiary shares the secondary appearance in onmars
    Given an onmars page with secondary and tertiary buttons labeled "Save"
    When the page renders
    Then the tertiary button has the same appearance as the secondary button

  # Family: core behavior (appended)
  # S17
  Scenario: The deprecated variant warns in development
    Given a development build with a button labeled "Save"
    When the button uses the tertiary variant
    Then the developer sees a deprecation warning recommending secondary

  # S18
  Scenario: The catalog offers the current variants
    Given an agent choosing a button variant
    When the agent reads the catalog schema
    Then the available variants are primary, secondary, quaternary, ghost and outline

  # S19
  Scenario: A button can retain selection
    Given an unselected button in toggle mode
    When the person activates it
    Then the button becomes selected and reports the new pressed state
    And the button emits a change carrying the new state

  # Family: core behavior (appended)
  # S20
  Scenario: A button with a destination is a link to it
    Given a primary button labeled "Get started" with the destination "/start"
    When the page renders
    Then the button is a link whose destination is "/start"

  # S21
  Scenario: A disabled button link goes nowhere
    Given a disabled button labeled "Get started" with a destination
    When the user attempts to activate it
    Then no navigation and no activation are observed

  # Family: keyboard path (appended)
  # S22
  Scenario: Enter follows a focused button link
    Given a focused button link labeled "Get started" to "#start"
    When the user presses Enter
    Then the browser follows the link to "#start"

  # Family: assistive-tech outcome (appended)
  # S23
  Scenario: A button link is exposed as a named link
    Given a button labeled "Get started" with a destination
    When the accessibility tree is queried
    Then it exposes a link whose accessible name is "Get started"

  # Family: form participation (appended)
  # S24
  Scenario: A button link never submits its form
    Given a form containing a submit button labeled "Get started" with a destination
    When the user activates the button
    Then the form does not submit

  # Family: theming (appended)
  # S25
  Scenario: The button tokens restyle a button link
    Given a primary button and a primary button link under the same reassigned tokens
    When the page renders
    Then the link has the same appearance as the button

  # S26
  Scenario: The alignment tokens alone left-align a button's content
    Given a wide button with a two-line label
    And the button content and text alignment tokens set to "start"
    When the page renders
    Then both label lines start at the button's inline-start padding

  # Family: core behavior (appended)
  # S27
  Scenario: An outline action responds to hover
    Given an enabled outline action rendered as a button or link
    When the pointer rests over the action
    Then the outline action changes its surface

  # S28
  Scenario: Every unselected toggle button responds to hover
    Given an unselected toggle button in any variant
    When the pointer rests over the toggle
    Then the toggle changes its surface

  # S29
  Scenario: A selected toggle button keeps its surface on hover
    Given a selected toggle button in any variant
    When the pointer rests over the toggle
    Then the toggle keeps its selection surface

  # Family: theming (appended)
  # S30
  Scenario: Tokens recolor the hovered outline action
    Given an outline action with reassigned hover background, foreground and border tokens
    When the pointer rests over the action
    Then the surface, text and outline use the reassigned colors

  # S31
  Scenario: A token recolors the selected outline border
    Given a selected outline toggle button with a reassigned selected border token
    When the page renders
    Then the selected outline uses the reassigned color

  # S32
  Scenario: A token recolors the unselected toggle hover wash
    Given an unselected filled or quiet toggle button with a reassigned hover overlay token
    When the pointer rests over the toggle
    Then the toggle shows the reassigned wash

  # S33
  Scenario: The button icon-size token sizes the glyph
    Given a button of any size with ki-icon elements in both icon slots
    When the page renders
    Then both glyphs match the default icon-size token

  # S34
  Scenario: The button icon-size token alone resizes the glyph
    Given a button with a reassigned icon-size token and an explicit ki-icon size in both slots
    When the page renders
    Then both glyphs match the reassigned button icon-size token

  # S35
  Scenario: An inline-size token fills the grid cell in both action modes
    Given a toggle choice and a button link in separate grid cells with the inline-size token set to "100%"
    When the page renders
    Then each button host and control fill its cell

  # Family: theming
  # S36
  Scenario: The pressed palette follows variant and tone tokens
    Given a button with custom active fill, ink, border and shadow tokens
    When the user holds the button down
    Then the button shows its themed pressed palette

  # S37
  Scenario: A disabled button uses its own tone palette
    Given a disabled button with a custom tone-specific disabled palette
    When the page renders
    Then the button shows the disabled fill, ink and border for its tone

  # Family: core behavior
  # S38
  Scenario: A compact button measures its control height with a larger page font
    Given an extra-small button on a page with an 18px font and 1.6 line height
    When the button is laid out as a block or as a flex item
    Then the button host measures exactly the height of its visible control

  # S39
  Scenario: A controlled toggle waits for the accepted press state
    Given an unpressed controlled toggle button inside a form
    When the person retries pressing it after the first request was rejected
    Then it stays unpressed until the application selects it
    And both attempts report a proposal without emitting change or submitting the form
```

### Scenario Family Coverage *(mandatory for UI components, Art. II)*

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S11, S17, S18, S19, S20, S21, S27, S28, S29, S38, S39 | |
| Keyboard path | S3, S4, S22, S39, S40 | |
| Assistive-tech outcome | S5, S6, S14, S23, S39, S40 | |
| Form participation | S7, S8, S12, S24, S39 | |
| Theming | S9, S10, S13, S15, S16, S25, S26, S30, S31, S32, S33, S34, S35, S36, S37 | |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The button MUST expose a `variant` attribute defaulting
  to `secondary`. The current variants are `primary`, `secondary`,
  `quaternary`, `ghost` and `outline`. The component MUST still accept the deprecated
  `tertiary` value as described in the #344 amendment.
- **FR-002**: The button MUST expose a `tone` attribute with values
  `neutral` (default), `success`, `danger`, orthogonal to `variant`.
- **FR-003**: The button MUST expose a `size` attribute with values `xs`,
  `sm`, `md` (default), `lg`, `xl`.
- **FR-004**: Activation MUST behave with native-button parity: pointer
  click, Enter and Space each produce exactly one activation; activation is
  observable to the page as a standard click.
- **FR-005**: A disabled button MUST NOT activate, MUST NOT be reachable in
  the tab order, and MUST expose its unavailable state to assistive
  technology.
- **FR-006**: The button MUST participate in native forms (form-associated):
  a `type` attribute accepts `submit` (default, native parity), `reset` and
  `button`; submit buttons contribute their `name`/`value` to the submitted
  data; reset buttons restore field defaults; `button` type never submits.
- **FR-007**: Content MUST compose through slots: default slot for the
  label, `start` and `end` slots for icons or media. The accessible name
  derives from the slotted label content.
- **FR-008**: Every visual property (color, radius, spacing, typography,
  elevation, state styling) MUST resolve from `--ki-button-*` component
  tokens layered over the semantic token layer; zero hardcoded visual
  values. Shape/radius is a token, never an attribute.
- **FR-009**: Interaction states (hover, focus-visible, active, disabled)
  MUST be styled exclusively through tokens and CSS states; states are never
  attributes/props. A momentary press MUST use the active palette for its
  variant and tone with pointer, keyboard and touch. A variant's pressed
  wash, where present, replaces the hover wash (issue #71). A keyboard
  press retains its visible focus outline.
- **FR-010**: Unrecognized `variant`, `tone`, `size` or `type` values MUST
  fall back to their documented defaults without breaking rendering.
- **FR-011**: Focus MUST be clearly visible in every theme; the pointer
  target MUST be at least 24×24 px in every size and theme.
- **FR-012**: The component MUST expose `button` and `label` parts for the
  customization ladder (tokens first, then parts, then slots).
- **FR-013**: The public contract MUST carry agent-readable
  when-to-use/when-NOT-to-use guidance (icon-only usage is documented as
  when-NOT-to-use, pointing to the future icon-button component).
- **FR-014**: The factory smoke component (`ki-hello`) MUST be removed in
  this feature, as scheduled by the roadmap ("deleted when the first real
  component lands").
- **FR-015**: An `aria-description` supplied on the host MUST reach the
  internal native button that receives focus, MUST track later value changes,
  and MUST be removed internally when the host description is removed.

## Constitutional Surface *(mandatory)*

- **Public API delta** (Art. IX): new element `ki-button` (attributes:
  `variant`, `tone`, `size`, `type`, `name`, `value`, `disabled`; slots:
  default, `start`, `end`; parts: `button`, `label`; component tokens:
  `--ki-button-*`). Removes the pre-release smoke element `ki-hello`
  (pre-1.0, no deprecation cycle required). Catalog and llms.txt regenerate
  with the new entry.
- **Bundle budget** (Art. IV): single-digit KB gzipped marginal cost; no new
  runtime dependency ("none").
- **Accessibility** (Art. V): APG button pattern; first interaction pattern
  in the repo → manual APG walkthrough documented in the PR. axe zero
  violations across variant × tone × size × state.
- **Tokens** (Art. VI): introduces the component token layer
  (`--ki-button-*`, including `border-width` and the focus ring) resolving
  from the semantic layer; both shipped themes (onmars, material3) must
  resolve the full matrix. DECLARED SEMANTIC-LAYER DELTAS (implementation
  finding: WCAG 1.4.3 arithmetic over the built CSS, enforced by the
  extended contrast gate that now sweeps every interactive button cell in
  all four theme × scheme contexts): (a) `surface/text.{success,danger}-high-em`
  darken 600→700 in onmars light; (b) onmars dark keeps white on-colors and
  raises the high-em fills to steps that carry white (brand.500,
  success/danger.700), with hover at brand.600 / success.800 / danger.800;
  (c) new semantic tokens `text.primary-on-danger` and
  `surface.{primary,success,danger}-high-em-hover` in both schemes;
  (d) material3 dark gains the success container ramp and dark on-colors
  (`primary-on-danger` #601410, `primary-on-success` success.950) mirroring
  its existing danger pattern. These change 001-shipped visual values and
  require explicit founder sign-off at the merge gate.
- **Catalog/agent legibility** (Art. I): when-to-use — the single or
  supporting action a person triggers in a view, hierarchy expressed by
  `variant`, destructive/confirming intent by `tone`. When NOT to use —
  navigation (use a link), icon-only actions (future icon-button), toggling
  state (future toggle component).
- **Guardrail/security boundary** (Art. VIII): none — no spec rendering,
  declared actions or adapter surface touched.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: a person can trigger the button's action via pointer, Enter
  and Space, each attempt producing exactly one activation, in 100% of
  variants, tones and sizes.
- **SC-002**: switching the document theme (onmars ↔ material3) restyles
  every button in the variant × tone × size matrix with zero markup or
  component changes — only the theme declaration differs.
- **SC-003**: zero accessibility violations across the full matrix and all
  interaction states in automated auditing, and a documented manual
  walkthrough of the button pattern.
- **SC-004**: the component's marginal cost stays in single-digit KB
  (gzipped) and within the declared budget gate.
- **SC-005**: keyboard-only operation covers 100% of the behavior available
  to pointer users.
- **SC-006**: a host accessible description is exposed on the focus target and
  stays synchronized across setting, updating and removing the description.

## Assumptions

- Default `variant` is `secondary`: a bare `<ki-button>` must not claim
  primary emphasis; agents state the main action explicitly.
- Default `type` is `submit` for native-button parity (Art. IV, least
  surprise); catalog guidance tells agents to set `type="button"` for
  non-submit actions.
- Disabled follows native semantics (not focusable). The
  focusable-when-disabled pattern is a possible future enhancement and out
  of scope here.
- MarsUI's secondary label and avatar/media compose inside the existing
  slots (styled span in the default slot; media in `start`); dedicated slots
  would be additive MINOR changes later.
- Shape (M3 Round/Square) is expressed by radius tokens per size in the
  theme layer; no shape attribute exists.
- Toggle/selected behavior (M3) and icon-only buttons (both kits) are
  separate future features; excluding them here is a scope decision, not an
  omission.
- A loading state appears in neither reference design and is excluded
  (Art. VII — no speculative props).
- MarsUI's kit shows no pressed visual; `:active` styling still exists and
  each theme decides its visibility through tokens.
