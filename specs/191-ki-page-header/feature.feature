Feature: Identify and act on the current page with ki-page-header

  # S1
  Scenario: Move actions below the title on a narrow page
    Given a Deployments header with settings and deploy actions
    When the available width narrows
    Then the actions appear below the title and remain visible

  # S2
  Scenario: Reach actions in reading order
    Given a header with a breadcrumb link and a Deploy action
    When the reader tabs forward from the breadcrumb link
    Then the Deploy action receives focus before the tabs

  # S3
  Scenario: Expose the page title and location
    Given a page header with a named location breadcrumb
    When assistive technology inspects the header
    Then Deployments is the level-one heading and the breadcrumb is a named landmark

  # S4
  Scenario: Reassign the title ink
    Given a header with its title ink overridden
    When the reader views the page
    Then the title uses the reassigned ink

  # S5
  Scenario: The description uses the body text weight
    Given an onmars page header with a supporting description
    When the header appears
    Then the description uses the onmars body text weight
