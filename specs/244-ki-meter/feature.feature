Feature: Read a measurement within a known range

  # S1
  Scenario: Read a measured level as a bar
    Given a storage level of 72 GB on a scale from 0 to 100 GB
    When the reader views the meter
    Then the bar shows 72 percent of the track and the value reads "72 GB"

  # S2
  Scenario: Compare a measurement with a target
    Given a response time of 380 ms, a target of 450 ms and two band boundaries
    When the reader views the bullet meter
    Then the measurement, three neutral bands and target marker are visible

  # S3
  Scenario: Read a level and target on a gauge
    Given a score of 88 out of 100 and a target of 85
    When the reader views the gauge
    Then the half ring shows the level and the target
    And the value is visible inside the ring

  # S4
  Scenario: Hear the measurement, unit and active status
    Given a warning threshold at 90 percent labelled "Near the monthly limit"
    When quota usage reaches 90 percent
    Then a named meter exposes its bounds, level, unit and warning words
    And the warning displays an icon and the words

  # S5
  Scenario: Restyle a meter through its track token
    Given a storage meter with a visible track
    When the page reassigns its track color
    Then the track repaints

  # S6
  Scenario: Continue through a read-only meter by keyboard
    Given a focused link before a meter and a link after it
    When the reader presses Tab
    Then focus reaches the link after the meter

  # S7
  Scenario: Guard the meter vocabulary
    Given a meter specification with an unsupported variant or threshold tone
    When the guarded renderer validates the specification
    Then it refuses the incompatible settings

  # S8
  Scenario: Keep the familiar bar without overrides
    Given a storage meter with no token overrides
    When the reader views the meter
    Then the track keeps its round ends and hairline outline and the fill keeps its round ends

  # S9
  Scenario: Draw a flat bar through component tokens
    Given a storage meter with a visible track
    When the page assigns small radii and a zero edge width to the track and fill tokens
    Then the track shows square ends and no outline and the fill shows the same ends
