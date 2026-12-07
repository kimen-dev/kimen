# Feature Specification: `ki-notification-center`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
Feature: ki-notification-center groups and filters recent events

  # S1
  Scenario: The bell opens grouped notifications
    Given a feed with Today and Earlier notifications
    When the user opens the bell
    Then both groups are named and their notifications are available

  # S2
  Scenario: The unread filter selects unread items
    Given a feed with a new mention and a read run
    When the user selects Unread by keyboard
    Then only the unread mention remains

  # S3
  Scenario: Mark all read announces the result
    Given the center contains unread notifications
    When the user activates Mark all as read
    Then the live region announces the result and the rows lose unread status

  # S4
  Scenario: Per-item actions report the notification identity
    Given a failed deployment has a Retry action
    When the user activates Retry
    Then the application receives the notification and action identifiers

  # S5
  Scenario: Unread notifications have a distinct accessible name
    Given a new mention is in a closed notification center
    When the user opens the center
    Then assistive technology can identify the named dialog and the mention as unread

  # S6
  Scenario: The panel follows the consumer surface
    Given a notification center with a custom panel background
    When the user opens it
    Then the panel uses that background

  # S7
  Scenario: An external bell returns focus on Escape
    Given an open notification center anchored to a Notifications button
    When the user presses Escape
    Then focus returns to Notifications

  # S8
  Scenario: An authored notification supplies its title
    Given a notification center with a declarative Deployment item
    When the user opens the center
    Then Deployment is available as a notification

  # S9
  Scenario: An open feed follows a replacement bell
    Given the notification center is open from an external bell
    When the app switches to the built-in bell
    Then the panel stays open and the built-in bell reports expanded

  # S10
  Scenario: Initially open notifications preserve page focus
    Given the user is focused on the page search field
    When the notification center renders already open
    Then the Notifications dialog is visible
    And focus stays on the page search field

  # S11
  Scenario: An application can open loaded notifications with entry focus
    Given the Notifications center is loaded and closed
    When the application opens the feed
    Then focus reaches the Notifications dialog

  # S12
  Scenario: An opening notification center reconnects to its new bell
    Given the loaded notification center has a bell in each of two containers
    When the application moves the center to the other container immediately after requesting it open
    Then focus reaches the Notifications dialog once
    And only the bell in the new container reflects the expanded state

  # S13
  Scenario: Opening focus respects early use of a notification filter
    Given the user reaches the All filter as the feed opens
    When the user selects Unread by keyboard
    Then Unread stays selected and holds focus

  # S14
  Scenario: Notification corners nest inside their panel
    Given an onmars notification feed with an actionable row
    When the user opens the feed
    Then the row shows the smaller corner used by items inside floating menus
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S3, S4, S8, S9 |  |
| Keyboard path | S2, S7 |  |
| Assistive-tech outcome | S1, S3, S5, S10, S11, S12, S13 |  |
| Form participation |  | No submitted form value. |
| Theming | S6 |  |

## Derived from

- Trigger and badge derive from `ki-icon-button` and `ki-counter`.
- Panel derives from `ki-popover`.
- Filters derive from `ki-segmented-control`.
- Rows derive from `ki-list-item`, people and system marks from `ki-avatar` and `ki-feature-icon`, and the announcement from `ki-toast`.
- Inline actions and footer derive from `ki-button` and `ki-link`.

## API decisions

Use a property-only `items` array or `ki-notification` children. `heading` is the alert title and `icon-name` names a glyph on declarative children. `group` and `mention` extend the item model for grouping and filtering. `ki-select` reports the row or action identifier, and reports bulk mark-read with the affected IDs. Pending local reads are retained for IDs still present in the feed. A removed item or a confirmed read clears its pending state. Each bulk action updates the live status independently of feed updates. The trigger is optional and its external ID is scoped to the same tree. Row actions are buttons, with application navigation handled by the selection event.

Guarded feeds accept direct `ki-notification` declarations.

## Design derivation

Rows inside the anchored feed take the Menu Item corner and the List Item press. The feed keeps focus rings inset.
