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
