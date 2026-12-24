# Choose an available appointment

## Derived from

- Date grouping derives from ki-date-picker and time formatting from ki-time-input.
- Days use ki-segmented-control, slots use ki-button outline toggles, and the summary and confirmation use a status and a primary ki-button.
- Time-zone switches among the configured time-zones. Slot starts include an offset. slots-json provides a serializable input for guarded specs. Selection emits ki-change and confirmation emits ki-confirm.

- The booking surface follows ki-card. Native slot buttons use the outline, selected and pressed tokens of ki-button so only the active slot contributes a focus stop.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S6, S7, S8 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | S4, S9 | |
| Theming | S5 | |

## Behavior contract

```gherkin
Feature: Choose an available appointment

  # S1
  Scenario: Selecting a slot updates the summary
    Given a day with an available 10:00 appointment in Madrid
    When the user selects the 10:00 appointment
    Then the summary includes that range and its time zone

  # S2
  Scenario: Arrow navigation skips booked appointments
    Given three appointments with focus on the first and the second booked
    When the user presses ArrowRight
    Then focus moves to the third appointment

  # S3
  Scenario: Times are grouped under the full date
    Given a picker showing appointments for 1 December 2026
    When the appointment group is inspected by assistive technology
    Then its name includes the full date and booked times are disabled

  # S4
  Scenario: A chosen start is submitted unchanged
    Given a form with Appointment selected as 2026-12-01T09:00:00Z
    When the user submits the form
    Then Appointment submits with that ISO start

  # S5
  Scenario: The slots grid follows its gap token
    Given a day with three appointments
    When the page overrides the slots gap token
    Then the slots grid uses the new gap

  # S6
  Scenario: Changing time zone regroups dates
    Given an appointment at 23:30 UTC on 1 December
    When the user switches to Europe/Madrid
    Then the appointment is shown on 2 December

  # S7
  Scenario: Confirmation carries the chosen start
    Given an available appointment selected at 10:00
    When the user activates Confirm
    Then the confirmed choice identifies the selected appointment

  # S8
  Scenario: A day with only booked appointments remains browsable
    Given Wednesday contains only a booked 12:45 appointment
    When the user moves from Tuesday to Wednesday
    Then Wednesday shows the booked 12:45 appointment as unavailable

  # S9
  Scenario: The application reads why the picker is invalid
    Given a required appointment without a selection
    When the application reads the picker's validity and validation message
    Then the validity reports a missing value and the message carries the invalid wording
    And both clear once a time is selected
```
