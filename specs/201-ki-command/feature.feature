Feature: ki-command defines an authored palette command

  # S1
  Scenario: An authored command can be run
    Given a palette contains a Settings command in Go to
    When the user runs Settings by keyboard
    Then the palette reports its value and exposes its label in Go to
