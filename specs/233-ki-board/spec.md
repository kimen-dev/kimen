# ki-board moves cards between stages

Track work in named columns and let the application confirm a requested move.

## Behavior contract

```gherkin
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
```

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S7, S8, S9, S10, S11 | |
| Keyboard path | S2, S3, S4 | |
| Assistive-tech outcome | S2, S3, S5 | |
| Theming | S6 | |
| Form participation | N/A | This component does not submit form values. |

## Derived from

- Lanes derive their background, inset and layout gap from `ki-card` and use a low-emphasis hairline. The nested card corner steps down from the lane.
- Cards derive from `ki-card` with a nested medium corner. Labels and assignees reuse `ki-badge` and `ki-avatar`. The lane count uses the supporting text role, with `ki-badge` presenting the over-limit state in words.
- Add and movement controls derive from the extra-small quaternary `ki-icon-button`. Movement choices reuse `ki-popover` and `ki-button`.
- The drop indicator and movement control focus derive from the shared focus ring.

## Public API

- `ki-board` takes `columns` and `cards` array properties or direct `ki-board-column` children containing `ki-board-card` children. Use stable IDs for application-managed moves. Guarded specs use the explicit `column-id` and `card-id` props because guarded node IDs are scoped. Data cards use `title`; the child uses `heading` to avoid the native tooltip attribute.
- A column may define `wip-limit` (`wipLimit` in column data). Limits report capacity and leave the approval decision to the host.
- `ki-card-move` reports `{ id, from, to, index }` with a zero-based insertion index after removing the moving card. The application updates the data or moves the child to confirm. Delayed confirmation restores the moving card’s grip by ID while focus still belongs to that card. The optional add control, enabled with `addable`, emits `ki-card-add` with the column ID.
- Space or Enter picks up and drops. Horizontal arrows choose a lane and vertical arrows choose the position. Escape cancels. The move menu offers pointer and keyboard access to the same destinations. Labels and announcement templates can be localized.
