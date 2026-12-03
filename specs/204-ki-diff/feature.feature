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
