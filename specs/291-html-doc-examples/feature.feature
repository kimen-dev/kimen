Feature: Published HTML usage examples work when copied
  Authors can rely on the HTML examples published with Kimen components.

  # S1
  Scenario: Every HTML usage example runs in a browser
    Given a component has HTML blocks in its usage examples
    When the examples gate runs
    Then each block renders in its own document with its inline scripts
    And it produces no page or console errors

  # S2
  Scenario: Example markup uses the published component contract
    Given a usage example configures or supplies content to a Kimen component
    When the examples gate checks the markup
    Then every component attribute and named slot used by the example exists in the published contract

  # S3
  Scenario: Rendered examples meet the shared accessibility checks
    Given a usage example has rendered
    When the examples gate checks its accessibility
    Then the example passes the shared accessibility audit
