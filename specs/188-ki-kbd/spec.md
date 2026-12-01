# Display a keyboard shortcut

## Public API

Use `keys` for one key or a plus-separated chord and `size="sm|md"` for its density. `Mod` displays Command on Apple platforms and Ctrl elsewhere. `Alt` displays Option on Apple platforms. Symbolic keys carry the spoken text from their corresponding `*-label` props. A trailing doubled plus denotes the plus key.

## Derived from

Static keycaps take their surface, corners and outline from `ki-badge`, with a bottom edge and a smaller noninteractive height. Typography uses the control caption scale. The outline uses the contrast-aware control edge so the key stays discernible in both schemes.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1 | |
| Keyboard path | N/A | Static keycaps do not receive focus. |
| Assistive-tech outcome | S2 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S3 | |

## Gherkin scenarios

```gherkin
Feature: Display a keyboard shortcut with ki-kbd

  # S1
  Scenario: Render a platform chord
    Given a shortcut written as "Mod+K"
    When a reader views the shortcut
    Then it shows the platform modifier followed by K as separate keycaps

  # S2
  Scenario: Expose the names of symbolic keys
    Given an Apple shortcut with the Command and Return glyphs
    When assistive technology reads the shortcut
    Then it reads Command and Enter in order

  # S3
  Scenario: Theme the keycap surface
    Given a shortcut with a reassigned keycap surface token
    When a reader views the shortcut
    Then the keycap uses the reassigned surface
```
