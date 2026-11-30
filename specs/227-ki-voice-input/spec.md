# Dictation stays under the person’s control

## Public contract

The state API retains `idle`, `listening` and `transcribing` and adds `permission` and `denied`. The start control is the only microphone permission entry point. Local capture returns a Blob to a DOM event and stops all tracks when finished or detached. The host can delegate capture, provide a normalized level and seconds, and write the returned transcript to the identified `ki-prompt-input` through the `transcript` prop. No submission is triggered. Hosts that deliver capture results in JavaScript can call `deliverTranscript(text)` for each result, including consecutive identical text. A finite positive `max-duration` limits local capture and is reported to delegated capture. Local audio never crosses the catalog action boundary.

## Derived from

- Start and stop use `ki-icon-button`. Recording uses the `ki-card` surface, corner and hairline, a `ki-status` danger dot and the `ki-progress` track and ink fill.
- Permission and processing use `ki-spinner`. Denial uses `ki-status` support text. The timer takes numeric typography from `ki-audio`.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S6, S8 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | It updates the prompt, which owns form submission. |
| Theming | S7 | |

## Behavior contract

```gherkin
Feature: Dictation stays under the person’s control

  # S1
  Scenario: Stopping local dictation hands a recording to the host
    Given microphone permission and an active dictation
    When the person stops dictation
    Then the host receives a recording and the microphone is released

  # S2
  Scenario: The recording can be stopped from the keyboard
    Given the stop dictation control is focused during delegated capture
    When the person presses Enter
    Then the host receives a stop request

  # S3
  Scenario: Capture states are announced
    Given an idle microphone control
    When the host reports that it is transcribing
    Then a status announces "Transcribing"

  # S4
  Scenario: Permission denial leaves a retry control
    Given microphone permission is denied
    When the person starts dictation
    Then the component explains the denial and offers another attempt

  # S5
  Scenario: Capture can be delegated when the browser lacks a recorder
    Given a browser without a microphone recorder
    When the person starts dictation
    Then the host receives a start request

  # S6
  Scenario: Returned words are added without sending the prompt
    Given a prompt containing "Today"
    When the host returns the transcript "we test"
    Then the prompt contains "Today we test"
    And the prompt is ready to edit without having been sent

  # S7
  Scenario: The recording capsule follows its theme token
    Given a themed listening control
    When the page changes the recording surface token
    Then the capsule displays the new surface colour

  # S8
  Scenario: Two captures can return the same words
    Given a prompt cleared after receiving "yes" from dictation
    When the host delivers "yes" for the next capture
    Then the prompt contains "yes" and the microphone is ready again
```
