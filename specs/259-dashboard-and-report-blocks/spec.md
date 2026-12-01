# Dashboard and Report patterns

## Derived from

Dashboard uses the page header and segmented control for scope and period, Stat and Sparkline for metrics, Chart for the primary and ranked plots, and DataTable for recent records. Report uses the page header, AI Label, Stat, Chart, Citation and Sources inside a reading column. Chart and metric panels use Card surfaces.

Chart channels use structured field names. Trusted named datasets resolve synchronously to rows before expansion, and recent records are bounded to five. Report uses a citation on each finding, number and next step. Source IDs are scoped to the authored report. Standalone surfaces use local source excerpts with citation buttons. Hosts that admit an origin can supply source links.

| Family | Scenarios | Rationale |
| --- | --- | --- |
| Core behavior | S1, S2, S5 | |
| Keyboard path | S6 | |
| Assistive-tech outcome | S3, S4 | |
| Form participation | N/A | No data entry. |
| Theming | S3 | |

## Behavior contract

```gherkin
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
```
