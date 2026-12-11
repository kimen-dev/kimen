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
