Feature: Native overlay composites
  Native overlays expose actions and disclosure state through platform controls.

  # S1
  Scenario: A menu without an invoker appears at the bottom of the screen
    Given a menu with a named action and no invoker
    When the application presents the menu
    Then the action is available in a bottom sheet

  # S2
  Scenario: The operating system can dismiss the action stack
    Given an open floating action stack
    When Android requests dismissal
    Then the stack closes and reports completion once

  # S3
  Scenario: Platform accessibility actions retain notification identity
    Given notifications "release" and "build" with an action named "Archive"
    When assistive technology archives "build"
    Then the application receives the action and the "build" identifier once

  # S4
  Scenario: A disclosure responds to the device motion preference
    Given a long output on a device with reduced motion enabled
    When the reader expands the output
    Then the remaining text appears without animation

  # S5
  Scenario: A pending approval gives feedback
    Given a confirmation whose application has received the approval
    When the application is still responding
    Then the approval shows a loading state
    And the person cannot report another decision

  # S6
  Scenario: The floating action clears the usable screen edge
    Given a floating action with a host-provided bottom inset
    When the application draws the floating action
    Then the action fits above the inset with a 56 dp touch target

  # S7
  Scenario: A pending native FAB menu opens when its actions load
    Given the app asks to open the Create menu before its actions load
    When two actions become available
    Then the menu opens once and requests focus on its first action
