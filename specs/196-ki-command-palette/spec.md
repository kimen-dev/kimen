# Feature Specification: `ki-command-palette`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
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
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S5, S8, S9, S12, S13 |  |
| Keyboard path | S2, S6, S7, S10, S11 |  |
| Assistive-tech outcome | S3, S9 |  |
| Form participation |  | No submitted form value. |
| Theming | S4 |  |

## Derived from

- Modal and scrim derive from `ki-dialog`.
- Search field derives from `ki-search` and the input type scale.
- Rows, active state and group captions derive from `ki-menu-item`, `ki-list-item` and `ki-menu-group`.
- Keycaps use native `kbd` with the button scale, hairline and neutral surface.

## API decisions

Use the property-only `commands` array or `ki-command` children. Child identity is `value` to avoid reserving the document ID. Commands report `ki-command` with `{ id }`. The `setGlobalShortcut()` method explicitly enables the document shortcut (default chord `Mod+K`). Recent commands are in-memory for the instance. Built-in copy uses label props.

The opt-in method accepts `setGlobalShortcut(true, { inEditable: true })` for applications that reserve the chord in editors. Shortcut activation ignores composition, including the IME key code fallback. Command events follow native close and focus restoration. Search highlights matched text and preserves non-Latin marks. Guarded children are direct `ki-command` declarations with nonblank text.

## Design derivation

The search row uses the Input ring and glow. An inset between the row and dialog gives the ring room to paint.
