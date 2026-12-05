# Consumer catalogs in MCP Apps

A project owns the implementation, styles and data-only catalog entry for its
custom element. The adapter serves its self-contained artifact under a URI
derived from the artifact's contents. The same manifest governs server
preflight and the document. Inline transcripts, action validation and existing
budgets apply. Invalid live batches on the current revision preserve the
previous view. Stale batches can recover from a valid complete result.

## Derived from

Specs 030 (offline MCP Apps), 032 (catalog registration), 157 (live results),
165 (surface declaration) and 301 (host policy options).

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7 | Consumer rendering, policy, and artifact identity. |
| Keyboard path | | N/A. Keyboard behavior belongs to the consumer component. |
| Assistive-tech outcome | | N/A. The consumer defines the accessible behavior of its component. |
| Form participation | | N/A. This adapter defines no form control. |
| Theming | S1 | The packed View uses the consumer stylesheet and Kimen tokens. |

Native applicability for S1–S7 is N/A because the contract concerns MCP Apps
documents and their transport. The native renderer uses its own registry.

## Gherkin

```gherkin
Feature: Consumer catalogs in MCP Apps
  A consumer offers its own components in a self-contained MCP Apps surface.

  # S1
  Scenario: A consumer-owned component renders through its published artifact
    Given a packed adapter and a consumer artifact offering "example-status"
    When the host delivers a result with "example-status"
    Then the server accepts the result and the view renders the consumer component

  # S2
  Scenario: A component outside the offer preserves the last accepted surface
    Given a displayed consumer status
    When the host delivers a complete result naming an unoffered component
    Then the server and view refuse the result
    And the displayed status remains attached

  # S3
  Scenario: A live update uses the same catalog as a complete result
    Given a displayed consumer status on the current revision
    When the host delivers a live change to its declared status text
    Then the text changes in place

  # S4
  Scenario: A live update cannot widen the surface policy
    Given a displayed consumer status and an origin allowlist
    When the host delivers a live change to a URL on an unlisted origin
    Then the view refuses the batch and preserves the displayed status and revision

  # S5
  Scenario: A changed artifact identifies a new offline resource
    Given a published consumer surface with a cached resource
    When the consumer publishes a changed artifact under the same surface name
    Then its tool and resource agree on a new resource URI
    And the document and resource retain their offline content policies

  # S6
  Scenario: A consumer cannot replace a built-in component contract
    Given a consumer catalog that changes a Kimen component's allowed props
    When the consumer configures its MCP Apps surface
    Then the adapter refuses the catalog before accepting any result


  # S7
  Scenario: A malformed update keeps the displayed result
    Given a consumer status is displayed
    When the host pairs a complete result with an update of the wrong shape
    Then the view refuses the result and keeps the displayed status and revision
```
