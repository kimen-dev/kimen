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
