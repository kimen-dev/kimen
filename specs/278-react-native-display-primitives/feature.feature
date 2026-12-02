Feature: Native display primitives
  Native screens present identities, status and navigation using the app's display settings.

  # S1
  Scenario: A replacement portrait retries after a native image fails
    Given Ana García's avatar has fallen back to "AG" after an image fails
    When the app supplies a replacement portrait URL
    Then the avatar requests the replacement portrait
    And it keeps the accessible name "Ana García"

  # S2
  Scenario: A badge leaves room for larger system text
    Given a badge says "Payment pending"
    When the system text size is set to 200 percent
    Then the badge keeps its complete label
    And the pill can grow with the text

  # S3
  Scenario: The native accessibility tap follows a relative destination
    Given a standalone native link named "Activity" points to "/activity"
    When the reader uses the native accessibility tap on the link
    Then the app receives "/activity" once
    And the link reports one activation

  # S4
  Scenario: The next system motion preference stops an active placeholder
    Given a native placeholder is animating while its region loads
    When the system enables reduced motion
    Then the placeholder becomes static
    And it keeps its reserved dimensions
