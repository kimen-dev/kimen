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
