# ki-conversation-list

## Derived from

Rows derive from `ki-list-item`, the current row from `ki-sidebar-item`, the activity mark from `ki-spinner`, row actions from `ki-menu` and `ki-icon-button`, editing and search from `ki-input`, and the enclosure from `ki-card`. Deletion uses `ki-dialog` with `ki-confirmation`.

## API choices

The application owns the items and the current conversation. Item dates use ISO strings or epoch milliseconds. Use `items` as a JavaScript property or a JSON array in the HTML attribute. Open, rename, delete, pin and new-chat requests use separate events. Date groups follow local calendar days. Guarded actions report the selected conversation’s bounded `id`. Extra menu actions in the example are outside the card API.

A valid `href` on a typed host item gives the row native link activation. Relative paths, queries, fragments and absolute HTTP(S) destinations are supported. JSON items retain the open-button path. Rows without a supported destination keep the open request. The optional `metadata` string is plain text such as a host-formatted date and author. It uses the same supporting text tokens as the group caption and is available as the row description. The options button includes metadata in its accessible name when present, so conversations with the same title can be distinguished.

## Scenario family coverage

| Family | Scenarios | Notes |
| --- | --- | --- |
| Core behavior | S1, S2, S5, S6, S8, S9 | |
| Keyboard path | S3, S5, S8, S10 | |
| Assistive-tech outcome | S4, S8, S9 | |
| Form participation | N/A | This surface does not contribute a value to a form. |
| Theming | S7 | |

## Gherkin

```gherkin
Feature: ki-conversation-list find and manage previous conversations

  # S1
  Scenario: History shows recent and pinned conversations
    Given a pinned conversation and a current conversation updated today
    When the reader opens the history
    Then Pinned and Today contain their respective conversations

  # S2
  Scenario: Search narrows the history
    Given conversations named Release notes and Chart review
    When the reader searches for chart
    Then only Chart review remains

  # S3
  Scenario: Open a conversation by keyboard
    Given the Chart review history control has focus
    When the reader presses Enter
    Then an open request identifies Chart review

  # S4
  Scenario: Expose the current place and named row controls
    Given Release notes is the current conversation
    When the reader explores the history landmark
    Then Release notes is marked current and has a separately named options control

  # S5
  Scenario: Commit a new name in place
    Given the Release notes name is being edited to Release draft
    When the reader presses Enter
    Then a rename request identifies the conversation and the new title

  # S6
  Scenario: Require confirmation before deletion
    Given the Delete action for Release notes has opened confirmation
    When the reader approves the confirmation
    Then one deletion request identifies Release notes

  # S7
  Scenario: Retheme the history surface
    Given a history with an overridden enclosure background
    When the reader views the history
    Then the enclosure uses the assigned background

  # S8
  Scenario: A current conversation with a destination opens as a link
    Given a read-only history whose current conversation has a host-supplied destination
    When the reader activates the focused current link
    Then the destination opens and the row is marked current
    And conversations without destinations still offer an open button

  # S9
  Scenario: A row shows optional metadata with its title
    Given Release notes has metadata "4 Dec · Ada" and Chart review has no metadata
    When the reader views the history
    Then "4 Dec · Ada" appears under Release notes and is available to assistive technology
    And Chart review still shows its title

  # S10
  Scenario: A focused row keeps focus when its destination changes
    Given a focused Release notes row
    When the application adds or removes its destination
    Then keyboard focus stays on the Release notes row
```
