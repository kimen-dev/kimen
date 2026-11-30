# Feature Specification: Read and select chart values

**Feature Branch**: `feat/080-charts-core`

## Contract

- The original five plots require `type`, `heading`, `description`, `data`, `x` and `y`. Bar and donut take a nominal or ordinal category. Line and area take a category, time or numeric position. Scatter requires two quantitative channels. Each quantitative measure accepts an aggregate and a closed number format. Line and scatter can override the vertical zero baseline. Scatter can include zero on the horizontal axis.
- Bar accepts `stacked`, `highlight` and `orientation`. Scatter accepts `size` and an item `label`. Donut accepts `center-label` and folds excess positive parts into a neutral slice with a localized label. The table keeps each original category. Named datasets use the trusted host’s `resolveSource` callback. Plain MCP hosts receive a static SVG for inline chart data from the same geometry used by the interactive chart.
- Bar, line and area sum repeated observations per category and series by default. Scatter keeps every point unless the author asks for aggregation. Invalid or missing measures keep their category positions. They create gaps in trends, have no bars and appear as “—” in View data. An unrepresentable total also appears as “—”. Stacked geometry and donut shares use normalized values when needed to preserve their proportions.
- Vertical bars scroll horizontally inside the frame when the available plot width would put category bands below 24 CSS pixels. Horizontal bars reserve at least 28 CSS pixels per category. Keyboard navigation includes every band and reveals an offscreen selection.
- `ki-select` carries a row for an individual value or the channel fields for an aggregate, plus scalar `category`, `series` and `value` fields. The guarded action copies these validated scalars. A missing series uses an empty string. A category band with several series shows all values and activates its first series. Separate labels localize controls, chart instructions and computed summaries.

- Funnel uses category and measure channels, with stage order taken from first appearance. Nonnegative amounts use a zero baseline. It shows the share of the first stage and conversion from the previous stage. A zero denominator has no percentage. The stage highlight uses the existing highlight prop.
- Histogram takes raw quantitative x values. The engine counts values in equal-width intervals, including the final upper edge. Set `bins` (1–100, default 10) or `bin-width`, with width taking precedence. A fixed `domain` is an increasing pair of endpoints and excludes outside measurements. The last interval may be shorter when width does not divide the range. Explicit widths that need more than 100 intervals are invalid. Optional `markers` annotate reference values and appear in View data.
- Combo takes category x, quantitative y and a required `line` with a field and label. Both measurements inherit the y unit and formatter, using one scale that includes zero. A missing line value leaves a gap. Repeated line observations in a category are averaged. Optional `stacked` and `color` apply to the bars, and an ungrouped bar uses the neutral palette slot.
- Radar uses category x for score names, quantitative y for values and color for item names. The required ordered `axes` list names each of the five to eight string categories once. It sets the spoke, table and keyboard order independently of row order. Two or three named items supply complete scores from zero to `max` (default 100).
- Sankey takes `nodes` and `links` directly. Up to 64 nodes have unique IDs, names and nonnegative integer columns. Up to 200 positive links run to a later column. Nodes use the larger of their incoming and outgoing totals; links use one linear thickness scale. Navigation follows reading order through columns and includes flows and nodes. Flow shares use the total volume introduced at all nodes, including additions downstream. Isolated nodes remain inspectable with a zero-flow marker. A highlight matches a node ID or label and uses a route pattern in forced colours.
- Structured settings are properties on the element and closed records or bounded arrays in the guarded contract. Computed labels use overridable label props. The added types use the shared chart frame, tooltip, data disclosure, keyboard model and static SVG render path.

## Derived from

- Frame and heading derive from `ki-card`. Grid and baseline derive from `ki-divider`. Text uses card and caption typography.
- Bars and filled areas derive from `ki-progress`. Dots and markers derive from `ki-indicator`. Series take categorical chart colors. Material 3 light gold is the sole exception to the 3:1 mark floor. The legend or View data always provides the exact value. Inactive bar and donut marks use an opaque outline. Forced colours distinguish series with patterns and direct labels.
- Funnel and histogram reuse the chart bars derived from `ki-progress`. Combo adds the same trend stroke; radar uses the chart area and indicator marks. Reference lines and radar spokes derive from `ki-divider`. Sankey bands and nodes use chart series and label tokens, with node values using card typography.
- The value popup derives from `ki-tooltip` using its inverse surface and elevation. The inline SVG supplies its reference point.
- The native data disclosure uses the `ki-button` quaternary xs tokens. The native table derives from compact `ki-table` styling.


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
  Scenario: Read conversion between funnel stages
    Given ordered stages with 100 visits and 40 activations
    When the reader opens the funnel
    Then activations show 40 percent of visits and a 60 percent drop-off

  # S16
  Scenario: Read a distribution from raw measurements
    Given measurements of 0, 10, 20 and 30 and bin boundaries from 0 to 30 every 10
    When the reader opens View data for the histogram
    Then the three bins have counts of 1, 1 and 2
    And the table lists the reference measurements

  # S17
  Scenario: Compare a bar with a line on one scale
    Given daily totals and their moving average in runs
    When the reader inspects a day with both measurements
    Then the chart shows both values against one vertical scale

  # S18
  Scenario: Compare item scores by dimension
    Given two models with five complete scores in a declared axis order
    When the reader moves to the next axis with the keyboard
    Then the chart follows the declared order and announces both models’ scores

  # S19
  Scenario: Traverse Sankey nodes and flows
    Given 100 requests flowing from Intake to Resolved
    When the reader navigates the Sankey with the keyboard
    Then Intake, its flow to Resolved and Resolved can each be inspected

  # S20
  Scenario: Disclose every Sankey flow
    Given requests branching into two outcomes
    When the reader opens View data
    Then a named table lists both flows and their values

  # S21
  Scenario: Refuse incompatible advanced chart options
    Given a chart specification that sets a separate line scale or options from a different plot
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S22
  Scenario: Repaint advanced marks through chart tokens
    Given a histogram with data
    When the page reassigns the first chart color
    Then the bin fill follows the new color

  # S23
  Scenario: Explain an incomplete radar data set
    Given two items without a complete set of five shared scores
    When the reader opens the radar chart
    Then the chart shows its description and an empty state
```

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S7, S8, S9, S11, S12, S14, S15, S16, S17, S21, S23 |  |
| Keyboard path | S5, S6, S13, S18, S19 |  |
| Assistive-tech outcome | S5, S6, S18, S19, S20 |  |
| Form participation | N/A | Read-only data display. |
| Theming | S10, S22 |  |
