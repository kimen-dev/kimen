Feature: Mechanisms scene explanations
  Viewers can follow five narrated scenes about systems.

  # S1
  Scenario: Tree plays each narrated beat
    Given a paused Tree example with a narration line per step
    When the viewer plays the scene
    Then each authored line appears in order with its step

  # S2
  Scenario: Tree fits the supported data at its boundaries
    Given a Tree scene with 2 or 9
    When the viewer reaches the final step
    Then the named branches open in parent order and the full tree fits in the frame

  # S3
  Scenario: Tree rejects inconsistent data with all diagnostics
    Given a Tree scene with a missing branch list, malformed labels or the wrong narration count
    When the viewer opens the explanation
    Then all independent data errors are reported and the stage is absent

  # S4
  Scenario: Tree holds step ends in reduced motion
    Given a paused Tree example with reduced motion
    When the viewer plays the scene
    Then each caption appears with the completed image for that step

  # S5
  Scenario: Tree advances by keyboard
    Given a paused Tree scene with its Next control focused
    When the viewer presses Enter
    Then the second caption appears and focus remains on Next

  # S6
  Scenario: Tree names its image and announces the caption
    Given a valid Tree scene
    When the viewer opens the explanation
    Then the image is named "Tree" and the current caption is in a polite live region

  # S7
  Scenario: Tree restyles a single element
    Given a paused Tree scene and a style for one named part
    When the style is applied
    Then the named element takes the new paint and other elements keep their paint

  # S8
  Scenario: Network plays each narrated beat
    Given a paused Network example with a narration line per step
    When the viewer plays the scene
    Then each authored line appears in order with its step

  # S9
  Scenario: Network fits the supported data at its boundaries
    Given a Network scene with 2 or 6
    When the viewer reaches the final step
    Then the request follows the entry route and the failure travels back along it

  # S10
  Scenario: Network rejects inconsistent data with all diagnostics
    Given a Network scene with a node count outside the range, malformed labels or the wrong narration count
    When the viewer opens the explanation
    Then all independent data errors are reported and the stage is absent

  # S11
  Scenario: Network holds step ends in reduced motion
    Given a paused Network example with reduced motion
    When the viewer plays the scene
    Then each caption appears with the completed image for that step

  # S12
  Scenario: Network advances by keyboard
    Given a paused Network scene with its Next control focused
    When the viewer presses Enter
    Then the second caption appears and focus remains on Next

  # S13
  Scenario: Network names its image and announces the caption
    Given a valid Network scene
    When the viewer opens the explanation
    Then the image is named "Network" and the current caption is in a polite live region

  # S14
  Scenario: Network restyles a single element
    Given a paused Network scene and a style for one named part
    When the style is applied
    Then the named element takes the new paint and other elements keep their paint

  # S15
  Scenario: What if plays each narrated beat
    Given a paused What if example with a narration line per step
    When the viewer plays the scene
    Then each authored line appears in order with its step

  # S16
  Scenario: What if fits the supported data at its boundaries
    Given a What if scene with 3 ticks and 2 outputs
    When the viewer reaches the final step
    Then the input advances and the two bars and the displayed values end on opposite sides of their limits

  # S17
  Scenario: What if rejects inconsistent data with all diagnostics
    Given a What if scene with wrong counts, signed or malformed limits, values outside the range or precision, or a model that fails to cross its limits
    When the viewer opens the explanation
    Then all independent data errors are reported and the stage is absent

  # S18
  Scenario: What if holds step ends in reduced motion
    Given a paused What if example with reduced motion
    When the viewer plays the scene
    Then each caption appears with the completed image for that step

  # S19
  Scenario: What if advances by keyboard
    Given a paused What if scene with its Next control focused
    When the viewer presses Enter
    Then the second caption appears and focus remains on Next

  # S20
  Scenario: What if names its image and announces the caption
    Given a valid What if scene
    When the viewer opens the explanation
    Then the image is named "What if" and the current caption is in a polite live region

  # S21
  Scenario: What if restyles a single element
    Given a paused What if scene and a style for one named part
    When the style is applied
    Then the named element takes the new paint and other elements keep their paint

  # S22
  Scenario: Flow of amounts plays each narrated beat
    Given a paused Flow of amounts example with a narration line per step
    When the viewer plays the scene
    Then each authored line appears in order with its step

  # S23
  Scenario: Flow of amounts fits the supported data at its boundaries
    Given a Flow of amounts scene with independently 2 or 6 sources and 2 or 6 destinations
    When the viewer reaches the final step
    Then each band aligns with its allocation at both ends and both columns fit with their amounts visible

  # S24
  Scenario: Flow of amounts rejects inconsistent data with all diagnostics
    Given a Flow of amounts scene with wrong counts, malformed amounts, unequal totals or bands inconsistent with those totals
    When the viewer opens the explanation
    Then all independent data errors are reported and the stage is absent

  # S25
  Scenario: Flow of amounts holds step ends in reduced motion
    Given a paused Flow of amounts example with reduced motion
    When the viewer plays the scene
    Then each caption appears with the completed image for that step

  # S26
  Scenario: Flow of amounts advances by keyboard
    Given a paused Flow of amounts scene with its Next control focused
    When the viewer presses Enter
    Then the second caption appears and focus remains on Next

  # S27
  Scenario: Flow of amounts names its image and announces the caption
    Given a valid Flow of amounts scene
    When the viewer opens the explanation
    Then the image is named "Flow of amounts" and the current caption is in a polite live region

  # S28
  Scenario: Flow of amounts restyles a single element
    Given a paused Flow of amounts scene and a style for one named part
    When the style is applied
    Then the named element takes the new paint and other elements keep their paint

  # S29
  Scenario: Stock and flow plays each narrated beat
    Given a paused Stock and flow example with a narration line per step
    When the viewer plays the scene
    Then each authored line appears in order with its step

  # S30
  Scenario: Stock and flow fits the supported data at its boundaries
    Given a Stock and flow scene with one inflow and one changing outflow
    When the viewer reaches the final step
    Then the tank rises and drains as the rates reverse and the level remains readable in a long label

  # S31
  Scenario: Stock and flow rejects inconsistent data with all diagnostics
    Given a Stock and flow scene with signed or malformed rates, a missing level placeholder or rates that do not reverse the imbalance
    When the viewer opens the explanation
    Then all independent data errors are reported and the stage is absent

  # S32
  Scenario: Stock and flow holds step ends in reduced motion
    Given a paused Stock and flow example with reduced motion
    When the viewer plays the scene
    Then each caption appears with the completed image for that step

  # S33
  Scenario: Stock and flow advances by keyboard
    Given a paused Stock and flow scene with its Next control focused
    When the viewer presses Enter
    Then the second caption appears and focus remains on Next

  # S34
  Scenario: Stock and flow names its image and announces the caption
    Given a valid Stock and flow scene
    When the viewer opens the explanation
    Then the image is named "Stock and flow" and the current caption is in a polite live region

  # S35
  Scenario: Stock and flow restyles a single element
    Given a paused Stock and flow scene and a style for one named part
    When the style is applied
    Then the named element takes the new paint and other elements keep their paint
