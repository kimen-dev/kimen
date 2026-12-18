# Onboarding pattern

## Derived from

Page Header supplies the greeting, Progress describes completion, and the ordered checklist uses Card surfaces, Badge state text, Icon and Button. Current and future steps use numbered circles derived from Indicator and checked/selected ink tokens. The help card uses Feature Icon and Button with a play glyph for the host video and docs action. Hosts can supply an allowed documentation URL for Link. An optional Tour anchors tips to checklist steps.

The host supplies localized state labels and a compatibility progress sentence. Cards retain visible state badges, with trailing controls and a success check in place of the completed number. The help panel shares the heading row on wide surfaces and follows the checklist on narrow surfaces. The numeric value is counted from the authored states. The current task leads the actionable steps and is the only primary action.

| Family | Scenarios | Rationale |
| --- | --- | --- |
| Core behavior | S1 | |
| Keyboard path | S3 | |
| Assistive-tech outcome | S2 | |
| Form participation | N/A | No data entry. |
| Theming | S2 | |

## Behavior contract

```gherkin
Feature: Onboarding pattern
  # S1
  Scenario: Setup progress matches completed steps
    Given an Onboarding page with one complete and one current task
    When the host expands the page
    Then progress counts the completed task and only the current action is primary

  # S2
  Scenario: The checklist and help remain usable on a narrow surface
    Given a narrow Onboarding page
    When the host renders the page
    Then the ordered checklist precedes help and progress has a name

  # S3
  Scenario: A keyboard user can start the current task
    Given an Onboarding page with a current task
    When the person activates its action by keyboard
    Then the host receives the task intent
```
