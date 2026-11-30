# Feature Specification: Read and select chart values

**Feature Branch**: `feat/080-charts-core`

## Contract

- Required properties are `type`, `heading`, `description`, `data`, `x` and `y`. The catalog uses `heading` as its JSON property too. Channels specify a field, its type, optional aggregation and a closed number or date format. One optional color channel groups series.
- Bar accepts `stacked`, `highlight` and `orientation`. Scatter accepts `size` and an optional item `label` channel. Donut accepts `center-label` and folds excess positive parts into a neutral, localized Other. A named `data.source` is read by the trusted host through `resolveSource`; catalog specs cannot set that property.
- `ki-select` carries a row for an individual value or the channel fields and aggregate for a computed value. For a category with multiple series, navigation inspects the whole band and activation uses its first series. Separate labels localize the controls, chart role, instructions and computed summaries.

## Derived from

- Frame and heading derive from `ki-card`. Grid and baseline derive from `ki-divider`. Text uses card and caption typography.
- Bars and filled areas derive from `ki-progress`. Dots and markers derive from `ki-indicator`. Series take categorical chart colors. Gold is 2.8:1 on white and 2.51:1 on the Material 3 light card, with exact values in the table.
- The value popup derives from `ki-tooltip` using its inverse surface and elevation. The inline SVG supplies its reference point.
- The data disclosure uses `ki-button` quaternary xs. The native table derives from compact `ki-table` styling.


## Gherkin Scenarios

```gherkin
Feature: Read and select chart values

  # S1
  Scenario: Show comparisons with bars
    Given labelled values across categories and series
    When the reader opens a bar chart
    Then bars support single, grouped, stacked and horizontal comparisons

  # S2
  Scenario: Show trends and relationships
    Given values over time and paired measures
    When the reader opens the corresponding line, area or scatter chart
    Then the plotted marks use one measure scale per axis

  # S3
  Scenario: Show the parts and their total
    Given positive parts of one whole
    When the reader opens a donut chart
    Then the ring, total and labelled shares identify the parts

  # S4
  Scenario: Inspect and select a category from its band
    Given a comparison by category
    When the reader points to and activates a category band
    Then the chart displays its values and reports the selected datum

  # S5
  Scenario: Inspect and select from the keyboard
    Given a focused chart with multiple values
    When the reader navigates and activates values with the keyboard
    Then the chart announces the current value and reports the selection

  # S6
  Scenario: Read the chart as a table
    Given a chart with data
    When the reader activates View data
    Then a named table lists the values and can be hidden again

  # S7
  Scenario: Resolve named data through the application
    Given a chart that names a dataset
    When the application supplies a resolver
    Then the chart displays the resolved data

  # S8
  Scenario: Explain unavailable data
    Given a named dataset without a resolver
    When the reader opens the chart
    Then the chart shows its description and an empty state

  # S9
  Scenario: Follow the available space and reading direction
    Given a chart in a right-to-left layout
    When the containing region becomes narrower
    Then the plot fits the container and the category order follows the reading direction

  # S10
  Scenario: Strengthen the plot grid in more contrast
    Given a chart with axes and grid lines
    When the page requests more contrast
    Then the chart strengthens the grid and baseline
```

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S7, S8, S9 |  |
| Keyboard path | S5, S6 |  |
| Assistive-tech outcome | S5, S6 |  |
| Form participation | N/A | Read-only data display. |
| Theming | S10 |  |
