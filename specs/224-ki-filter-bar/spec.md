# Filter bar

Use spec 224 for the search, filters and active choices of a data view.

## Public API

- Set `filters` to an array of `{ key, label, options, multiple? }` definitions, with options shaped as `{ value, label }`.
- Set `timeRanges` to an array of `{ value, label }`. Its first choice is the default. Up to five choices appear in a segmented track. Six or more use a select.
- Set `value` to an object with `search`, `timeRange` and an entry per selected menu. The two built-in keys are reserved. Single-choice values are strings and multi-choice values are arrays of strings. The public value and each `ki-filter-change` detail expose the complete current state. Application writes are silent.
- The `filters`, `time-ranges` and `value` attributes accept JSON strings so HTML and guarded specs can describe filter state using string props. JavaScript consumers can use the typed properties. Malformed input and unknown options are ignored. Guarded actions carry the live state as a bounded JSON string in `data.value`.
- Set `results` to the count computed by the application. `results-label` interpolates `{count}`. The search landmark, search field, applied group, range, clear and remove actions have overridable labels. `remove-label` interpolates `{label}`.
- The controls and applied summary wrap within the available width. The first time range represents the unfiltered state, so it has no chip.

The card's icon-only view control becomes a named time range segment group for this lot. A range is a filter, so its selected value participates in the event and applied summary. The JSON attribute forms preserve the typed API and allow guarded specs to initialize it.

## Derived from

| Part | Source |
| --- | --- |
| Surface and separator | `ki-card` surface, edge and corner with a 16px onmars inset |
| Search | `ki-input` sm with its accessible label visually hidden |
| Menu triggers | `ki-button` outline sm with a trailing chevron |
| Floating choices | `ki-menu` checkbox and radio items |
| Applied filters | `ki-chip-group` input with removable `ki-chip` items |
| Time range | `ki-segmented-control` sm for up to five choices and `ki-select` sm for longer lists |
| Clear action | `ki-button` quaternary sm |
| Result count | Body typography and supporting ink |

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S5, S7, S8, S9, S10, S11, S12 | |
| Keyboard path | S2, S4, S5 | |
| Assistive-tech outcome | S3, S4 | |
| Form participation | N/A | The bar edits a live data view and submits no form value. |
| Theming | S6 | |

## Gherkin scenarios

```gherkin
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
```

Quick mode presents filter options as toggle chips, with the same full-state event. The optional actions slot places a host action at the end of the controls. The count remains a polite live status in quick mode (S12).
