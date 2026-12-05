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
