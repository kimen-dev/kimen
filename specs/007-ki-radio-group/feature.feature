Feature: Radio group
  A radio group lets a person choose exactly one option from a visible set,
  reports the choice to forms and assistive technology as a single field,
  and lets any brand restyle it through tokens alone.

  # Family: core behavior
  # S1
  Scenario: Selecting an option makes it the group's single choice
    Given a radio group labeled "Contact preference" with options "Email" (value "email"), "SMS" and "Phone"
    When the user selects "Email"
    Then "Email" is the selected option
    And a change event is dispatched and the group's value reads "email"

  # S2
  Scenario: Selecting another option releases the previous one
    Given the "Contact preference" group with "Email" selected
    When the user selects "SMS"
    Then "SMS" is the selected option and "Email" is no longer selected

  # S3
  Scenario: A disabled option cannot be selected
    Given the "Contact preference" group where the "Phone" option is disabled
    When the user attempts to select "Phone"
    Then no selection change is observed

  # S4
  Scenario: A value matching no option leaves the group unselected
    Given a radio group declared with a value that matches none of its options
    When the page renders
    Then no option renders selected and the group remains operable

  # S19
  Scenario: A disabled group cannot change selection
    Given a disabled radio group labeled "Contact preference" with "Email" selected
    When the user attempts to select "SMS"
    Then no selection change is observed and the group is exposed as unavailable

  # S27
  Scenario: A script click on an option selects it as it selects a native radio
    Given the "Contact preference" group with no option selected
    When a script clicks the "SMS" option
    Then "SMS" is the selected option and the group's value reads "sms"
    And the page observes exactly one input event followed by exactly one change event

  # S31
  Scenario Outline: Boolean attributes read consistently from markup and script
    Given a radio group with options
    When an attribute (disabled, required, label-hidden, and option disabled) is <write> <moment>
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

  # S34
  Scenario: An empty radio option label leaves no extra inline space
    Given a radio option with an empty default slot
    When default-slot content is inserted and later removed
    Then label spacing is present only while the content is present

  # Family: keyboard path
  # S5
  Scenario: Tab reaches the group as a single stop on the selected option
    Given a page whose "Contact preference" group has "SMS" selected
    When the user presses Tab to enter the group
    Then the "SMS" option is focused with visible focus indication

  # S6
  Scenario: Arrow keys move the selection to the next option
    Given a radio group with options "Email", "SMS" and "Phone" in that order, "Email" selected and focused
    When the user presses Arrow Down
    Then the "SMS" option is focused and selected

  # S7
  Scenario: Arrow navigation wraps and skips disabled options
    Given a radio group with options "Email", "SMS" and "Phone" in that order, where "Phone" is disabled and "SMS" is focused
    When the user presses Arrow Down
    Then focus wraps past "Phone" to "Email", which becomes selected

  # S8
  Scenario: Space selects the focused option when none is selected
    Given keyboard focus on the "Email" option of a group with no selection
    When the user presses Space
    Then "Email" is the selected option

  # S9
  Scenario: Tab leaves the group in a single step
    Given keyboard focus inside the "Contact preference" group
    When the user presses Tab
    Then focus moves to the next element after the group, visiting no other option

  # S20
  Scenario: Tab skips a disabled group entirely
    Given a page whose radio group is disabled
    When the user presses Tab
    Then focus moves past the group without visiting any option

  # S21
  Scenario: Horizontal arrows follow the writing direction
    Given a right-to-left document with a radio group of options "Email", "SMS" and "Phone" in that order
    And keyboard focus on the selected "Email" option
    When the user presses Arrow Left
    Then the "SMS" option is focused and selected

  # S25
  Scenario: Tab enters an unselected group on its first enabled option without selecting
    Given an unselected radio group with options "Email", "SMS" and "Phone" where "Email" is disabled
    When the user presses Tab to enter the group
    Then the first enabled option "SMS" is focused and no option becomes selected

  # Family: assistive-tech outcome
  # S10
  Scenario: The group exposes its name, role and the selected state
    Given a radio group labeled "Contact preference" with "Email" selected
    When the accessibility tree is queried
    Then it exposes a radio group named "Contact preference"
    And the "Email" option is exposed as a selected radio named "Email"

  # S11
  Scenario: A disabled option is exposed as unavailable
    Given the "Contact preference" group where the "Phone" option is disabled
    When the accessibility tree is queried
    Then the "Phone" option is exposed as an unavailable radio

  # S22
  Scenario: The required state is exposed to assistive technology
    Given a required radio group labeled "Contact preference" with no selection
    When the accessibility tree is queried
    Then the group is exposed as required

  # S23
  Scenario: The invalid state is exposed after a blocked submission
    Given a required radio group whose form submission was just blocked for lack of selection
    When the accessibility tree is queried
    Then the group is exposed as invalid

  # S28
  Scenario: A hidden label still names the group, and is announced once
    Given a radio group labeled "Your answer" with its label hidden
    When the page renders
    Then no label is displayed above the options
    And the accessibility tree carries "Your answer" only as the radiogroup's name

  # S29
  Scenario: A question written on the page names the group
    Given a heading "Which plan suits you?" and a radio group without a label that references the heading
    When the page renders
    Then the accessibility tree exposes a radiogroup named "Which plan suits you?"
    And the question is announced only by the heading and as the group's name

  # S30
  Scenario: The group's own label follows the page question in its name
    Given a heading "Which plan suits you?" and a radio group labeled "Choose one" that references the heading
    When the page renders
    Then the accessibility tree exposes a radiogroup named "Which plan suits you? Choose one"

  # Family: form participation
  # S12
  Scenario: The selected option's value submits with the form
    Given a form holding a radio group named "contact" with the "Email" option (value "email") selected
    When the user submits the form
    Then the submitted form data contains "contact" with value "email"

  # S13
  Scenario: A required group with no selection blocks submission
    Given a form whose required radio group "contact" has no selection
    When the user submits the form
    Then the form does not submit and the group is reported as invalid

  # S14
  Scenario: Resetting the form restores the initial selection
    Given the "contact" group loaded with "Email" selected and now showing "SMS" selected
    When the user resets the form
    Then "Email" is the selected option again

  # S15
  Scenario: A disabled fieldset makes the whole group inert
    Given a radio group inside a disabled fieldset
    When the user attempts to select an option
    Then no selection change is observed and the group is exposed as unavailable

  # S24
  Scenario: Disabling the selected option withholds its entry without blocking submission
    Given a form whose required group named "contact" had "Email" (value "email") selected before that option became disabled
    When the user submits the form
    Then the form submits and the data contains no "contact" entry

  # Family: theming
  # S16
  Scenario: A second theme restyles the radio group through tokens alone
    Given a page declaring the material3 theme over the default stylesheet
    When the page renders
    Then the radio group's appearance resolves from material3 token values

  # S17
  Scenario: The radio group honors a forced dark scheme
    Given a page forcing the dark color scheme under the onmars theme
    When the page renders
    Then the radio group's appearance resolves from the dark token values

  # S18
  Scenario: Option layout follows the document's writing direction
    Given a right-to-left document containing the "Contact preference" group
    When the page renders
    Then each option's control leads its label in the right-to-left direction

  # Family: core behavior
  # S32
  Scenario: A double-click on an option label selects only the option
    Given a group with another option selected
    When the reader double-clicks an option label
    Then that option is selected and no text is selected

  # S33
  Scenario: An option label can be copied by dragging
    Given a radio option with a visible label
    When the reader drags across its label
    Then the dragged text is selected

  # Family: core behavior
  # S35
  Scenario: A radio option measures its control height with a larger page font
    Given a labeled radio option on a page with an 18px font and 1.6 line height
    When the option is laid out as a block or as a flex item
    Then the option host measures exactly the height of its labeled control

  # S36
  Scenario: A hidden group label separates its hint in the accessible name
    Given a group with the hidden label "Plan" and the hint "(required)"
    When assistive technology reads the name
    Then the group is named "Plan (required)"
