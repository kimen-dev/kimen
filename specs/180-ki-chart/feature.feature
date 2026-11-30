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
