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
