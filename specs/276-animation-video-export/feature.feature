Feature: Export and review Kimen Animation scenes
  An author can send the same explanation to a video editor or a host that uses stills.

  # S1
  Scenario: A scene exports from its authored clock
    Given a valid Process scene and a browser with VP8 or VP9 encoding
    When the author requests its video at 24 frames per second
    Then the tool writes a WebM file sampled from the scene clock
    And the result contains its path and one subtitle cue per step

  # S2
  Scenario: MP4 availability follows the browser encoder
    Given a browser that can export WebM
    When the author requests a video
    Then the result includes MP4 only if that browser can encode H.264

  # S3
  Scenario: Subtitles follow the assembled explanation
    Given two scenes with a hold and a fade between them
    When the author exports the explanation
    Then each cue starts at its step in the assembled timeline
    And the final cue ends at the end of the last hold

  # S4
  Scenario: A PNG storyboard captures the end of each step
    Given a valid Process scene with three steps in Material 3 dark
    When the author requests a PNG storyboard
    Then three themed PNG files show the respective step ends
    And the result pairs each file with its narration

  # S5
  Scenario: Missing browser support explains how to set it up
    Given an installation without the optional peer or a usable local browser
    When the author requests a browser-backed animation tool
    Then the result describes the missing requirement and how to provide it

  # S6
  Scenario: Export rejects an invalid or oversized job
    Given a video whose dimensions exceed 1920 by 1080
    When the author requests export
    Then the result explains the supported dimensions
    And no export files are created

  # S7
  Scenario: A custom scene meets the scene rules
    Given a namespaced custom scene with two narrated steps and legible step ends
    When the author validates its source
    Then the report is successful

  # S8
  Scenario: A custom scene reports issues before use
    Given a custom scene with two simultaneous accents and text beyond the stage
    When the author validates its source
    Then the report identifies both the accent and text issues

  # S9
  Scenario: Custom scene validation has no external access
    Given a custom scene whose source requests an external resource
    When the author validates its source
    Then the request is blocked and validation reports the failure

  # S10
  Scenario: Custom scene validation stops nonterminating source
    Given a custom scene whose build never completes
    When the author validates its source
    Then the report explains that the time limit was exceeded

  # S11
  Scenario: A storyboard defaults to SVG
    Given a valid Process scene and an installation without the optional peer
    When the author requests a storyboard without a format
    Then the result contains an SVG and a narration line per step
