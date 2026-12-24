Feature: ki-calendar shows scheduled events
  Browse a month, week or day and open an event by its name and time.

  # S1
  Scenario: Navigation requests the visible interval
    Given the calendar shows November 2026 in month view
    When the person chooses Next period
    Then the calendar shows December 2026
    And the requested range runs from December 1 to January 1 exclusive

  # S2
  Scenario: A day grid follows the locale and arrow keys
    Given the week containing November 18 is shown in Spanish for Spain
    When the person moves one day forward with the arrow key
    Then focus is on November 19
    And the week starts on Monday

  # S3
  Scenario: An event exposes its name and time
    Given Release review starts at 14:30 on November 18
    When assistive technology reads the event in a 24-hour locale
    Then a button is named with Release review and 14:30

  # S4
  Scenario: Overflow events can be activated
    Given November 18 contains three events in month view
    When the person opens its additional events
    Then the remaining event is available as a button
    And activating it reports its ID

  # S5
  Scenario: Today follows its background token
    Given the calendar shows today
    When the consumer overrides the current day background token
    Then today shows the new background and is identified as the current date

  # S6
  Scenario: Selecting day view narrows the visible range
    Given the calendar shows the week containing November 18
    When the person selects Day
    Then the calendar shows November 18 alone

  # S7
  Scenario: The exclusive end precedes a day without a midnight
    Given Release ends at the first instant of November 4 in São Paulo
    When the calendar groups the scheduled events by day
    Then Release appears on November 3 only

  # S8
  Scenario: Overnight events show local timing and calendar names
    Given Engineering and Operations each have an On call event ending at 02:00
    When the person reads the events on their second day
    Then each event shows that it continues until 02:00
    And the calendar name distinguishes the two events

  # S9
  Scenario: The keyboard reaches overflow from the day cell
    Given November 18 has focus and contains additional events
    When the person enters the day's event actions
    Then the overflow is reachable with the arrow keys
    And Escape restores focus to the day cell

  # S10
  Scenario: Month cells show a compact event label with a complete accessible name
    Given a month cell with "Release review" at 14:30 on the "Engineering" calendar
    When the calendar displays the event
    Then a wide cell shows time followed by title on one line with an ellipsis if needed
    And a narrow cell shows the title alone on that line
    And the event's accessible name starts with the time and full title, followed by the calendar and full date

  # S11
  Scenario: The calendar retains its fallback week after both subdivision requests fail
    Given a calendar using the fallback week after two failed subdivision downloads
    When the connection returns on the same page
    Then the grid retains its fallback week until the page reloads
    And the calendar remains usable with that week

  # S12
  Scenario: Entering an event's keyboard actions retries the subdivision download
    Given a fallback week after the first subdivision download failed and a day with events has focus
    When the user presses F2 and the retry succeeds
    Then the calendar uses the locale subdivision's week start
    And the focused event action retains focus

  # S13
  Scenario Outline: An event activation survives a week redraw
    Given a person holding <input> on an event action while the calendar uses a fallback week
    When the subdivision data arrives
    Then the event action stays in place through release
    And completing the press activates the event once and updates the week start

    Examples:
      | input           |
      | the pointer     |
      | Space           |
      | Enter           |

  # S14
  Scenario: The initial week includes events on its first day
    Given the week containing November 18 uses a US subdivision override for British English
    And Release starts on Sunday, November 15
    When the calendar is rendered on the server
    Then the visible week starts on Sunday, November 15 and includes Release
    And the upgraded calendar shows the same week and event

  # S15
  Scenario: Very narrow month cells show event dots and a compact overflow count
    Given a 320 pixel month view with three events on one day
    When the calendar displays the events
    Then each displayed event shows its dot and retains its full accessible name
    And the remaining events are offered by a compact count with the full accessible name

  # S16
  Scenario: A week is headed by the days it shows
    Given a British calendar in the week of 18 November 2026
    When the week view appears
    Then its heading reads "16–22 November 2026"

  # S17
  Scenario: A narrow week lists its days one under another
    Given a week view 350 pixels wide
    When the calendar appears
    Then each day spans the width of the calendar

  # S18
  Scenario: The period arrows stay side by side while the controls wrap
    Given a Spanish week view that spans two years in a frame too narrow for its controls
    When the calendar appears
    Then the previous and next arrows share one line
