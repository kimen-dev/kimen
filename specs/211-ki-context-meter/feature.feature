Feature: ki-context-meter inspect context window usage and its breakdown

  # S1
  Scenario: Inspect context contributions
    Given 128000 of 200000 tokens are used including 52100 in Files
    When the reader opens the breakdown
    Then the Files and Free counts are visible

  # S2
  Scenario: Operate the breakdown by keyboard
    Given the breakdown trigger has focus
    When the reader opens and dismisses it by keyboard
    Then focus returns to the trigger

  # S3
  Scenario: Expose a named meter
    Given 128000 of 200000 tokens are used
    When the reader inspects context usage
    Then a named meter reports 128000 used out of 200000

  # S4
  Scenario: Warn when usage crosses the threshold
    Given the default threshold is 85 percent
    When usage reaches 91 percent
    Then Almost full is visible

  # S5
  Scenario: Retheme the context trigger
    Given a context meter with an overridden foreground
    When the reader views the trigger
    Then the trigger uses the assigned foreground
