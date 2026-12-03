# Feature Specification: Elements registration with internal dependencies

**Feature Branch**: `feat/elements-internal-dependencies`

A host can choose a list of Elements to register before it renders. The
registration covers the chosen Elements and their rendering dependencies.
The host passes its original catalog subset to the guarded renderer.

## Derived from

- Desktop integration feedback for Kimen 0.9.0, point 7.
- Spec 167 for the existing lazy loader and spec 028 for guarded rendering.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4 | |
| Keyboard path | | N/A. Registration adds no interaction. |
| Assistive-tech outcome | | N/A. Registration preserves the existing stepper button names. |
| Form participation | | N/A. Registration adds no form behavior. |
| Theming | | N/A. Registration adds no styles or tokens. |

## Gherkin

```gherkin
Feature: Hosts register components with their rendering dependencies
  A host can define only the components it needs to render while keeping
  its catalog subset as the authority for agent-authored specs.

  # S1
  Scenario: Registering only a number input enables both stepper glyphs
    Given a host has selected only ki-number-input for registration
    When the host renders a number input with steppers using dependency-aware registration
    Then the Increase and Decrease buttons both display their glyphs
    And unrelated components remain undefined

  # S2
  Scenario: A registered helper remains outside the spec allowlist
    Given ki-icon is defined for rendering and the catalog subset contains only ki-number-input
    When the host renders a spec requesting ki-icon
    Then the renderer rejects the component as outside the catalog subset
    And the surface stays empty

  # S3
  Scenario: Internal glyphs stay outside the declared glyph list
    Given a host allows ki-icon and declares only the minus glyph for specs
    And the number input has registered its internal plus and minus glyphs
    When the host checks a spec asking for the plus glyph
    Then the renderer rejects the undeclared glyph

  # S4
  Scenario: Registering a filter bar leaves unused conditional glyphs unavailable
    Given a host allows ki-icon and relies on the default glyph eligibility
    And the host has registered a filter bar with its eager dependencies
    When the host checks a spec asking for the x glyph
    Then the renderer rejects the unavailable glyph
```
