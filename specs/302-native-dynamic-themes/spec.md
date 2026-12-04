# Spec 302 · Dynamic native themes

## Derived from

Desktop integration feedback, item 11, and the token projection in the
[React Native foundation](../277-react-native-foundation/plan.md).
The [web theming contract](../001-tokens-theming/feature.feature) and
[Orbit theme](../278-orbit-theme/feature.feature) supply the source palettes.
The token build and native generator share one registry of scheme compositions.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5 | Covers discovery, package consumption and artifact verification. |
| Keyboard path | | Theme imports add no keyboard interaction. |
| Assistive-tech outcome | | Existing native controls retain their accessibility contracts. |
| Form participation | | Theme imports add no form behavior. |
| Theming | S1, S2, S4, S5 | Every registered palette is available in both schemes and can ship independently. |

## Gherkin

```gherkin
Feature: Discover native themes from the token build
  Native apps can select any Kimen theme and ship only the themes they use.

  # S1
  Scenario: Web and native discover the same themes
    Given Kimen tokens define themes with light and dark schemes
    When the themes are built for web and native
    Then every theme has native data for both schemes
    And the existing CSS files match the reference build byte for byte

  # S2
  Scenario: A new web theme becomes importable in native
    Given a new theme is registered in the token build
    When the native package is regenerated
    Then apps can import its semantic selector and component groups through explicit package subpaths

  # S3
  Scenario: Missing and orphaned native theme artifacts fail verification
    Given a native theme output or its export is missing, or an output has no registered theme
    When generated outputs are checked
    Then verification rejects the package and identifies the affected path

  # S4
  Scenario: The public theme name type follows the registered themes
    Given a new theme is registered in the token build
    When the native package is regenerated
    Then NativeThemeName accepts exactly the registered theme names

  # S5
  Scenario: One theme import keeps other palettes out of the app
    Given a native app imports one theme selector and its component groups
    When the app is bundled
    Then only the selected theme contributes token data
```

## Native applicability

This lot changes the package-level theme API. It adds no component or
component behavior, so the component matrices in the existing native lots
continue to cover their web scenario IDs.
