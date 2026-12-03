Feature: Kimen Animation plays and presents a sequence of scenes
  An explainer gives viewers one timeline for several narrated scenes.
  A storyboard presents the completed state of every step with its caption.

  # S1
  Scenario: A piece hands over after each scene's hold and reports completion
    Given a non-looping explainer with two narrated scenes and a cut
    When the explainer completes playback
    Then each scene announces its entrance and reports its own zero-based step cues
    And the piece ends after the second scene's hold

  # S2
  Scenario: A fade samples both scenes at a fixed piece time
    Given a fade between two scenes following the first scene's hold
    When the viewer seeks midway through the fade
    Then the first scene's completed frame and the second scene's opening frame share the stage
    And each frame has the opacity specified by that position in the fade

  # S3
  Scenario: Keyboard navigation can advance into the next scene
    Given the Next step button is focused on the last step of the first scene
    When the viewer presses Space
    Then the first step of the second scene plays and pauses at its completed state
    And the Next step button retains keyboard focus

  # S4
  Scenario: Assistive technology can identify the scene and hear the caption
    Given a piece titled "From code to release" on its first scene
    When the piece enters its second scene
    Then assistive technology can identify the piece and its current scene and position
    And a polite live region exposes the new narration

  # S5
  Scenario: A storyboard shows the completed frames in narration order
    Given an explainer and a standalone scene with valid narration
    When the viewer selects the storyboard form
    Then every step has one named image showing its completed state and its visible narration
    And the page offers no playback controls for the storyboard

  # S6
  Scenario: Inherited scene tokens paint the stages inside an explainer
    Given an explainer with a scene surface token override
    When the viewer displays the second scene
    Then the second scene's stage uses the inherited surface color

  # S7
  Scenario: Invalid fields in different scenes reject the whole piece
    Given a piece with an unsupported frame rate and invalid fields in two scenes
    When the piece is validated
    Then the result identifies each invalid field with its full path
    And the piece has no playable stage or storyboard

  # S8
  Scenario: Reduced motion shows step ends without a fade
    Given an explainer following the viewer's reduced-motion preference
    When the explainer enters a scene with a fade
    Then the new scene shows its first step's completed frame alone
    And its narration follows the same timeline

  # S9
  Scenario: A looping piece starts its first scene again after completion
    Given a playing two-scene explainer with looping enabled
    When the last scene finishes its hold
    Then the explainer reports completion and starts the first scene at its first step

  # S10
  Scenario: The animation catalog and A2UI extension accept a valid piece
    Given an animation-enabled host with ki-explainer registered
    When the host receives a Kimen A2UI extension describing a valid piece
    Then the guarded surface can play it with its supplied narration

  # S11
  Scenario: An agent can validate a piece before rendering
    Given an explainer spec with a one-item process in its second scene
    When the agent calls validate_explainer
    Then it receives a failed verdict with a diagnostic at scenes[1].data.items

  # S12
  Scenario: Selecting a step uses the full piece's step order
    Given a paused explainer containing two scenes with three steps each
    When the host selects step index 3
    Then the explainer plays only the first step of the second scene
    And it pauses at that step's end

  # S13
  Scenario: An explainer displays a poster before playback
    Given an explainer with autoplay disabled and a process as its first scene
    When the explainer is first displayed
    Then the stage shows the completed first step of the process and its caption
    And the playback position is at the beginning
