Feature: Present a workflow step
  Each step shows its type, title, status and connection ports.

  # S1
  Scenario: A step shows its heading and status
    Given an agent step titled "Classify ticket" with status "running"
    When the step is displayed
    Then the step shows its type, title, and readable running status

  # S2
  Scenario: The status can be understood without its indicator
    Given a step with status "done" and status text "Done in 1.2 seconds"
    When the step is displayed
    Then assistive technology can read the status text

  # S3
  Scenario: Step color follows the theme
    Given the author overrides the selected step background token
    When a selected step is displayed
    Then the selected step uses the overridden color
