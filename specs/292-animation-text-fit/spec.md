# Feature Specification — Animation text fit warnings

**Spec** 292-animation-text-fit

## Public contract

The MCP scene and explainer validators report estimated clipping separately from structural errors. Every fit warning identifies the indexed field path, slot, estimated capacity, estimated rendered text and text that may be cut. These estimates use the default theme and the SVG storyboard renderer's glyph advances. Browser shaping and kerning can change the result. Ordinary playback displays the scene without author diagnostics. Catalog validation remains structural and synchronous.

Scene descriptions report approximate text capacity in graphemes for the example layout. Indexed fields use `[]` in the path. The estimate uses a mixed glyph sample and can vary with the text's actual glyphs and with the number and size of slots.

## Derived from

The shared Stage fitting functions and the SVG storyboard's existing default-theme measurements supply the layout. The authoring tools report estimates. Viewer playback uses its resolved stage typography.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5 | |
| Keyboard path | N/A | Fit feedback has no interactive control. |
| Assistive-tech outcome | S3 | Playback keeps author diagnostics out of the live region. |
| Form participation | N/A | Scenes have no form value. |
| Theming | S4 | The player measures the glyphs rendered by the shipped font. |

## Gherkin

```gherkin
Feature: Animation estimates stage text that may be cut
  Scene authors can review the fitted text before publishing an explanation.

  # S1
  Scenario: A valid share label receives a fit warning
    Given a valid Part and whole scene with "Images" in a narrow share
    When the author validates the scene using MCP
    Then an estimated warning identifies the field, slot capacity and text that may be cut
    And the scene remains valid

  # S2
  Scenario: A scene description includes text capacities
    Given the Part and whole scene
    When an agent describes that scene
    Then the description gives approximate capacities for its text slots

  # S3
  Scenario: The player displays a scene without author diagnostics
    Given a valid Part and whole scene with a label that will be cut
    When the viewer opens it
    Then the player displays the fitted scene without author diagnostics

  # S4
  Scenario: Kerning can change the fit of a label near the boundary
    Given the Part and whole scene with the label "ToToTo" in its ten percent share
    When the author compares the MCP estimate with browser playback
    Then MCP says the label may be cut and marks the result as estimated
    And the browser shows the full label with the shipped font

  # S5
  Scenario: An explainer warning identifies the nested scene
    Given a valid explainer with a long Process label in scene two
    When an author validates it using MCP
    Then the warning identifies the scene index and field path
    And the explainer remains valid
```
