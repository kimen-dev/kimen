Feature: Native form composites expose mobile actions
  People can reorder values, adjust ranges and dismiss pickers through platform accessibility.

  # S1
  Scenario: Reorder an input chip through an accessibility action
    Given a reorderable group displays "Europe" before "Americas"
    When assistive technology moves "Europe" later
    Then "Americas" precedes "Europe"
    And the group reports the new order

  # S2
  Scenario: Platform focus leaves a segmented choice unchanged
    Given the native View group has "List" selected and "Grid" available
    When the platform moves focus to "Grid"
    Then "List" remains selected

  # S3
  Scenario: Increment a rating by its configured precision
    Given a native rating displays 2 with half-step precision
    When assistive technology increments the rating
    Then the rating reports 2.5

  # S4
  Scenario: Commit a slider value through an accessibility action
    Given a native slider displays 3 with a maximum of 4 and a step of 1
    When assistive technology increments the slider
    Then the slider reports a committed value of 4

  # S5
  Scenario: Dismiss a picker through the platform
    Given the native Region picker is open with "Europe" committed
    When the platform requests dismissal
    Then the picker closes with "Europe" still committed
    And screen-reader focus returns to its trigger

  # S6
  Scenario: Submit portable file descriptors alongside repeated values
    Given a form has a file called "routes.csv" and a repeated name with text and a file
    When the user submits the form
    Then the response preserves both files' names, MIME types, byte sizes and URIs
    And the repeated name retains both its text and file values

  # S7
  Scenario: A custom option retains its display and submitted value
    Given a custom option with an authored row, a collapsed label and a spoken name
    When the user selects the option
    Then the field displays its collapsed label and exposes the spoken name
    And the selection reports the option's submitted value

  # S8
  Scenario: Custom chip content uses its supplied spoken name for removal
    Given a removable chip with custom visual content and a supplied spoken name
    When assistive technology reads the removal action
    Then the action name includes the supplied spoken name

  # S9
  Scenario Outline: A controlled combobox distinguishes clearing from restoring an empty-valued choice
    Given the native combobox has "Acme" selected and "No company" has an empty value
    When the app writes <value>
    Then the field <result> without a selection event

    Examples:
      | value                        | result                 |
      | an empty string              | clears its text        |
      | an array with an empty entry | displays "No company"  |
      | an empty array               | clears its text        |

  # S10
  Scenario: A controlled combobox keeps an empty-valued choice when the app echoes it
    Given a native combobox with a choice named "No company" whose value is empty
    When the user chooses "No company" and the app later echoes the submitted value
    Then the field displays "No company"
    And the choice is marked selected when the picker reopens, even if its options were reloaded

  # S11
  Scenario: A disabled native fieldset takes precedence over a nested fieldset
    Given a disabled native fieldset contains an enabled fieldset with a named editor
    When the outer fieldset becomes enabled
    Then the editor becomes available and contributes its preserved value

  # S12
  Scenario: Move a chip without holding a drag
    Given a person picked up the Owner chip with its grip
    When the person taps the Priority grip
    Then Owner precedes Priority and the group reports the move once

  # S13
  Scenario: Opening a select with nothing chosen marks no option
    Given a select "Country" with no option chosen
    When the user opens its options
    Then no option looks chosen or active
    And the filter shows the field's label as its hint
