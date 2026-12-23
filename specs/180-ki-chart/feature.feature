Feature: Read and select chart values

  # S1
  Scenario: Show comparisons with bars
    Given labelled values across categories and series
    When the reader opens a bar chart
    Then bars support single, grouped, stacked and horizontal comparisons
    And long horizontal category labels wrap without vertical gridlines in onmars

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
    And the popup stays hoverable, clears the plot and closes on Escape

  # S5
  Scenario: Inspect and select from the keyboard
    Given a focused chart with multiple values
    When the reader navigates and activates values with the keyboard
    Then the single named plot stop announces the current value and reports the selection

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
    Given a narrow chart in a left-to-right layout
    When the region switches to right-to-left
    Then labels stay within the plot and category order follows the new direction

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
    Given a comparison with more categories than fit at the active density’s minimum target width
    When the reader opens the comparison
    Then the named plot scrolls inside the chart and every value remains reachable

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
    And all fills use the series color when no row is highlighted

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

  # S23
  Scenario: Read conversion between funnel stages
    Given ordered stages with 100 visits and 40 activations
    When the reader opens the funnel
    Then activations show 40 percent of visits and a 60 percent drop-off

  # S24
  Scenario: Read a distribution from raw measurements
    Given measurements of 0, 10, 20 and 30 and bin boundaries from 0 to 30 every 10
    When the reader opens View data for the histogram
    Then the three bins have counts of 1, 1 and 2
    And the table lists the reference measurements

  # S25
  Scenario: Compare a bar with a line on one scale
    Given daily totals and their moving average in runs
    When the reader inspects a day with both measurements
    Then the chart shows both values against one vertical scale
    And the crosshair marks the inspected category

  # S26
  Scenario: Compare item scores by dimension
    Given two models with five complete scores in a declared axis order
    When the reader moves to the next axis with the keyboard
    Then the chart follows the declared order and announces both models’ scores
    And the axis labels stay readable over the plot marks

  # S27
  Scenario: Traverse Sankey nodes and flows
    Given 100 requests flowing from Intake to Resolved
    When the reader navigates the Sankey with the keyboard
    Then Intake, its flow to Resolved and Resolved can each be inspected

  # S28
  Scenario: Disclose every Sankey flow
    Given requests branching into two outcomes
    When the reader opens View data
    Then a named table lists both flows and their values
    And the node labels stay readable over the flows

  # S29
  Scenario: Refuse incompatible advanced chart options
    Given a chart specification that sets a separate line scale or options from a different plot
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S30
  Scenario: Repaint advanced marks through chart tokens
    Given a histogram with data
    When the page reassigns the first chart color
    Then the bin fill follows the new color

  # S31
  Scenario: Explain an incomplete radar data set
    Given two items without a complete set of five shared scores
    When the reader opens the radar chart
    Then the chart shows its description and an empty state

  # S32
  Scenario: Restore the bin count when the explicit width is removed
    Given a histogram with a fixed domain, a bin count and an explicit bin width
    When the author removes the explicit width
    Then the chart groups the same measurements into the specified number of bins

  # S33
  Scenario: Accept a quantitative size channel in the guarded renderer
    Given a scatter specification with a field and quantitative type for its bubble size
    When the guarded renderer mounts the chart
    Then the element receives the size channel


  # S34
  Scenario: Present compact charts in a dashboard or report
    Given a compact bar list with one highlighted category
    When the chart is displayed
    Then the ranked fills sit behind the labels and counts
    And the data view is available at the inline end

  # S35
  Scenario: Compact bar and trend charts keep their accessible readings
    Given a bar, line or area chart with a title and description in compact mode
    When the chart is displayed
    Then the plot is 150 pixels high
    And the title, description and end-aligned data disclosure remain accessible

  # S36
  Scenario: Date labels stay whole at both ends of a time axis
    Given a line chart of runs over six dates
    When the chart appears
    Then every date label is painted whole

  # S37
  Scenario: A funnel or a flow diagram fits a narrow card
    Given a funnel in a card 340 pixels wide
    When the chart appears
    Then every label is visible without scrolling

  # S38
  Scenario: A small slice is not read as nothing
    Given a donut of 997, 2 and 1 runs
    When the chart appears
    Then the shares read ">99%", "<1%" and "<1%"
