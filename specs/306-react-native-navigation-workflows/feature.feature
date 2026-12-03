Feature: Native navigation workflows
  Native toolbars, wizards and account menus preserve access to actions and progress.

  # S1
  Scenario: A narrow toolbar keeps trailing actions available
    Given a native toolbar with Bold, Italic and Insert link
    When the available width shrinks to fit only Bold and More actions
    Then Italic and Insert link are available in More actions in their original order

  # S2
  Scenario: Account dismissal restores screen-reader focus
    Given the user opened the native Account menu from the profile button
    When the screen reader invokes its escape action
    Then the menu closes and screen-reader focus returns to the profile button

  # S3
  Scenario: The wizard announces its new step and state
    Given Workspace is the current step and its required fields are answered
    When the user advances to Review
    Then the screen reader receives the Review heading and its current status
