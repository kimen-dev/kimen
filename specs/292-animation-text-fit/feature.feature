Feature: Animation estimates stage text that may be cut
  Scene authors can review the fitted text before publishing an explanation.

  # S1
  Scenario: A valid share label receives a fit warning
    Given a valid Part and whole scene with "Images" in a narrow share
    When the author validates the scene using MCP
    Then an estimated warning identifies the field, slot capacity and text that may be cut
    And the scene remains valid

  # S2
  Scenario: A scene description includes text capacities
    Given the Part and whole scene
    When an agent describes that scene
    Then the description gives approximate capacities for its text slots

  # S3
  Scenario: The player displays a scene without author diagnostics
    Given a valid Part and whole scene with a label that will be cut
    When the viewer opens it
    Then the player displays the fitted scene without author diagnostics

  # S4
  Scenario: Kerning can change the fit of a label near the boundary
    Given the Part and whole scene with the label "ToToTo" in its ten percent share
    When the author compares the MCP estimate with browser playback
    Then MCP says the label may be cut and marks the result as estimated
    And the browser shows the full label with the shipped font

  # S5
  Scenario: An explainer warning identifies the nested scene
    Given a valid explainer with a long Process label in scene two
    When an author validates it using MCP
    Then the warning identifies the scene index and field path
    And the explainer remains valid
