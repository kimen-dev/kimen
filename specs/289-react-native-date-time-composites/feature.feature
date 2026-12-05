Feature: Native date and time composites
  People enter dates and times, or activate a choice using their device's accessibility controls.

  # S1
  Scenario: Android Back discards an unconfirmed date
    Given a date picker with a saved date and an unconfirmed choice in its calendar
    When Android Back dismisses the calendar
    Then the saved date remains and no change is reported

  # S2
  Scenario: Accessibility Escape preserves an unfinished time edit
    Given a time field with an unfinished edit and its suggestions open
    When the person dismisses the suggestions with Accessibility Escape
    Then the editor still shows the unfinished edit
    And no change is reported

  # S3
  Scenario: Accessibility activation reports an appointment once
    Given a grid offering an available appointment on 1 December 2026
    When the person activates the appointment using assistive technology
    Then the app receives one choice with the appointment's original ISO start

  # S4
  Scenario: Exact subdivision validation preserves the locale's week start
    Given the app enables exact subdivision validation on a device without locale week data
    And the Departure field uses an English locale with an invalid subdivision override
    When the person opens the calendar
    Then the first weekday heading has the accessible name "Sunday"
