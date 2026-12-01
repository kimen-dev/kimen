Feature: Dashboard and Report patterns
  # S1
  Scenario: Dashboard opens on metrics, trends and recent records
    Given a Dashboard with runs and top tools
    When the host expands the page
    Then metrics, a main chart, a ranking and recent records are present

  # S2
  Scenario: A Report connects its claims to their sources
    Given a Report with a supported finding and a next step
    When the host expands the page
    Then each citation names a source in that report

  # S3
  Scenario: Dashboard reflows in a narrow surface
    Given a narrow host surface with a custom base color
    When the host renders a Dashboard
    Then the chart panels stack, the page has one main heading and the base color applies

  # S4
  Scenario: Report exposes its sources and chart data
    Given a complete Report
    When the host renders the article
    Then it has one main heading, named citations and a chart data control

  # S5
  Scenario: Named rows must come from the host
    Given a block requesting daily runs
    When the host prepares the block
    Then it accepts that dataset only if the host provided it

  # S6
  Scenario: A keyboard user can choose the Dashboard period
    Given a Dashboard with 7 days selected
    When the person switches to 30 days by keyboard
    Then the host receives the selected period
