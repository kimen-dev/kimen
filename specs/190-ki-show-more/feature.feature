Feature: Reveal the rest of a long output with ki-show-more

  # S1
  Scenario: Only offer expansion for long prose
    Given a short summary and a longer description
    When the reader views both while collapsed
    Then only the long description displays an expansion control

  # S2
  Scenario: Expand and retain focus by keyboard
    Given a focused Show more control on a long description
    When the reader presses Space
    Then the description expands and the focused control becomes Show less

  # S3
  Scenario: Expose the controlled content and expanded state
    Given a long description with localized toggle labels
    When assistive technology inspects the collapsed control
    Then the button is named by the localized label and identifies the content it controls
    And the collapsed description leaves the toggle label readable

  # S4
  Scenario: Reassign the output ink
    Given an output with the text ink token overridden
    When the reader views the output
    Then the text uses the reassigned ink

  # S5
  Scenario: Show the total code line count
    Given a tool output with eight newline-separated lines
    When the reader views the collapsed output
    Then the action offers to show all eight lines

  # S6
  Scenario: Reject content that cannot be safely previewed
    Given guarded output using the prose or code preview
    When an update adds an interactive control to prose or markup to literal code
    Then the update is rejected with a correction and the previous output remains available
