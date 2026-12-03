# Feature Specification: Animation explainer and storyboard

**Branch** `feat/animation-explainer` · **Foundation** [264](../264-kimen-animation-foundation/spec.md)

## Public contract

- `ki-explainer` accepts serialized JSON through `spec` or one direct JSON script. The attribute or property takes precedence. The object requires a nonblank `title`, a `frame` with aspect `16:9` and fps 24, 25, 30, 50 or 60, and one or more scenes. `locale` is optional. Every scene uses its shipped scene contract and may specify an incoming `transition` of `cut` (default) or `fade`. For scene content, an explicit element locale overrides the piece locale, then the scene inherits language from its host. The frame rate is metadata for export.
- A single clock advances across the piece, including the authored durations and token-controlled holds. A fade adds a token-controlled interval after the preceding hold. The incoming scene enters at the beginning of that interval, combining its opening frame with the outgoing scene's final frame. Its authored motion starts when the fade ends. The first scene starts directly, including on loop. Reduced motion keeps the same cues and uses a single completed step frame throughout a fade.
- Follow the scene player's boolean, motion and playback conventions. `seek(seconds)` addresses the whole piece in authored seconds, including holds and fades. `goToStep(index)` uses zero-based piece-wide order and pauses at the selected scene step's end. `ki-step` reports a zero-based scene-local index and narration. `ki-scene-change` reports the zero-based scene index and type before that scene's step cue. `ki-end` reports piece completion.
- The title names the piece and the current scene image uses the scene definition's name, overridable by `stage-label`. A separate polite region announces the numbered scene using `scene-label="Scene {scene} of {total}"`. Reuse the scene controls, stage, caption, parts and tokens.
- `motion="storyboard"` on any scene or explainer renders one figure per step at its scene step end, with visible narration and an image labeled by `step-label`. Storyboard rendering creates no playback clock or controls. The pure `storyboardFrames(definition, data, say)` helper returns times and narration for export callers.
- The validator rejects the entire piece if any field is invalid. Structured issues and string diagnostics preserve scene-index paths. Compose the JSON Schema from shipped scene schemas. The Animation catalog and A2UI extension enable this boundary by opt-in and accept the scene types opted into the Animation catalog. Direct HTML playback accepts all shipped scene types. The `validate_explainer` MCP tool reports the validation verdict and all string diagnostics.

With autoplay disabled, the explainer displays the first scene’s completed first step as a poster. Playback begins at authored time zero.

## API adjustments

- Reuse the Foundation's playback labels and direct script precedence. Use piece-wide controls so navigation works across scenes. Step names and scene positions are overridable templates.
- Fade timing is sampled in authored seconds. Independent scene timers and CSS transitions would prevent repeatable seeking and export.
- Scene entries follow the closed scene spec plus `transition`. A locale on the element or piece applies throughout.
- A storyboard uses the same scene definition and stage paint as playback, with a figure and caption for each sample.
- At a cut with no hold, the selected outgoing step stops inside its own interval using the Foundation's one-millisecond step-end convention. Seeking to that stop displays the same frame. Seeking to the cut itself enters the incoming scene. The authored scene endpoints remain the storyboard and fade samples.
- A loop re-enters the first scene even in a one-scene piece. A cue that a synchronous listener supersedes by changing position or disconnecting does not emit further events for the previous position.
- An unknown scene type still reports independent errors in the entry fields, object shape and captions. Its descriptor is required to check fields inside the data object and count the authored steps.

## Derived from

| Part | Source |
| --- | --- |
| Stage, caption, controls and timeline | Scene player from spec 264 |
| Piece heading and scene position | Card hierarchy and inline status text |
| Storyboard | Native figure and figcaption with the Scene stage and caption token roles |

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S5, S7, S9, S10, S11, S12, S13 | |
| Keyboard path | S3 | |
| Assistive-tech outcome | S4, S5, S8 | |
| Form participation | N/A | Players and storyboards present content and contribute no form value. |
| Theming | S6 | |

## Gherkin

```gherkin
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
```
