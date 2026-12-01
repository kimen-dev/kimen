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
