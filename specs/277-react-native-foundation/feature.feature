Feature: Kimen React Native foundation
  Apps can use the same component contract and theme on native screens.

  # S1
  Scenario: A native component exposes the reviewed web contract
    Given a native toggle whose web contract names the new selection in its change notification
    When an app reads the native contract
    Then the change callback exposes the selection as a boolean
    And the reviewed browser-only members are absent

  # S2
  Scenario: An incomplete native component cannot enter the public inventory
    Given a native button has been declared available
    When its component or public props drift from the reviewed contract
    Then the native inventory check fails

  # S3
  Scenario: A device scheme selects the matching theme
    Given an app follows the device scheme for Material 3
    When the device requests dark appearance
    Then the app receives the Material 3 dark token composition

  # S4
  Scenario: An explicit scheme takes precedence
    Given an app requests light appearance while its device requests dark
    When the app selects its theme
    Then the app receives its light token composition

  # S5
  Scenario: Increased contrast also reduces transparency
    Given the device requests increased contrast
    When the app selects its theme
    Then the contrast and reduced-transparency values apply together

  # S6
  Scenario: Accessibility preferences remain independent
    Given the device requests reduced motion, bold text and larger text
    When an app reads its display preferences
    Then reduced motion and bold text are enabled
    And the app receives the device text scale

  # S8
  Scenario: Applications select named glyphs
    Given an app has registered its close glyph
    When the app requests a glyph by name
    Then the registered close geometry is available
    And an unknown name has no geometry

  # S9
  Scenario: Native components share portable logic
    Given an existing helper has a native consumer
    When a browser dependency enters that helper's import graph
    Then the shared-logic check fails

  # S10
  Scenario: A button needs the loading theme only while it loads
    Given an app supplies the button theme without the loading indicator theme
    When the app shows a button that is not loading
    Then the button renders
    And a loading button still names the missing loading theme

  # S11
  Scenario: Automation finds every native component
    Given an app gives a native component a test identifier
    When an automation tool looks the identifier up
    Then it finds the component's outermost native view
