Feature: Page landmarks belong to the page
  Components supply local structure and labeled navigation.

  # S1
  Scenario: Component surfaces preserve the page landmark structure
    Given a page with a banner, main region and content information
    When the page renders Kimen component surfaces
    Then the page exposes its own banner, main region and content information
    And component templates create no additional landmarks of those kinds or complementary regions

  # S2
  Scenario: Component navigation exposes its purpose
    Given a page with Kimen navigation components
    When their navigation is available
    Then each navigation landmark has an accessible name
