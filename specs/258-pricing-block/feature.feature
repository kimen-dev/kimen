Feature: Pricing pattern
  # S1
  Scenario: A plan comparison distinguishes the recommended choice
    Given a Pricing pattern with three plans and one recommendation
    When the host expands the pattern
    Then only the recommended plan has a primary action
    And comparison rows distinguish included features from absent ones

  # S2
  Scenario: Keyboard selection reports the requested billing period
    Given a Pricing page with Monthly selected
    When the person selects Yearly by keyboard
    Then the host receives the Yearly period

  # S3
  Scenario: The pricing page and comparison have accessible names
    Given a complete Pricing page
    When the host renders it
    Then the page has one heading and each plan is a named region
    And the comparison has named headers and included marks in authored plan order

  # S4
  Scenario: Recommended pricing leads the narrow layout
    Given a Pricing page with the second plan recommended
    When the page is displayed below the narrow breakpoint
    Then the plans stack with the recommendation first in reading and focus order

  # S5
  Scenario: Pricing follows the base surface color
    Given a custom base surface color
    When the host renders a Pricing page
    Then the page takes the custom base surface color

  # S6
  Scenario: Authored pricing order leads the wide layout
    Given a Pricing page with Free, Pro and Enterprise and Pro recommended
    When the page is displayed at or above the narrow breakpoint
    Then the cards and comparison columns follow the authored plan order
    And the plan actions follow that order by keyboard

  # S7
  Scenario Outline: Pricing supports up to three plans
    Given <count> distinct plans with one recommendation
    When the host supplies one comparison value per plan in authored order
    Then the page shows <count> named plans and matching comparison columns

    Examples:
      | count |
      | 1     |
      | 2     |
      | 3     |
