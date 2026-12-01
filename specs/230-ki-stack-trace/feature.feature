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
