# Feature Specification: Workflow canvas

**Feature branch**: `feat/080-workflow`

## Public contract

- `nodes` is a JavaScript array of `{ id, type, title, status?, statusText?, icon?, x, y }` in reading order. When omitted, direct `ki-workflow-node` children supply the graph, using their step IDs (or HTML IDs) and headings or slot text. Positions are physical canvas coordinates. IDs must be unique, positions finite. Missing child positions are laid out in a row.
- `edges` accepts a JavaScript array of `{ from, to, label?, state? }` or the same array as JSON in the HTML attribute. Endpoints reference node IDs. Dangling, repeated directed pairs and self-connections are ignored. `state` can be `done` or `active`.
- `label` names the canvas. `selected` is the reflected ID of the selected step. `ki-node-activate` reports `{ id }` when the user opens a step. Selection clears on Escape or a background click.
- `list-view` displays the ordered list from the first render. It reflects the `listView` property and follows the built-in view toggle. The canvas is the default.
- `editable` enables edits. `ki-change` reports proposed `{ nodes, edges }` snapshots. The host confirms an edit by applying the proposed graph to the properties. Canceling a pointer gesture restores the last confirmed graph. Status and label updates can arrive during an edit. The canvas announces confirmed edits and keeps focus outside the workflow if the user has left it.
- The canvas supports dragging, arrow-key panning from the canvas region, Ctrl/Meta+wheel, plus/minus, zoom buttons, two-finger pinch and fit-to-view. Pinch scales around the touch midpoint between 50% and 200%. Enter or Space opens the focused step. Home and End reach the first and last step. Left/right follow incoming/outgoing connections and up/down traverse branches. The ordered list view offers the same step activation and shows every connection and status. If the host removes the focused step, focus goes to the next step, the previous step, or the view toggle.
- Shift+Arrow moves 16 pixels, dragging snaps to 8 pixels, and Delete removes a step or a selected connection. Add, move, connect, disconnect and delete are also menu actions. Linking by pointer begins at the output port and finishes on a visible target inside the canvas.
- The optional `action` slot lets an application supply its Run control. The graph has no execution behavior.
- Guarded renderers accept read-only workflows with declarative node children and edges. The default slot accepts only steps with unique graph-local IDs. The edge JSON uses only from, to, label and state and links distinct steps in that slot without duplicate directed links. The edit flag and edit event are excluded from the guarded catalog. Localization uses documented label props, including editable actions and a live confirmation label.

## Derived from

| Part | Source |
| --- | --- |
| Canvas surface, border and corner | `ki-card` surface and outlined border, with the semantic outline ramp for the grid |
| Zoom and editing controls | Inline `ki-toolbar`, quaternary `ki-button` and `ki-icon-button`, with `ki-tooltip` for icon-only actions |
| Edit actions | `ki-menu`, `ki-menu-item` and `ki-menu-group` |
| Graph step and ports | ki-workflow-node |
| Edges and edge label | Control outline and active connection ink, with the `ki-badge` label scale on a card surface |
| Ordered steps and connections | `ki-list` and `ki-list-item` hierarchy and selected state, on the `ki-button` small control scale |

## API decisions

The card's objects stay typed JavaScript data. Edges additionally accept JSON for HTML and guarded rendering. Run is a slot because the host owns execution. Selection and list mode are reflected so the host can read or set them. Edits remain proposals until the host supplies replacement graph data. A single anchored edit menu includes the Connections actions alongside the non-drag alternatives.

## Scenario Family Coverage

| Family | Scenarios | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S4, S6–S12, S15, S16, S17 | |
| Keyboard path | S2–S5, S7, S10–S12 | |
| Assistive-tech outcome | S4, S5, S10, S13 | |
| Form participation | N/A | A graph is application state. |
| Theming | S13, S14 | |

## Gherkin Scenarios

```gherkin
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
```
