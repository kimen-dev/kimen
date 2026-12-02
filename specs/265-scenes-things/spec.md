# Things scenes

Add five named scenes to the Animation package. They take the closed
`{ type, data, say }` spec and render at 640 × 360. One supplied caption
per beat drives playback, accessibility and reduced-motion stills.

## Data and schedules

| Scene | Data and counts | Step starts in seconds at the card count | Duration |
| --- | --- | --- | --- |
| Anatomy | Four `parts` and two `chips` name the fixed chip, chip, middle and lower zones. Both `block` and `body` contain 2–6 text lines independently. | 0, 1.8, 3.6, 5.4, 7.2, 9 | 10.8 |
| Stack | 2–6 ordered `layers`, each with a `label` and optional `note`. | 0, 2.2, 4.4, 7 | 9.8 |
| Cutaway | `outside`, `face`, 2–6 `inner` entries outermost first and value last, and `side`. | 0, 2.2, 4.4, 6.4 | 9 |
| Lens | `finding` and optional `note`. The schematic 20 × 12 field is fixed because the card supplies no cell list. | 0, 2, 4.2, 6.4 | 8.6 |
| Map | 2–6 ordered text names in `places` and optional `note`. The final two places are the endpoints of the route. | 0, 2, 4, 5.8 | 8.6 |

Required scene text is nonblank. All data text is capped at 60 characters.
Optional notes can be omitted. The closed schemas reject unknown keys and
invalid field types and counts, aggregating issues with narration diagnostics
in the foundation's format. These five cards define no enums. Anatomy pairs
the four callouts with fixed regions, Cutaway assigns the final entry to the
value, and Map derives both route endpoints from the list, so those semantics
need no runtime cross-field validator. Extra fields such as amounts and
coordinates are outside the Map card's contract.

## Derived from

- **Anatomy** keeps the opening whole, four alternating callouts and final
  neutral whole. The two line regions fit their lists independently, keeping
  the authored baselines at the card counts. The card expands for longer
  lists to keep the code legible. Callouts move with their regions and keep
  sufficient stage margin for long labels. A scaled code row that exceeds its
  height uses the largest fitting font size.
- **Stack** keeps the piled and separated poses, neutral layers, descending
  request and returning response. Layer heights and gaps use count, and the
  traversal window depends on the number of layers. During descent and return,
  the accent changes when the eased marker crosses a layer instead of using
  independent time cues. Held end positions and accents match the card.
  Blank or omitted notes occupy no text slot.
- **Cutaway** keeps the closed exterior, nested wrappers with one side block,
  reveal and focus beats. The depth uses the supplied count while preserving
  the card layout at four. Additional levels use tighter insets. Focus moves
  from the outer wrapper and side block to the inner detail and next wrapper
  as available. The reveal stagger is shorter so six entries fully settle.
  The face and wrapper labels fit the requested font scale to their available
  row height.
- **Lens** keeps the grid, circular threefold magnifier, sweep path and final
  finding callout. Neutral marks represent the field. The singled-out cell
  uses the accent when the lens reaches it and the author supplies the finding
  in text. A stage-surface panel backs the final callout and connector where
  they cross the grid. The ring and handle have surface-colored under-strokes
  where they cross the grid. An outline identifies the finding before its
  callout appears. These paint changes leave the sweep geometry and timing
  intact. The sample's repeated HTTP codes and implied negative status are
  omitted because the field contract supplies no cell values or status.
- **Map** keeps the map silhouette, initial mark growth, camera move and
  curved route. Place order and count determine schematic positions and
  relative sizes. At three, the size factors and positions match the card.
  The authoring example calls the sizes illustrative because the names-only
  data cannot encode order volume.
  The outline uses the accessible connector role. At two, the zoom widens
  to keep both endpoints on stage.
  Contextual place names outside the zoomed route fade before leaving the
  stage. The optional source note stays in stage coordinates.
- **Shared API and paint** use the foundation's complete required `spec` and
  configurable accessible names with `ki-step`, `ki-end`, and the inherited
  playback API. Samples are authoring examples. Callout connectors use the
  accessible connector role at rest. Supported paint roles and fitted
  monospace text use the Stage writer. The scenes fit data text by width and
  height, preserving the accessible narration when visible labels truncate.
  A change to the resolved monospace font refits code without changing playback.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S7, S8, S9, S13, S14, S15, S19, S20, S21, S25, S26, S27 | |
| Keyboard path | S5, S11, S17, S23, S29 | |
| Assistive-tech outcome | S4, S10, S16, S22, S28 | |
| Form participation | N/A | All five scenes present explanations and submit no form values. |
| Theming | S6, S12, S18, S24, S30 | |

## Behavior contract

```gherkin
Feature: Explain the parts, layers and locations of things

  # S1
  Scenario: Anatomy plays its narrated steps
    Given Anatomy presents a request with four named regions with narration for every step
    When the viewer plays the scene
    Then each step shows its own narration as a caption

  # S2
  Scenario: Anatomy lays out the supported counts
    Given Anatomy receives two or six lines independently in each code region and uses a larger font scale
    When the viewer visits the narrated steps
    Then the callouts and code lines fit their regions

  # S3
  Scenario: Anatomy reports all errors and leaves the stage empty
    Given Anatomy has a fifth callout, a missing chip, a short block, an oversized body and one caption
    When the scene is opened
    Then every input error is reported and no stage appears

  # S4
  Scenario: Anatomy gives assistive technology the held steps
    Given Anatomy presents a request with four named regions and the viewer prefers reduced motion
    When the viewer selects successive steps
    Then the named image shows each held step end and its caption is announced politely

  # S5
  Scenario: Anatomy advances from the keyboard
    Given Anatomy presents a request with four named regions with Next step focused
    When the viewer presses Space
    Then the next caption is shown and keyboard focus stays on Next step

  # S6
  Scenario: Anatomy restyles one part
    Given Anatomy has a theme override scoped to Method
    When the viewer reaches the step showing that part
    Then the overridden part changes paint and the other marks keep their paint

  # S7
  Scenario: Stack plays its narrated steps
    Given Stack presents an application with five named layers with narration for every step
    When the viewer plays the scene
    Then each step shows its own narration as a caption

  # S8
  Scenario: Stack lays out the supported counts
    Given Stack receives two or six layers
    When the viewer visits the narrated steps
    Then each layer and its note have room and each layer is emphasized as the marker crosses it in either direction

  # S9
  Scenario: Stack reports all errors and leaves the stage empty
    Given Stack has one layer with an invalid name and one caption
    When the scene is opened
    Then every input error is reported and no stage appears

  # S10
  Scenario: Stack gives assistive technology the held steps
    Given Stack presents an application with five named layers and the viewer prefers reduced motion
    When the viewer selects successive steps
    Then the named image shows each held step end and its caption is announced politely

  # S11
  Scenario: Stack advances from the keyboard
    Given Stack presents an application with five named layers with Next step focused
    When the viewer presses Space
    Then the next caption is shown and keyboard focus stays on Next step

  # S12
  Scenario: Stack restyles one part
    Given Stack has a theme override scoped to Interface
    When the viewer reaches the step showing that part
    Then the overridden part changes paint and the other marks keep their paint

  # S13
  Scenario: Cutaway plays its narrated steps
    Given Cutaway presents a button with four hidden entries with narration for every step
    When the viewer plays the scene
    Then each step shows its own narration as a caption

  # S14
  Scenario: Cutaway lays out the supported counts
    Given Cutaway receives two or six hidden entries and uses a larger font scale
    When the viewer visits the narrated steps
    Then each wrapper title and the innermost value are visible inside their panels

  # S15
  Scenario: Cutaway reports all errors and leaves the stage empty
    Given Cutaway has one hidden entry, an invalid face, an invalid side block and one caption
    When the scene is opened
    Then every input error is reported and no stage appears

  # S16
  Scenario: Cutaway gives assistive technology the held steps
    Given Cutaway presents a button with four hidden entries and the viewer prefers reduced motion
    When the viewer selects successive steps
    Then the named image shows each held step end and its caption is announced politely

  # S17
  Scenario: Cutaway advances from the keyboard
    Given Cutaway presents a button with four hidden entries with Next step focused
    When the viewer presses Space
    Then the next caption is shown and keyboard focus stays on Next step

  # S18
  Scenario: Cutaway restyles one part
    Given Cutaway has a theme override scoped to the outside name
    When the viewer reaches the step showing that part
    Then the overridden part changes paint and the other marks keep their paint

  # S19
  Scenario: Lens plays its narrated steps
    Given Lens presents a field of 240 marks and one named finding with narration for every step
    When the viewer plays the scene
    Then each step shows its own narration as a caption

  # S20
  Scenario: Lens lays out the supported counts
    Given Lens receives the fixed 240-mark field with a long finding and source note
    When the viewer visits the narrated steps
    Then the circular magnifier keeps the grid in context and its finding is outlined before the callout appears
    And the finding and note fit the stage

  # S21
  Scenario: Lens reports all errors and leaves the stage empty
    Given Lens has an invalid finding, an oversized note and one caption
    When the scene is opened
    Then every input error is reported and no stage appears

  # S22
  Scenario: Lens gives assistive technology the held steps
    Given Lens presents a field of 240 marks and one named finding and the viewer prefers reduced motion
    When the viewer selects successive steps
    Then the named image shows each held step end and its caption is announced politely

  # S23
  Scenario: Lens advances from the keyboard
    Given Lens presents a field of 240 marks and one named finding with Next step focused
    When the viewer presses Space
    Then the next caption is shown and keyboard focus stays on Next step

  # S24
  Scenario: Lens restyles one part
    Given Lens has a theme override scoped to the finding
    When the viewer reaches the step showing that part
    Then the overridden part changes paint and the other marks keep their paint

  # S25
  Scenario: Map plays its narrated steps
    Given Map presents three named places on a schematic map with narration for every step
    When the viewer plays the scene
    Then each step shows its own narration as a caption

  # S26
  Scenario: Map lays out the supported counts
    Given Map receives two or six named places
    When the viewer visits the narrated steps
    Then every place has a distinct position and the marker follows the curved route between the final two throughout the trip

  # S27
  Scenario: Map reports all errors and leaves the stage empty
    Given Map has one invalid place, an invalid source note and one caption
    When the scene is opened
    Then every input error is reported and no stage appears

  # S28
  Scenario: Map gives assistive technology the held steps
    Given Map presents three named places on a schematic map and the viewer prefers reduced motion
    When the viewer selects successive steps
    Then the named image shows each held step end and its caption is announced politely

  # S29
  Scenario: Map advances from the keyboard
    Given Map presents three named places on a schematic map with Next step focused
    When the viewer presses Space
    Then the next caption is shown and keyboard focus stays on Next step

  # S30
  Scenario: Map restyles one part
    Given Map has a theme override scoped to the first place name
    When the viewer reaches the step showing that part
    Then the overridden part changes paint and the other marks keep their paint
```
