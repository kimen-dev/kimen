# Agent discovery for a consumer catalog

The server derives one agent offer per connection. A supplied catalog can
back a web discovery server, or be paired with the offline MCP Apps document
that implements its contract. Native discovery derives from the registered
views. The server retains its URL, action and size restrictions.

## Derived from

Specs 032 (catalog registration), 033 (emitter), 038 (MCP server), 311
(native consumer entries) and 312 (consumer MCP Apps artifacts).

## Scenario families

| Family | Scenarios | Applicability |
| --- | --- | --- |
| Core behavior | S1–S6 | Discovery, validation and surface agreement. |
| Keyboard path | | The consumer and Kimen component contracts own interaction. |
| Assistive-tech outcome | | The component accessibility contracts apply. |
| Form participation | | Discovery defines no form control. |
| Theming | | Discovery changes no theme behavior. |

## Native applicability

S1 and S5 apply to any catalog. S2–S3 concern offline MCP Apps Views. S4's
shared validation and budgets apply to the native offer as well. S6 covers
the registry and native renderer directly.

## Founder review

S2–S4 and S6 specify the guardrail boundary requested for this lot. The
changes are additive package APIs, with no component API or wrapper changes.

## Gherkin

```gherkin
Feature: Agent discovery for a consumer catalog
  A project offers agents the vocabulary its own surface accepts.

  # S1
  Scenario: A consumer's agent discovers and validates its own tag
    Given a consumer project installs the packed server and creates a catalog with its own status tag
    When its agent consults the server over stdio
    Then the listing, description, schema and guide describe the status tag
    And the server accepts a valid status spec without offering an interactive View

  # S2
  Scenario: The interactive offer and its View agree on the available components
    Given a matching offline View offers the consumer status and a Kimen badge
    When the agent submits either offered component
    Then discovery, validation and the View agree that the component is available
    And the render tool points to the exact document that renders it

  # S3
  Scenario: A different View cannot back the consumer catalog
    Given an offline View built with a different catalog contract
    When the consumer configures its catalog to use that View
    Then server setup refuses the combination

  # S4
  Scenario: A consumer catalog preserves the server's restrictions
    Given a consumer status with a URL prop and an activation event
    When its spec violates URL, action or size policy
    Then the server rejects the spec before returning an interactive result
    And the offer omits denied URL properties and components that require them

  # S5
  Scenario: A consumer publishes stable agent documentation
    Given the consumer's effective catalog in any entry order
    When the consumer formats its catalog as Markdown
    Then the document describes the same usage, props, slots and events in stable order

  # S6
  Scenario: Native discovery follows the offered registry
    Given a native surface registers the consumer status and a Kimen badge
    When the consumer derives the native agent vocabulary
    Then the offer and verdict include the registered tags
    And validation and rendering refuse entries outside the native offer
    And the offer limits glyph properties to the loaded glyphs
```
