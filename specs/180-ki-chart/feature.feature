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
