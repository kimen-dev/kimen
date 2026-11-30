# Read, search and seek a timed transcript

## Public contract

Link by `for` to a same-root `ki-audio` or `ki-video`. Audio exposes additive `getCurrentTime()` and `seek(seconds)` methods. Video uses its authored native video. Seek waits for metadata when the source changes, then changes position while preserving playback state. Timed segments can be provided as typed objects or JSON under the same name, or loaded from the URL-checked `src` WebVTT source. Inline segments take precedence. Guarded transcripts in the offline MCP Apps surface require inline segments. Overlapping cues choose the last cue that began and is still in range. Text, including WebVTT cue text, is plain text. Search matches cue text and speaker and copy includes all cues.

## Derived from

- Rows, current tint and inline-start marker ink derive from `ki-list-item` selection. Timestamp actions use `ki-button` ghost styling and tabular figures in the body typeface, as in `ki-audio`. Static timestamps use the monospace family.
- Speaker identity uses `ki-avatar` xs. Tools use `ki-input` sm and `ki-copy-button`. The outer surface follows `ki-card`.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S5, S7 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | Playback navigation does not submit form data. |
| Theming | S6 | |

## Behavior contract

```gherkin
Feature: Read, search and seek a timed transcript

  # S1
  Scenario: Playback selects the matching cue
    Given a linked player and two timed cues
    When playback enters Leo’s cue
    Then Leo’s cue is current and the reader’s focus remains in place

  # S2
  Scenario: A cue can seek the player from the keyboard
    Given the "Play from 0:04" control is focused
    When the reader presses Enter
    Then the player seeks to four seconds

  # S3
  Scenario: Assistive technology can identify the current cue
    Given an active timed cue
    When assistive technology inspects the transcript
    Then it exposes an ordered list, a current cue and its named seek button

  # S4
  Scenario: Search can match the speaker
    Given cues from Ana and Leo
    When the reader searches for "leo"
    Then only Leo’s cues remain visible

  # S5
  Scenario: WebVTT captions can be read alongside the player
    Given a transcript with a WebVTT source
    When its captions are loaded
    Then each cue exposes timing, speaker and plain caption text

  # S6
  Scenario: The current cue follows its theme token
    Given a current cue
    When the page changes the selected row token
    Then the current cue displays the new surface colour

  # S7
  Scenario: An offline surface requires inline cues
    Given a guarded transcript with only a WebVTT source
    When the offline surface validates it
    Then the surface refuses the transcript and asks for inline segments
```
