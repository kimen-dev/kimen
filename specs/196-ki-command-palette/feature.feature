Feature: ki-command-palette finds and runs app commands

  # S1
  Scenario: Fuzzy search selects a matching command
    Given a palette with Overview and Settings commands
    When the user searches for "stng"
    Then Settings is the only result

  # S2
  Scenario: Keyboard selection runs the active command
    Given an open palette with Overview followed by Settings
    When the user activates Settings with the keyboard
    Then the palette reports the settings command and closes

  # S3
  Scenario: The modal exposes a grouped combobox and its active option
    Given commands in a Go to group
    When the palette opens
    Then assistive technology can identify the modal, combobox, Go to group and active option

  # S4
  Scenario: The selected result follows the consumer colour
    Given a palette with a custom selected row background
    When the palette opens
    Then the active command uses that background

  # S5
  Scenario: The document shortcut requires opt-in
    Given one palette with default shortcut settings
    When the user presses the document shortcut
    Then the palette stays closed

  # S6
  Scenario: The opted-in document shortcut opens the modal
    Given a palette with document shortcut enabled
    When the user presses its modifier shortcut
    Then the search field receives focus

  # S7
  Scenario: Escape returns focus
    Given an open palette invoked from the Search commands button
    When the user presses Escape
    Then focus returns to Search commands

  # S8
  Scenario: A recent command is shown on reopening
    Given Settings has been run from the palette
    When the user reopens the palette
    Then Settings is shown in Recent

  # S9
  Scenario: Unmatched search announces an empty result
    Given a palette with Overview and Settings commands
    When the user searches for "billing"
    Then the palette exposes its empty-results message

  # S10
  Scenario: Editable controls keep their shortcuts
    Given the document shortcut is enabled and a text editor has focus
    When the user presses the palette shortcut
    Then the editor keeps focus and the palette stays closed

  # S11
  Scenario: A command handler can move focus immediately
    Given a command moves focus to a field on the page
    When the user runs the command
    Then the field receives focus during the command handler

  # S12
  Scenario: Shortcut hints show a keycap for each key
    Given commands with the "Mod+D" and "⌘+" shortcuts
    When the user opens the command palette
    Then the command shows "D" and the platform modifier in separate keycaps using the shared keycap colours
    And the command with "⌘+" shows the Command and plus keys in separate keycaps
    And the keyboard legend shows separate up and down arrow keycaps using the palette key colours

  # S13
  Scenario: Command labels align when only some commands have icons
    Given a command list with an icon for Find file and no icon for Open file
    When both commands are displayed
    Then their labels start at the same inline position

  # S14
  Scenario: The search control has an outer focus ring
    Given an onmars command palette
    When the user opens the palette
    Then the search control shows a complete outer ring and glow
