Feature: ki-filter-bar edits filters for a data view
  Users can search, combine selections, and remove applied filters.

  # S1
  Scenario: A menu choice reports all applied filters
    Given the bar already filters runs by "Ana"
    When the user selects "Failed" in the status menu
    Then the bar reports both the owner and status in one change
    And both choices appear in the applied summary

  # S2
  Scenario: The keyboard edits a time range
    Given the "Any time" segment has focus
    When the user presses the next segment key
    Then the bar reports the new time range
    And the focused segment is selected

  # S3
  Scenario: The data view can announce an updated result count
    Given the bar has a search landmark named "Filter runs"
    When the data view reports 24 matches
    Then the results status is "24 results"
    And assistive technology can announce the count politely

  # S4
  Scenario: Removing a filter leaves a usable focus stop
    Given two applied filter chips and the first remove action has focus
    When the user activates that action
    Then the removed choice is no longer applied
    And the next chip's remove action has focus

  # S5
  Scenario: Clearing returns to the unfiltered view
    Given a search query, a menu choice and a non-default time range
    When the user clears all filters
    Then the bar reports the empty query and default range with no menu choices
    And focus returns to search

  # S6
  Scenario: The filter bar follows the card surface
    Given the bar has a customized card surface
    When the user views the filter bar
    Then it uses the customized surface

  # S7
  Scenario: Narrow layouts keep every control available
    Given a bar with search, several menus, twelve time ranges and applied filters
    When the surrounding column becomes narrow
    Then the controls wrap within the column
    And the user can still open each filter menu and choose any time range

  # S8
  Scenario: Search edits report the whole filter state
    Given a data view already filtered to "Failed"
    When the user types a search query
    Then the bar reports the query and the existing status together

  # S9
  Scenario: Multi-select filters remove individual options
    Given a status filter with "Failed" and "Succeeded" selected
    When the user removes "Failed"
    Then "Succeeded" remains applied
    And the menu shows only that choice checked

  # S10
  Scenario: Application updates resolve against the latest filter choices
    Given a data view with a filter bar
    When the application updates its filter choices and selections
    Then the bar exposes the same resolved selections to the application and the user
    And the bar emits no user change event

  # S11
  Scenario: A bound filter change reports bounded state
    Given a guarded filter bar bound to refresh the results
    When the user changes a filter
    Then the action reports the complete bounded filter state as JSON

  # S12
  Scenario: Quick filter chips toggle choices directly
    Given a quick filter bar with Failed selected
    When the person selects Succeeded
    Then both choices are pressed and the change includes both values
