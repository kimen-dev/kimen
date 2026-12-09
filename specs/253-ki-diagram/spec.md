# ki-diagram

Present a flowchart, message sequence or state machine as a named SVG, with the original source and a standalone SVG download.

## Public contract

- `heading` and `description` are required. The former names the image and the latter describes it. Set `heading-level` to fit the surrounding heading hierarchy. The default is 3. Missing or blank metadata produces an inline error and preserves the source.
- `source` supplies diagram text and takes precedence over direct text content, including when set to an empty string. Guarded specs supply all three strings as props.
- `view="diagram|source"` defaults to `diagram` and reflects selections of the two views. The source view uses the copyable code block. Errors show the source and an inline message in either view. Over-limit input shows a bounded preview and can still be copied in full.
- The SVG download works from either valid view. It includes the image title, description, text, dimensions and currently resolved paint. The default filename is `diagram.svg`. In an MCP App, the host handles saving when it advertises support. Other hosts expose the source and its copy action.
- Labels for the selector, choices, download, source and errors are overridable. The line label accepts a `{line}` placeholder.
- Labels are plain text. The renderer creates a fixed set of SVG elements from parsed data. Input cannot declare markup, links, styles or SVG attributes.
- The source language is the documented subset in the component usage examples. Large diagrams scroll at readable size. The parser bounds work at 16,384 UTF-16 code units, 100 nodes or participants, and 150 edges or messages. Unicode line and paragraph separators count as line breaks.

## Derived from

| Part | Source |
| --- | --- |
| Frame and standard node | `ki-card` surface, hairline, and frame radius. The chart frame uses the title and supporting text roles, 20px padding and a card hairline. Standard nodes take `ki-button` md corners and the control outline. The control outline makes standard nodes visible against the card. The start outline uses high-emphasis ink to contrast with the tinted fill and card. |
| Start, decision and terminal marks | `ki-list-item` current-row rust tint, `ki-card` filled surface, and round `ki-status` marks. |
| Arrows, lifelines and edge labels | `ki-divider` boundary treatment and supporting text; the diagram mark uses a 1.5px edge. |
| View selector and download | `ki-segmented-control` xs and `ki-button` xs quaternary with a `ki-icon`. |
| Source and error | `ki-code-block` with its copy action, and the danger surface and text roles of `ki-alert` for the inline alert. |

## Card API adjustments

- Ship with `@kimen/elements` and parse a bounded subset in Kimen. Layout is deterministic and independent of browser fonts and dimensions.
- Follow the inherited Kimen theme and modes. The proposed local `theme` prop would duplicate theme selection.
- Use the description as the image's accessible description. Keep controls outside the image role. Display the download action for valid diagrams when file saving is available. The source view supplies the text alternative for a diagram. The chart rules for inspecting numeric marks and viewing data as a table apply to numeric charts.
- Use card tokens directly, so the frame has no chart coupling.

## Scenario family coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S7, S8, S11, S13, S14 | |
| Keyboard path | S5, S9, S16 | |
| Assistive-tech outcome | S6, S7, S12 | |
| Form participation | — | A diagram renders information and its controls have no submitted value. |
| Theming | S10, S15 | |

## Behavior contract

```gherkin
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
```
