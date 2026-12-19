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


  # S7
  Scenario: Recent records preserve their numeric and status presentation
    Given a Dashboard with typed status and numeric columns and four records per page
    When the host renders the recent records
    Then status badges, grouped numbers, units and numeric alignment are visible
    And sortable columns and pagination remain operable

  # S8
  Scenario: Dashboard presents two distinct visual readings
    Given a Dashboard with a headline plot and a highlighted ranking
    When the host renders the charts
    Then each plot has one surface and the ranking shows filled bars behind its values

  # S9
  Scenario: Report cites separate spans in reading order
    Given a Report with two separately cited claims in its lead and next step
    When the host renders the Report
    Then each source marker immediately follows its supported claim
    And each marker opens its named source

  # S10
  Scenario: Report retains a three-metric reading row
    Given a Report with three cited metrics in a narrow host
    When the host renders the article
    Then all three metrics remain side by side with one card surface apiece
    And the chart has one surface and an operable data view
