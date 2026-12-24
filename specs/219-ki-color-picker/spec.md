# Choose and submit a colour

## Derived from

- Trigger derives from ki-select, panel from ki-popover, hue from ki-slider, and entry from ki-input.
- The area combines saturation and brightness for pointer input. Its keyboard equivalents are separately named ki-slider controls. The swatches follow ki-button toggle semantics and use a contrasting selection ring.
- The value accepts hex and OKLCH input. Format controls the emitted and submitted representation, extending hex, RGB and HSL with OKLCH.

- The saturation marker uses the ki-slider grip size. The marker and hue grip take their corners from ki-switch. The colour chip and palette tiles share the compact control scale.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | S4, S7, S8, S9, S10, S11 | |
| Theming | S5, S12 | |

## Behavior contract

```gherkin
Feature: Choose and submit a colour

  # S1
  Scenario: Choosing a swatch updates the colour
    Given an open accent picker with a teal swatch
    When the user chooses the teal swatch
    Then the new colour is #1a9a8a

  # S2
  Scenario Outline: Each colour slider changes its own dimension
    Given an open picker with the <axis> slider focused below its maximum
    When the user presses ArrowUp
    Then <axis> increases without changing <other>

    Examples:
      | axis       | other      |
      | saturation | brightness |
      | brightness | saturation |

  # S3
  Scenario: The colour controls expose their names and selection
    Given an open named picker with a selected swatch
    When the controls are inspected by assistive technology
    Then the hue, saturation and brightness sliders have names and the selected swatch is pressed

  # S4
  Scenario: The current colour participates in a native form
    Given a form with Accent chosen as #1a9a8a
    When the user submits the form
    Then Accent submits as #1a9a8a

  # S5
  Scenario: The colour trigger follows its border token
    Given a closed colour picker
    When the page overrides the trigger border token
    Then the trigger uses the new colour

  # S6
  Scenario: A typed OKLCH colour can be committed
    Given an open picker with hex output
    When the user commits oklch(100% 0 0)
    Then the new colour is #ffffff

  # S7
  Scenario: Reset restores the original colour
    Given a form where Accent started as #bc4c26 and now reads #1a9a8a
    When the user resets the form
    Then Accent reads #bc4c26

  # S8
  Scenario: Choosing a new colour notifies native form listeners
    Given an open accent picker with a teal swatch
    When the user chooses the teal swatch
    Then the form receives one input event followed by one change event

  # S9
  Scenario: An application error invalidates a chosen colour
    Given a form with a valid accent colour
    When the application marks the colour as rejected
    Then the form is invalid and assistive technology can read the message

  # S10
  Scenario: Dragging reports the colour as it changes
    Given an inline accent picker in a form
    When the user drags across the colour area and releases it
    Then the form receives input events with the colour under the pointer, at most one per frame
    And it receives one change event and one Kimen change after the release

  # S11
  Scenario: Typing a valid colour applies it as it is typed
    Given an inline accent picker in a form
    When the user types a valid hex colour in the field and leaves it
    Then each valid colour reaches the form with an input event as it is typed
    And leaving the field confirms the colour with one change event

  # S12
  Scenario: The label of a disabled color picker dims with the control
    Given an enabled and a disabled color picker
    When both appear
    Then the disabled label has the ink of a disabled text field label
```
