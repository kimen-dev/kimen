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
