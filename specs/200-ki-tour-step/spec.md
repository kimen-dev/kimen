# Feature Specification: `ki-tour-step`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
Feature: ki-tour-step defines an authored tour step

  # S1
  Scenario: An authored step supplies its own target and instructions
    Given a tour step points to Import by ID and describes importing CSVs
    When the tour opens the step
    Then the Import target is highlighted and the step instructions appear in a dialog
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1 |  |
| Keyboard path |  | The parent owns all interactions. |
| Assistive-tech outcome | S1 |  |
| Form participation |  | No submitted form value. |
| Theming |  | The parent renders and themes the data. |

## Derived from

- Heading and description are presented by the parent `ki-tour` panel.

## API decisions

`for` is a required literal ID reference, and `heading` names the dialog. Default-slot text is read by the parent. This data element has no independent controls or visuals. Keyboard and theming are exercised by the parent tour.
