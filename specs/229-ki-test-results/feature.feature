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
