# Feature Specification: `ki-command`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
Feature: ki-command defines an authored palette command

  # S1
  Scenario: An authored command can be run
    Given a palette contains a Settings command in Go to
    When the user runs Settings by keyboard
    Then the palette reports its value and exposes its label in Go to
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1 |  |
| Keyboard path | S1 |  |
| Assistive-tech outcome | S1 |  |
| Form participation |  | No submitted form value. |
| Theming |  | The parent renders and themes the data. |

## Derived from

- Row and shortcut are rendered by `ki-command-palette` from menu-item and keycap tokens.

## API decisions

`value` identifies the command and default-slot text labels it. This data element has no separate visual surface. Use `icon-name` for an optional glyph, following Kimen naming and preserving the existing boolean `icon` attribute in the shared runtime. Theming is exercised by the parent palette.
