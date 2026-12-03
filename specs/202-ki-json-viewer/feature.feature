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
