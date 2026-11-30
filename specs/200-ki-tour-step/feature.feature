Feature: ki-tour-step defines an authored tour step

  # S1
  Scenario: An authored step supplies its own target and instructions
    Given a tour step points to Import by ID and describes importing CSVs
    When the tour opens the step
    Then the Import target is highlighted and the step instructions appear in a dialog
