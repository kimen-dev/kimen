# ki-plan

## Derived from

The enclosure derives from `ki-card`, progress from `ki-progress`, steps from `ki-list-item`, running marks from `ki-spinner`, outcomes from `ki-status`, and proposal actions from `ki-confirmation`.

## API choices

`steps` accepts a property array or a JSON attribute. Declarative `ki-plan-step` children are also supported. Both pending and the card spelling todo are accepted. A proposal needs at least one valid step. Approve, edit and reject emit `ki-plan-approve`, `ki-plan-edit` and `ki-plan-reject` respectively. Bind each guarded action to its event. The application owns state transitions. Running announcements identify the step position even when titles repeat.

## Scenario family coverage

| Family | Scenarios | Notes |
| --- | --- | --- |
| Core behavior | S1, S2, S4 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S1, S3, S4 | |
| Form participation | N/A | This surface does not contribute a value to a form. |
| Theming | S5 | |

## Gherkin

```gherkin
Feature: ki-plan follow ordered agent work and approve proposed steps

  # S1
  Scenario: Read an ordered plan and its progress
    Given a running plan with two steps and one complete
    When the reader views the plan
    Then the steps appear in order and progress reports one of two

  # S2
  Scenario: Approve a named plan by keyboard
    Given the Approve control for Migration has focus
    When the reader presses Enter
    Then one approval request names Migration

  # S3
  Scenario: Announce a newly running step
    Given Read is running and Chart is waiting
    When Chart becomes the running step
    Then a polite update names Chart and its running state

  # S4
  Scenario: Expose failed and skipped outcomes in words
    Given a plan contains a failed Read step and a skipped Chart step
    When the reader views the steps
    Then both outcomes are available as text

  # S5
  Scenario: Retheme the plan surface
    Given a plan with an overridden enclosure background
    When the reader views the plan
    Then the enclosure uses the assigned background
```
