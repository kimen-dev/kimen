# Read a Node stack trace

## Public contract

Provide raw Node stack text in `trace`. Internal runtime and dependency frames are collapsed by default and their order is retained. The copy control copies the original input. The JavaScript-only `resolveFrameHref` can link a parsed path and line to a source viewer. Only destinations permitted by the shared URL scheme policy become links. Unparsed and hostile lines remain literal text.

## Derived from

- Frame text follows `ki-code`, links derive from `ki-link`, and disclosure from the secondary sm `ki-button` with its paired height, corner and hairline.
- Copy uses `ki-copy-button`. Folded frames use supporting text from the `ki-list-item` scale.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | Trace disclosure and copying do not submit form data. |
| Theming | S5 | |

## Behavior contract

```gherkin
Feature: Read a Node stack trace

  # S1
  Scenario: Project frames remain visible when internal frames are folded
    Given a trace with project and internal frames
    When the reader opens the trace
    Then the project frame is visible and the internal frame is folded

  # S2
  Scenario: Internal frames can be shown by keyboard
    Given the internal frames disclosure is focused
    When the reader presses Enter
    Then the internal frames become visible

  # S3
  Scenario: The trace exposes a list and named copy control
    Given a stack trace with project frames
    When assistive technology inspects the trace
    Then it exposes the named list and the "Copy stack trace" button

  # S4
  Scenario: Only allowed source links open a file
    Given a trace with allowed and disallowed source destinations
    When the reader inspects the frame references
    Then the allowed file and line are a link and the disallowed file and line remain text

  # S5
  Scenario: Trace text follows its theme token
    Given a displayed trace
    When the page changes the trace foreground token
    Then the trace displays the new foreground colour
```
