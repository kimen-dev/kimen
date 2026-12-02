Feature: Animation reports stage text that will be cut
  Scene authors can review the fitted text before publishing an explanation.

  # S1
  Scenario: A valid share label receives a fit warning
    Given a valid Part and whole scene with "Images" in a narrow share
    When the author validates the scene
    Then a warning names the label path, slot capacity and cut text
    And the scene remains valid

  # S2
  Scenario: A scene description includes text capacities
    Given the Part and whole scene
    When an agent describes that scene
    Then the description gives approximate capacities for its text slots

  # S3
  Scenario: The player presents fit warnings and still renders
    Given a valid Part and whole scene with a label that will be cut
    When the viewer opens it
    Then the player displays the scene and reports the fit warning separately from errors
