Feature: Native display primitives
  Native screens present identities, status and navigation using the app's display settings.

  # S2
  Scenario: A badge leaves room for larger system text
    Given a badge says "Payment pending"
    When the system text size is set to 200 percent
    Then the badge keeps its complete label
    And the pill can grow with the text
