# Pricing pattern

### Derived from

The billing control uses `ki-segmented-control` and `ki-segment`. It reports the selected period, and the host supplies updated price text. Prices include localized units and currency supplied by the consumer. Cards use the base and ink tokens of `ki-card` and `ki-button`. Named `ki-icon` check marks appear in the native comparison table inside `ki-table`. Comparison data has the closed source `plans.features` and local rows aligned to the input plans. The recommended plan leads on both wide and narrow surfaces, preserving the same reading and focus order across widths.

| Family | Scenarios |
| --- | --- |
| Core behavior | S1, S4 |
| Keyboard path | S2 |
| Assistive-tech outcome | S3 |
| Form participation | N/A | Reports a period and plan actions and owns no form. |
| Theming | S5 |

The page shell measures the available inline size before applying padding.
The recommendation leads the cards and the comparison columns. Native
table headers and cells follow the same order as the plan actions.

## Behavior contract

```gherkin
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
    And the comparison has named headers and included marks in card order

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
```
