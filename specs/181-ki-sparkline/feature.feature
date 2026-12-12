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

  # S7
  Scenario: Draw one bar per value
    Given a trend of four values set to the bar form
    When the reader views the trend
    Then four bars of proportional length stand in reading order with no trend line

  # S8
  Scenario: Place negative values below the baseline
    Given a bar trend with positive and negative values
    When the reader views the trend
    Then positive bars rise above a shared zero baseline and negative bars fall below it

  # S9
  Scenario: Name a bar trend like a line trend
    Given a bar trend with a label and a description
    When the reader navigates the statistic
    Then it is announced as a named image with the same description and adds no tab stop

  # S10
  Scenario: Restyle the bars through their tokens
    Given a bar trend with visible bars
    When the page reassigns the bar radius and gap tokens
    Then the bars repaint with the new corners and spacing
