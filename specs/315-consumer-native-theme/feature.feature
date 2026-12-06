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
    Then native token values, including relative lengths and typography, agree with the corresponding web profile

  # S3
  Scenario: Incompatible compiled theme data fails at build time
    Given compiled theme data with an unknown version or a missing or malformed profile entry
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
