# Input and textarea appearances and character limits

Issue #404 extends the [input contract](../003-ki-input/contracts/input-contract.md)
and [textarea contract](../004-ki-textarea/contracts/textarea-contract.md).
Issue #348 is in the branch base at `3f8c864`.

## Scenario Family Coverage

| Family | Status | S-IDs | Justification |
| --- | --- | --- | --- |
| Core behavior | Covered | S1, S2, S8, S9, S10 | Field shape, label position and optional help-row count. |
| Keyboard path | Covered | S3, S8, S9 | Tab focus, visible indicator and native text entry. |
| Assistive-tech outcome | Covered | S4, S8 | Description, polite threshold updates and invalid state. |
| Form participation | Covered | S5, S6, S10 | Too-long textarea edits and minimum-length validation. |
| Theming | Covered | S7 | Onmars filled tint and hairline, plus boundary and focus contrast across themes. |

## Interpretations

- Agent's choice, pending founder confirmation. `ki-input` forwards both
  native length bounds. `ki-textarea` forwards `minlength` and enforces
  `maxlength` through form validity by default. Hosts opt into native editing
  constraints with `maxlength-mode="hard"`. Assigned drafts are preserved
  and checked for excess length in both modes. The limit applies with the
  counter off. Existing `error-text` and `setCustomValidity` still
  override validation copy. A nonblank `maxlength-error-text` supplies the
  author's exact wording in both modes. An omitted or blank override uses
  the localized default.
- A trusted paste uses the limits and replacement selection in force after
  the form or host handles `beforeinput`. If the browser edit exceeds the
  maximum, the field uses the live pre-edit selection to clip the insertion,
  even when the pasted and retained text share a prefix. If the browser
  supplies no usable selection, the field compares the normalized values.
  The caret follows the applied text.
- During input method composition, the browser keeps control of the
  provisional text. The field checks the committed text against the same
  replacement rule when composition ends.
- Agent's choice, pending founder confirmation. The counter appears only with
  a valid maximum and `show-count`. It measures UTF-16 code units of the
  displayed value, matching native length constraints. Lengths outside the
  native nonnegative integer range are treated as unset. An empty optional
  control remains valid with a positive minimum.
- Agent's choice, pending founder confirmation. The separate live region starts
  empty and updates on user edits that enter the at-limit or over-limit state.
  It holds the count announced at that transition until the state changes.
  The visual count always reflects the latest value and stays in the
  description when an error replaces the help text.
- Agent's choice, pending founder confirmation. Both explicit appearances use
  shared input tokens across the two elements. The count uses the semantic
  supporting-text ink so it responds to contrast-more. Material 3 filled fields
  add a thicker focus-coloured indicator, retain the same focus ring as outlined
  fields, and use the extra-small radius for the top corners.

## Gherkin

```gherkin
Feature: Input and textarea appearances and character limits

  # S1
  Scenario: Explicit appearances keep the visible label above the field
    Given an outlined and a filled example of each text field
    When the fields are displayed
    Then all labels are above their fields
    And the outlined fields have a full border and the filled fields follow the theme’s shape

  # S2
  Scenario: The optional count tracks the current value alongside help
    Given a field with help and a maximum length of 30
    When its value becomes "Kimen design"
    Then an enabled count displays "12 / 30" at the end of the help row
    And the count is absent when it is disabled or the maximum is absent

  # S3
  Scenario: Keyboard entry respects the input limit with a visible focus ring
    Given an outlined input with a maximum length of 3
    When the user tabs to it and types "ABCD"
    Then the focus ring is visible and the value is "ABC"

  # S4
  Scenario: Assistive technology receives the count and threshold notifications
    Given a field with help and an enabled count for a maximum length of 3
    When the user types into the field
    Then the accessible description includes the help and current count
    And the live region updates politely on reaching the limit and on first exceeding it

  # S5
  Scenario: A textarea preserves an over-limit edit and blocks form submission
    Given a form with a named textarea that permits 3 characters
    When the user edits its value to "ABCD"
    Then the full value remains editable and the textarea reports a length error
    And the form cannot submit until the value meets its constraints

  # S6
  Scenario: Both fields enforce the minimum length on user edits
    Given a form with a named text field with a minimum length of 3
    When the user types "AB"
    Then the text field reports a minimum length error and the form cannot submit

  # S7
  Scenario: Explicit appearances preserve boundary contrast and focus across themes
    Given outlined and filled text fields under either supported theme
    When a user focuses a field
    Then both appearances retain the same visible focus ring
    And each resting field boundary has at least 3:1 contrast in light and dark
    And onmars filled fields have a neutral tint and the default field's visible hairline on all four sides

  # S8
  Scenario Outline: A hard limit caps typing and pasting
    Given a textarea with a hard maximum of 3 and help "Keep it short"
    When the user enters "ABCD" by <method>
    Then the value is "ABC" and the field is valid
    And the help remains its accessible description

    Examples:
      | method  |
      | typing  |
      | pasting |

  # S9
  Scenario: A hard limit accounts for selected text and UTF-16 length
    Given a textarea with a hard maximum of 3 and "xy" selected in "Axy"
    When the user pastes "😀B"
    Then the value is "A😀" and the field is valid

  # S10
  Scenario: A hard limit preserves an over-limit draft supplied by the application
    Given a named textarea with a hard maximum of 3
    When the application supplies the draft "ABCD"
    Then the full draft remains editable and is reported as too long
```
