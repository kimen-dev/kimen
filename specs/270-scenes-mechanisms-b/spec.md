# Mechanisms (systems) scenes

Five standalone scenes in `@kimen/animation` accept a complete `{ type, data, say }` explanation. Each shares the Process player API, locale resolution, accessible labels, and non-interactive stage. Labels are limited to 60 characters. Each step takes 1.6–3 seconds and each scene takes 6–11 seconds before the shared hold. Authors supply one nonblank line per step. Validation reports all independent input errors before drawing.

| Scene | Shape and timing |
| --- | --- |
| Tree | 2–9 labels in a fixed positional hierarchy. This range includes the full four-level example (nine labels) and supports shorter branches by taking a prefix. Counts 2–4 use three steps, 5–7 use four, and 8–9 use five. |
| Network | 2–6 labels. Entry goes first. At six nodes, the fifth fails and the sixth is the database branch. At smaller counts, the last node fails; optional service roles are pruned. Four beats at every count. |
| What if | Exactly three tick labels for the starting point, the modeled move, and the rest of the scale. Exactly two outputs for the above-limit case and the intervention. Four beats. |
| Flow of amounts | Independently 2–6 sources and 2–6 destinations with one column on each side. Four beats, with drawing stagger shortened for dense inputs. |
| Stock and flow | One tank, one inflow, and an outflow before and after the change. Three beats. |

## Derived from

All five use the foundation's full `spec` input, default-on autoplay and looping, standard controls and events, locale, and named parts. They require all narrative data except the optional source note and the Flow allocation exception below. Text fitting, theme stroke/radius tokens, and accessible held paint apply throughout.

- **Tree.** Opens the same root, children and descendants in the same order, zooms toward the deepest branch and returns to the full tree at the reference timings. The camera beat fades off-branch nodes and their links before they would be clipped. Shorter trees center the displayed rows and skip beats for absent levels.
- **Network.** Keeps the six service positions, the visible connectors and the reverse failure progression. The particles use the connector endpoints in each gap so they stay on the displayed route instead of crossing open space between box centers. Shorter networks reflow the entry and route according to the roles present. A multiplication-sign cross also marks affected nodes. The caption describes the failure.
- **What if.** Keeps the slider, two panels, source note and authored beats. Marker positions and bar widths use the percentages supplied. Each limit label contains one unsigned ASCII integer percentage (1–99 followed by `%`), used as its marker coordinate. The dashed marker keeps its centerline and gains a stage-surface backing for contrast over both the fill and the track. Values are finite numbers from 0 to 100 with at most two decimal places. The initial half value is rounded to hundredths for both the fill and readout. Values as close as 79.99% and 80.01% remain distinguishable on opposite sides of an 80% limit. The first output must finish above its limit and the second must finish below its own. The input moves from tick one to tick two at the modeled doubling. Alert paint is paired with a sign and narration when the doubled value settles. The slider releases its accent at the limit beat. The shared outline appears around the first panel and recedes as the intervention takes focus. The limit label stays clear of the large percentage at extreme thresholds.
- **Flow of amounts.** Keeps the curved split, proportional thickness, side labels and two destination focus beats. Source and destination labels end in a positive ASCII integer amount, separated by whitespace. Their totals match. Use a `links` matrix of nonnegative integers (source rows, destination columns), with every row and column summing to its stated amount. The original ordered totals (500, 300, 200 into 120, 880) may omit the matrix and use the worked example's allocation. Marginals alone cannot establish other connections. Destination zero is the final focus, with the largest of the other destinations first. Part names `Lt*` and `Rt*` become lowercase `lt*` and `rt*` for the shared API. Opaque filled ribbons retain the card centerlines and allocation widths at both ends. The left-to-right reveal keeps the same cues and removes the scale pulse so a theme or animation cannot change the measured thickness. Bands use the connector contrast floor and the neutral series ramp. Label leaders use the connector stroke when the amounts crowd a column. The localized amount remains visible when a long label is shortened.
- **Stock and flow.** Keeps the tank, pipes, increase, then drain at the reference timings. Each rate label contains one unsigned ASCII integer rate, with the same unit across labels. The model requires outflow < inflow < changed outflow. The tank and displayed count follow those rates, preserving the reference counts and peak fill. A linear fill scale adjusts the opening fill from 20% to 16.7% and the closing fill from 22% to 20.8%. The last beat runs 3 seconds, bringing the scene to 8.2 seconds and preserving all three cue starts. The level label must include `{n}`. The first placeholder takes the localized quantity, which remains visible when its description is shortened. Pipes use the connector role. The direction of change appears in the caption and beside the level as a sign.

These cards have no enumerated inputs. Cross-field diagnostics use the scene path, code and message convention. Arithmetic and ordered comparisons are runtime checks and appear in the generated schema as guidance.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S8, S9, S10, S11, S15, S16, S17, S18, S22, S23, S24, S25, S29, S30, S31, S32 | |
| Keyboard path | S5, S12, S19, S26, S33 | |
| Assistive-tech outcome | S6, S13, S20, S27, S34 | |
| Form participation | N/A | All five scenes play explanations and have no submitted values. |
| Theming | S7, S14, S21, S28, S35 | |

Tree covers S1–S7, Network S8–S14, What if S15–S21, Flow of amounts
S22–S28, and Stock and flow S29–S35.

## Gherkin

```gherkin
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
```
