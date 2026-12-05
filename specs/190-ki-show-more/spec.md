# Reveal the rest of a long output

## Public API

Use `lines`, reflected `open`, `more-label` and `less-label`. The default slot accepts text or noninteractive prose. `variant="code"` accepts literal text and defaults to six lines instead of three. Its `all-lines-label` template interpolates `{count}`. The user toggle emits `ki-toggle` with `{ open }`. Expansion and collapse are immediate. The clipping edge paints without changing layout and the control keeps focus when the content expands.

Code that exceeds the preview width scrolls horizontally with keyboard or pointer input. Its scroll region is named by `code-preview-label`. Direct slotted prose blocks use the preview’s line spacing without their outer block margins.

Guarded code slots accept literal strings. Guarded prose slots accept strings and simple noninteractive elements (`div`, `p`, `h2`–`h4`, `strong` and `em`). Validation rejects unsupported descendants and gives a correction.

## Derived from

The trailing action uses `ki-button` quaternary xs and `ki-icon` chevrons. The prose fade uses a mask. Code uses the surface, frame and monospace typography of `ki-code-block`.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S4 | |

## Gherkin scenarios

```gherkin
Feature: Reveal the rest of a long output with ki-show-more

  # S1
  Scenario: Only offer expansion for long prose
    Given a short summary and a longer description
    When the reader views both while collapsed
    Then only the long description displays an expansion control

  # S2
  Scenario: Expand and retain focus by keyboard
    Given a focused Show more control on a long description
    When the reader presses Space
    Then the description expands and the focused control becomes Show less

  # S3
  Scenario: Expose the controlled content and expanded state
    Given a long description with localized toggle labels
    When assistive technology inspects the collapsed control
    Then the button is named by the localized label and identifies the content it controls
    And the collapsed description leaves the toggle label readable

  # S4
  Scenario: Reassign the output ink
    Given an output with the text ink token overridden
    When the reader views the output
    Then the text uses the reassigned ink

  # S5
  Scenario: Show the total code line count
    Given a tool output with eight newline-separated lines
    When the reader views the collapsed output
    Then the action offers to show all eight lines

  # S6
  Scenario: Reject content that cannot be safely previewed
    Given guarded output using the prose or code preview
    When an update adds an interactive control to prose or markup to literal code
    Then the update is rejected with a correction and the previous output remains available
```
