# Feature Specification: Kimen theme checker

**Feature Branch**: `feat/theme-checker-060`

**Created**: 2026-11-27

**Status**: Approved on 2026-11-27.

## Problem

Integrator feedback A3 and P1 identified overrides that silently fail: names
inferred from sibling tokens, bare numbers in dimension tokens used by CSS
math, and assignments to tokens with no Kimen readers. Preference modes can
also override a theme's assignments to their base tokens.

## Public API and decisions

- `kimen-tokens check-theme <file.css…>` reports each finding with its file,
  line, column and fix. `npx @kimen/tokens check-theme <file.css…>` runs the
  same command. `--json` emits an array of findings in input
  order. The process exits 1 for errors and 0 for a clean or warnings-only run.
- `checkTheme(css, { file? })` from `@kimen/tokens/check-theme` returns the
  same findings as data. The MCP tool `check_theme` accepts CSS text as `css`
  and an optional `file` label, and returns the same array under `findings`.
  The MCP tool accepts up to 65,536 UTF-16 code units of CSS per call.
- Unknown tokens and overrides of private values, unitless dimensions, definite type
  mismatches and preference overrides of mode-controlled base tokens are
  errors. Give nearby public names where possible, and prefer the unprefixed
  name when a guessed `md-` infix is the only difference.
- Color tokens accept the shapes of CSS color values and substitutions.
  Clearly incompatible literals, such as strings, numbers and URLs, are errors.
- Accept CSS keywords used for sizing, including `auto`, and leave the
  arithmetic and substitution inside CSS functions to the browser. Issue an
  `unread-token` warning only for a token in the inventory's component layer
  that no Kimen component reads and no shipped token aliases. Applications
  can override semantic, palette and primitive tokens for their own CSS
  without receiving unread warnings. Kimen's own Material 3 stylesheet
  follows the same rule.
- Suggest the mode value token that wins in the active preference. Generate
  the token types, reads and mode mappings from the same build that emits the
  installed stylesheets. The generated bindings to those mode values and the
  published private defaults pass validation. Checking runs offline.
- Warn when a floating panel's fill resolves to a translucent color and its
  backdrop filter resolves to `none` in either scheme. The component token
  inventory supplies the pairs by panel role and matching token names.
  The checker resolves declarations and aliases within a single CSS rule.
- A preference attribute activates a mode when it selects the required setting
  on the document root or a theme root. The checker carries the mode into
  descendants of that root. Relational and negating conditions alone do not
  activate a mode.

## Gherkin Scenarios

```gherkin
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
```

### Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21 | |
| Keyboard path | | This tool has no component interaction. |
| Assistive-tech outcome | | This tool has no rendered surface. |
| Form participation | | This tool has no form control. |
| Theming | | The tool checks CSS declarations without rendering components. |

## Constitutional surface and scope

This is an additive tooling API. The token build owns the generated data and
the CLI, and the MCP binary bundles the same checker for use over stdio.

## Amendment, 2026-11-29

The founder adopted the [onmars component rules](../../DESIGN.md#component-rules).
Theme authors opt in with `checkTheme(css, { theme: 'onmars' })`,
`kimen-tokens check-theme --theme onmars`, or `theme: "onmars"` in the MCP
tool arguments. The additional findings are warnings. General-purpose checks
still apply to all themes. The onmars audit checks token owners without a
reference design. It follows component token aliases, checks paired control
heights and corners, and warns when a component's host or main part is a button
and the shipped token inventory provides neither hover nor active feedback.
The repository test compares the shipped theme to the
[exceptions file](../../packages/tokens/theme-checker/onmars-exceptions.json).
Each entry records the finding, token, shipped value and reason. The published
checker reads the same file: a theme that keeps the shipped value gets no
warning, and any other value is checked as usual.

A shadow that aliases a focus ring shadow (`--ki-*-focus-ring-shadow`) or a
`--ki-focus-*` token is a focus halo, not elevation, so the onmars shadow rule
ignores it (S18). A focus name alone does not exempt a shadow.

A height that aliases a target size (`--ki-size-target-*`, such as the 44px
touch row minimum) is a touch target, not a control height, so the onmars
control height rule ignores it (S19). A 44px height that does not alias a
target size is still reported.

## Amendment, 2026-11-30

Kimen uses line-height lengths for text and row sizing. For a nonzero bare
number, the checker suggests multiplying the paired font-size token in
`calc()`, with a `rem` example when no public pair exists (S20). Other
dimension fixes follow the token's default unit when available, including
`em` for letter spacing (S21). Bare zero still gets `0px` (S2).
