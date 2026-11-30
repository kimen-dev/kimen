# Choose and submit a colour

## Derived from

- Trigger derives from ki-select, panel from ki-popover, hue from ki-slider, and entry from ki-input.
- The area combines saturation and brightness. The swatches follow ki-button toggle semantics and use a contrasting selection ring.
- The value accepts hex and OKLCH input. Format controls the emitted and submitted representation, extending hex, RGB and HSL with OKLCH.

- The saturation marker uses the ki-slider grip size. The hue grip takes its corners from ki-switch. The colour chip and palette tiles share the compact control scale.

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
Feature: Choose and submit a colour

  # S1
  Scenario: Choosing a swatch updates the colour
    Given an open accent picker with a teal swatch
    When the user chooses the teal swatch
    Then the new colour is #1a9a8a

  # S2
  Scenario: Arrows control both dimensions of the colour area
    Given an open picker with the saturation and brightness control focused
    When the user presses ArrowUp
    Then the brightness increases

  # S3
  Scenario: The colour controls expose their names and selection
    Given an open named picker with a selected swatch
    When the controls are inspected by assistive technology
    Then both sliders have names and the selected swatch is pressed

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
```
