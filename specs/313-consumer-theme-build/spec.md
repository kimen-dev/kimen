# Spec 313 · Build and verify an application-owned theme

## Derived from

The consumer extensibility audit, lot 2, and the registry and opacity
preflight in [spec 302](../302-native-dynamic-themes/spec.md). The web
cascade and mode semantics come from [the token contract](../001-tokens-theming/spec.md)
and [Your theme with Kimen](../../site/docs/src/content/docs/guides/your-theme.mdx).
The app selects the baseline, provides its own sources, and owns both outputs.
The CSS verifier accepts complete compiler-format stylesheets. The ordinary CSS
lint continues to accept partial overrides.

Both commands check the custom-property dependency graph in the default,
reduced-transparency and more-contrast cascades before choosing a scheme.
References in both branches of a `light-dark()` value count, and a cycle
diagnostic names the participating tokens. Density values are resolved
independently. The compiler format permits single-target `var()` references
and has no `@property` rules.

## Scenario Family Coverage

| Family | Scenario IDs | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S8, S9, S10, S11 | Build and verification outcomes through the CLI. |
| Keyboard path | | A stylesheet compiler adds no keyboard interaction. |
| Assistive-tech outcome | | The compiler adds no controls or accessibility-tree nodes. |
| Form participation | | The compiler adds no form behavior. |
| Theming | S1, S3, S4, S5, S7 | Schemes, preferences and density are observable in the compiled result and in rendered styles. |

## Gherkin

```gherkin
Feature: Build and verify an application-owned theme
  Applications compose their own DTCG values against Kimen's public token contract.

  # S1
  Scenario: A valid composition produces CSS and a versioned token result
    Given an application owns theme sources for both schemes, preferences and density
    When the application builds the theme
    Then it receives a complete stylesheet and resolved token data that agree in every profile

  # S2
  Scenario: An unresolved or private reference stops the build
    Given a source references a missing token or a private Kimen token
    When the application builds the theme
    Then it receives a diagnostic identifying the invalid reference
    And the output files are not changed

  # S3
  Scenario: An incomplete stylesheet fails public token coverage
    Given a theme stylesheet omits a public token
    When the application checks its contrast
    Then verification reports the missing public token

  # S4
  Scenario: Text and graphical roles meet their own contrast floors
    Given a complete stylesheet has text or a graphical role below its contrast floor for the active preference
    When the application checks its contrast
    Then verification identifies the pair, profile and applicable minimum

  # S5
  Scenario: A translucent base fails independently of contrast
    Given contrast pairs pass and the surface base is translucent in one appearance
    When the application checks the theme
    Then verification identifies the surface base and appearance

  # S6
  Scenario: The build rejects a theme that fails validation
    Given a composition fails contrast, opacity or coverage checks, leaks a layer value or would emit inconsistent outputs
    When the application builds the theme
    Then the build reports the failed check and does not change the outputs

  # S7
  Scenario: The compiled stylesheet paints readable content and controls
    Given the application loads the checked stylesheet from its own build
    When the browser renders the theme with the chosen scheme, preference and density
    Then computed text and graphical contrasts meet their role floors
    And nested regions retain the selected density

  # S8
  Scenario: The contrast check explains which stylesheets it reads
    Given a stylesheet that the theme compiler did not write
    When the author checks its contrast
    Then the check fails and says to compile the theme, starting from the onmars base

  # S9
  Scenario: The build warns about a ramp changed only in part
    Given a theme seeded from onmars sets one of the eleven brand tones
    When the application builds the theme
    Then the build warns which tones of the brand ramp it set and asks for the complete ramp

  # S10
  Scenario: A contrast failure explains what to change
    Given a theme whose button hover text falls below its minimum on a surface
    When the application builds the theme
    Then the failure names both tokens with their colours, the ratio and the minimum
    And it names the public token each colour comes from and a value that would pass

  # S11
  Scenario: The contrast check of a partial override says how to check it
    Given a stylesheet that overrides only some public tokens of onmars
    When the author checks its contrast
    Then the check fails, names the first missing tokens and says what to run instead
```

## Compiled profile contract for X3

X3 consumes the platform-neutral `CompiledConsumerTheme` object returned by
`buildTheme` or read from the compiled JSON output. Version 1 contains
`version: 1`, the application theme `name`, and 18 `profiles` keyed as
`scheme/density/mode`. Schemes are `light` and `dark`. Densities are
`default`, `compact` and `touch`. Modes are `default`,
`reduced-transparency` and `contrast-more`. More contrast also applies
reduced transparency.

Each profile maps all public kebab-cased token names, such as
`ki-text-high-em`, to resolved DTCG `{ type, value }` entries. Units and
composite values are preserved for projection. Legacy tokens without a
DTCG type use `type: null`. The builder verifies that each profile agrees
with the effective CSS before writing either output.

## Native applicability

This lot changes no components or component applicability matrices.
