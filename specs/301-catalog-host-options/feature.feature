Feature: Catalog options for an MCP host
  A host can advertise and enforce a catalog narrowed to the UI it supports.

  # S1
  Scenario: Filtered prompt guidance follows available props
    Given a catalog with card navigation removed and card interactions retained
    When the host asks for guidance for available props
    Then the prompt drops navigation instructions and keeps the remaining card guidance

  # S2
  Scenario: Catalog generation requires prop bindings in component guidance
    Given component guidance that names a prop without binding the sentence to it
    When the catalog is generated
    Then generation identifies the unbound reference

  # S3
  Scenario: A compact announcement carries the component tree shape
    Given a host offering cards, badges and charts
    When it derives a compact UI spec schema
    Then the schema accepts nested nodes of the offered types and rejects other types
    And it omits the detailed prop contracts

  # S4
  Scenario: A host fetches a full contract for one offered component
    Given an announced catalog containing charts and badges
    When the host requests the chart contract
    Then the returned schema enforces chart plot props and their limits
    And the common chart props are defined once

  # S5
  Scenario: Compact derivation requires a supporting target
    Given a host configured for strict structured output
    When it requests a compact schema or a component contract
    Then the emitter returns a target diagnostic
