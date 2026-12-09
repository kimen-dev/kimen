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
      height with a 24 dp minimum and 48 dp at the bottom, plus 48 dp
      on each inline edge for landscape windows
    And exact display cutout bounds require the host's complete inset snapshot

  # S11
  Scenario: An open iOS drawer keeps its draft when the inset source changes
    Given a focused edited input in an open drawer with system or application insets
    When the application changes to the other inset source
    Then the input keeps its draft and focus
    And the drawer respects the insets from the selected source

  # S12
  Scenario: An iOS drawer opens inside the native safe area
    Given an iOS window without application insets
    When a bottom drawer opens
    Then its first layout uses the system safe-area container

  # S13
  Scenario: An open Android modal keeps its window when host insets change
    Given a focused edited input in an open Android drawer
    When the application changes its inset snapshot
    Then the modal keeps its initial window mode and the input keeps its draft and focus
    And only an edge-to-edge window applies the host snapshot

  # S14
  Scenario: A centred dialog centres in the window
    Given a device whose safe area leaves an inset on one side
    When the user opens a centred dialog
    Then the dialog centres in the window and keeps clear of the top and bottom insets

  # S15
  Scenario: A full-screen overlay fills the window
    Given a device with safe-area insets on its edges
    When a full-screen dialog opens
    Then its surface reaches every edge of the window and its content stays inside the safe area

  # S16
  Scenario: A picker opens against the field that opened it
    Given a select field on the screen
    When the user opens it
    Then the options panel opens below the field at the field's width, or above it when there is no room below

  # S17
  Scenario: A modal scrim darkens the page in both schemes
    Given a page in the dark scheme
    When a modal dialog opens
    Then the scrim darkens the page behind it, as the web dialog's backdrop does

  # S18
  Scenario: A centred dialog keeps its corners and fills its confirm action
    Given a centred dialog with a confirm action
    When it opens
    Then its header follows the dialog's rounded corners
    And the confirm action is filled as the dialog's primary action

  # S19
  Scenario: A full-screen dialog holds close, title and confirm in one bar
    Given a phone-width screen
    When a full-screen dialog opens
    Then the close action, the heading and the confirm action share one row

  # S20
  Scenario: A date or time picker opens against its whole field
    Given a date field whose calendar button sits at the end of the field
    When the user opens the calendar
    Then the panel opens against the whole field at its width, or wide enough for the calendar when the field is narrower, and stays on the screen
