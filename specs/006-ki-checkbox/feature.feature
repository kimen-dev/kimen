Feature: Checkbox
  A checkbox lets a person select independent options for a form — including
  a mixed partial-selection presentation — with full input-modality parity,
  and lets any brand restyle it through tokens alone.

  # Family: core behavior
  # S1
  Scenario: Selecting the checkbox checks it
    Given an unchecked checkbox labeled "Email notifications"
    When the user selects the checkbox
    Then the checkbox is checked
    And a change event reports the checked state
    And an input event precedes the change event

  # S2
  Scenario: A disabled checkbox does not change
    Given a disabled unchecked checkbox labeled "Email notifications"
    When the user attempts to select it
    Then the checkbox remains unchecked
    And no change event is observed

  # S3
  Scenario: Selecting an unchecked partially selected checkbox resolves it to checked
    Given an unchecked "Select all" checkbox displayed as partially selected
    When the user selects the checkbox
    Then the checkbox is checked and no longer partially selected

  # S19
  Scenario: Selecting a checked partially selected checkbox resolves it to unchecked
    Given a checked "Select all" checkbox displayed as partially selected
    When the user selects the checkbox
    Then the checkbox is unchecked and no longer partially selected

  # S20
  Scenario: Activating the label toggles the checkbox
    Given an unchecked checkbox labeled "Email notifications"
    When the user activates the label
    Then the checkbox is checked

  # S23
  Scenario: A script click checks the checkbox as it checks a native checkbox
    Given an unchecked checkbox labeled "Email notifications"
    When a script clicks the checkbox
    Then the checkbox is checked
    And the page observes exactly one input event followed by exactly one change event

  # S24
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a checkbox
    When an attribute (checked, indeterminate, disabled, and required) is <write> <moment>
    Then the corresponding property reads <state>

    Examples:
      | write                    | moment                 | state        |
      | absent                   | in the initial markup  | its default  |
      | set to exactly "false"   | in the initial markup  | false        |
      | set to an empty value    | in the initial markup  | true         |
      | set to "true"            | in the initial markup  | true         |
      | set to exactly "false"   | after the first render | false        |
      | set to an empty value    | after the first render | true         |
      | set to "true"            | after the first render | true         |

  # S27
  Scenario: An empty checkbox label leaves no extra inline space
    Given a checkbox named by an accessible label with no visible label or hint
    When default-slot content is inserted and later removed
    Then label spacing is present only while the content is present
    And a visible label hint on its own retains the label spacing

  # Family: keyboard path
  # S5
  Scenario: The keyboard reaches the checkbox with visible focus
    Given a page whose first interactive element is a checkbox
    When the user presses Tab
    Then the checkbox is focused and its focus indication is visible

  # S6
  Scenario: Space toggles the focused checkbox
    Given a focused unchecked checkbox labeled "Email notifications"
    When the user presses Space
    Then the checkbox is checked

  # Family: assistive-tech outcome
  # S7
  Scenario: The checkbox exposes its name, role and state
    Given a checked checkbox labeled "Email notifications"
    When the accessibility tree is queried
    Then it exposes a checkbox named "Email notifications" in the checked state

  # S8
  Scenario: A partial selection is exposed as mixed
    Given a "Select all" checkbox displayed as partially selected
    When the accessibility tree is queried
    Then the checkbox is exposed in the mixed state

  # S9
  Scenario: The disabled state is exposed to assistive technology
    Given a disabled checkbox labeled "Email notifications"
    When the accessibility tree is queried
    Then the checkbox is exposed as unavailable

  # Family: form participation
  # S10
  Scenario: A checked checkbox submits its value with the form
    Given a form containing a checked checkbox named "newsletter"
    When the user submits the form
    Then the submitted form data contains "newsletter" with value "on"

  # S11
  Scenario: An unchecked checkbox contributes nothing to the form
    Given a form containing an unchecked checkbox named "newsletter"
    When the user submits the form
    Then the submitted form data does not contain "newsletter"

  # S12
  Scenario: The partial-selection presentation never changes the submitted value
    Given a form whose checked checkbox named "select-all" is displayed as partially selected
    When the user submits the form
    Then the submitted form data contains "select-all" with value "on"

  # S13
  Scenario: Resetting the form restores the checkbox's initial state
    Given a form whose "newsletter" checkbox was checked when the page loaded and is now unchecked
    When the user resets the form
    Then the checkbox is checked

  # S14
  Scenario: A required unchecked checkbox blocks submission
    Given a form with a required unchecked checkbox labeled "Accept the terms"
    When the user submits the form
    Then the form does not submit
    And the checkbox is reported invalid

  # S15
  Scenario: A disabled fieldset disables the checkbox
    Given an unchecked checkbox named "newsletter" inside a disabled fieldset
    When the user attempts to select it
    Then the checkbox remains unchecked

  # Family: theming
  # S16
  Scenario: A second theme restyles the checkbox through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the checkbox's appearance resolves from material3 token values

  # S17
  Scenario: The checkbox honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the checkbox's appearance resolves from the dark token values

  # S18
  Scenario: Control and label follow the document's writing direction
    Given a right-to-left document containing a checkbox labeled "Notifications"
    When the page renders
    Then the control leads and the label trails in right-to-left order

  # S21
  Scenario: State changes apply without animation under reduced motion
    Given an unchecked checkbox and a user preference for reduced motion
    When the user selects the checkbox
    Then the checkbox is checked with no state-change animation

  # Family: core behavior
  # S25
  Scenario: A double-click on the label leaves it unselected as text
    Given an unchecked checkbox with a visible label
    When the reader double-clicks its label
    Then the checkbox is unchecked and no text is selected

  # S26
  Scenario: The label can be copied by dragging
    Given a checkbox with a visible label
    When the reader drags across its label
    Then the dragged text is selected

  # Family: core behavior
  # S28
  Scenario: A checkbox row measures its control height with a larger page font
    Given a labeled checkbox on a page with an 18px font and 1.6 line height
    When the checkbox is laid out as a block or as a flex item
    Then the checkbox host measures exactly the height of its labeled control

  # S29
  Scenario: A controlled mixed checkbox waits for the accepted choice
    Given an unchecked controlled checkbox presented as mixed
    When the person retries checking it after the first request was rejected
    Then mixed presentation and omitted form data persist until the application writes the checkbox state
    And both attempts report a proposal without emitting input or change

  # S30
  Scenario: Reset restores the controlled checkbox's initial checked state
    Given a controlled checkbox initially unchecked and later checked by the application
    When the form is reset
    Then the checkbox becomes unchecked and contributes no form data
    And no activation or change is emitted
