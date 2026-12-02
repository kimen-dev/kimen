# Feature Specification — Animation text fit warnings

**Spec** 292-animation-text-fit

## Public contract

Scene validation reports clipping separately from errors. Every warning identifies the indexed field path, the slot and its approximate capacity, the painted text and what the engine cut. A valid scene can still render and the existing schema limits continue to apply. The Node authoring tools use the default theme and the SVG storyboard's font metrics. The player measures with its resolved stage typography. Font shaping, locale, scene data and theme overrides can affect the fit.

Scene descriptions report approximate text capacity in graphemes for the example layout. Indexed fields use `[]` in the path. The estimate uses a mixed glyph sample and can vary with the text's actual glyphs and with the number and size of slots.

## Derived from

The shared Stage fitting functions and the SVG storyboard's existing default-theme measurements supply the layout. The player's validation feedback follows the existing plain-text alert treatment and announces fit warnings as a status.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2 | |
| Keyboard path | N/A | Fit feedback has no interactive control. |
| Assistive-tech outcome | S3 | The player reports warnings as a status. |
| Form participation | N/A | Scenes have no form value. |
| Theming | S3 | Warnings are measured with resolved stage typography. |

## Gherkin

```gherkin
Feature: Animation reports stage text that will be cut
  Scene authors can review the fitted text before publishing an explanation.

  # S1
  Scenario: A valid share label receives a fit warning
    Given a valid Part and whole scene with "Images" in a narrow share
    When the author validates the scene
    Then a warning names the label path, slot capacity and cut text
    And the scene remains valid

  # S2
  Scenario: A scene description includes text capacities
    Given the Part and whole scene
    When an agent describes that scene
    Then the description gives approximate capacities for its text slots

  # S3
  Scenario: The player presents fit warnings and still renders
    Given a valid Part and whole scene with a label that will be cut
    When the viewer opens it
    Then the player displays the scene and reports the fit warning separately from errors
```
