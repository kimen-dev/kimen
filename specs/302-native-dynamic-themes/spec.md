# Spec 302 · Dynamic native themes

## Derived from

Desktop integration feedback, item 11, and the token projection in the
[React Native foundation](../277-react-native-foundation/plan.md).
The [web theming contract](../001-tokens-theming/feature.feature) supplies the
reference palettes. Apps can supply their own theme through the native provider.
The token build and native generator share one registry of scheme compositions.
Each registered theme can declare its own scheme files and component overlays.
An overlay follows the component base and inherits its token contract.
The native contrast guarantee covers registered themes whose tokens pass the
build gate. Apps are responsible for contrast when they override component
tokens. The registry checks that `ki-surface-base` resolves to an opaque color
in every scheme and contrast mode, including reduced transparency.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6 | Covers discovery, package consumption and verification. |
| Keyboard path | | Theme imports add no keyboard interaction. |
| Assistive-tech outcome | | Existing native controls retain their accessibility contracts. |
| Form participation | | Theme imports add no form behavior. |
| Theming | S1, S2, S4, S5, S6 | Every registered palette is available in both schemes and can ship independently with an opaque base. |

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

  # S6
  Scenario: A translucent theme base is rejected
    Given a registered theme resolves its surface base to a translucent color in a scheme and contrast mode
    When the themes are built
    Then generation rejects the theme before writing output and identifies the theme, scheme, mode and value
```

## Native applicability

This contract covers the native package's themes and build. Component
matrices in the native lots cover their web scenario IDs. The
[Calendar contract](../234-ki-calendar/spec.md#native-s5-backing-and-contrast)
records how Calendar uses the opacity invariant.
