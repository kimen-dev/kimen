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
