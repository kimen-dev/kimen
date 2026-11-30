# Feature Specification: Read a compact trend

**Feature Branch**: `feat/080-charts-core`

## Contract

- `values` accepts comma-separated numbers or a number array, oldest first. `label` names the period. The guarded catalog also requires `heading` and `description` so generated trends carry a subject and finding.
- `tone` supports primary and neutral. `area` adds a 14% fill. Optional `width` and `height` accept pixel dimensions. Omitted width fills the container.

## Derived from

- Layout derives from the `ki-stat` chart slot. The trend takes the chart palette and line anatomy from `ki-chart`. Its terminal dot derives from `ki-indicator`.


## Gherkin Scenarios

```gherkin
Feature: Read a compact trend

  # S1
  Scenario: Draw a recent trend alongside a statistic
    Given a statistic and a sequence of values
    When the reader views the statistic
    Then a trend line and its endpoint appear alongside the number

  # S2
  Scenario: Update the trend with the metric
    Given a visible trend
    When the application replaces its recent values
    Then the line updates to show the new series

  # S3
  Scenario: Read a named trend with no extra focus stop
    Given a trend with a label that names the period
    When the reader navigates the statistic
    Then the trend is announced as a named image without adding a tab stop

  # S4
  Scenario: Handle incomplete data
    Given fewer than two finite observations
    When the trend is displayed
    Then no trend image is shown

  # S5
  Scenario: Fit the enclosing statistic
    Given a trend with no explicit width
    When the statistic changes width
    Then the sparkline fits the chart slot

  # S6
  Scenario: Keep supporting trends readable in dark mode
    Given a neutral sparkline
    When the reader switches to dark mode
    Then the sparkline uses the dark neutral series ink
```

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S4, S5 |  |
| Keyboard path | S3 |  |
| Assistive-tech outcome | S3 |  |
| Form participation | N/A | Read-only data display. |
| Theming | S6 |  |
