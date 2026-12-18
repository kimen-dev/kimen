# States and Settings patterns

### Derived from

States uses `ki-empty-state` for announcement, icon and copy, `ki-button` for recovery and `ki-copy-button` for the diagnostic ID. A separate page title is supplied at the root and is optional (only used when provided) in a nested state.

Settings uses a named native navigation region and grouped `ki-button` controls, `ki-card` for groups of fields, `ki-input`, `ki-select` with `ki-option` and `ki-switch` for fields, and a guarded `ki-dialog` containing `ki-confirmation` for destructive actions. Navigation is an action with a group key. A host supplies the chosen group's fields on the next render. Small screens display the menu or the group with a Back action, as selected by the host. Card fields are inline and closed over the supported field types. Text fields optionally carry `custom-error`, a host validation message passed to the input. States accepts an optional integer `headingLevel` from 2 to 6, overriding the default status heading level. Save uses the guarded collector and passes only valid fields in its own card. The confirm action can only fire from approval.

| Family | Scenarios |
| --- | --- |
| Core behavior | S1, S5, S7 |
| Keyboard path | S3 |
| Assistive-tech outcome | S4, S8 |
| Form participation | S2, S7 (per-card guarded collection and validation) |
| Theming | S6 |

Settings navigation uses the current tint from `ki-sidebar-item` and the
native action semantics and focus states of `ki-button`. The current destination uses a tinted navigation row with a single dividing hairline at the end of the sidebar. Switch labels and supporting text lead their row, with the control at the trailing edge. The unpadded page shell sets
the layout breakpoint for both wide and narrow Settings views.

## Behavior contract

```gherkin
Feature: States and Settings patterns
  # S1
  Scenario: States explains why content is unavailable
    Given first use, no results, no access and error pattern data
    When the host expands each state
    Then each state has a suitable message and next action
    And the error state offers its exact error identifier for copying

  # S2
  Scenario: Settings saves one card at a time
    Given Settings with a workspace card and a notifications card
    When the person saves the workspace card
    Then the action reports only the workspace fields

  # S3
  Scenario: The danger action requires a separate decision
    Given a Settings group with a danger zone
    When the person opens the confirmation by keyboard
    Then the destructive action has not fired
    And Cancel closes the dialog and reports the denial
    And focus returns to the trigger so the person can reopen it

  # S4
  Scenario: States and Settings expose an accessible page outline
    Given a complete States page and a complete Settings page
    When the host renders each page
    Then each has one page heading and a main landmark
    And the current Settings button exposes its current state and a visible marker

  # S5
  Scenario: Settings opens the selected group on small screens
    Given a narrow Settings surface showing the group list
    When the person chooses a group
    Then the selection reports the requested group
    And the returned group view shows its cards and focuses the group heading
    And Back returns focus to the selected destination

  # S6
  Scenario: State and settings pages follow the surface color
    Given a custom base surface color
    When the host renders either page
    Then the page takes the custom base surface color

  # S7
  Scenario: A host reports an invalid workspace name
    Given a workspace card with a host validation message on Name
    When the person tries to save the card
    Then the message is exposed and the invalid field receives focus
    And the save action does not fire

  # S8
  Scenario: An embedded state follows the host heading
    Given a host section headed Team searches at level two
    When the host embeds No results with headingLevel 3 and no page title
    Then the state has one level three heading and announces its status
```
