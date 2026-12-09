Feature: Native AI views use application-owned capabilities
  # S1
  Scenario: Copy through the application's clipboard writer
    Given a native copy control for "invite token" with an application-supplied clipboard writer
    When the reader activates Copy
    Then the writer receives "invite token"
    And successful completion reports the exact copied text

  # S2
  Scenario: Report a missing clipboard writer
    Given a native copy control without an application-supplied clipboard writer
    When the reader activates Copy
    Then the control reports the copy failure

  # S3
  Scenario: Inspect context usage inline
    Given a native context meter with Files and Free counts and a closed breakdown
    When the reader activates the usage summary
    Then the summary reports its expanded state
    And the breakdown appears immediately after the summary

  # S4
  Scenario: Confirm checkpoint restoration inline
    Given a native checkpoint c42 with its restore decision open
    When the reader activates the confirmation action
    Then the application receives one restore request for c42
    And the decision closes

  # S5
  Scenario: Activate a source with a relative destination
    Given a native source named "Study" with destination "/studies/42" and an application router
    When the reader activates the source
    Then the application router receives "/studies/42"

  # S6
  Scenario: Inspect additional plan step detail
    Given a native plan step named Read with supporting detail
    When the reader activates Read
    Then the summary reports its expanded state
    And the supporting detail appears after the summary

  # S7
  Scenario: A copy action with an empty caption keeps its default name
    Given a native copy control with a textless caption and a clipboard writer
    When the reader activates the default-named Copy action
    Then the writer receives the exact value once

  # S8
  Scenario: Closing a details window preserves the disclosure draft
    Given a native disclosure with a draft and an open details window
    When the reader closes the details window
    Then the details window is dismissed and the disclosure is collapsed
    And the draft is available when the disclosure is reopened

  # S9
  Scenario: An opened tool call frames each payload once
    Given a completed tool call whose input is a code block
    When the reader opens the call
    Then the code block sits in the body without a second frame
    And the status shows as a badge when the app supplies the badge group
