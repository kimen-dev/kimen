Feature: Kimen Animation explains a process in steps
  An integrator supplies the stages and narration for a linear process.
  Viewers can play it, move between steps, and hear what changes.

  # S1
  Scenario: A valid process plays in order with its supplied captions
    Given a process with the stages "Code", "Build", "Test" and "Release" and five narration lines
    When the visible scene plays
    Then the marker advances through the stages in order
    And each step displays its corresponding narration line

  # S2
  Scenario: An invalid replacement clears the scene and explains the errors
    Given a process displaying a valid explanation
    When the integrator replaces its spec with malformed JSON
    Then the stage, caption and playback controls disappear
    And the viewer can read that the spec must be valid JSON

  # S3
  Scenario: The keyboard operates the playback controls
    Given a valid paused process with playback controls
    When the viewer navigates and operates the controls using only the keyboard
    Then play, pause, previous, next, step selection and timeline scrubbing are available
    And the focused control has a visible focus ring

  # S4
  Scenario: Assistive technology can identify the scene and hear the current step
    Given a process with the narration "The code gets built" on step 2
    When playback reaches step 2
    Then the stage is exposed as an image named "Process"
    And a polite live region announces "The code gets built"
    And the named step control exposes step 2 as current

  # S5
  Scenario: Reduced motion shows the complete state of every step
    Given a process following the viewer's reduced-motion preference
    When playback enters a step
    Then the stage immediately shows that step's end state
    And its caption stays synchronized as playback advances without in-between motion

  # S6
  Scenario: An ancestor's theme changes the active scene
    Given a process paused on "Build" in the default theme
    When an ancestor switches to Material 3 dark
    Then the process takes on the new theme's paint and shape
    And the current time and caption stay on "Build"

  # S7
  Scenario: A paint token override restyles a single node
    Given a paused process with "Code" and "Build" nodes
    When the integrator overrides the node fill on the "Build" part
    Then that node repaints with the override
    And the "Code" node keeps its fill

  # S8
  Scenario: Playback reports the current step and completion
    Given a four-item process with five narration lines and looping disabled
    When playback completes
    Then each entered step reports its zero-based index and narration through ki-step
    And ki-end fires once after the final hold with the final frame still visible

  # S9
  Scenario: Seeking shows the state at a requested time
    Given a four-item process paused at its beginning
    When the integrator seeks to 4.5 seconds
    Then the stage shows the state at 4.5 seconds with the third caption
    And playback stays paused

  # S10
  Scenario: Selecting a step plays that step and stops at its end
    Given a visible four-item process on its introductory step
    When the integrator goes to step index 2
    Then the third caption is active
    And the scene pauses at the end of that step

  # S11
  Scenario: Repeated renders at the same time give the same frame
    Given the same four-item process, theme, locale and text measurements
    When the integrator renders 4.5 seconds, then 7 seconds, then 4.5 seconds
    Then the two frames at 4.5 seconds contain identical geometry, paint and text

  # S12
  Scenario: The catalog returns every error in a rejected process
    Given a process with a color field, one item whose label is a number, and one narration line
    When the agent validates the spec
    Then the errors identify the unknown field, item count, label type and narration count
    And the guarded renderer mounts no part of the invalid UI

  # S13
  Scenario: A registered A2UI host renders a valid process through the guard
    Given an animation-enabled host with ki-scene-process registered
    When the host receives a Kimen A2UI extension describing a valid process
    Then the guarded surface can play the process with its supplied narration

  # S14
  Scenario: More process items produce more steps
    Given a process with six stages and seven narration lines
    When the viewer plays the scene
    Then all six stages fit in the frame and are visited in order
    And all seven captions appear in order

  # S15
  Scenario: An off-screen process resumes from the point where it left view
    Given an autoplaying process halfway through "Test"
    When the viewer scrolls it out of view and back
    Then the scene resumes from the time at which it left view
    And no intervening steps are announced while it is off-screen
