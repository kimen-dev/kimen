# Feature Specification: HTML usage examples gate

**Feature Branch**: `fix/review-090-examples`

The Chromium gate discovers HTML usage examples from disk, including those
added with new components. Each failure identifies the source file and the
one-based HTML block index.

Startup covers example setup, including the first tick of a scheduled interval.
Later interval ticks and listeners invoked by component events after startup
belong to component behaviour.

## Derived from

- Kimen 0.9.0 documentation review, rows 11–13 and the examples coverage gap.
- The existing GenUI JSON examples check and shared browser accessibility audit.

## Scenario Family Coverage

| Family | Scenario IDs | N/A justification |
| --- | --- | --- |
| Core behavior | S1, S2, S4 | |
| Keyboard path | | N/A. The gate introduces no interaction pattern. |
| Assistive-tech outcome | S3 | |
| Form participation | | N/A. The gate introduces no form control. |
| Theming | | N/A. Published example snippets use the documentation theme. |

## Gherkin

```gherkin
Feature: Published HTML usage examples work when copied
  Authors can rely on the HTML examples published with Kimen components.

  # S1
  Scenario: Every HTML usage example runs in a browser
    Given a component has HTML blocks in its usage examples
    When the examples gate runs
    Then each block renders in its own document with its inline scripts
    And it produces no page or console errors

  # S2
  Scenario: Example markup uses the published component contract
    Given a usage example configures or supplies content to a Kimen component
    When the examples gate checks the markup
    Then every component attribute and named slot used by the example exists in the published contract

  # S3
  Scenario: Rendered examples meet the shared accessibility checks
    Given a usage example has rendered
    When the examples gate checks its accessibility
    Then the example passes the shared accessibility audit
    And an obscured label or a run below its font size’s contrast threshold fails the check

  # S4
  Scenario: An example completes its scheduled startup work
    Given a usage example schedules work during startup
    When the examples gate runs the example
    Then startup errors are reported
    And faults from component listeners, interval ticks, frames and string timers are reported within the same window
    And work still pending after five seconds is reported with its delay
```
