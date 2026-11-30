# Catalog page patterns

Blocks are strict, bounded JSON objects with a `block` discriminator. A block can take the root or any compatible slot. A standalone block can declare its actions beside the slot data. Inside an envelope, declare them once in the document's `actions`. Each block on a live surface has an authored root ID. Settings card and field identities come from authored keys and survive reordering. Expansion is deterministic and uses the ordinary prop, slot, URL, action and budget guards.

The registry owns usage, schemas, representative input and expanders. Inline values are the input to expanders. A source slot must declare its accepted names and accompanying data. Block expansion does not fetch or resolve external references. A2UI accepts neutral patterns through its explicit host API on an existing protocol surface. MCP Apps accepts them through `structuredContent.kimenSurface.spec`.

## Behavior contract

```gherkin
Feature: Catalog page patterns
  # S1
  Scenario: A page pattern can fill a whole surface or one part of it
    Given a valid States pattern
    When the host validates and expands the pattern at the root and inside a card
    Then each expansion contains only ordinary catalog nodes
    And the nested pattern has no page-level heading or main landmark

  # S2
  Scenario Outline: Unknown and oversized pattern data is refused
    Given a spec with <invalid data>
    When the host validates the spec
    Then the spec is rejected before anything is rendered

    Examples:
      | invalid data |
      | an unknown pattern name |
      | an extra slot |
      | too many plans |
      | an unknown source name |

  # S3
  Scenario: Markup in a pattern is displayed as text
    Given pattern copy containing HTML markup
    When the host renders the pattern
    Then the markup appears as literal text
    And the markup creates no elements

  # S4
  Scenario: MCP describes and accepts a pattern
    Given an agent connected to kimen-mcp
    When the agent requests the available patterns and the States contract
    Then the tools expose usage, a closed schema and a valid example
    And both validate and render accept the example

  # S5
  Scenario: An emitter offers patterns supported by the selected catalog
    Given the full catalog and a component subset without the required parts
    When the host derives emission artifacts
    Then the full artifacts teach and accept pattern nodes
    And the subset omits unsupported patterns

  # S6
  Scenario: A2UI accepts a neutral pattern on an existing surface
    Given an existing A2UI surface with declared actions
    When the host applies a valid neutral pattern to that surface
    Then the guarded renderer displays the pattern
    And the action report uses the surface's A2UI version

  # S7
  Scenario: MCP Apps paints a neutral pattern
    Given an MCP Apps tool result containing a neutral pattern
    When the app receives the tool result
    Then the guarded surface displays the pattern
    And only declared actions can be relayed

  # S8
  Scenario: A live surface addresses each pattern separately
    Given two instances of Settings with different authored IDs
    When the host inserts both instances and replaces one
    Then each instance is independently addressable
    And field identities survive card and field reordering
    And removing one instance leaves the other on the surface
```
