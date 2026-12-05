Feature: Native overlay primitives
  Native screens present dialogs, sheets, anchored content and feedback.

  # S1
  Scenario: A modal handles the Android dismissal request
    Given a modal with focus on its named close action
    When Android requests dismissal
    Then the modal asks to close once
    And focus returns to the opener when the modal leaves

  # S2
  Scenario: VoiceOver can dismiss a modal
    Given an iOS modal with a named close action
    When the user performs the accessibility escape action
    Then the modal asks to close once

  # S3
  Scenario: A veto protects the drawer during dismissal
    Given an open drawer whose application vetoes dismissal
    When the drawer receives a close request
    Then the application receives the close reason once
    And the drawer remains presented

  # S4
  Scenario: The safe area constrains an anchored overlay
    Given a trigger near an inset screen edge
    When the user opens its popover
    Then the measured panel fits inside the usable screen area

  # S5
  Scenario: A long press reveals supplementary information
    Given a trigger that already has an activation action
    When the user long presses the trigger
    Then the tooltip shows its content next to the trigger
    And the original action does not run

  # S6
  Scenario: A queued message announces when it becomes visible
    Given a toaster with a message waiting for a visible place
    When an active toast is dismissed
    Then the newly visible toast announces its title and message

  # S7
  Scenario: A device motion preference suppresses overlay motion
    Given a device that requests reduced motion
    When a modal is presented
    Then its content appears at its final position without movement

  # S8
  Scenario: Large text can wrap within the modal
    Given the device uses 200 percent text scaling
    When a dialog with a long title opens
    Then its title is allowed to wrap
    And its scrollable body remains available

  # S9
  Scenario: An iOS overlay respects the safe area after rotation
    Given an iOS modal using either system or application insets
    When the screen rotates to an orientation the application supports
    Then the measured panel fits inside the updated usable screen area

  # S10
  Scenario: An Android drawer respects the available system-bar bounds
    Given a fitted or edge-to-edge Android window
    When a bottom drawer opens
    Then it fits within the fitted window or the host's complete inset snapshot
    And without a snapshot in edge-to-edge mode it reserves the measured status-bar
      height with a 24 dp minimum, at least 48 dp at the bottom, and at least 48 dp
      on each landscape inline edge, increasing the estimate where dimensions differ
    And exact display cutout bounds require the host's complete inset snapshot

  # S11
  Scenario: An open iOS drawer keeps its draft when the inset source changes
    Given a focused edited input in an open drawer with system or application insets
    When the application changes to the other inset source
    Then the input keeps its draft and focus
    And the drawer respects the insets from the selected source

  # S12
  Scenario: An iOS drawer reserves clearance before its first safe-area measurement
    Given an iOS window without application insets
    When a bottom drawer opens before the system measurement is ready
    Then it uses conservative clearance on the first frame
    And it uses the measured padding when the system insets arrive
