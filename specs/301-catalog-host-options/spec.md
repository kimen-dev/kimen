# Spec 301 · Catalog options for an MCP host

To narrow props, enums or plots, use `restrictCatalog()` with `/prompt` or
`/compact`. The root does not inspect hand-narrowed catalogs for restrictions.
The marker is a usability diagnostic for trusted host code. Catalog mutations
after derivation and proxies whose reads change are outside the contract.

## Derived from

Desktop integration feedback on Kimen 0.9.0, points 2, 8 and 10. The host selects its own component vocabulary and sends UI specs through the guarded renderer. Spec 032 defines catalog registration and spec 033 defines emitter artifacts.

## Scenario Family Coverage

| Family | Scenarios | Justification |
| --- | --- | --- |
| Core behavior | S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15 | Covers prompt and catalog contracts at the host boundary. |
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
    Then retained prose explicitly binds available fields and identifies an eligible plot when the plot set changes
    And action guidance reflects the offered chip input values and selects confirmation only for a non-blank dialog label
    And copies retain guidance for available Animation props and remaining values of registered enums

  # S2
  Scenario: The authoring catalog validates explicit sentence approvals
    Given guidance with a reviewed sentence and a similar unapproved sentence
    When the catalog is generated
    Then only the explicitly reviewed sentence is approved for restricted prompts
    And every binding names available props supported by each declared plot
    And possessive and compound references need the same annotations as plain references

  # S3
  Scenario: A compact announcement carries the component tree shape
    Given a host offering cards, badges and charts
    When it derives a compact UI spec schema
    Then the schema accepts nested nodes of the offered types and rejects other types
    And it omits detailed component props
    And it checks page patterns at the root and in slots only while their component contracts remain available

  # S4
  Scenario: A host fetches a full contract for one offered component
    Given an announced catalog containing charts and badges
    When the host requests the chart contract
    Then the schema enforces plot-specific fields and defines common fields once
    And the prompt shows the profiles and limits of required and optional fields for each eligible plot
    And the schemas and renderer agree after one or two fields or plot types are removed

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
    And patterns and native primitives are rejected at any depth and invokers are suggested only with a dialog target
    And matching a citation ref to the source-id on a visible source resolves the citation

  # S10
  Scenario: The repair prompt explains a closed-tree violation
    Given the host has rejected a native paragraph with a rule and path
    When it derives a repair prompt
    Then the prompt includes the same rule and the same path


  # S11
  Scenario: The main entry directs a restricted host to the matching artifact
    Given a host has narrowed a catalog or requested a closed tree
    When it requests a prompt, schema or tool from the main entry
    Then the diagnostic names the matching entry point for that artifact
    And a spread, structured clone, JSON copy or public-field reconstruction retains the diagnostic
    And original host registrations and copies retaining their original component map are accepted

  # S12
  Scenario: The main entry reports an unreadable catalog
    Given a catalog has a throwing accessor on a string or symbol key or its properties cannot be inspected
    When the host requests a prompt, schema or tool from the main entry
    Then it receives a malformed catalog diagnostic without the emitter evaluating any accessor

  # S13
  Scenario: The main entry rejects catalogs without a verifiable component map
    Given a host has rebuilt or replaced the component map of a narrowed catalog
    When it requests a prompt, schema or tool from the main entry
    Then the diagnostic names the matching entry point for that artifact
    And extending the catalog through registration does not remove the diagnostic

  # S14
  Scenario: Publish the constraints of a registered chart
    Given a registered chart declares narrower limits for a plot option
    When the host derives guidance and a schema for the chart
    Then the prompt, schema and catalog agree on the accepted values for that option

  # S15
  Scenario: Reject chart registrations that cannot produce a usable plot
    Given a chart definition has conflicting required fields or limits
    When the host registers the definition
    Then registration fails with a diagnostic identifying the chart constraints
```
