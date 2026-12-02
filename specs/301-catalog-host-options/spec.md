# Spec 301 · Catalog options for an MCP host

## Derived from

Desktop integration feedback on Kimen 0.9.0, points 2, 8 and 10. The host selects its own component vocabulary and sends UI specs through the guarded renderer. Spec 032 defines catalog registration and spec 033 defines emitter artifacts.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10 | Covers prompt and catalog contracts at the host boundary. |
| Keyboard path | | N/A. These options add no keyboard interaction. |
| Assistive-tech outcome | | N/A. These options add no accessible control or state. |
| Form participation | | N/A. These options add no form control. |
| Theming | | N/A. The existing component styles govern accepted nodes. |

## Gherkin

```gherkin
Feature: Catalog options for an MCP host
  A host can advertise and enforce a catalog narrowed to the UI it supports.

  # S1
  Scenario: Restricted prompts retain only approved guidance
    Given a host has narrowed a stock, Animation or registered component
    When it derives a prompt from that catalog
    Then every retained sentence has an explicit binding to available props
    And sentences reviewed as independent of props may survive
    And unreviewed consumer prose is absent

  # S2
  Scenario: The authoring catalog validates explicit sentence approvals
    Given guidance with a reviewed sentence and a similar unapproved sentence
    When the catalog is generated
    Then only the explicitly reviewed sentence is approved for restricted prompts
    And every declared prop binding names a prop on that component

  # S3
  Scenario: A compact announcement carries the component tree shape
    Given a host offering cards, badges and charts
    When it derives a compact UI spec schema
    Then the schema accepts nested nodes of the offered types and rejects other types
    And it omits detailed component props
    And it checks advertised page patterns at the root and in slots

  # S4
  Scenario: A host fetches a full contract for one offered component
    Given an announced catalog containing charts and badges
    When the host requests the chart contract
    Then the returned schema enforces chart plot props and their limits
    And the common chart props are defined once
    And the schemas and renderer agree after one or two plot props are removed
    And both prompts advertise only the eligible plots and their usable props

  # S5
  Scenario: Compact derivation requires a supporting target
    Given a host configured for strict structured output
    When it requests a compact schema or a component contract
    Then the emitter returns a target diagnostic

  # S6
  Scenario: A closed tree rejects page patterns before expansion
    Given a host accepting only literal catalog nodes
    When the host checks a document containing a page pattern with a source-backed chart
    Then the diagnostic names the block rule and the authored block path
    And the host lookup is never called

  # S7
  Scenario: A closed tree rejects native primitives atomically
    Given a host showing a literal catalog card
    When the host receives a replacement tree containing a native paragraph
    Then the diagnostic names the primitive rule and the component path
    And the previously rendered card remains visible

  # S8
  Scenario: A closed surface applies the same policy to incremental content
    Given a streaming or live surface configured for literal catalog nodes
    When it receives a subtree with a native primitive or a page pattern
    Then it rejects the subtree and keeps the accepted content
    And it never calls the lookup for a source-backed pattern

  # S9
  Scenario: Closed authoring artifacts offer only literal catalog nodes
    Given a catalog containing both custom components and native primitives
    When the host derives prompt and schema artifacts for a closed tree
    Then the artifacts offer only literal catalog components and slot text
    And the schema rejects blocks and native primitives at any depth
    And each retained guidance sentence is explicitly reviewed for a closed tree

  # S10
  Scenario: The repair prompt explains a closed-tree violation
    Given the host has rejected a native paragraph with a rule and path
    When it derives a repair prompt
    Then the prompt includes the same rule and the same path
```
