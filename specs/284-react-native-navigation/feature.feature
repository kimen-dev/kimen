Feature: Native navigation and structure primitives
  Authors arrange content and expose navigation and progress through native views.

  # S1
  Scenario: Focusing a native tab keeps the current panel open
    Given a native tab list with Email selected and Notifications available
    When keyboard focus reaches Notifications
    Then Email remains selected and its panel remains visible

  # S2
  Scenario: A stepper exposes its current position as a native value
    Given a native stepper with Invite current in a sequence of three steps
    When assistive technology queries Setup progress
    Then it can read step 2 of 3 as the current progress value
