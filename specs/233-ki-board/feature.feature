Feature: ki-board moves cards between stages
  Track work in named columns and let the application confirm a requested move.

  # S1
  Scenario: Dragging a card requests an ordered move
    Given the Sprint board contains Plan in To do and Build in Doing
    When the person drags Plan below Build
    Then a move requests Plan at position 2 in Doing
    And Plan remains in To do until the application confirms

  # S2
  Scenario: The keyboard requests a move using the same destination
    Given the person has picked up Plan and moved it below Build with the arrow keys
    When the person presses Space
    Then a move requests Plan at position 2 in Doing
    And a polite announcement describes the request

  # S3
  Scenario: Escape cancels an outstanding move
    Given the person has picked up Plan and chosen Doing
    When the person presses Escape
    Then Plan remains in To do
    And a polite announcement describes the cancellation

  # S4
  Scenario: The move menu offers a destination and position
    Given Plan has an open move menu with Doing at position 2
    When the person chooses Doing at position 2
    Then a move requests Plan at position 2 in Doing

  # S5
  Scenario: A lane exposes its count and work-in-progress limit
    Given Doing contains two cards and has a limit of one
    When assistive technology reads the Sprint board
    Then Doing exposes two cards and a limit of one
    And the over-limit state is available as text

  # S6
  Scenario: The lane surface follows its component token
    Given the To do lane is displayed
    When the consumer overrides its background token
    Then the lane shows the new background

  # S7
  Scenario: Application confirmation displays the new order
    Given the board requested Plan after Build in Doing
    When the application confirms the move
    Then Doing displays Build followed by Plan
    And focus returns to Plan's movement control

  # S8
  Scenario: Releasing outside the visible board cancels a drag
    Given the bottom of the Doing lane is clipped
    When the person releases Plan below the visible board
    Then Plan remains in To do
    And the board sends no move request

  # S9
  Scenario: Holding a card at a scroll edge reveals destinations
    Given Doing extends beyond the bottom of the visible board
    When the person holds the dragged Plan card near the bottom edge
    Then more of Doing scrolls into view

  # S10
  Scenario: A lane with one card uses the singular count in every limit state
    Given a lane with one card
    When the board displays the lane count
    Then the lane says "1 card" with the limit and over-limit text where applicable

  # S11
  Scenario: Existing count templates still apply when a singular template is absent
    Given a lane with a supplied count template in any limit state
    When the board displays a count of one
    Then the supplied template determines the count text unless a singular template is supplied
    And a supplied template matching the default wording keeps that wording
