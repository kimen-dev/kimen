Feature: Compare two states, values or groups with a narrated scene

  # S1
  Scenario: Versus plays each narrated comparison cue
    Given a REST and GraphQL comparison with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Versus"

  # S2
  Scenario: Versus lays out its data at both supported count limits
    Given a REST and GraphQL comparison at the smallest or largest supported count
    When the viewer examines the completed scene
    Then all criterion rows align beneath the same two option names
    And the comparison stays inside the stage

  # S3
  Scenario: Versus reports the errors in a malformed comparison
    Given a REST and GraphQL comparison is playing
    When a comparison has seven criteria, a missing response, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S4
  Scenario: Versus holds its step ends in reduced motion
    Given a REST and GraphQL comparison with reduced motion enabled
    When the viewer selects each step in turn
    Then the row introduced by each cue is already settled
    And each held frame has its corresponding caption

  # S5
  Scenario: Versus advances from the keyboard
    Given the Next step button is focused in a REST and GraphQL comparison
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S6
  Scenario: Versus responds to a paint override on one part
    Given a REST and GraphQL comparison is paused and the hg part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S7
  Scenario: Before and after plays each narrated comparison cue
    Given the before and after states of a Buy button with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Before and after"

  # S8
  Scenario: Before and after lays out its data at both supported count limits
    Given the before and after states of a Buy button at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the same subject label stays visible on the button inside the same layout
    And the comparison stays inside the stage

  # S9
  Scenario: Before and after reports the errors in a malformed comparison
    Given the before and after states of a Buy button is playing
    When an input supplies a third state, a blank subject, and two captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S10
  Scenario: Before and after holds its step ends in reduced motion
    Given the before and after states of a Buy button with reduced motion enabled
    When the viewer selects each step in turn
    Then the button and its label have already reached their final size and position for each cue
    And each held frame has its corresponding caption

  # S11
  Scenario: Before and after advances from the keyboard
    Given the Next step button is focused in the before and after states of a Buy button
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S12
  Scenario: Before and after responds to a paint override on one part
    Given the before and after states of a Buy button is paused and the ta part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S13
  Scenario: Ranking plays each narrated comparison cue
    Given a scoreboard with North and South with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Ranking"

  # S14
  Scenario: Ranking lays out its data at both supported count limits
    Given a scoreboard with North and South at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the bars and scores agree and the final rows are sorted, with ties in starting order
    And the comparison stays inside the stage

  # S15
  Scenario: Ranking reports the errors in a malformed comparison
    Given a scoreboard with North and South is playing
    When a set of scores has a negative value, an unmatched list length, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S16
  Scenario: Ranking holds its step ends in reduced motion
    Given a scoreboard with North and South with reduced motion enabled
    When the viewer selects each step in turn
    Then the updated scores and reordered rows appear as held states
    And each held frame has its corresponding caption

  # S17
  Scenario: Ranking advances from the keyboard
    Given the Next step button is focused in a scoreboard with North and South
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S18
  Scenario: Ranking responds to a paint override on one part
    Given a scoreboard with North and South is paused and the b0 part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S19
  Scenario: Slope chart plays each narrated comparison cue
    Given the load times of two moments with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Slope chart"

  # S20
  Scenario: Slope chart lays out its data at both supported count limits
    Given the load times of two moments at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the plotted measurements remain readable and linked to their endpoints on one scale
    And the comparison stays inside the stage

  # S21
  Scenario: Slope chart reports the errors in a malformed comparison
    Given the load times of two moments is playing
    When a comparison with seven rows, unsupported precision, inconsistent units and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S22
  Scenario: Slope chart holds its step ends in reduced motion
    Given the load times of two moments with reduced motion enabled
    When the viewer selects each step in turn
    Then the left endpoints, connected pairs and emphasized comparison appear as held states
    And each held frame has its corresponding caption

  # S23
  Scenario: Slope chart advances from the keyboard
    Given the Next step button is focused in the load times of two moments
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S24
  Scenario: Slope chart responds to a paint override on one part
    Given the load times of two moments is paused and the hl part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S25
  Scenario: Intersection plays each narrated comparison cue
    Given a diagram of the overlap between design and code with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "Intersection"

  # S26
  Scenario: Intersection lays out its data at both supported count limits
    Given a diagram of the overlap between design and code at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the labels fit in their respective exclusive or shared regions
    And the comparison stays inside the stage

  # S27
  Scenario: Intersection reports the errors in a malformed comparison
    Given a diagram of the overlap between design and code is playing
    When an intersection contains a third set, one exclusive item, and too few captions is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S28
  Scenario: Intersection holds its step ends in reduced motion
    Given a diagram of the overlap between design and code with reduced motion enabled
    When the viewer selects each step in turn
    Then the sets and shared items are already in their held positions for each cue
    And each held frame has its corresponding caption

  # S29
  Scenario: Intersection advances from the keyboard
    Given the Next step button is focused in a diagram of the overlap between design and code
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S30
  Scenario: Intersection responds to a paint override on one part
    Given a diagram of the overlap between design and code is paused and the ta part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color

  # S31
  Scenario: 2×2 matrix plays each narrated comparison cue
    Given an effort and impact matrix with an authored line for every step
    When the visible scene plays
    Then each cue exposes the matching caption in the polite live region
    And the stage has the accessible name "2×2 matrix"

  # S32
  Scenario: 2×2 matrix lays out its data at both supported count limits
    Given an effort and impact matrix at the smallest or largest supported count
    When the viewer examines the completed scene
    Then the four quadrants stay distinct and every item lands in its assigned quadrant
    And the comparison stays inside the stage

  # S33
  Scenario: 2×2 matrix reports the errors in a malformed comparison
    Given an effort and impact matrix is playing
    When a matrix contains three quadrant names, an out-of-range placement, and unmatched placement and item counts is submitted
    Then the stage and playback controls disappear
    And every independent input error is reported

  # S34
  Scenario: 2×2 matrix holds its step ends in reduced motion
    Given an effort and impact matrix with reduced motion enabled
    When the viewer selects each step in turn
    Then the points are already at their destinations as soon as the placement cue starts
    And each held frame has its corresponding caption

  # S35
  Scenario: 2×2 matrix advances from the keyboard
    Given the Next step button is focused in an effort and impact matrix
    When the viewer presses Space
    Then the next caption appears and visible focus remains on the button

  # S36
  Scenario: 2×2 matrix responds to a paint override on one part
    Given an effort and impact matrix is paused and the q0 part is visible
    When the integrator overrides its paint token
    Then that element repaints and another element with the same paint retains its color
