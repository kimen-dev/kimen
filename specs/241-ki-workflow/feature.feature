Feature: Inspect and edit a workflow
  People explore steps and their connections without losing their place.
  An application owns the workflow and decides whether to apply proposed edits.

  # S1
  Scenario: Connections meet the ports of resized steps
    Given "New ticket" leads to "Classify ticket"
    When the classification step grows to show more status text
    Then the connection still joins the centres of both ports

  # S2
  Scenario: Panning and zooming keep the user's focus
    Given a workflow is wider than its canvas
    When the user changes the canvas view
    Then the user can see a different part of the workflow
    And keyboard focus stays in place

  # S3
  Scenario: Arrow keys follow a connection
    Given "New ticket" is focused and leads to "Classify ticket"
    When the user follows the outgoing connection with the keyboard
    Then "Classify ticket" receives focus and is brought into view

  # S4
  Scenario: Opening a step selects it and reports its identity
    Given "Classify ticket" is available in the workflow
    When the user opens "Classify ticket"
    Then "Classify ticket" is selected
    And the application receives the identity of the opened step

  # S5
  Scenario: The ordered list exposes the graph without the canvas
    Given "New ticket" leads to "Classify ticket" over a connection labeled "Urgent"
    When the user switches to the list
    Then the ordered steps include their status and named connections
    And the user can open a step from the list

  # S6
  Scenario: Dragging proposes a snapped position
    Given the editable workflow contains "Classify ticket"
    When the user drags "Classify ticket" to a new position
    Then the application receives a position snapped to the 8 pixel grid
    And the confirmed position changes only when the application applies the edit

  # S7
  Scenario: A keyboard or menu move proposes the same distance
    Given "Classify ticket" is focused and selected in an editable workflow
    When the user moves the step to the right using a keyboard shortcut or menu action
    Then the application receives a proposal to move the step 16 pixels right

  # S8
  Scenario: Adding a step proposes a successor
    Given "Classify ticket" is selected in an editable workflow
    When the user adds a step using the toolbar or menu
    Then the application receives a new step connected after "Classify ticket"

  # S9
  Scenario: A connection can be added by pointer or menu
    Given two unconnected steps in an editable workflow
    When the user connects "New ticket" to "Classify ticket"
    Then the application receives the proposed directed connection

  # S10
  Scenario: Removing a step removes its incident connections
    Given "Classify ticket" joins two other steps in an editable workflow
    When the user deletes "Classify ticket"
    Then the application receives the remaining steps and connections
    And focus remains in the workflow after the application applies the edit

  # S11
  Scenario: A selected connection can be removed from the menu
    Given "New ticket" leads to "Classify ticket" in an editable workflow
    When the user removes the connection from the menu
    Then the application receives both steps with the connection removed

  # S12
  Scenario: A read-only workflow exposes viewing actions
    Given a read-only workflow with a focused step
    When the user presses the delete shortcut
    Then the graph is unchanged
    And edit actions are unavailable

  # S13
  Scenario: Active edges respect reduced motion
    Given an active connection and a preference for reduced motion
    When the workflow renders
    Then the active connection is distinguishable and stays still

  # S14
  Scenario: Canvas color follows the theme
    Given the author overrides the workflow canvas background token
    When the workflow renders
    Then the canvas uses the overridden color

  # S15
  Scenario: Guarded workflows support read-only graphs
    Given a guarded workflow with "New ticket" and "Classify ticket"
    When a generated specification is validated
    Then a read-only graph is accepted for rendering
    And a request to enable editing is rejected

  # S16
  Scenario: A workflow can start in the ordered list
    Given the application requests the ordered list for a workflow with two connected steps
    When the workflow opens
    Then both steps are visible in reading order
    And the user can switch to the canvas

  # S17
  Scenario: Automatic positions and ports follow the reading direction
    Given two connected steps are declared without coordinates
    When their container changes to right-to-left
    Then the first step moves to the right of the second
    And the connection joins their facing ports
