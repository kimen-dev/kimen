# Orbit theme

Orbit can adopt Kimen components while preserving its desktop visual identity.

- Load `@kimen/tokens/css/orbit` after the standard Kimen token sheet or after the core and relevant component sheets. Select it with `data-ki-theme="orbit"` on the document or a region.
- The host controls the color scheme through the system preference or `data-ki-color-scheme`. The dark and light canvas colors are `#131316` and `#f7f7f8`.
- Orbit supplies Inter Variable and JetBrains Mono. The stylesheet declares the family stacks.
- Text and controls meet the contrast floors of 4.5:1 and 3:1. Roles with no corresponding Orbit design token use existing Kimen values.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1 | |
| Keyboard path | N/A | Existing component contracts cover keyboard interaction. S4 covers focus visibility. |
| Assistive-tech outcome | N/A | Existing component contracts cover names, roles and states. |
| Form participation | N/A | Existing form controls retain their own contracts. |
| Theming | S1, S2, S3, S4 | |

## Gherkin

```gherkin
Feature: Orbit theme
  Orbit can use Kimen controls while keeping its visual identity and appearance preference.

  # S1
  Scenario: Opt in to the Orbit palette
    Given a page loads Kimen tokens and the Orbit theme stylesheet
    When the page or a region selects the Orbit theme
    Then its Kimen controls use Orbit colors, fonts and control geometry

  # S2
  Scenario: Follow the system appearance
    Given the Orbit theme is active and the host follows the system appearance
    When the system prefers light or dark appearance
    Then the Orbit surface matches the corresponding palette

  # S3
  Scenario: Pin an appearance
    Given the Orbit theme is active
    When the host pins light or dark appearance
    Then the Orbit surface uses the pinned palette regardless of the system appearance

  # S4
  Scenario: Keep text and controls distinguishable
    Given the Orbit theme is active
    When the page shows Kimen controls
    Then text and non-text control indicators meet the required contrast in both appearances
```
