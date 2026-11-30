# ki-calendar shows scheduled events

Browse a month, week or day and open an event by its name and time.

## Behavior contract

```gherkin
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
```

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3, S4, S5 | |
| Theming | S5 | |
| Form participation | N/A | This component does not submit form values. |

## Derived from

- The period toolbar reuses `ki-button`, `ki-icon-button` and `ki-segmented-control`.
- The date grid derives its date arithmetic, locale conventions, focus, and current-day tint from `ki-date-picker`. The enclosing frame derives from `ki-card`.
- Event actions derive from `ki-button` with a category dot. Each calendar has one of four theme-aware series colours, exposed as component tokens. The overflow uses `ki-popover`.

## Public API

- `view`, `date`, `locale`, `first-day-of-week` and the `events` array follow the component API. Declarative HTML and generated UI can also supply `ki-calendar-event` children. Guarded specs supply `event-id`. The child uses `heading` for the event title to avoid the native tooltip attribute.
- Dates are Gregorian ISO dates. Event timestamps with an offset use the viewer's time zone. Offset-free timestamps are local wall time. Date-only events are all day. Event ends and visible range ends are exclusive.
- `ki-event-activate` reports `{ id }`; `ki-range-change` reports `{ start, end }`. The range omits month padding.
- Arrow keys move the day focus, Home and End move to the week edges, and Page Up and Page Down change period. Enter or F2 enters the focused day's actions. Escape returns to the day.
