# Read the fields of one record

## Public API

Use `ki-description-list` with `layout="rows|columns"`, `density="default|compact"`, and a `label` matching the record heading. Its direct `ki-description` children each provide a `name` and slot their value. The list supplies the native terms and definitions. Item values can contain links or controls.

A guarded list accepts only direct `ki-description` children. Validation identifies the offending slot entry and directs the caller to wrap the field in a `ki-description`.

## Derived from

Rows take their spacing from `ki-list-item` and their hairlines from `ki-divider`. Terms use supporting text and values use body text from `ki-list-item`. Embedded controls use their own `ki-badge`, `ki-link`, `ki-avatar` or `ki-copy-button` styling.

## Scenario family coverage

| Family | Scenarios | Justification if N/A |
| --- | --- | --- |
| Core behavior | S1, S5, S6 | |
| Keyboard path | S2 | |
| Assistive-tech outcome | S3 | |
| Form participation | N/A | This component does not submit form data. |
| Theming | S4 | |

## Gherkin scenarios

```gherkin
Feature: Read the fields of one record with ki-description-list

  # S1
  Scenario: Pair each term with its value
    Given a deployment with the fields Service and Status
    When the reader views the record
    Then the fields are shown in author order with their matching values

  # S2
  Scenario: Reach a control in a value
    Given a deployment with a copy control in its Commit value
    When the reader tabs through the record
    Then the copy control can receive focus

  # S3
  Scenario: Expose native terms and definitions
    Given a description list named Deployment
    When assistive technology reads the record
    Then Service is a term and Billing API is its definition

  # S4
  Scenario: Reassign the term ink
    Given a record with the term ink token overridden
    When the reader views the fields
    Then the term picks up the reassigned ink

  # S5
  Scenario: Stack term and value in compact columns
    Given an invoice with compact column layout
    When a reader views the invoice
    Then each definition starts below its term

  # S6
  Scenario: Reject a child that would disappear from the record
    Given a guarded description list
    When an update inserts an ordinary paragraph as a field
    Then the update is rejected with a correction and the previous record remains available
```
