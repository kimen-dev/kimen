# Feature Specification: Kimen Animation foundation

**Feature branch** `feat/animation-foundation` · **Created** 2026-12-01

**Status** Reviewed for implementation · **Scope** Phase 0 of Kimen Animation

## User scenarios and testing

- **P1 · Explain a linear process.** An integrator gives the player a list of stages and narration. A viewer can follow it with motion, as a succession of stills, or through the captions. Mount a four-stage process and navigate through it with keyboard and pointer.
- **P1 · Reject invalid agent output.** A host submits an explanation through the neutral catalog or the Kimen A2UI extension. Submit a spec with several independent errors and verify that the host gets all of them before changing the surface. The founder approved the opt-in boundary (S2, S12, S13 and S16).
- **P2 · Match the host page.** An integrator changes a brand token, a single node or a theme. Check the rendered result while the scene is paused at a known step.
- **P2 · Reproduce a frame.** An integrator can seek and an engine caller can reproduce a frame at the same time, including after rendering later frames.

## Public contract

- **FR-001.** Ship the dependency-free frame engine, shared player and `ki-scene-process` in the ESM `@kimen/animation` package. Process answers “How does it work, step by step?” Use it for ordered stages such as a build or recipe. Use a flow, cycle or network scene for branches, loops or concurrent relationships when those scenes become available.
- **FR-002.** A process spec is a closed object with `type: "process"`, `data: { items }` and `say`. Two to six stages take one introduction, one narrated beat for each remaining stage, and one closing beat. Item labels are required text. Notes and explicit index labels are optional text. An omitted index is the one-based item number formatted with the scene locale. Each item field admits up to 60 Unicode code points. Longer valid node text is fitted in the frame to the available width and height at the active font scale, with the full text available on the node. `say` has exactly one nonblank line per step, in order, of up to 280 Unicode code points each. The viewport is 16:9.
- **FR-003.** A host can supply serialized JSON through `spec` or one direct child `<script type="application/json">`. The prop or attribute takes precedence when present, including an empty string. The player validates before rendering. Invalid input clears the playable scene and exposes plain-text errors. A later valid spec restores playback from the beginning.
- **FR-004.** `locale` defaults to the nearest inherited language, then English. `autoplay`, `loop` and `controls` default to true and use Stencil boolean attributes. A scene advances only while visible. `motion="auto"` follows the viewer's reduced-motion preference, `full` selects continuous animation and `reduced` selects discrete step ends.
- **FR-005.** The player exposes `play()`, `pause()`, `seek(seconds)` and `goToStep(index)`. Seeking uses authored seconds. Selecting a step plays only that step and pauses on its end. The bubbling, composed `ki-step` event carries `{ index, say }`, with a zero-based index. `ki-end` fires after an extra token-controlled hold following authored duration.
- **FR-006.** The named image and polite caption communicate the explanation. One row below the caption holds the named play/pause, previous and next icon buttons, the step dots, and a slim neutral timeline. The current dot is larger and exposes `aria-current="step"`. The native range supports pointer seeking and the arrow, Home and End keys. Kimen focus rings are visible on every control. At 320 CSS px, up to seven dots fit on one row at compact density with 24 × 24 CSS px minimum targets. Touch density raises targets to 44 × 44 CSS px and allows additional rows where needed. A flash is a single pulse and scenes stay within three flashes per second.
- **FR-007.** Theme and component tokens restyle the stage and controls. The `stage`, `caption`, `controls`, `timeline` and scene element IDs are parts. Paint token overrides update live. Changes to inherited shape and motion settings preserve the scene position.
- **FR-008.** The catalog publishes the process JSON Schema and its validator. The guarded UI renderer and Kimen A2UI extension reject invalid nested scene specs before mutating the surface. Validation identifies every independent error whose context can still be established.
- **FR-009.** Frame rendering is deterministic for fixed data, time, locale, metrics and build tokens. In the four-item reference configuration the SVG at each step end matches the reference scene's geometry and paint.

A process with autoplay disabled displays its completed first step as a poster. Playback begins at authored time zero.

## Public API adjustments

- Use one `spec` for the element and both agent boundaries. Require narration and stage labels from the caller. Sample data lives in examples. Omitted notes leave the note area empty and omitted indices use localized numbering.
- Generalize the card's four stages to two through six. One introductory beat presents the nodes and highlights the first stage. Each remaining stage gets one beat. The closing beat holds the last highlight. Four stages still use the five original beats.
- Publish the stage's accessible name and control labels as `*-label` props with English defaults. Keep the equivalent play control available by keyboard whenever the stage offers a pointer shortcut. Use the same step navigation for buttons and methods. Reserve `storyboard` for a later player.
- Use connector ink on the travel rail to meet the graphic contrast floor. Preserve its geometry and timing.
- Emit the first step after a valid scene first displays it. The direct script is a trusted HTML integration path. Guarded specs supply the `spec` prop.

- Cross-field relations apply when both operands are present. Length-selected schedules require the selector and every enclosing object.
- The Stage writer supports reverse travel with an optional fade-out and word targeting by zero-based locale-segmented word index.

## Derived from

| Part | Source and token roles |
| --- | --- |
| Stage, nodes and caption | `ki-card` flat surface, hairline and type hierarchy through scene surface, node, border and ink tokens. |
| Connectors and marks | `ki-diagram` connector hierarchy and `ki-chart` graphic roles through scene connector and neutral mark tokens. |
| Playback buttons | `ki-icon-button` outline variant and `ki-button` small radius, with shared focus and density tokens. |
| Step dots | `ki-indicator` dot geometry through shared spacing and round tokens, control outline and high-emphasis ink, with shared focus and density tokens. |
| Timeline | `ki-slider` track thickness, radius and background, with a neutral progress fill and a native range using shared focus and density tokens. |
| Error feedback | `ki-alert` danger surface and text roles. |

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S23, S24, S25 | |
| Keyboard path | S3, S22 | |
| Assistive-tech outcome | S4, S5 | |
| Form participation | N/A | The scene presents an explanation and contributes no form value. |
| Theming | S6, S7, S26 | |

## Constitutional surface

- **Public API.** Additive package entry points, player props, methods, events, parts, tokens and opt-in catalog entries. Declare the API delta as MINOR.
- **Bundle budget.** Measure one scene's delivered bytes, the shared engine and player, and catalog and token growth. The engine adds zero dependencies.
- **Accessibility.** Native buttons and a native range, with a manual keyboard and screen-reader walkthrough for the new player. Verify contrast in both themes and schemes, including more contrast and reduced transparency. Every step end and the final hold retain 4.5:1 for text and 3:1 for essential graphics, including dimmed elements.
- **Agent boundary.** Validate data and captions before rendering. Spec strings are plain text. Scene data supplies neither markup nor behavior.

## Success criteria

- Two through six stages fit inside the viewport. The viewer can play or navigate all steps with pointer, keyboard, and reduced motion.
- Invalid specs report all independently detectable field errors and render no scene. A valid spec uses the same content in HTML, guarded UI and A2UI.
- All five four-item step ends match their SVG references. The same frame rendered out of order has the same state.

## Gherkin

```gherkin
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
```
