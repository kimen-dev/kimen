Feature: ki-diagram presents diagrams from text
  A reader can see a process, inspect its source, or save the drawing.

  # S1
  Scenario: A process is rendered with its shapes and branches
    Given a flowchart with a decision, a labeled branch, and a return path
    When the diagram is shown
    Then the nodes and arrows show the process in the requested direction
    And the node and branch labels are readable text

  # S2
  Scenario: A sequence keeps participants and messages in order
    Given a sequence with two named participants and a reply
    When the diagram is shown
    Then the participants have separate lanes and the messages appear in source order

  # S3
  Scenario: A state diagram distinguishes its start and end
    Given a state diagram with a start, an end, and a labeled transition
    When the diagram is shown
    Then the states, transition label, and terminal marks are visible

  # S4
  Scenario: A reader can open the source with a pointer
    Given a valid diagram
    When the reader selects Source
    Then the original text is visible with a copy action

  # S5
  Scenario: A keyboard reader can open the source
    Given a valid diagram with the Diagram choice focused
    When the reader presses the key for the next choice
    Then the Source choice is selected and the original text is visible

  # S6
  Scenario: The image exposes its name and description
    Given a diagram headed "Order lifecycle" with a description
    When the reader encounters the diagram
    Then the image exposes "Order lifecycle" as its name and the supplied description
    And the source control is independently accessible

  # S7
  Scenario: Unsupported syntax leaves the source available
    Given a draft with an unsupported statement
    When the diagram is shown
    Then an inline error identifies the affected line
    And the unchanged draft is available to copy

  # S8
  Scenario: Markup in a label appears as text
    Given a flowchart whose label contains angle brackets
    When the diagram is shown
    Then the brackets and enclosed text appear literally in the image

  # S9
  Scenario: A reader can save a standalone SVG from the source view
    Given a valid diagram displayed as source
    When the reader activates Download SVG with the keyboard
    Then the downloaded drawing contains the diagram text and its current colors

  # S10
  Scenario: A consumer can restyle the diagram frame
    Given a diagram on a page with a custom frame surface token
    When the diagram is shown
    Then the frame paints using the supplied surface color

  # S11
  Scenario: The author must supply a heading and description
    Given a valid diagram source with a heading but no description
    When the diagram is shown
    Then an inline error asks for the missing frame information
    And the source remains available to copy

  # S12
  Scenario: The heading fits the surrounding document
    Given a diagram with heading level 5 below a level 4 section
    When the reader navigates by heading
    Then the diagram heading is at level 5 and still names the image

  # S13
  Scenario: The host saves the drawing in an embedded app
    Given a valid diagram in an MCP App whose host supports file downloads
    When the reader activates Download SVG
    Then the host receives the standalone SVG

  # S14
  Scenario: A reader can copy source when the host cannot save files
    Given a valid diagram in an MCP App whose host does not support file downloads
    When the reader opens the source view
    Then Copy source is available and Download SVG is absent

  # S15
  Scenario: Edge labels stay legible where a connector crosses their text
    Given a diagram with a labeled connector
    When the page displays the diagram in light, dark or increased contrast
    Then the edge label has a surface-coloured outline that separates its text from the connector
    And the label has at least 4.5 to 1 contrast against the outline and surface, or 7 to 1 in increased contrast

  # S16
  Scenario: The scrolling drawing keeps its focus ring inside its edge
    Given a diagram wider than its frame
    When the reader moves focus to the drawing with the keyboard
    Then one ring is drawn inside the drawing's edge without a glow
    And the ring has at least 3 to 1 contrast against the drawing's surface
