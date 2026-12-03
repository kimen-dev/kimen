# Inspect JSON values

## Derived from

The frame and syntax inks derive from `ki-code-block`. Branch guides derive from `ki-tree-item`. Disclosure and copy controls derive from `ki-icon-button` and `ki-copy-button`.

## API decisions

The property accepts JSON values. The guarded catalog requires `json` to contain a valid serialized JSON value. Authored HTML may use a child JSON script. Branches use nested lists with disclosure buttons. Copy paths use JSON Pointer, and large branches and strings reveal more on demand.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7, S8, S9 | Inspection and component actions. |
| Keyboard path | S2 | Native or inherited keyboard interaction. |
| Assistive-tech outcome | S3 | Named structure and axe. |
| Form participation | N/A | A viewer has no form value to submit, validate or reset. |
| Theming | S4 | The frame responds to a token override. |

```gherkin
Feature: ki-json-viewer inspect JSON values

  # S1
  Scenario: Branches reveal nested values
    Given a response with a folded input object
    When the reader opens input
    Then the input values become visible

  # S2
  Scenario: Keyboard opens a branch
    Given the folded input disclosure is focused
    When the reader presses Space
    Then input opens

  # S3
  Scenario: Disclosures expose their names and state
    Given a JSON result with a folded input object
    When the viewer is read with assistive technology
    Then input is named and announced as collapsed in a nested list

  # S4
  Scenario: A themed viewer changes its surface
    Given a JSON viewer with a custom background
    When the reader views the result
    Then the frame uses the custom background

  # S5
  Scenario: Large collections reveal more on demand
    Given an array containing 120 entries
    When the reader asks to show more
    Then the next entries become visible

  # S6
  Scenario: Copy uses the selected path or value
    Given a JSON member with a slash in its name
    When the reader copies its path
    Then the clipboard receives the escaped JSON Pointer

  # S7
  Scenario: Markup in JSON remains literal
    Given a JSON string containing markup
    When the reader inspects the value
    Then the markup appears as text

  # S8
  Scenario: Invalid serialized input is rejected at the guard
    Given a catalog spec with malformed JSON for the viewer
    When the host validates the spec
    Then the JSON prop is rejected

  # S9
  Scenario: Copy controls for a member have visually distinct icons
    Given a JSON object with a member named "status"
    When the member's copy controls are displayed
    Then "Copy path /status" has a different icon from "Copy value /status"
```
