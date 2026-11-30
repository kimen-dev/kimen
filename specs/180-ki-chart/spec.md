# Feature Specification: Read and select chart values

**Feature Branch**: `feat/080-charts-core`

## Contract

- The original five plots require `type`, `heading`, `description`, `data`, `x` and `y`. Bar and donut take a nominal or ordinal category. Line and area take a category, time or numeric position. Scatter requires two quantitative channels. Each quantitative measure accepts an aggregate and a closed number format. Line and scatter can override the vertical zero baseline. Scatter can include zero on the horizontal axis.
- Bar accepts `stacked`, `highlight` and `orientation`. Scatter accepts `size` and an item `label`. Donut accepts `center-label` and folds excess positive parts into a neutral slice with a localized label. The table keeps each original category. Named datasets use the trusted host’s `resolveSource` callback. Plain MCP hosts receive a static SVG for inline chart data from the same geometry used by the interactive chart.
- Bar, line and area sum repeated observations per category and series by default. Scatter keeps every point unless the author asks for aggregation. Invalid or missing measures keep their category positions. They create gaps in trends, have no bars and appear as “—” in View data. An unrepresentable total also appears as “—”. Stacked geometry and donut shares use normalized values when needed to preserve their proportions.
- Vertical bars scroll horizontally inside the frame when the available plot width would put category bands below 24 CSS pixels. Horizontal bars reserve at least 28 CSS pixels per category. Keyboard navigation includes every band and reveals an offscreen selection.
- `ki-select` carries a row for an individual value or the channel fields for an aggregate, plus scalar `category`, `series` and `value` fields. The guarded action copies these validated scalars. A missing series uses an empty string. A category band with several series shows all values and activates its first series. Separate labels localize controls, chart instructions and computed summaries.

- Heatmap uses categorical or temporal `x` columns, categorical `y` rows, and quantitative `color`. Repeated observations sum by default. The sequential scale spans observed values, including zero and negative values. Unreported coordinates use the empty color. `low-label`, `high-label` and `no-data-label` localize the scale.
- Bar-list uses categorical `x` and quantitative `y`. Values rank descending, ties keep source order, and missing values follow measured values. Negative bars extend from zero in the opposite direction. Optional `href-field` names a data field for row links. A grouped row links only if all its observations agree on the destination. Enter follows a linked row and selects an unlinked value. Data-driven destinations become native anchors when the chart renders.
- Tracker uses the same matrix of flat `data` rows as heatmap, including named sources. `color` names the status key field. `statuses` is a record keyed by status, with a label and a tone using `success`, `warning`, `danger` or `none`. A `summary` field can supply the first nonblank summary per row, read during cell inspection and shown in View data even for dense matrices. The last observation wins for repeated service-period pairs. Unknown and absent keys display the localized no-data label. Selection reports the status key as series and its zero-based period position as the numeric value.
- Both matrices maintain the current column when moving up or down. Dates sort chronologically and categories keep first appearance. Their tables show row, column and value, including missing cells. When a matrix exceeds 4,096 cells, View data lists the reported coordinates and the chart displays the localized table fallback.

## Derived from

- Frame and heading derive from `ki-card`. Grid and baseline derive from `ki-divider`. Text uses card and caption typography.
- Bars and filled areas derive from `ki-progress`. Dots and markers derive from `ki-indicator`. Series take categorical chart colors. Material 3 light gold is the sole exception to the 3:1 mark floor. The legend or View data always provides the exact value. Inactive bar and donut marks use an opaque outline. Forced colours distinguish series with patterns and direct labels.
- The value popup derives from `ki-tooltip` using its inverse surface and elevation. The inline SVG supplies its reference point.
- The native data disclosure uses the `ki-button` quaternary xs tokens. The native table derives from compact `ki-table` styling.


- Matrix cells derive from `ki-progress` and `ki-status`. The heatmap uses the sequential chart ramp, contrast-tested cell boundaries and patterned empty cells. The tracker pairs numbered cells with the same numbers, status icons and words in the legend. In forced colors heatmaps show numbered scale steps. Matrix axes use the chart caption styling.
- Ranked rows derive from `ki-list-item`, fills from `ki-progress` and links from `ki-link`. Labels wrap and values stay visible. All three forms use the chart tooltip and View data disclosure.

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

  # S11
  Scenario: Guard the chart channels and options
    Given a chart specification with settings for a different plot type
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S12
  Scenario: Send the selected value to the bound action
    Given a chart bound to a declared action
    When the reader selects a value
    Then the action receives its category, series and value as scalar data

  # S13
  Scenario: Reach categories in a dense comparison
    Given a comparison with more categories than fit at 24 pixels per target
    When the reader opens the comparison
    Then the plot scrolls inside the chart and every value remains reachable

  # S14
  Scenario: See chart marks in a plain MCP host
    Given a valid inline chart specification
    When a plain MCP host renders the specification
    Then the response contains an SVG of the chart

  # S15
  Scenario: Compare magnitude across two categories
    Given runs by hour and weekday with a zero and an unreported hour
    When the reader opens the heatmap
    Then the scale identifies the range and the unreported hour is distinct from zero

  # S16
  Scenario: Inspect a matrix with the keyboard
    Given a focused heatmap of runs by hour and weekday
    When the reader moves right and down
    Then the reader hears the value at the next weekday and next hour

  # S17
  Scenario: Read a ranking with long category names
    Given tools with long names and call counts in random order
    When the reader opens the bar list
    Then the list shows complete names and counts in descending order

  # S18
  Scenario: Open a destination in the ranking
    Given the active tool row links to its documentation
    When the reader presses Enter
    Then the browser follows that row's destination

  # S19
  Scenario: Inspect a period with status words
    Given two services with operational and outage periods
    When the reader inspects an outage
    Then the popup names the service and period and says "Outage"
    And the legend and data table use the same status words

  # S20
  Scenario: Restyle a heatmap through the sequential scale
    Given a heatmap of runs by hour and weekday
    When the page reassigns the highest sequential color
    Then the highest value repaints

  # S21
  Scenario: Guard the new plot channels and vocabulary
    Given a chart specification using a tracker tone, channel or setting outside its plot contract
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S22
  Scenario: Enforce URL policy on ranked destinations
    Given a chart specification with a destination outside the allowed URL policy
    When the guarded renderer validates the ranking
    Then it refuses the destination
```

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S7, S8, S9, S11, S12, S14, S15, S17, S19, S21, S22 |  |
| Keyboard path | S5, S6, S13, S16, S18 |  |
| Assistive-tech outcome | S5, S6, S16, S19 |  |
| Form participation | N/A | Read-only data display. |
| Theming | S10, S20 |  |
