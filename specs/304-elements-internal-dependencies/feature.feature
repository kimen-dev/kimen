Feature: Hosts register components with their rendering dependencies
  A host can define only the components it needs to render while keeping
  its catalog subset as the authority for agent-authored specs.

  # S1
  Scenario: Registering only a number input enables both stepper glyphs
    Given a host has selected only ki-number-input for registration
    When the host renders a number input with steppers using dependency-aware registration
    Then the Increase and Decrease buttons both display their glyphs
    And unrelated components remain undefined

  # S2
  Scenario: A registered helper remains outside the spec allowlist
    Given ki-icon is defined for rendering and the catalog subset contains only ki-number-input
    When the host renders a spec requesting ki-icon
    Then the renderer rejects the component as outside the catalog subset
    And the surface stays empty
