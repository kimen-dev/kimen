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
