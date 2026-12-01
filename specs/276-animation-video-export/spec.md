# Feature Specification — Kimen Animation video export

**Branch** `feat/animation-video` · **Baseline** `6aa3c09b`

## Public contract

- `render_video` accepts a validated scene or explainer spec, an optional frame override at 24, 25, 30, 50 or 60 fps, optional 16:9 dimensions up to 1920 × 1080, a shipped theme and scheme, and an optional output directory. Default to 1920 × 1080 at 30 fps unless the explainer supplies a frame. Export is bounded to 60 seconds. Render frame `n` at authored time `n / fps`. Write WebM, MP4 when the browser supports H.264, and SRT, and return absolute file paths. Each step's cue covers the interval to the next start, including any outgoing hold or transition. The final cue and sample durations end at the timeline end, including when it falls between frame boundaries. VP8 is retried when VP9 fails during encoding.
- `render_storyboard` uses one format switch. SVG is the default and works in Node. Its image root is named by the step narration, with a scene and step fallback for an empty XML name. PNG captures each step end in the browser with the requested Kimen theme and fonts and returns file paths and narration.
- `validate_custom_scene` accepts JavaScript source declaring one namespaced `defineScene`. A bounded, offline browser job checks duration, strictly ordered steps, narration, rendering, stage text bounds, paint and shape tokens, accent and the completeness of step ends. Errors identify the failing rule or step. A separate browser worker records bounded primitive commands. The trusted browser page validates and renders them, and checks whether each held frame paints visible information. The worker supports the measured word effects from the animation rules. Direct `wordBounds()` queries require the live Stage and are unavailable to the worker.
- All browser-backed tools explain how to install the optional Playwright peer or identify a usable local browser. Browser jobs reuse a page for their full timeline. Encoding occurs in the page and the server writes the containers with its own code. Caller cancellation and job-wide deadlines close the browser and remove partial outputs before the slot can be reused. Custom validation additionally limits time, JavaScript heap and observed process memory.

## Derived from

| Surface | Source |
| --- | --- |
| Video and subtitles | Animation rules sections 4 and 9 and the Explainer tool table |
| Theme and layout parity | Foundation scene renderer, theme assets and server text measurement guidance |
| PNG and SVG | Explainer tool table and Scene Storyboard |
| Custom source validation | Animation rules section 10 |

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11 | |
| Keyboard path | N/A | This contract covers tool calls. |
| Assistive-tech outcome | S1, S3, S4, S7, S8, S11 | Captions and complete step ends carry narration and step information. |
| Form participation | N/A | Tools contribute no form value. |
| Theming | S4 | |

## Gherkin

```gherkin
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
```
