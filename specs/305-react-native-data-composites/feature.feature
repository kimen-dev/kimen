Feature: Inspect and act on native data composites
  People can compare data and complete actions with their device's accessibility controls.

  # S1
  Scenario: Accessibility activation selects one chart value
    Given a chart with April revenue of 52 and its data visible
    When the person activates April revenue with assistive technology
    Then the app receives one selection for April revenue of 52

  # S2
  Scenario: Accessibility activation changes one table selection
    Given a selectable table with an unchecked Billing API record
    When the person checks Billing API with assistive technology
    Then the app receives one selection update with the Billing API key

  # S3
  Scenario: Large text keeps the whole record readable
    Given a native table with long header and record names at double text size
    When the person reads the table
    Then the whole header and record names remain available
