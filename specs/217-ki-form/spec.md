# Submit and reset a group of fields

## Derived from

- Field and section layout derives from the native fieldset and existing Kimen controls.
- Schema strings use ki-input or ki-textarea, choices use ki-radio-group or ki-select, numbers use ki-number-input, booleans use ki-switch, and dates use ki-date-picker.
- Error summary derives from ki-alert and focuses the first invalid native or Kimen field. Actions use ki-button.
- The flat container, hairline and padding derive from ki-card. The heading prop follows Kimen naming.
- Schema fields share a shadow-root form. Authored controls keep their light DOM placement and associate with a native form in the same tree. Built-in Submit validates and assembles native form data locally, including from the keyboard in a sandbox that disallows native form submission.
- The submit event exposes native form values. The respond event exposes typed schema values. Guarded actions use the existing collect mechanism.

- The heading and message use the title and supporting type roles used by ki-card. Successful responses use a native status region.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | S4 | |
| Theming | S5 | |

## Behavior contract

```gherkin
Feature: Submit and reset a group of fields

  # S1
  Scenario: Submitting authored fields carries their values
    Given a form with City set to Madrid
    When the user submits the form
    Then the submission includes City with value Madrid

  # S2
  Scenario Outline: The keyboard submits the form from the action or a field
    Given a valid form with <setup>
    When the user presses Enter
    Then <outcome>

    Examples:
      | setup                                              | outcome                                       |
      | the built-in Submit action focused                 | the form submits once                         |
      | the City field focused                             | the form submits once                         |
      | City focused and a later disabled submit button    | the form submits once with City set to Madrid |
      | City focused and an earlier disabled submit button | the form stays unsubmitted                    |

  # S3
  Scenario: An invalid submission announces errors and focuses the first invalid field
    Given a form with the required fields City and Postal code left empty
    When the user submits the form
    Then an error summary appears and focus moves to City

  # S4
  Scenario: Reset restores the original values
    Given a form where City started as Madrid and now reads Lisbon
    When the user resets the form
    Then City reads Madrid

  # S5
  Scenario: The field grid follows its gap token
    Given a form with two fields
    When the page overrides the form gap token
    Then the field grid uses the new gap

  # S6
  Scenario: A schema produces a typed response
    Given a schema form with Replicas set to 2 and Notify switched off
    When the user accepts the form
    Then the response includes the number 2 and the boolean false
```
