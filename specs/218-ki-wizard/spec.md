# Complete a task in ordered steps

## Derived from

- Progress derives from ki-stepper and ki-step. The step region derives from the labelled sections of ki-form.
- Body fields use authored controls or the schema API of ki-form. Footer actions use ki-button and the status borrows the ki-stepper count pattern.
- Child steps use step-id, or an HTML id when supplied, as the stable identifier. Finish emits ki-finish and guarded actions reuse collect.

- The outer surface follows ki-card. The step heading and help use its title and supporting type roles. Schema-backed steps share the field renderer and constraints with ki-form inside a native form in each step’s shadow root. Authored fields keep their parent and associate with a native form in their own tree.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3, S7 | |
| Form participation | S4 | |
| Theming | S5 | |

## Behavior contract

```gherkin
Feature: Complete a task in ordered steps

  # S1
  Scenario Outline: The wizard advances an answered step
    Given a wizard on its first step with all required answers entered
    When the user <action>
    Then the second step is current and the first is complete

    Examples:
      | action                                                    |
      | activates Next                                            |
      | presses Enter in a field beside an authored submit button |

  # S2
  Scenario: Back is keyboard operable
    Given a wizard on the second step with Back focused
    When the user presses Enter
    Then the first step is current again

  # S3
  Scenario: The current step is a named region with a focused heading
    Given a wizard with steps Workspace and Review
    When the user advances from Workspace
    Then Review is the named region and its heading has focus

  # S4
  Scenario: A missing required answer blocks progress
    Given a linear wizard with the required Workspace field empty
    When the user activates Next
    Then the wizard stays on Workspace and its invalid field has focus

  # S5
  Scenario: The footer follows its boundary token
    Given a wizard with two steps
    When the page overrides the wizard footer boundary token
    Then the footer uses the new boundary colour

  # S6
  Scenario: Finish submits answers from every step
    Given a wizard on Review with Workspace set to Studio on the previous step
    When the user activates Finish
    Then the finish event includes Workspace with value Studio

  # S7
  Scenario: A first step arriving after the wizard renders preserves page focus
    Given the wizard is on the page with no steps and the user is focused on search
    When the Workspace step becomes available
    Then the Workspace step is visible and current
    And focus stays on search
```
