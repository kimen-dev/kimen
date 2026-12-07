# Identify and act on the current page

## Public API

Use `heading` for the title and `description` for supporting copy. Slots `breadcrumb`, `meta`, `actions`, and `tabs` accept authored content. At narrow widths the actions flow below the title and wrap in author order. `heading-level` defaults to 1 and allows 2 or 3 for embedded surfaces. An embedded guarded surface should use level 2 or 3.

At level one the wrapper is a native header. Embedded level-two and level-three headings use a neutral wrapper so the page can retain a single site banner.

## Derived from

The title takes the display face from `ki-dialog` at the page title scale. Breadcrumb and bottom navigation use `ki-breadcrumb` and `ki-tabs`. Supporting text takes the list supporting ink. Actions use `ki-button` and `ki-icon-button`. Meta uses supporting text, `ki-icon`, `ki-badge` and `ki-avatar-group`.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S4 | |

## Gherkin scenarios

```gherkin
Feature: Identify and act on the current page with ki-page-header

  # S1
  Scenario: Move actions below the title on a narrow page
    Given a Deployments header with settings and deploy actions
    When the available width narrows
    Then the actions appear below the title and remain visible

  # S2
  Scenario: Reach actions in reading order
    Given a header with a breadcrumb link and a Deploy action
    When the reader tabs forward from the breadcrumb link
    Then the Deploy action receives focus before the tabs

  # S3
  Scenario: Expose the page title and location
    Given a page header with a named location breadcrumb
    When assistive technology inspects the header
    Then Deployments is the level-one heading and the breadcrumb is a named landmark

  # S4
  Scenario: Reassign the title ink
    Given a header with its title ink overridden
    When the reader views the page
    Then the title uses the reassigned ink

  # S5
  Scenario: The description uses the body text weight
    Given an onmars page header with a supporting description
    When the header appears
    Then the description uses the onmars body text weight
```
