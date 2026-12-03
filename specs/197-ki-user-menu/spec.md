# Feature Specification: `ki-user-menu`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
Feature: ki-user-menu opens account actions and scheme choices

  # S1
  Scenario: The avatar opens the account menu
    Given Mars has an email and a workspace
    When the user opens the avatar menu
    Then the panel presents the identity, workspace and Sign out last

  # S2
  Scenario: The workspace action reports its selection
    Given an open account menu for Acme Studio
    When the user activates Acme Studio
    Then the application receives the workspace selection

  # S3
  Scenario: The theme choice exposes its checked state
    Given the menu offers Light, Dark and System with System selected
    When the user chooses Dark
    Then the named theme group exposes Dark as checked and reports the selection

  # S4
  Scenario: The account menu returns focus on Escape
    Given a keyboard-opened account menu with Settings focused
    When the user presses Escape
    Then the avatar button receives focus and reports collapsed

  # S5
  Scenario: The account panel follows the consumer surface
    Given an account menu with a custom panel background
    When the user opens it
    Then the panel uses that background

  # S6
  Scenario: Sign out reports the final action
    Given an open account menu with its last action focused
    When the user activates Sign out by keyboard
    Then the application receives the sign-out selection

  # S7
  Scenario: An account action is a plain menu item
    Given the account menu contains Settings and an authored checkable action
    When the user opens the account menu
    Then Settings appears and the checkable action is omitted

  # S8
  Scenario: An initially open account menu preserves page focus
    Given the user is focused on the page search field
    When the account menu renders already open
    Then the Account menu is visible
    And focus stays on the page search field

  # S9
  Scenario: An application can open a loaded account menu with entry focus
    Given the Account menu is loaded and closed
    When the application opens the menu
    Then focus reaches its first action

  # S10
  Scenario: Moving an opening account menu preserves entry focus
    Given the account menu is loaded and closed
    When the application moves the menu immediately after requesting it open
    Then focus reaches its first action in the new location
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S6, S7 |  |
| Keyboard path | S4, S6 |  |
| Assistive-tech outcome | S1, S3, S4, S8, S9, S10 |  |
| Form participation |  | No submitted form value. |
| Theming | S5 |  |

## Derived from

- Trigger and identity derive from `ki-avatar` and `ki-icon-button`.
- Popup, rows and shortcut hints derive from `ki-menu` and `ki-menu-item`.
- Exclusive scheme choices derive from the XS button scale and the checked colours of `ki-radio`. A persistent outline distinguishes the checked choice.

## API decisions

The avatar accepts an absolute HTTPS image URL, a relative image path, or initials. The guarded catalog uses the URL-policy-backed `avatar-src` and the plain-text `avatar-initials`; the convenience `avatar` property is available to authored pages. The theme group uses APG menuitemradio items within a labelled group, with menu navigation. `ki-select` reports `{ value }` for menu items, workspace, scheme choices, and sign out. The host app applies any theme, workspace or authentication changes.

Additional account actions must be direct plain `ki-menu-item` children with omitted `type` or `type="item"`. Checkboxes and radios are excluded from the popup and rejected in guarded specs.
