# Review file changes

## Derived from

The frame, gutter and type derive from `ki-code-block`. Changed lines use status tones derived from `ki-badge`. Layout and decisions use `ki-segmented-control` and `ki-button`.

## API decisions

The input props are `old`, `new` and `patch`. A patch represents one file. Layout switches use the existing segmented control. `ki-accept` and `ki-reject` report the file to the host.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7 | Inspection and component actions. |
| Keyboard path | S2 | Native or inherited keyboard interaction. |
| Assistive-tech outcome | S3 | Named structure and axe. |
| Form participation | N/A | A viewer has no form value to submit, validate or reset. |
| Theming | S4 | The frame responds to a token override. |

```gherkin
Feature: ki-diff review file changes

  # S1
  Scenario: Replacements show both line numbers and signs
    Given an edit replacing line two
    When the reader views the changes
    Then both changed lines show their sign and corresponding line number

  # S2
  Scenario: Keyboard switches the diff layout
    Given the unified layout control is focused
    When the reader presses the key toward Split
    Then the old and new changes appear side by side

  # S3
  Scenario: An edit is named in the change table
    Given a proposed edit to palette.ts
    When the diff is read with assistive technology
    Then the table names the file and exposes added and removed labels

  # S4
  Scenario: A themed diff changes its surface
    Given a diff with a custom background
    When the reader views the changes
    Then the frame uses the custom background

  # S5
  Scenario: Unchanged lines can be revealed
    Given two changed lines separated by an unchanged block
    When the reader reveals the unchanged block
    Then the hidden context becomes visible

  # S6
  Scenario: Accept reports the named file
    Given an actionable change to palette.ts
    When the reader accepts the change
    Then the host receives an acceptance for palette.ts

  # S7
  Scenario: Markup in a patch remains literal
    Given a patch containing markup characters
    When the reader views the changes
    Then the changed source appears as text
```
