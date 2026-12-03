# Read and filter grouped test results

## Public contract

The report groups suites, prioritizes failures and exposes counts, durations, assertion text, expected/received values and nested traces. Suites and summary accept typed data or JSON under the same prop names. When there is no summary the report computes one. The rerun event is a request to the host. File link resolution is a JavaScript-only function forwarded to `ki-stack-trace`; catalog values cannot create links from trace text. Error may be a string or a structured record with message, expected, received and stack.

## Derived from

- Container and grouped rows use `ki-card` and `ki-list-item`. Status reads like `ki-status`, failure tint like `ki-alert`, and the segmented summary like `ki-progress`.
- Filters use `ki-button` toggles. Rerun uses a secondary small `ki-button`. Assertion typography follows `ki-code`; trace details use `ki-stack-trace`.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S4, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | Test reporting does not submit form data. |
| Theming | S5 | |

## Behavior contract

```gherkin
Feature: Read and filter grouped test results

  # S1
  Scenario: Failures and their assertion appear first
    Given a suite with a passing and a failing test
    When the reader opens the report
    Then the failing test appears first with its assertion and stack

  # S2
  Scenario: The rerun request is available by keyboard
    Given the "Re-run failed" control is focused
    When the reader presses Enter
    Then the host receives a rerun request

  # S3
  Scenario: Totals and each row name their test status
    Given passed, failed and skipped tests
    When assistive technology reads the report
    Then totals and rows identify each state in words

  # S4
  Scenario: The reader can filter for skipped tests
    Given passed, failed and skipped tests
    When the reader selects the skipped filter
    Then only skipped tests are listed and totals still describe the entire run

  # S5
  Scenario: Failure details follow their theme token
    Given a visible test failure
    When the page changes the failure surface token
    Then the failure displays the new surface colour

  # S6
  Scenario: The computed summary includes a duration only when timing is available
    Given a test report whose summary is computed from its suites
    When the report reads the test results
    Then the summary omits duration if no suite or test is timed
    And a measured zero duration is shown as "0 ms"
    And the run total adds each suite duration or its subtotal when only its tests are timed
```
