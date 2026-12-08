Feature: Check Kimen theme CSS
  Theme authors and agents can correct token overrides before shipping them.

  # S1
  Scenario: An unknown default-size token gets a public replacement
    Given a theme declares "--ki-switch-md-track-width"
    When the author checks the stylesheet
    Then the finding identifies the file and line and suggests "--ki-switch-track-width" as an error

  # S2
  Scenario: Unitless zero gets a length fix
    Given a theme sets "--ki-button-label-padding-inline" to "0"
    When the author checks the stylesheet
    Then the checker reports an error and suggests "0px"

  # S3
  Scenario: Only unread component tokens yield advisories
    Given a theme overrides semantic, primitive and component tokens that Kimen does not read
    When the author runs the theme checker
    Then the checker warns about the component override and exits successfully

  # S4
  Scenario: A more-contrast override gets the mode token as a fix
    Given a theme overrides "--ki-text-supporting" inside the more-contrast media query
    When the author checks the stylesheet
    Then the checker reports an error and suggests "--ki-contrast-more-text-supporting"

  # S5
  Scenario: Material 3 follows the same rules as any theme
    Given Kimen's built Material 3 stylesheet and a copy with an extra comment
    When the author runs the theme checker
    Then neither version reports errors or warnings

  # S6
  Scenario: Every interface reports the same findings
    Given a stylesheet with token mistakes and the same filename on all interfaces
    When the author checks it via MCP, the CLI and the function export
    Then all three interfaces return the same findings in source order

  # S7
  Scenario: Palette, primitive and aliased tokens pass their unread checks
    Given a theme overrides unused palette and primitive tokens and a component token read through an alias
    When the author checks the stylesheet
    Then the checker returns no findings

  # S8
  Scenario: The installed checker has a Kimen-specific command
    Given the @kimen/tokens package is installed
    When the author looks up its executable
    Then kimen-tokens is the package's only command

  # S9
  Scenario: Clearly incompatible color values get a type error
    Given a theme assigns CSS colors, substitutions, and incompatible literals to a color token
    When the author checks the stylesheet
    Then only the incompatible literals produce type errors

  # S10
  Scenario: Declared preferences apply from document and theme roots
    Given a theme checks preference settings on roots, ancestors, and related elements
    When the author checks the stylesheet
    Then the checker suggests mode tokens only for preferences applied to the target by a document or theme root

  # S11
  Scenario: A translucent floating panel without a backdrop filter gets a warning
    Given a theme sets a translucent floating panel fill and disables its backdrop filter
    When the author checks the stylesheet
    Then the checker warns about the floating panel fill
    And intentionally translucent scrims are exempt

  # S12
  Scenario: Onmars reports component rules violations
    Given an onmars stylesheet overrides component shapes, shadows and color roles
    When the author checks it as onmars
    Then the checker warns about overrides that break the onmars component rules

  # S13
  Scenario: A button without pointer feedback gets a warning
    Given onmars components without a reference design include buttons, links and landmarks
    When the author checks their tokens as onmars
    Then the checker warns only for buttons with neither hover nor pressed feedback tokens

  # S14
  Scenario: Theme authors choose when to check onmars rules
    Given a stylesheet uses a shape that onmars disallows
    When the author checks it with and without the onmars option
    Then only the onmars check warns about that shape

  # S15
  Scenario: Every checker interface accepts the onmars option
    Given an onmars stylesheet with a component rule violation and the same filename on all interfaces
    When the author checks it as onmars via MCP, the CLI and the function export
    Then all three interfaces return the same onmars warnings

  # S16
  Scenario: Approved onmars exceptions cover existing deviations
    Given the shipped onmars stylesheet and the documented exceptions
    When the maintainer audits its component tokens
    Then each violation has a matching exception with a written reason
    And the published checker reports none of them while the shipped value is kept

  # S17
  Scenario: Reference families are outside the onmars component rules
    Given a stylesheet overrides tokens from families with and without a reference design
    When the author checks it as onmars
    Then only families without a reference design receive onmars component warnings

  # S18
  Scenario: A focus halo is not an onmars elevation
    Given an onmars stylesheet gives a focused control a halo that aliases a focus ring shadow
    When the author checks it as onmars
    Then the checker does not warn about that halo

  # S19
  Scenario: A touch target minimum is not an onmars control height
    Given an onmars stylesheet sizes a touch row with a height that aliases a target size
    When the author checks it as onmars
    Then the checker does not warn about that height

  # S20
  Scenario: A unitless line height gets a length fix that preserves row sizing
    Given a theme sets paired and unpaired line-height tokens to "1.5"
    When the author checks the stylesheet
    Then the checker explains that components use line-height lengths to size rows
    And it suggests multiplying the paired size token by "1.5" or using a rem length when there is no pair

  # S21
  Scenario: Unitless letter spacing gets a font-relative fix
    Given a theme sets "--ki-font-letter-spacing-spaced-out" to "0.02"
    When the author checks the stylesheet
    Then the checker reports an error and suggests "0.02em"
