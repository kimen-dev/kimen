Feature: Orbit theme
  Orbit can use Kimen controls while keeping its visual identity and appearance preference.

  # S1
  Scenario: Opt in to the Orbit palette
    Given a page loads Kimen tokens and the Orbit theme stylesheet
    When the page or a region selects the Orbit theme
    Then its Kimen controls use Orbit colors, fonts and control geometry

  # S2
  Scenario: Follow the system appearance
    Given the Orbit theme is active and the host follows the system appearance
    When the system prefers light or dark appearance
    Then the Orbit surface matches the corresponding palette

  # S3
  Scenario: Pin an appearance
    Given the Orbit theme is active
    When the host pins light or dark appearance
    Then the Orbit surface uses the pinned palette regardless of the system appearance

  # S4
  Scenario: Keep text and controls distinguishable
    Given the Orbit theme is active
    When the page shows Kimen controls
    Then text and non-text control indicators meet the required contrast in both appearances
