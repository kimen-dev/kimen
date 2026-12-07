# Feature Specification: `ki-tour`

**Feature Branch**: `feat/080-overlays`

## Behavior contract

```gherkin
Feature: ki-tour walks through features in place

  # S1
  Scenario: Next moves to the following target
    Given an open tour with Create followed by Import
    When the user selects Next
    Then the tour spotlights Import and shows the second step

  # S2
  Scenario: Escape ends the tour and restores focus
    Given the Import step is open and its dialog owns focus
    When the user presses Escape
    Then the tour closes and Import receives focus

  # S3
  Scenario: The step describes its target feature
    Given an Import step has a heading and instructions
    When the tour opens that step
    Then assistive technology exposes a named non-modal dialog with the instructions and step progress

  # S4
  Scenario: The tour panel follows the consumer surface
    Given a tour with a custom panel background
    When the tour opens
    Then the panel uses that background

  # S5
  Scenario: Unavailable targets are skipped
    Given a deleted feature is followed by Import
    When the tour starts
    Then the first available target is Import

  # S6
  Scenario: Skip ends the tour with a report
    Given a guided step is open
    When the user selects Skip
    Then the application receives the skip reason and the last step index

  # S7
  Scenario: Back returns to the previous target
    Given the second step of a tour is open
    When the user selects Back
    Then the first step and its target are shown

  # S8
  Scenario: Finish reports completion
    Given the final step of a tour is open
    When the user selects Finish
    Then the application receives the finish reason and the tour closes

  # S9
  Scenario: A sibling tour waits for a modal to close
    Given a modal contains a target and the tour is mounted outside the modal
    When the app starts that tour
    Then the tour waits until the modal closes and resumes if the target is still available

  # S10
  Scenario: Escape on the target dismisses the tour first
    Given a tour and its spotlighted target are inside an open modal
    When the user presses Escape while focused on the target
    Then the tour closes and the modal stays open

  # S11
  Scenario: An initially open tour preserves page focus
    Given the tour target is available and the user is focused on the page search field
    When the tour renders already open
    Then the first tour step is visible
    And focus stays on the page search field

  # S12
  Scenario: Moving an opening tour preserves its requested entry focus
    Given a closed tour has loaded and its target is available
    When the application moves the tour immediately after requesting it open
    Then the first tour step receives focus

  # S13
  Scenario: An application can remove a tour as it receives entry focus
    Given the application removes the tour when its first step receives focus
    When the application opens the tour
    Then the tour dialog and spotlight are cleared

  # S14
  Scenario: Focus follows the tour when its current target is removed
    Given a focused tour on Create followed by Import
    When the application removes Create
    Then Import is spotlighted before its tour dialog receives focus

  # S15
  Scenario: An initially open tour starts when its target gains layout
    Given a tour is open in markup and its target has no size at first
    When the target becomes available during startup
    Then the tour shows that step without moving page focus

  # S16
  Scenario: An initially open tour stops waiting when no target appears
    Given a tour is open in markup and its target stays unavailable
    When the startup wait expires
    Then the tour closes and reports the unavailable reason
    And a target appearing later does not reopen it

  # S17
  Scenario: A running tour ends when its only target becomes hidden or clipped
    Given the only step of a running tour is visible
    When its target becomes hidden or fully clipped
    Then the tour closes and reports the unavailable reason

  # S18
  Scenario: A moved tour keeps waiting until its original deadline
    Given a tour is open in markup and waiting for its target to gain layout
    When the application moves the tour to another parent
    Then a target appearing before the deadline opens its step without moving page focus
    And an unavailable target at the original deadline ends the tour once

  # S19
  Scenario: Step instructions use the body text weight
    Given an onmars tour with written instructions
    When the user opens the tour
    Then the instructions use the onmars body text weight
```

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
|---|---|---|
| Core behavior | S1, S5, S6, S7, S8, S9, S16, S17, S18 |  |
| Keyboard path | S2, S10 |  |
| Assistive-tech outcome | S3, S11, S12, S13, S14, S15 |  |
| Form participation |  | No submitted form value. |
| Theming | S4 |  |

## Derived from

- Floating surface and arrow derive from `ki-popover`.
- Spotlight derives from the focus treatment in `ki-button`; the clear scrim leaves the page undimmed and interactive.
- Progress derives from `ki-indicator`.
- Navigation derives from `ki-button` and `ki-icon-button`.

## API decisions

`current` is a zero-based index into the authored sequence. Use the property-only `steps` array or `ki-tour-step` children. Target IDs resolve in the same tree. An initially open tour briefly waits for its first available target without taking focus. Navigation skips unavailable targets and close returns focus to the current target, or the invoker when the target cannot be focused. `ki-step-change` reports navigation and `ki-tour-end` reports why the tour ended. The spotlight and its clear scrim preserve non-modal behavior.

While a modal is active, the tour renders only if both its panel and target are in that modal’s flat tree. Otherwise it waits until the modal closes, then resumes if a step is available. Escape dismisses the tour before its modal, including when focus is on the highlighted target. Entering a step brings its target into view before positioning the spotlight, including when adjacent steps share a target. The spotlight follows the target’s visual position. A live target becoming hidden, fully clipped, or detached advances the tour or ends it as unavailable. The dialog description includes the actual step and total. Guarded tours accept direct `ki-tour-step` declarations.
