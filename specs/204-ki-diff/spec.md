# Review file changes

## Derived from

The frame, gutter and type derive from `ki-code-block`. Changed lines use status tones derived from `ki-badge`. Layout and decisions use `ki-segmented-control` and `ki-button`.

## API decisions

The input props are `old`, `new` and `patch`. A patch represents one file and its hunks must have ordered, nonoverlapping ranges on both sides. Large comparisons preserve interior matches within a work budget. The viewer pages rows and labels any unresolved range. Acceptance is available for resolved changes. Layout switches use the existing segmented control. `ki-accept` and `ki-reject` report the file to the host.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7, S8, S9, S10, S11 | Inspection and component actions. |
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

  # S8
  Scenario: A large comparison preserves matches and pages its rows
    Given a large comparison with changes at both ends of a long unchanged block
    When the reader reveals the unchanged block
    Then the viewer shows a limited page of unchanged lines and offers the next page

  # S9
  Scenario: Unresolved comparisons cannot be accepted
    Given an actionable comparison that exceeds the work budget
    When the reader views the changes
    Then the unresolved range is shown and acceptance is disabled

  # S10
  Scenario: Invalid patches cannot be accepted
    Given an actionable patch with overlapping hunks
    When the reader views the changes
    Then the patch is reported as invalid and acceptance is disabled

  # S11
  Scenario: Line numbers stay close to the code when the diff widens
    Given a diff with short lines in unified or split view
    When more horizontal space becomes available
    Then the line-number columns stay only wide enough to fit their digits
    And the code columns take the additional space
```
