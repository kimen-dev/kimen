Feature: Review native component examples on a phone
  The reviewer can find each native view, vary its presentation and record device observations.

  # S1
  Scenario: Open a page for every native component in every appearance
    Given the native component inventory and the available themes
    When the reviewer opens a component page in a theme and scheme
    Then the page displays the component's example states

  # S2
  Scenario: Search for a component by name
    Given the component index shows the complete native inventory
    When the reviewer searches for "icon button"
    Then the index shows ki-icon-button among the matching components
    And unrelated components are hidden

  # S3
  Scenario: Change the presentation used by the examples
    Given a component page is open
    When the reviewer changes an appearance control
    Then the gallery shows the selected setting and uses it for the examples

  # S4
  Scenario: Inspect device verification outcomes
    Given the reviewer is inspecting the ki-button example states
    When the reviewer opens its device checklist
    Then the checklist exposes screen-reader, hardware keyboard and 200 percent text checks
    And checkboxes expose their completion state to assistive technology

  # S5
  Scenario: Record an observation for one component
    Given the device checklist for ki-button has a pending check
    When the reviewer marks the check done
    Then that check remains done when revisiting ki-button during the session
    And other components keep their own completion state

  # S6
  Scenario: Each example state says what it shows
    Given a component page with several example states
    When the reviewer moves to a later state
    Then the page names what sets that state apart, such as its variant and tone
    And the search keyboard and caret follow the selected scheme
    And the search value stays centred in its field
