# Native control styles

**Branch** `feat/native-control-styles`

Style ordinary HTML using the pattern from spec 172. HTML supplies names, values,
validation, selection, submission and reset on first load. This is a minor
addition to the CSS surface of `@kimen/tokens`.

## Public CSS API

Load the full token sheet or `css/core` and the relevant tag token sheets. Each
opt-in stylesheet has an extensionless export and an identical `.css` export.

| Export under `@kimen/tokens/css/` | Markup | Sizes |
| --- | --- | --- |
| `native-fields` | `input[data-ki-input]` (text-entry types), `textarea[data-ki-textarea]`, `select[data-ki-select]` including `multiple` | `xs`, `sm`, `md`, `lg`, `xl` |
| `native-chip` | `span[data-ki-chip]` for display, `a[href][data-ki-chip]` for navigation, checkbox or radio immediately followed by `label[data-ki-chip="filter"]` for a filter | `sm`, `md` |
| `native-choices` | `label[data-ki-choice="checkbox\|radio\|switch"]` with a direct matching native input, followed by `span[data-ki-indicator][aria-hidden="true"]` and label text | Checkbox `sm`, `md`, `lg`; radio `sm`, `md`; switch `sm`, `md`, `lg`, `xl` |

Set `data-ki-size` on the field, chip, or choice label. Omitted or unrecognized
sizes use medium. Fields and choices inherit theme, color scheme and density.
Chip paint keeps its component's height and interactive chips respect the
region's minimum target. For a switch use `input[type="checkbox"][role="switch"]`.
For a filter, put the input and its immediately following label inside
`span[data-ki-chip-filter]` and associate them through `for` and `id`. The
wrapper keeps the focus target on the chip when the row wraps.
Put native radio group labels directly in a `fieldset` to stack the options
with the registered radio group's gap. Standalone choice labels flow inline.

A field may sit in a `div[data-ki-field]` with a direct `label`, the control,
and optional `data-ki-description` and `data-ki-error` elements. The wrapper
only supplies layout and typography. Associate the label with `for` and link
both messages through the field's `aria-describedby`. Use `aria-invalid="true"`
for an authored error. HTML constraints control submission and highlight a
failed control using the browser's user-invalid state. A reset restores HTML
defaults. An authored error is part of the current document. The error boundary
uses the high-emphasis danger ink and reaches 3:1 on the page and surfaces s0
through s3, rising to at least 4.5:1 in more-contrast mode.

## Derived from

| Source | Reuse and adaptation |
| --- | --- |
| Spec 172 | Optional package subpaths, scoped attributes, native operation and scheme, density and accessibility preferences. |
| 003 Input, 004 Textarea, 005 Select | Reuse field and label tokens. Browser text affordances, multiline sizing, picker and multi-select listbox vary by platform. Application markup supplies messages and selects HTML constraints. |
| 075 Chip | Reuse outline, small and medium sizes, and checked fill and radius. A display chip uses the filled input-chip palette. Links and unchecked filters use the resting outline palette. A filter uses checked state from the real field. |
| 006 Checkbox, 007 Radio group, 008 Switch | Reuse geometry, label, active and disabled palettes, and focus tokens. The HTML input owns activation and submission. CSS draws the decorative marks, including the switch's checked glyph. |

The React Native applicability matrix is outside this contract. The seven
recipes target HTML and reuse the indicated browser component styles.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S12, S13, S14 | |
| Keyboard path | S2, S4, S9 | |
| Assistive-tech outcome | S5, S9, S11 | |
| Form participation | S6, S7, S11, S14 | |
| Theming | S1, S8, S9, S10, S13 | |

## Gherkin scenarios

```gherkin
Feature: Kimen styling for native form controls and chips
  Readers can use ordinary HTML fields and chips as soon as the page loads.

  # S1
  Scenario: Native fields use the appearance of the matching Kimen fields
    Given a text input, textarea, single select and multiple select using the optional styles
    When the page renders each supported field size
    Then each field uses its component's type, corners and control colors
    And the browser provides the editing and selection interface

  # S2
  Scenario: Chips keep their display, link or filter behavior
    Given a display chip, a linked chip and checkbox and radio filters
    When a reader selects a filter or follows the linked chip
    Then the filter appearance follows the native checked state
    And the link navigates to its destination

  # S3
  Scenario: Each choice displays its native state
    Given a labelled checkbox, radio group and switch using the optional styles
    When the reader changes the active choices
    Then the appearance communicates each checked and unchecked state
    And a disabled choice stays unavailable
    And radio options in a fieldset stack with the group spacing

  # S4
  Scenario: Keyboard focus is visible in a narrow form
    Given a 320 pixel wide form with long labels and a row of filters
    When the reader navigates by keyboard
    Then each enabled control is reachable in document order with visible focus
    And the form fits within the viewport
    And wrapped filter chips stay in view when focused at 200 percent zoom

  # S5
  Scenario: Assistive technology reads the native form semantics
    Given labelled controls with descriptions and a field with an associated error
    When assistive technology inspects the form
    Then the controls expose their native roles, names, descriptions and states
    And the invalid field exposes the error as part of its description

  # S6
  Scenario: The browser submits the form with scripts disabled
    Given a script-disabled form with edited values, repeated choices and two submit buttons
    When the reader uses the alternate submit button
    Then only successful controls contribute their current values to the request
    And the alternate button contributes its name and value and selects its destination

  # S7
  Scenario: The browser resets the form with scripts disabled
    Given a script-disabled form whose text, selection and checked states have changed
    When the reader activates its reset button
    Then the original text, selection and checked states are restored

  # S8
  Scenario: The appearance follows theme, scheme and density
    Given opted-in fields, chips and choices in different theme and density regions
    When the page applies the region's theme, scheme and density
    Then text has at least 4.5 to 1 contrast and control boundaries and marks have at least 3 to 1
    And error boundaries reach at least 4.5 to 1 in more contrast
    And touch-sized chip targets retain the registered chip's painted height

  # S9
  Scenario: Forced colors retain boundaries, selection and focus
    Given the form is displayed in a forced color palette
    When the reader interacts with its controls
    Then the system palette keeps the control boundary and focus visible
    And checked choices remain visually distinct from unchecked choices
    And invalid choices show a dashed border in the system palette

  # S10
  Scenario: Cosmetic motion respects the reader's preference
    Given interactive styled controls are displayed with reduced motion requested
    When the reader focuses, presses or selects a control
    Then state feedback appears immediately without a transition

  # S11
  Scenario: Native constraints and an authored error have distinct sources
    Given a required native field and another field with an authored validation error
    When the reader attempts to submit a missing required value
    Then the browser prevents submission and focuses the required field
    And the required field displays its invalid appearance
    And the authored error keeps its invalid appearance and accessible description

  # S12
  Scenario: The styles only apply to opted-in HTML
    Given a form with styled and ordinary controls of the same kinds
    When the optional styles load
    Then the ordinary controls keep their original appearance

  # S13
  Scenario: Choice and field layout follows right-to-left reading order
    Given a styled form in a right-to-left region
    When the page renders its fields, filters and choices
    Then text and choice indicators follow the inline direction
    And the switch thumb moves toward the inline end when checked

  # S14
  Scenario: Styled native inputs retain browser autofill
    Given a script-disabled form with styled fields that request contact autofill
    When the reader accepts autofill for the form
    Then the filled fields keep their control geometry and visible text
    And form submission carries the autofilled values
```
