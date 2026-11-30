# Browse project files

## Derived from

Rows, focus, disclosure and selection derive from `ki-tree` and `ki-tree-item`. Changes use `ki-badge`, the preview uses `ki-code-block`, and the two panes use card surfaces.

## API decisions

The required catalog prop `files-json` accepts serialized file records. File records may include preview content and highlighting. Preview is a responsive two-pane layout with an optional authored preview slot. `ki-select` reports a file path.

The guard validates every record in `files-json` against the viewer's file contract before mounting.

## Scenario Family Coverage

| Family | Scenario IDs | Coverage |
| --- | --- | --- |
| Core behavior | S1, S5, S6, S7 | Inspection and component actions. |
| Keyboard path | S2 | Native or inherited keyboard interaction. |
| Assistive-tech outcome | S3 | Named structure and axe. |
| Form participation | N/A | A viewer has no form value to submit, validate or reset. |
| Theming | S4 | The frame responds to a token override. |

```gherkin
Feature: ki-file-tree browse project files

  # S1
  Scenario: Picking a file reports its path
    Given two files in an open src folder
    When the reader chooses main.ts
    Then the tree reports src/main.ts as selected

  # S2
  Scenario: Arrow keys open folders and navigate files
    Given a focused collapsed src folder
    When the reader presses the key toward its children
    Then the src folder opens

  # S3
  Scenario: Change badges name the status
    Given a file marked modified
    When the tree is read with assistive technology
    Then the file name and Modified status are available

  # S4
  Scenario: A themed file tree changes its surface
    Given a file tree with a custom background
    When the reader views the files
    Then the frame uses the custom background

  # S5
  Scenario: The preview follows the selected file
    Given a file tree configured to preview file text
    When the reader chooses a file
    Then the selected file appears with line numbers

  # S6
  Scenario: Markup in file names remains literal
    Given a path containing markup characters
    When the reader views the files
    Then the file name appears as text

  # S7
  Scenario: Invalid file records are rejected at the guard
    Given a catalog spec containing a file with an unknown status
    When the host validates the spec
    Then the file list is rejected
```
