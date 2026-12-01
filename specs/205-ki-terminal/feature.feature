Feature: ki-terminal read command output

  # S1
  Scenario: Streaming output extends the transcript
    Given a running build with one output line
    When the build emits another line
    Then the transcript includes both lines

  # S2
  Scenario: The output can receive keyboard focus
    Given a command and a scrollable transcript
    When the reader tabs from the copy control
    Then the named output region receives focus

  # S3
  Scenario: Completion reports the exit code
    Given a running build
    When the build exits with code 1
    Then a status announces exit code 1 and the failure

  # S4
  Scenario: A themed terminal changes its surface
    Given a terminal with a custom background
    When the reader views the transcript
    Then the frame uses the custom background

  # S5
  Scenario: Copy uses the command
    Given a transcript for npm run build
    When the reader copies the command
    Then the clipboard receives npm run build

  # S6
  Scenario: ANSI color and markup remain read-only
    Given output with color codes and markup
    When the reader views the transcript
    Then the output has colored text and displays the markup literally
