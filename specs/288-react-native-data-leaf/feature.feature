Feature: Native data and time views
  Native data views preserve readable values and actionable events in the app.

  # S1
  Scenario: Synchronized relative time catches up when the app returns
    Given a synchronized relative time at 59 seconds with a 60-second threshold
    And the app has entered the background
    When the app returns after crossing the threshold
    Then the timestamp displays its absolute date

  # S2
  Scenario: An accessibility action activates a calendar event exactly once
    Given a calendar showing an event named Release review
    When the person activates Release review with assistive technology
    Then the app receives one activation with the event ID

  # S3
  Scenario: Platform traversal does not select a calendar day
    Given November 18 is the selected calendar day
    When the person moves platform focus to November 19
    Then November 18 remains selected
    And November 19 is separately available for activation
