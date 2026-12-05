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

  # S5
  Scenario: Placement determines a native link's touch target
    Given a link to the catalog is available on screen
    When the app places the link inline in a paragraph
    Then the text span is the touch target
    And the standalone presentation has a target of at least 44 by 44 dp

  # S6
  Scenario: The viewport clips an independently anchored counter
    Given a native counter follows a trigger in a scrolling viewport
    When the trigger scrolls until it touches the viewport edge
    Then the counter is hidden
