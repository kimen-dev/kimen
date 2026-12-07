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
  Scenario: Space advances the focused Next step button
    Given the Next step button is focused during the introduction to a four-stage process
    When the viewer presses Space
    Then step 2 is current with the caption "The code gets built"
    And Next step retains focus and its visible focus ring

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
  Scenario: A paint token override restyles one visible unaccented node
    Given a process paused at the end of the introduction with Code accented and Build and Test visible
    When the integrator overrides the node fill on the Build part
    Then the unaccented Build node uses the override
    And the unaccented Test node retains its previous fill

  # S8
  Scenario: Playback reports the current step and completion
    Given a four-item process with five narration lines and looping disabled
    When playback completes
    Then each entered step reports its zero-based index and narration through ki-step
    And ki-end fires once after the final hold with the final frame still visible

  # S9
  Scenario: Seeking shows the transfer from Build to Test
    Given Code, Build, Test and Release are paused at the beginning
    When the integrator seeks to 4.5 seconds
    Then the marker is between the Build and Test centers
    And the caption reads "The build gets tested"
    And playback stays paused

  # S10
  Scenario: Selecting the Test step stops with the marker under Test
    Given a visible Code, Build, Test and Release process on its introduction
    When the integrator goes to step index 2
    Then playback pauses with the marker centered under Test
    And the caption remains "The build gets tested" without advancing to Release

  # S11
  Scenario: A backward seek restores the original transfer frame
    Given the recorded 4.5-second frame has its marker between Build and Test and the scene is now at 7 seconds
    When the integrator renders 4.5 seconds again
    Then geometry, paint and text match the recorded transfer frame
    And the frame stays unchanged with the scene clock frozen

  # S12
  Scenario: Validation reports four independent field errors
    Given a process with a color field, one item whose label is a number, and one narration line
    When the agent validates the spec
    Then the errors identify data.color, data.items, data.items[0].label and say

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
  Scenario: Leaving view freezes the marker and caption
    Given a playing process at 4.5 seconds with the caption "The build gets tested"
    When the scene leaves the viewport for longer than a step
    Then the marker remains at its 4.5-second position
    And no new caption or step event appears

  # S16
  Scenario: A rejected scene update preserves the mounted explanation
    Given the guarded surface displays a valid process in a named slot with the caption "Code is ready"
    When an update submits a one-item process with a numeric label, a color field and one narration line
    Then four diagnostics identify the nested slot and the invalid scene fields
    And the original scene and caption "Code is ready" remain mounted

  # S17
  Scenario: Returning to view resumes the frozen transfer
    Given a process left view at 4.5 seconds while another process kept playing
    When the frozen process returns to view
    Then the first frame keeps the marker at its 4.5-second position
    And it proceeds from that position with the caption "The build gets tested"

  # S18
  Scenario: A marker travels back along a path with a fade
    Given a marker and an authored path
    When the reverse fading trip is sampled at a fixed time
    Then the marker is at the corresponding reverse path position and opacity

  # S19
  Scenario: A scene calls out one measured word
    Given a phrase with independently addressable words
    When the writer highlights, underlines and circumscribes the selected word
    Then the paint and measured callouts apply only to that word

  # S20
  Scenario: A relationship tolerates an omitted optional operand
    Given a scene with two optional lists related by their lengths
    When a spec omits either list
    Then the validator and published schema accept the omission
    And a schedule selector requires the list and each enclosing object

  # S21
  Scenario: A batch reports each invalid scene field
    Given a guarded surface with two mounted scenes
    When a single update submits invalid specs for both scenes
    Then the agent receives a code and field path for every invalid field
    And both mounted scenes keep their previous specs

  # S22
  Scenario: Keyboard seeking updates the current step on the slim timeline
    Given the named timeline is focused on a paused process
    When the viewer presses End
    Then the final dot is exposed as the current step
    And the closing caption appears while the timeline retains focus

  # S23
  Scenario: Seven steps fit alongside the playback buttons and timeline at compact density
    Given a six-stage process at compact density in a 320 CSS pixel viewport
    When the viewer sees the playback controls
    Then the icon buttons, seven step dots and timeline fit on one row
    And every control has a target of at least 24 by 24 CSS pixels
    And the stage fits the viewport and captions use the body weight

  # S24
  Scenario: A process displays a poster before playback
    Given a process with autoplay disabled
    When the process is first displayed
    Then the stage shows the completed first step and its caption
    And the playback position is at the beginning

  # S25
  Scenario: Reveal and cover text from the start of the line
    Given a stage with text and a horizontal reveal or cover
    When the reader views a partially revealed frame
    Then the visible area starts at the line start in either writing direction

  # S26
  Scenario: Show hover and press on playback controls
    Given a scene on the onmars light page
    When the reader interacts with its playback controls
    Then hover visibly changes the fill
    And the button scales to 98 percent on press when motion is allowed
