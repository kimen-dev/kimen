# Page landmarks

## Derived from

- Kimen constitution, Article V.
- Kimen 0.9.0 accessibility review, row 2.

## Scenario family coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1 | The page provides the document landmarks. |
| Keyboard path | N/A | This contract covers landmark structure. |
| Assistive-tech outcome | S1, S2 | The document hierarchy and navigation names are exposed. |
| Form participation | N/A | Landmark structure does not submit form data. |
| Theming | N/A | Landmark semantics are independent of theme. |

## Behavior contract

```gherkin
Feature: Page landmarks belong to the page
  Components supply local structure and labeled navigation.

  # S1
  Scenario: Component surfaces preserve the page landmark structure
    Given a page with a banner, main region and content information
    When the page renders Kimen component surfaces
    Then the page exposes its own banner, main region and content information
    And component templates create no additional landmarks of those kinds or complementary regions

  # S2
  Scenario: Component navigation exposes its purpose
    Given a page with Kimen navigation components
    When their navigation is available
    Then each navigation landmark has an accessible name
```
