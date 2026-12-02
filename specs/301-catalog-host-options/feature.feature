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
