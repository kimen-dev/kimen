# Application-owned native themes

Apps keep DTCG sources in their own repositories and use the same validated
appearance data for web and native. The Node build entry
`@kimen/react-native/build-theme` converts version 1 `CompiledConsumerTheme` data
with `createNativeTheme(compiled)`. It returns a provider selector and
component groups. The optional native output of `build-theme` emits a selector
and individually importable groups. The application supplies only the groups
needed by the views it uses.

The selector follows the native provider's scheme, density and accessibility
preferences, including reduced transparency under increased contrast.
Application theme identities are distinct from built-in names. Separate
versions of an application theme cannot exchange groups, even with the same
display name. The identity hook exposes that distinction, while the
existing theme hook retains the built-in name type. Invalid profiles and
values that the native projection cannot represent fail before output.
Relative typography resolves with the font basis of the view that paints it.

## Derived from

- [313, consumer theme build](../313-consumer-theme-build/spec.md) defines the
  version 1 data and its agreement with effective CSS.
- [302, native dynamic themes](../302-native-dynamic-themes/spec.md) defines
  per-group imports and the registry projection.
- [277, native foundation](../277-react-native-foundation/plan.md) defines
  selection, typography and native provider behavior.

## Scenario family coverage

| Family | Coverage | Justification |
| --- | --- | --- |
| Core behavior | S1, S3, S4, S5 |
| Theming | S1, S2, S4 |
| Keyboard path | | N/A — Theme selection adds no input interaction. |
| Assistive-tech outcome | S2 covers preference profiles. Views retain their existing semantics. |
| Form participation | | N/A — Theme selection adds no form behavior. |

## Native applicability

Button, Card and Markdown retain their existing applicability matrices.
S1 and S2 exercise their rendering with a new token source. Their public
component contracts continue to apply.

## Gherkin

```gherkin
Feature: Use an application-owned theme in native Kimen
  An application compiles one token source for its web and native views.

  # S1
  Scenario: Compiled application values paint a native button and card
    Given an app owns the DTCG theme used by its web views
    When the app builds and applies the same theme to its native views
    Then its button and card render with the app's colors, dimensions and typography

  # S2
  Scenario: Native values follow every web profile
    Given an application theme with both schemes, three densities and both accessibility modes
    When the app selects each of the eighteen profiles
    Then native values agree with the web profile using each component’s font context

  # S3
  Scenario: Incompatible compiled theme data fails at build time
    Given compiled theme data with an unknown version or an invalid or unsupported profile entry
    When the app creates a native theme
    Then the build identifies the unsupported version or names the affected profile and token

  # S4
  Scenario: Nested themes keep their own component groups
    Given an app uses built-in and application themes, including application themes with the same name
    When a native view opens inside a different theme
    Then only groups belonging to the selected theme can supply its component tokens

  # S5
  Scenario: The native app imports only the component groups it uses
    Given a native app uses the application theme for buttons and cards
    When the app bundles the theme selector and the required groups
    Then its bundle contains no unused component groups or built-in palettes
```
