Feature: ki-time-input collects a local time of day
  People can type an exact time or choose a suggested slot.

  # S1
  Scenario: Typing preserves precise minutes
    Given an empty time field in US English with 30-minute suggestions
    When the person types "9:17 AM" and leaves the field
    Then the committed value is "09:17" and the suggestions remain closed

  # S2
  Scenario: Out-of-range input replaces help with an error after blur
    Given the field describes "Europe/Madrid" and accepts "08:00" through "18:00"
    And the person has typed "20:00"
    When the person leaves the field
    Then the configured error is visible in place of the help line

  # S3
  Scenario: The keyboard can select a suggested slot
    Given the person opened the suggestions with Arrow Down and highlighted "09:30" with the arrow keys
    When the person presses Enter
    Then the suggestions close and the field commits "09:30"

  # S4
  Scenario: Escape dismisses suggestions without replacing a draft
    Given the field contains the typed draft "09:17" and its suggestions are open
    When the person presses Escape
    Then the suggestions close and the typed draft remains available

  # S5
  Scenario: Assistive technology can distinguish the current time and focused option
    Given the time field is named "Start time" and its current value is "09:00"
    When the person opens its suggestions with Arrow Down
    Then the named combobox is expanded and controls the "Suggested times" listbox
    And "09:00" is selected and reported as the active option

  # S6
  Scenario: A form submits the canonical time
    Given a form has a field named "start" displaying "9:30 AM"
    When the person submits the form
    Then the form data contains "start" with value "09:30"

  # S7
  Scenario: Reset restores the declared time
    Given the time field default was "09:30" and the person selected "10:00"
    When the person resets the form
    Then the field and form data return to "09:30"

  # S8
  Scenario: The selected slot follows theme tokens
    Given the theme assigns a different background and foreground to selected slots
    When the person opens the suggestions
    Then the selected slot is visibly painted with the assigned colour pair

  # S12
  Scenario: A2UI time-only fields render as TimeInput
    Given A2UI describes a time-only input with value "09:30"
    When the surface is mapped
    Then it contains a labeled time field with canonical value "09:30"

  # S13
  Scenario: The picker button offers suggested slots
    Given a time field suggests "09:30" between "09:00" and "10:00"
    When the person uses Choose time to pick "09:30"
    Then the field commits "09:30" and closes the list

  # S14
  Scenario: A hidden label still names the field
    Given a time field labeled "Start time" with help text "Local office time" whose label is hidden
    When the accessibility tree is queried
    Then it exposes the field named after its label
    And the label is out of view while the help text stays visible

  # S15
  Scenario: A shorthand time becomes the canonical time
    Given an empty time field in Spanish
    When the person types "930" and leaves the field
    Then the committed value is "09:30" and the field shows it as a Spanish time
