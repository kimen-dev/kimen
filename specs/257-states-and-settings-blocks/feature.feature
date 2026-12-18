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
