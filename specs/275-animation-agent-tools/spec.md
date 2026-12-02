# Feature Specification — Animation agent tools

**Spec** 275-animation-agent-tools

## Derived from

- Kimen Animation foundation, spec 264
- Animation rules sections 4 and 10
- Explainer tool table and implementation guide sections on agent tooling and custom scenes
- Process scene contract and the shared Stage and scene player

## Contract decisions

- The tools accept a `spec` argument containing the scene object or serialized JSON. Storyboard requests select `format` and optionally `theme` and `scheme`. The defaults are onmars and light.
- The build combines the first valid reference case's plain `spec.json` data with the descriptor's timing and narration. Cases are tried by name and checked by the shared validator. Both JSON input forms pass the same preflight before scene lookup.
- The SVG result samples the end of each cue. Literal captions are returned alongside the SVG and supply its accessible name. Node measures glyph advances in the selected font role and resolves paint to theme values and stroke widths to stage units. An optional `diagnostics` list names any fonts that required estimated metrics. Font shaping and fallback can differ in an SVG viewer. The browser comparison uses the same four-item Process spec at all five step ends and keeps the existing card geometry.
- The parity comparison measures geometry in authored stage units independent of responsive viewport scale or placement. The Process card's single-line labels and notes keep their authored baselines when the rows have room. Packed rows use native SVG bounds for fitting.
- Browser applications register trusted definitions before mounting `ki-scene-custom`. Custom definitions use `duration` in seconds, a fixed list of `[time, say]` cues starting at zero, the foundation's typed field tree and a synchronous Stage builder. The `example` field supplies the data for registration's trial render. The element accepts a scene `spec` with the registered type and uses the shared player outside the guarded catalog.
- The checkout fixture verifies the stage label's visible fill against its painted box at 4.5:1. The full accessibility audit corroborates the exact SVG text run when the automated contrast rule cannot resolve the background of the named stage.
- PNG rendering is reserved for the headless renderer. The MCP tools accept scene data.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S16, S17 | |
| Keyboard path | S10 | Uses the shared player controls. |
| Assistive-tech outcome | S10 | Named SVG stage and live narration. |
| Form participation | N/A | A scene player does not submit form data. |
| Theming | S6, S15 | |

## Behavior contract

```gherkin
Feature: Author and preview Kimen Animation scenes
  An agent chooses a scene by the viewer's question and previews valid content.
  A browser application can register and play its own named scenes.

  # S1
  Scenario: The scene list identifies each catalog entry
    Given the generated scene catalog
    When an agent lists scenes
    Then each entry reports its type, family and question

  # S2
  Scenario: Describing Process gives an author the complete contract
    Given Process supports two to six items
    When an agent describes Process
    Then the result includes fields, rules, parts and each count's timing
    And the example passes scene validation

  # S3
  Scenario: An unknown scene gets a discovery hint
    When an agent describes "invented-scene"
    Then the response directs the agent to list the available scenes

  # S4
  Scenario: Scene validation reports the same content errors as the catalog
    Given a Process spec with a missing label and too few narration lines
    When an agent validates the scene
    Then the result reports the catalog's errors at their field paths

  # S5
  Scenario: Four Process items produce five repeatable stills
    Given a valid four-item Process with five narration lines
    When an agent requests an SVG storyboard
    Then each step has a still of its final state paired with its narration
    And repeated requests yield identical SVG bytes

  # S6
  Scenario: Export uses the selected theme and color scheme
    Given a Process scene rendered with the onmars light theme
    When an agent requests the same storyboard with material3 dark
    Then the standalone SVG resolves paint to the requested tokens

  # S7
  Scenario: Invalid content produces no stills
    Given a Process spec with too few items
    When an agent requests its storyboard
    Then the response contains the validation errors and no frames

  # S8
  Scenario: A valid PNG request explains the renderer requirement
    Given a valid Process spec
    When an agent requests a PNG storyboard
    Then the response says that PNG needs the headless renderer

  # S9
  Scenario: Custom metadata checks leave drawing code untouched
    Given a custom scene whose drawing function has a side effect
    When its namespaced identity and schedule are checked
    Then the result reports metadata validity without calling the drawing function

  # S10
  Scenario: A browser plays a registered scene with its narration
    Given a browser application registered "acme/checkout"
    When it opens a player for that scene
    Then the player shows the named stage and announces its first caption
    And the next control also advances the scene by keyboard

  # S11
  Scenario: An invalid custom identity or schedule is refused
    Given a custom scene with a core identity or unordered cues outside its duration
    When its definition is checked
    Then it is refused with the corresponding errors

  # S12
  Scenario: Failure on a later step prevents registration
    Given a custom scene whose drawing fails on its second step
    When the application registers the definition
    Then registration fails and the scene remains unavailable

  # S13
  Scenario: A registered identity cannot be replaced
    Given a browser application registered "acme/checkout"
    When it tries to register a different definition under that identity
    Then the original scene still plays

  # S14
  Scenario: Custom scenes stay outside the core catalog
    When an agent validates a spec for "acme/checkout" against the core catalog
    Then the catalog returns an unknown type error

  # S15
  Scenario: A custom stage follows the page theme in reduced motion
    Given a registered custom scene in a reduced-motion player
    When the page reassigns the scene surface token
    Then the stage uses that token and shows the held end of the current step

  # S16
  Scenario: Every published scene belongs to its documented family
    Given the eight published animation family pages
    When an agent lists scenes
    Then each scene identifies the family that documents it

  # S17
  Scenario: Legacy family filters find the canonical scenes
    Given the published animation family list
    When an agent lists scenes using "things" or "ideas"
    Then the result matches the corresponding canonical family filter
```
