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
