Feature: Native AI and content composites
  Readers inspect provenance and references, act on files, read answers and follow recordings.

  # S1
  Scenario: Accessibility Escape dismisses AI provenance
    Given the explanation for a suggested subject is open
    When the reader uses Accessibility Escape
    Then the explanation closes without requesting a revert

  # S2
  Scenario: Android Back dismisses a reference panel
    Given the panel for the Methods citation is open
    When the reader presses Android Back
    Then the panel closes without opening the study destination

  # S3
  Scenario: Assistive technology requests one attachment action
    Given an attachment named q3-runs.csv with a download action
    When the reader downloads it using assistive technology
    Then the application receives one download request for q3-runs.csv

  # S4
  Scenario: A Markdown snippet uses the application's clipboard
    Given an answer contains a TypeScript sample and the application provides clipboard access
    When the reader copies the sample
    Then the application receives the sample's plain code once

  # S5
  Scenario: A new current cue is announced while reading
    Given Ana's cue is current in a transcript with a later cue from Leo
    When the application's playback position enters Leo's cue
    Then assistive technology announces Leo's cue once
    And focus stays where the reader left it

  # S6
  Scenario: Read a streamed answer while code and callout controls are loading
    Given a streamed answer contains a code sample and a callout
    When more text arrives while their enhanced views are loading
    Then the latest code sample and callout text are visible
    And Copy is available once the code controls are ready
